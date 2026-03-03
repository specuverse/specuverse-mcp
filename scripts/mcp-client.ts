// skills/specuverse-mcp/scripts/mcp-client.ts
// Client MCP Specuverse — ERC-8128 auth + x402 micropaiement
// Exécuté par Node 24+ (TypeScript stripping natif)

import { createSignerClient } from "@slicekit/erc8128";
import type { EthHttpSigner } from "@slicekit/erc8128";
import { x402Client, wrapFetchWithPayment } from "@x402/fetch";
import { registerExactEvmScheme } from "@x402/evm/exact/client";
import { base } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import {
  concat,
  createPublicClient,
  createWalletClient,
  encodeFunctionData,
  erc20Abi,
  http,
  maxUint256,
  numberToHex,
  size,
  type Hex,
} from "viem";

const MCP_BASE_URL = process.env.MCP_BASE_URL || "https://node.specuverse.xyz";
const PRIVATE_KEY = process.env.WALLET_PRIVATE_KEY as `0x${string}`;
const BASE_RPC_URL = process.env.BASE_RPC_URL || "https://mainnet.base.org";
const ETH_SENTINEL = "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee" as const;
const PERMIT2_ADDRESS = "0x000000000022D473030F116dDEE9F6B43aC78BA3" as const;

if (!PRIVATE_KEY) {
  console.log(JSON.stringify({ success: false, error: "WALLET_PRIVATE_KEY manquant" }));
  process.exit(1);
}

// --- Wallet ---
const account = privateKeyToAccount(PRIVATE_KEY);
const walletClient = createWalletClient({ account, chain: base, transport: http(BASE_RPC_URL) });
const publicClient = createPublicClient({ chain: base, transport: http(BASE_RPC_URL) });

// --- ERC-8128 signer (auth HTTP) ---
const erc8128Signer: EthHttpSigner = {
  chainId: 8453,
  address: account.address,
  signMessage: async (message: Uint8Array) =>
    account.signMessage({ message: { raw: message } }),
};
const signerClient = createSignerClient(erc8128Signer);

// --- x402 client (micropaiement USDC) ---
const paymentClient = new x402Client();
registerExactEvmScheme(paymentClient, { signer: account });
const fetchWithPayment = wrapFetchWithPayment(fetch, paymentClient);

// --- Routes ---
interface RouteConfig {
  path: string;
  paid: boolean;
  method?: "GET" | "POST"; // défaut: GET
}

const ROUTES: Record<string, RouteConfig> = {
  // Auth agent (gratuit)
  connect:     { path: "/mcp/auth/connect",      paid: false, method: "POST" },
  me:          { path: "/mcp/auth/me",            paid: false },
  // Lecture (gratuit)
  health:      { path: "/mcp/health",            paid: false },
  stats:       { path: "/mcp/stats",             paid: false },
  tokens:      { path: "/mcp/tokens",            paid: false },
  shop:        { path: "/mcp/shops/",            paid: false },  // + slug
  // Payant
  leaderboard: { path: "/mcp/score/leaderboard", paid: true },
  signals:     { path: "/mcp/signals",           paid: true },
  "swap-quote":  { path: "/mcp/swap/quote",    paid: true },
  "swap-build":  { path: "/mcp/swap/build",    paid: true },
  // Gratuit — données
  "lottery-history": { path: "/mcp/lottery/history", paid: false },
};

interface SwapBuildPayload {
  success: boolean;
  data?: {
    success?: boolean;
    sellToken?: string;
    buyToken?: string;
    sellAmount?: string;
    buyAmount?: string;
    needsApproval?: boolean;
    permit2?: {
      domain: Record<string, unknown>;
      types: Record<string, unknown>;
      primaryType: string;
      message: Record<string, unknown>;
    } | null;
    transaction?: {
      to: string;
      data: string;
      value?: string;
      gas?: string | null;
    };
  };
  error?: string;
}

function isNativeEth(token: string): boolean {
  return token.toLowerCase() === ETH_SENTINEL;
}

