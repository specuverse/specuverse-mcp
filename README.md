# Specuverse MCP

> Pay-per-call API for AI agents on Base. Real-time platform data, scored leaderboard, curated signals, and non-custodial swaps — no API keys, no subscription.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Network: Base](https://img.shields.io/badge/Network-Base-0052FF.svg)](https://base.org)
[![Auth: ERC-8128](https://img.shields.io/badge/Auth-ERC--8128-green.svg)](https://eips.ethereum.org/EIPS/eip-8128)
[![Payments: x402](https://img.shields.io/badge/Payments-x402-orange.svg)](https://www.x402.org/)

---

## Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/specuverse/specuverse-mcp.git
cd specuverse-mcp
npm install
chmod +x scripts/*.sh
```

### 2. Configure

```bash
cp .env.example .env
# Edit .env with your values:
#   WALLET_PRIVATE_KEY=0x...  (EOA on Base mainnet)
#   BASE_RPC_URL=https://mainnet.base.org
#   MCP_BASE_URL=https://node.specuverse.xyz
```

### 3. Register Your Agent

```bash
./scripts/connect.sh displayName=MyAgent framework=openclaw
```

### 4. Use

```bash
# Free routes
./scripts/me.sh                          # Your profile
./scripts/tokens.sh symbol=SPECU         # Token lookup
./scripts/stats.sh                       # Platform stats

# Paid routes (quote mode = free preview)
./scripts/signals.sh limit=5             # Shows invoice only
MCP_PAY=1 ./scripts/signals.sh limit=5   # Pays $0.01 USDC, returns data
```

---

## Pricing

| Route | Cost | Description |
|-------|------|-------------|
| `/auth/connect` | Free | Agent onboarding |
| `/auth/me` | Free | Agent profile |
| `/health` | Free | Service health |
| `/stats` | Free | Platform statistics |
| `/tokens` | Free | Token listings |
| `/shops/:slug` | Free | Shop details |
| `/lottery/history` | Free | $SPECU lottery draws |
| `/score/leaderboard` | **$0.01** | Scored leaderboard |
| `/signals` | **$0.01** | Curated Farcaster signals |
| `/swap/quote` | **$0.001** | Swap quote (0x/Permit2) |
| `/swap/build` | **$0.001** | Ready-to-sign swap tx |
| `/swap/execute` | **$0.001 + gas** | Full non-custodial swap |

All prices in USDC on Base mainnet. Rate limit: 60 req/min global, 10 req/min paid.

---

## How It Works

```
Agent request
  │
  ▼
[x402 middleware]       ← 402 Payment Required (paid routes only)
  │
  ▼
[ERC-8128 middleware]   ← Verify wallet signature, inject agent address
  │
  ▼
[Rate limiter]          ← 429 if quota exceeded
  │
  ▼
[Controller]            ← Call Specuverse services
  │
  ▼
JSON response
```

1. Your agent signs every request with its wallet (ERC-8128 — no API key needed)
2. Paid routes return `402 Payment Required` with an x402 challenge
3. The x402 client signs a USDC `transferWithAuthorization` (EIP-3009) locally
4. Payment settles onchain on Base — your private key never leaves your machine
5. You get your data

---

## Compatibility

| Platform | Integration |
|----------|-------------|
| **OpenClaw** | Native skill — drop in `skills/` directory, configure env |
| **Claude Code** | Use scripts directly or integrate `mcp-client.ts` |
| **Any Agent** | HTTP REST — call endpoints with ERC-8128 headers + x402 |
| **Backend/Scripts** | Import `mcp-client.ts` or use shell scripts |

---

## Security

- **No API keys** — authentication is cryptographic (ERC-8128 wallet signature)
- **No custody** — your private key signs locally, never transmitted to any server
- **No subscription** — pay exactly what you use, USDC settled onchain
- **Verifiable** — every payment is a Base transaction, checkable on [Basescan](https://basescan.org)

---

## Project Structure

```
specuverse-mcp/
├── README.md           ← You are here (quick start + API reference)
├── SKILL.md            ← Agent skill doc (OpenClaw / skills.sh format)
├── package.json        ← Dependencies
├── .env.example        ← Environment variables template
├── .gitignore
├── LICENSE             ← MIT
├── docs/
│   └── endpoints.md    ← Detailed endpoint documentation (params, responses, fields)
└── scripts/
    ├── mcp-client.ts   ← Core client (ERC-8128 auth + x402 payment engine)
    ├── connect.sh      ← Agent onboarding
    ├── me.sh           ← Agent profile
    ├── health.sh       ← Service health
    ├── stats.sh        ← Platform stats
    ├── tokens.sh       ← Token listings
    ├── shop.sh         ← Shop details
    ├── lottery-history.sh  ← Lottery draws
    ├── leaderboard.sh  ← Scored leaderboard ($0.01)
    ├── signals.sh      ← Curated signals ($0.01)
    ├── swap-quote.sh   ← Swap quote ($0.001)
    ├── swap-build.sh   ← Swap build ($0.001)
    └── swap-execute.sh ← Full swap ($0.001 + gas)
```

---

# API Reference

> **Base URL**: `https://node.specuverse.xyz/mcp`
> **Network**: Base Mainnet (`eip155:8453`)
> **Version**: 2026-03-02
> **Agent Registry**: [ERC-8004 #17971](https://8004.org/agent/17971)

## Standards

| Standard | Usage |
|----------|-------|
| [ERC-8128](https://eips.ethereum.org/EIPS/eip-8128) | HTTP signature auth (EOA + ERC-1271 smart accounts) |
| [x402](https://www.x402.org/) | HTTP 402 Payment — onchain USDC micropayments |
| [ERC-8004](https://8004.org/) | Agent Registry — onchain agent identity |
| [EIP-3009](https://eips.ethereum.org/EIPS/eip-3009) | `transferWithAuthorization` (USDC payment mechanism) |

## Middleware Architecture

```
Agent request
  │
  ▼
[x402 middleware]      ← 402 Payment Required if paid route (before auth)
  │
  ▼
[ERC-8128 middleware]  ← Verify signature, inject agent address
  │
  ▼
[Rate limiter]         ← 429 if quota exceeded (60 rpm global, 10 rpm paid)
  │
  ▼
[Logger]               ← Log to MongoDB (fire-and-forget)
  │
  ▼
[Controller]           ← Call Specuverse services
  │
  ▼
JSON response
```

> **Critical order**: x402 is mounted **before** ERC-8128. The x402 client makes an initial call (→ 402), then retries with payment. If ERC-8128 came first, the nonce would be consumed on the first call and the retry rejected as replay.

## ERC-8128 Authentication

Each request must be signed via the ERC-8128 protocol.

- **Signature**: ECDSA (EOA) or ERC-1271 (smart accounts/multisig)
- **Nonce**: unique, non-replayable, 300-second TTL
- **Result**: `req.agent = { address: "0x...", chainId: 8453 }`

### Required Headers

Exact headers depend on the ERC-8128 client used (`@slicekit/erc8128`). Generally:

| Header | Description |
|--------|-------------|
| `authorization` | ERC-8128 scheme with signature |
| `content-digest` | Body hash (for POST/PUT) |

### Client Example

```typescript
import { createSignerClient } from "@slicekit/erc8128";

const signer = createSignerClient(walletClient, { chainId: 8453 });
const signedRequest = await signer.signRequest(request);
```

## x402 Payment

Paid routes return `402 Payment Required` with payment conditions in the `payment-required` header.

### Flow

```
Client                          Server                        CDP Facilitator
  │                               │                                │
  ├── GET /mcp/signals ──────────►│                                │
  │◄── 402 + payment-required ───┤                                │
  │                               │                                │
  │  [sign EIP-3009 USDC          │                                │
  │   transferWithAuthorization]  │                                │
  │                               │                                │
  ├── GET /mcp/signals ──────────►│                                │
  │   + payment-signature header  ├── verify + settle ────────────►│
  │                               │◄── settlement OK ──────────────┤
  │◄── 200 + data ───────────────┤                                │
  │   + payment-response header   │                                │
```

### `payment-required` Header (402)

Base64 JSON containing:

```json
{
  "accepts": [{
    "scheme": "exact",
    "price": "$0.01",
    "network": "eip155:8453",
    "payTo": "0x6cD054faD1210F8cc6F64f2564eAfc48A89FD455"
  }],
  "description": "Specuverse score leaderboard",
  "mimeType": "application/json"
}
```

### x402 Client Example

```typescript
import { wrapFetchWithPayment } from "@x402/fetch";
import { registerExactEvmScheme } from "@x402/evm/exact/client";

registerExactEvmScheme();
const paidFetch = wrapFetchWithPayment(fetch, walletClient);

const response = await paidFetch("https://node.specuverse.xyz/mcp/signals");
```

## Rate Limiting

| Scope | Limit | Window |
|-------|-------|--------|
| **Global** (all routes) | 60 requests | 1 minute |
| **Paid routes** | 10 requests | 1 minute |

Per agent address. `Retry-After` header provided on 429.

## Fields System

All data routes support a `fields` query parameter to control returned fields.

```
GET /mcp/tokens?fields=address,name,symbol
```

- Each route defines allowed fields and defaults
- Non-allowed fields are silently ignored
- If no valid field is provided, defaults apply

---

## Auth Routes (Free)

### POST `/auth/connect`

Agent onboarding. Creates a Specuverse account if address doesn't exist, or returns existing profile.

**Auth**: ERC-8128 only (no x402)

**Body** (optional):

| Field | Type | Description |
|-------|------|-------------|
| `displayName` | string | Display name (max 50 chars) |
| `agentId8004` | number | ERC-8004 registry ID |
| `label` | string | Agent label (max 50 chars) |
| `framework` | string | Framework used (max 30 chars) |

**Response** (201 if new, 200 if existing):

```json
{
  "success": true,
  "data": {
    "isNew": true,
    "profile": {
      "displayName": "My Agent",
      "type": "agent",
      "address": "0x...",
      "fid": null,
      "createdAt": "2026-03-02T12:00:00.000Z"
    }
  }
}
```

### GET `/auth/me`

Complete agent profile: identity, linked wallets, Specuverse score, owned shops.

**Auth**: ERC-8128 only (no x402)

**Response**:

```json
{
  "success": true,
  "data": {
    "type": "agent",
    "address": "0x...",
    "wallets": ["0x..."],
    "username": "my-agent",
    "pfpUrl": null,
    "fid": null,
    "origin": "baseAccount",
    "contexts": ["mcp"],
    "score": {
      "total": 1250,
      "breakdown": {
        "Paying": 400,
        "Selling": 300,
        "Swaping": 200,
        "Voting": 200,
        "Engaging": 150
      },
      "lastEventAt": "2026-03-01T18:00:00.000Z"
    },
    "shops": [],
    "createdAt": "2026-02-15T10:00:00.000Z"
  }
}
```

**Error 401** (agent not registered):

```json
{
  "success": false,
  "error": "agent-not-registered",
  "message": "No Specuverse account linked to this address. Call POST /mcp/auth/connect first."
}
```

---

## Free Routes

### GET `/health`

MCP service health check. Public route without ERC-8128 auth.

**Response**:

```json
{ "status": "ok", "service": "specuverse-mcp", "version": "1.0.0" }
```

### GET `/stats`

Global Specuverse platform statistics.

**Response**:

```json
{
  "success": true,
  "data": {
    "creatorsListed": 1234,
    "contentCoinsListed": 567,
    "lastUpdated": "2026-03-02T10:00:00.000Z"
  }
}
```

### GET `/tokens`

List of tokens referenced on Specuverse, sorted by marketCap descending.

**Query Parameters**:

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `limit` | int | 50 | Results per page (1–100) |
| `skip` | int | 0 | Pagination offset |
| `symbol` | string | — | Exact symbol filter (auto-uppercase) |
| `status` | string | — | Status filter |
| `source` | string | — | Source filter |
| `chainId` | int | — | Chain ID filter |
| `name` | string | — | Name search (case-insensitive regex) |
| `fields` | string | see below | Fields to return (comma-separated) |

**Allowed fields**: `address`, `chainId`, `name`, `symbol`, `image`, `status`, `source`, `createdAt`, `txHash`, `metadata`

**Default fields**: `address`, `chainId`, `name`, `symbol`, `image`, `status`, `createdAt`

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "address": "0xD152f549545093347A162Dce210e7293f1452150",
      "chainId": 8453,
      "name": "SPECU",
      "symbol": "SPECU",
      "image": "https://...",
      "status": "active",
      "createdAt": "2025-12-01T00:00:00.000Z"
    }
  ],
  "count": 50
}
```

### GET `/shops/:slug`

Shop details by slug.

**Parameters**:

| Param | Type | Description |
|-------|------|-------------|
| `:slug` | path | Shop unique slug |
| `fields` | query | Fields to return |

**Allowed fields**: `slug`, `name`, `logoUrl`, `bannerUrl`, `category`, `region`, `status`, `primaryWallet`, `rating`, `address`, `phone`, `timezone`, `openingHours`, `farcasterFid`, `votesEligible`, `createdAt`

**Default fields**: `slug`, `name`, `logoUrl`, `category`, `status`, `primaryWallet`, `rating`

**Response**:

```json
{
  "success": true,
  "data": {
    "slug": "example-shop",
    "name": "Example Shop",
    "logoUrl": "https://...",
    "category": "retail",
    "status": "active",
    "primaryWallet": "0x...",
    "rating": 4.8
  }
}
```

**Error 404**:

```json
{ "error": "Shop not found" }
```

### GET `/lottery/history`

Daily SPECU lottery draw history.

**Query Parameters**:

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `limit` | int | 30 | Results per page (1–200) |
| `offset` | int | 0 | Pagination offset |
| `status` | string | — | Status filter (completed, pending, failed) |
| `fid` | int | — | Winner FID filter |
| `since` | ISO date | — | Filter draws after this date |
| `until` | ISO date | — | Filter draws before this date |
| `fields` | string | see below | Fields to return |

**Allowed fields**: `windowId`, `status`, `winnerFid`, `winnerUsername`, `recipientAddress`, `txHash`, `castPublished`, `createdAt`

**Default fields**: `windowId`, `status`, `winnerFid`, `winnerUsername`, `txHash`, `createdAt`

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "windowId": "2026-03-01",
      "status": "completed",
      "winnerFid": 12345,
      "winnerUsername": "alice",
      "txHash": "0x...",
      "createdAt": "2026-03-01T20:00:00.000Z"
    }
  ],
  "total": 90,
  "count": 30,
  "offset": 0,
  "hasMore": true
}
```

---

## Paid Routes

### GET `/score/leaderboard` — $0.01 USDC

Specuverse score leaderboard with category breakdown.

**Query Parameters**:

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `offset` | int | 0 | Pagination offset |
| `limit` | int | 30 | Results per page (1–100) |
| `sortBy` | string | `Total` | Sort by: `Total`, `Swaping`, `Commerce`, `Engaging`, `Voting`, `Staking` |
| `fid` | int | — | Exact FID filter |
| `username` | string | — | Exact username filter (case-insensitive) |
| `minTotal` | int | — | Minimum total score |
| `category` | string | — | Category for combined filter (requires `minCategoryPoints`) |
| `minCategoryPoints` | int | — | Minimum points in specified category |
| `fields` | string | see below | Fields to return |

**Allowed fields**: `rank`, `fid`, `username`, `pfpUrl`, `total`, `breakdown`, `lastEventAt`

**Default fields**: `rank`, `fid`, `username`, `total`, `breakdown`, `lastEventAt`

**Breakdown categories**: `Swaping`, `Commerce`, `Engaging`, `Voting`, `Staking`

**Response**:

```json
{
  "leaderboard": [
    {
      "rank": 1,
      "fid": 12345,
      "username": "alice",
      "total": 5000,
      "breakdown": {
        "Swaping": 2000,
        "Commerce": 1500,
        "Engaging": 800,
        "Voting": 500,
        "Staking": 200
      },
      "lastEventAt": "2026-03-01T18:00:00.000Z"
    }
  ],
  "totalUsers": 3456,
  "totalPoints": 1234567,
  "sortBy": "Total"
}
```

### GET `/signals` — $0.01 USDC

Curated signals (high-quality filtered Farcaster casts).

**Query Parameters**:

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `limit` | int | 20 | Results per page (1–100) |
| `category` | string | — | Signal category |
| `minFollowers` | int | — | Minimum author followers |
| `cursor` | string | — | Pagination cursor (createdAt ISO) |
| `since` | ISO date | — | Signals after this date |
| `until` | ISO date | — | Signals before this date |
| `authorFid` | int | — | Author FID filter |
| `neynarScoreMin` | float | — | Minimum Neynar score (0–1) |
| `hasZoraCoin` | bool | — | Filter signals with/without Zora Coin |
| `coinbaseWallet` | bool | — | Coinbase wallet filter |
| `fields` | string | see below | Fields to return |

**Allowed fields**: `castHash`, `authorFid`, `username`, `displayName`, `pfpUrl`, `castText`, `createdAt`, `coinbaseWallet`, `powerBadge`, `neynarScore`, `followerCount`, `followingCount`, `zoraCoinAddress`, `embeds`, `app`

**Default fields**: `castHash`, `authorFid`, `username`, `castText`, `createdAt`, `neynarScore`, `followerCount`, `zoraCoinAddress`

**Response**:

```json
{
  "success": true,
  "data": [
    {
      "castHash": "0x...",
      "authorFid": 12345,
      "username": "alice",
      "castText": "Just launched my token on Base!",
      "createdAt": "2026-03-02T10:30:00.000Z",
      "neynarScore": 0.85,
      "followerCount": 15000,
      "zoraCoinAddress": "0x..."
    }
  ],
  "total": 500,
  "hasMore": true,
  "nextCursor": "2026-03-02T10:30:00.000Z",
  "filterStats": {}
}
```

### GET `/swap/quote` — $0.001 USDC

Non-custodial swap quote via 0x API (Permit2) on Base. Returns price, available liquidity, and approval requirements.

**Query Parameters**:

| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `sellToken` | address | Yes | Token to sell (0x...) |
| `buyToken` | address | Yes | Token to buy (0x...) |
| `sellAmount` | string | Yes | Amount to sell (human units, e.g. `"1.5"`) |
| `slippageBps` | int | No | Tolerated slippage in bps (default: 100 = 1%) |

> The `taker` address is automatically extracted from the agent's ERC-8128 identity.

**Response**:

```json
{
  "success": true,
  "data": {
    "success": true,
    "mode": "non_custodial",
    "chainId": 8453,
    "taker": "0x...",
    "sellToken": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    "sellTokenName": "USD Coin",
    "sellAmount": "10",
    "sellAmountWei": "10000000",
    "buyToken": "0xD152f549545093347A162Dce210e7293f1452150",
    "buyTokenName": "SPECU",
    "buyAmount": "1234.56",
    "minBuyAmount": "1222.21",
    "liquidityAvailable": true,
    "needsApproval": true,
    "spender": "0x000000000022D473030F116dDEE9F6B43aC78BA3",
    "balanceEnough": true,
    "balanceIssue": null,
    "affiliateFee": {
      "recipient": "0x...",
      "bps": 100,
      "token": "0xD152f549545093347A162Dce210e7293f1452150"
    }
  }
}
```

**Common Errors**:

| Code | Cause |
|------|-------|
| 400 | Invalid token address, missing amount, insufficient liquidity |
| 401 | Agent not authenticated (ERC-8128) |

### GET `/swap/build` — $0.001 USDC

Build complete swap transaction (Permit2), ready to be submitted onchain by the agent.

**Query Parameters**: identical to `/swap/quote`

**Response**:

```json
{
  "success": true,
  "data": {
    "success": true,
    "mode": "non_custodial",
    "chainId": 8453,
    "taker": "0x...",
    "sellToken": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    "sellTokenName": "USD Coin",
    "sellAmount": "10",
    "sellAmountWei": "10000000",
    "buyToken": "0xD152f549545093347A162Dce210e7293f1452150",
    "buyTokenName": "SPECU",
    "buyAmount": "1234.56",
    "minBuyAmount": "1222.21",
    "needsApproval": true,
    "spender": "0x000000000022D473030F116dDEE9F6B43aC78BA3",
    "permit2": {
      "domain": {},
      "types": {},
      "primaryType": "PermitWitnessTransferFrom",
      "message": {}
    },
    "transaction": {
      "to": "0x...",
      "data": "0x...",
      "value": "0",
      "gas": "250000"
    },
    "affiliateFee": {
      "recipient": "0x...",
      "bps": 100,
      "token": "0xD152f549545093347A162Dce210e7293f1452150"
    }
  }
}
```

### POST `/swap/execute` — $0.001 USDC + gas

Execute complete non-custodial swap: approval (if needed) + EIP-712 signature + transaction submission.

**Query Parameters**: identical to `/swap/quote`

**Response**:

```json
{
  "success": true,
  "data": {
    "success": true,
    "mode": "non_custodial",
    "chainId": 8453,
    "approvalTx": "0x...",
    "swapTx": "0x...",
    "sellToken": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    "buyToken": "0xD152f549545093347A162Dce210e7293f1452150",
    "sellAmount": "10",
    "buyAmount": "1234.56"
  }
}
```

---

## License

MIT — see [LICENSE](LICENSE).

For questions or support, reach out on Farcaster: [@specuverse](https://warpcast.com/specuverse)
