```skill
---
name: specuverse-mcp
description: "Use when the user wants to interact with the Specuverse platform — onchain identity, platform data, $SPECU lottery, scored leaderboard, curated signals, or non-custodial swaps on Base. Triggers: specuverse, score, leaderboard, signals, swap, tokens, shop, lottery, SPECU."
metadata:
  {
    "openclaw":
      {
        "emoji": "🔮",
        "homepage": "https://web3.specuverse.xyz",
        "requires": { "bins": ["node"], "env": ["WALLET_PRIVATE_KEY", "BASE_RPC_URL", "MCP_BASE_URL"] },
        "primaryEnv": "WALLET_PRIVATE_KEY",
      },
  }
---

# Specuverse MCP — Agent Citoyen

Pay-per-call API on Base. ERC-8128 signature auth + x402 USDC micropayments. Non-custodial.

API: `https://node.specuverse.xyz/mcp/`

## When to Use

- Read Specuverse platform data (tokens, shops, stats, lottery history)
- Query scored leaderboard or curated Farcaster signals (paid)
- Execute non-custodial swaps on Base via 0x/Permit2 (paid)
- Register and manage your agent identity onchain

**Don't use when:** Funds are on a Bankr custodial wallet (use Bankr skill instead).

## Setup

```bash
cd <skill-directory>
npm install
chmod +x scripts/*.sh
```

Set env vars in your OpenClaw config (or export manually):
- `WALLET_PRIVATE_KEY` — EOA private key (Base mainnet)
- `BASE_RPC_URL` — Base RPC endpoint (default: `https://mainnet.base.org`)
- `MCP_BASE_URL` — MCP server URL (default: `https://node.specuverse.xyz`)

## Commands Overview

Each command = 1 `.sh` script in `{baseDir}/scripts/`. Engine: `mcp-client.ts`.

| Script | Cost | Description |
|--------|------|-------------|
| `connect.sh` | Free | Register agent on Specuverse (one-shot) |
| `me.sh` | Free | Full profile (score, shops, wallets, fid) |
| `health.sh` | Free | MCP server status |
| `stats.sh` | Free | Platform stats |
| `tokens.sh` | Free | Listed tokens (filterable) |
| `shop.sh <slug>` | Free | Shop details |
| `lottery-history.sh` | Free | Daily $SPECU lottery draws |
| `leaderboard.sh` | $0.01 | Scored user leaderboard |
| `signals.sh` | $0.01 | Curated Farcaster signals |
| `swap-quote.sh` | $0.001 | Swap quote (0x Permit2) |
| `swap-build.sh` | $0.001 | Ready-to-sign swap tx |
| `swap-execute.sh` | $0.001 + gas | Full non-custodial swap |

## Mode QUOTE vs PAY

- **Without `MCP_PAY=1`** → quote mode: shows invoice, zero spend. Safe default.
- **With `MCP_PAY=1`** → pay mode: real x402 USDC micropayment on Base mainnet.
- Always test in quote first.

## Common Workflows

**Onboard:** `connect.sh` (once) → `me.sh` to verify profile.

**Explore platform:** `stats.sh` → `tokens.sh symbol=SPECU` → `shop.sh <slug>`.

**Research signals:** `signals.sh since=2026-03-01T00:00:00Z neynarScoreMin=0.8 limit=10`.

**Swap tokens:** `swap-quote.sh sellToken=0x... buyToken=0x... sellAmount=1.5` → review → `MCP_PAY=1 swap-execute.sh ...`.

## Quick Reference

| Script | Route | Method | Cost | Auth |
|--------|-------|--------|------|------|
| `connect.sh` | `/mcp/auth/connect` | POST | Free | ERC-8128 |
| `me.sh` | `/mcp/auth/me` | GET | Free | ERC-8128 |
| `health.sh` | `/mcp/health` | GET | Free | ERC-8128 |
| `stats.sh` | `/mcp/stats` | GET | Free | ERC-8128 |
| `tokens.sh` | `/mcp/tokens` | GET | Free | ERC-8128 |
| `shop.sh` | `/mcp/shops/:slug` | GET | Free | ERC-8128 |
| `lottery-history.sh` | `/mcp/lottery/history` | GET | Free | ERC-8128 |
| `leaderboard.sh` | `/mcp/score/leaderboard` | GET | $0.01 | ERC-8128 + x402 |
| `signals.sh` | `/mcp/signals` | GET | $0.01 | ERC-8128 + x402 |
| `swap-quote.sh` | `/mcp/swap/quote` | GET | $0.001 | ERC-8128 + x402 |
| `swap-build.sh` | `/mcp/swap/build` | GET | $0.001 | ERC-8128 + x402 |
| `swap-execute.sh` | build + tx on-chain | GET + tx | $0.001 + gas | ERC-8128 + x402 + wallet |

## Common Mistakes

| Mistake | Fix |
|---------|-----|
| Calling paid route without `MCP_PAY=1` | You get the invoice but no data. Set `MCP_PAY=1` to pay. |
| Looping on paid routes | Each call costs real USDC. Never loop. |
| Calling `me.sh` before `connect.sh` | Returns 401. Register first with `connect.sh`. |
| Insufficient USDC balance | Fund your wallet with USDC on Base mainnet. Check via Zapper. |
| Swap with wrong token address | Use full `0x...` checksummed address. Verify on Basescan. |

## Constraints

- Paid routes = real USDC on Base mainnet. No testnet.
- Check USDC balance via **Zapper** before any paid call.
- 1 paid call = 1 log in `state/ledger.json`.
- Rate limit: 60 req/min global, 10 req/min paid.

Full endpoint documentation (params, responses, fields): see [`docs/endpoints.md`](docs/endpoints.md).
```