function parsePaymentRequiredHeader(response: Response): unknown {
  const paymentHeader = response.headers.get("payment-required");
  if (!paymentHeader) return null;
  try {
    return JSON.parse(Buffer.from(paymentHeader, "base64").toString("utf-8"));
  } catch {
    return paymentHeader;
  }
}

async function callRoute(routeKey: string, arg?: string, queryParams?: Record<string, string>): Promise<{ response: Response; url: string }> {
  const route = ROUTES[routeKey];
  if (!route) {
    throw new Error(`Route inconnue: ${routeKey}`);
  }

  const method = route.method ?? "GET";
  let path = routeKey === "shop" && arg ? `${route.path}${arg}` : route.path;
  
  // POST : queryParams vont dans le body JSON ; GET : queryParams vont en query string
  const isPost = method === "POST";
  if (!isPost && queryParams && Object.keys(queryParams).length > 0) {
    const qs = new URLSearchParams(queryParams).toString();
    path += `?${qs}`;
  }

  const url = `${MCP_BASE_URL}${path}`;
  const bodyJson = (isPost && queryParams && Object.keys(queryParams).length > 0)
    ? JSON.stringify(queryParams)
    : undefined;

  // Build fetch init
  const fetchInit: RequestInit = { method };
  if (bodyJson) {
    fetchInit.body = bodyJson;
    fetchInit.headers = { "Content-Type": "application/json" };
  }

  // Routes gratuites → signerClient.fetch signe + envoie en un seul appel
  // Évite le mismatch content-digest entre signRequest et fetch séparés
  if (!route.paid) {
    const response = await signerClient.fetch(url, fetchInit);
    return { response, url };
  }

  // Routes payantes — mode quote (pas de paiement)
  if (process.env.MCP_PAY !== "1") {
    const signedReq = await signerClient.signRequest(url, fetchInit);
    const quoteResp = await fetch(signedReq);
    if (quoteResp.status === 402) {
      const invoice = parsePaymentRequiredHeader(quoteResp);
      console.log(JSON.stringify({
        success: false,
        status: 402,
        route: routeKey,
        paid: true,
        mode: "quote",
        note: "Payment required. Set MCP_PAY=1 to authorize spending.",
        invoice,
      }, null, 2));
      process.exit(0);
    }
    return { response: quoteResp, url };
  }

  // Routes payantes — mode pay (x402 micropaiement)
  const signedReq = await signerClient.signRequest(url, fetchInit);
  const response = await fetchWithPayment(signedReq);
  return { response, url };
}

async function executeSwapFromBuild(queryParams: Record<string, string>): Promise<void> {
  const required = ["sellToken", "buyToken", "sellAmount"];
  for (const key of required) {
    if (!queryParams[key]) {
      console.log(JSON.stringify({ success: false, error: `Paramètre requis manquant: ${key}` }));
      process.exit(1);
      return;
    }
  }

  const { response } = await callRoute("swap-build", undefined, queryParams);
  const paymentProof = response.headers.get("payment-response");
  const status = response.status;
  const bodyText = await response.text();

  let parsedBody: SwapBuildPayload;
  try {
    parsedBody = JSON.parse(bodyText) as SwapBuildPayload;
  } catch {
    console.log(JSON.stringify({ success: false, status, error: "Réponse JSON invalide sur swap-build", raw: bodyText }));
    process.exit(1);
    return;
  }

  if (!(status >= 200 && status < 300)) {
    console.log(JSON.stringify({ success: false, status, route: "swap-build", paid: true, data: parsedBody }, null, 2));
    process.exit(1);
    return;
  }

  const payload = parsedBody.data;
  if (!payload || !payload.transaction?.to || !payload.transaction.data) {
    console.log(JSON.stringify({ success: false, error: "Transaction absente dans swap-build", data: parsedBody }, null, 2));
    process.exit(1);
    return;
  }
  const tx = payload.transaction;

  let approvalTxHash: Hex | undefined;
  const sellToken = payload.sellToken ?? queryParams.sellToken;
  if (payload.needsApproval && sellToken && !isNativeEth(sellToken)) {
    const approveData = encodeFunctionData({
      abi: erc20Abi,
      functionName: "approve",
      args: [PERMIT2_ADDRESS as Hex, maxUint256],
    });

    approvalTxHash = await walletClient.sendTransaction({
      account,
      to: sellToken as Hex,
      data: approveData,
      chain: base,
    });
    await publicClient.waitForTransactionReceipt({ hash: approvalTxHash });
  }

  let swapData = tx.data as Hex;
  if (payload.permit2) {
    const signature = await account.signTypedData({
      domain: payload.permit2.domain,
      types: payload.permit2.types as Record<string, readonly { name: string; type: string }[]>,
      primaryType: payload.permit2.primaryType,
      message: payload.permit2.message,
    });
    const sigLengthHex = numberToHex(size(signature as Hex), { signed: false, size: 32 });
    swapData = concat([swapData, sigLengthHex as Hex, signature as Hex]);
  }

  const swapTxHash = await walletClient.sendTransaction({
    account,
    chain: base,
    to: tx.to as Hex,
    data: swapData,
    ...(tx.gas ? { gas: BigInt(tx.gas) } : {}),
    ...(tx.value ? { value: BigInt(tx.value) } : {}),
  });

  const receipt = await publicClient.waitForTransactionReceipt({ hash: swapTxHash });

  console.log(JSON.stringify({
    success: receipt.status === "success",
    route: "swap-execute",
    paid: true,
    mode: "non_custodial",
    sellToken: payload.sellToken,
    buyToken: payload.buyToken,
    sellAmount: payload.sellAmount,
    buyAmount: payload.buyAmount,
    approvalTxHash,
    transactionHash: swapTxHash,
    paymentProof: paymentProof ? paymentProof.substring(0, 200) : undefined,
  }, null, 2));
}

async function callMcp(routeKey: string, arg?: string, queryParams?: Record<string, string>): Promise<void> {
  const route = ROUTES[routeKey];
  if (!route) {
    console.log(JSON.stringify({
      success: false,
      error: `Route inconnue: ${routeKey}. Disponibles: ${Object.keys(ROUTES).join(", ")}, swap-execute`,
    }));
    process.exit(1);
  }

  const { response } = await callRoute(routeKey, arg, queryParams);

  const status = response.status;
  const body = await response.text();

  // Parse JSON si possible, sinon texte brut
  let output: unknown;
  try {
    output = JSON.parse(body);
  } catch {
    output = body;
  }

  const result: Record<string, unknown> = {
    success: status >= 200 && status < 300,
    status,
    route: routeKey,
    paid: route.paid,
    data: output,
  };

  // Inclure preuve de paiement si présente
  const paymentResponse = response.headers.get("payment-response");
  if (paymentResponse) {
    result.paymentProof = paymentResponse.substring(0, 200);
  }

  console.log(JSON.stringify(result, null, 2));
}

// --- Main ---
const args = process.argv.slice(2);
const routeKey = args[0];

if (!routeKey) {
  console.log(JSON.stringify({
    success: false,
    error: "Usage: mcp-client.ts <route> [slug] [key=value ...]",
    routes: [
      ...Object.entries(ROUTES).map(([k, v]) => ({
        name: k,
        path: v.path,
        paid: v.paid,
        cost: v.paid ? (k.startsWith("swap-") ? "$0.001 USDC" : "$0.01 USDC") : "free",
      })),
      { name: "swap-execute", path: "local-flow: /mcp/swap/build + on-chain tx", paid: true, cost: "$0.001 USDC + gas" },
    ],
  }));
  process.exit(1);
}

// Parse remaining args: first non-key=value is positional (slug), rest are query params
let positionalArg: string | undefined;
const queryParams: Record<string, string> = {};

for (const a of args.slice(1)) {
  if (a.includes("=")) {
    const [k, ...vParts] = a.split("=");
    queryParams[k] = vParts.join("=");
  } else if (!positionalArg) {
    positionalArg = a;
  }
}

if (routeKey === "swap-execute") {
  executeSwapFromBuild(queryParams).catch((err: Error) => {
    console.log(JSON.stringify({ success: false, error: err.message }));
    process.exit(1);
  });
} else {
  callMcp(routeKey, positionalArg, queryParams).catch((err: Error) => {
    console.log(JSON.stringify({ success: false, error: err.message }));
    process.exit(1);
  });
}
