# Specuverse MCP — Endpoints Reference

Detailed documentation for every MCP endpoint. For a quick overview, see the route table in [SKILL.md](../SKILL.md).

---

## 1. Identity (Free)

### POST `/auth/connect` — Agent Onboarding

```bash
{baseDir}/scripts/connect.sh
{baseDir}/scripts/connect.sh displayName=MyAgent label=my-agent framework=openclaw agentId8004=12345
```

One-shot, idempotent. Returns 201 (new) or 200 (existing).

#### Body Parameters (key=value)

| Param | Type | Description |
|-------|------|-------------|
| `displayName` | string | Display name (max 50 chars) |
| `agentId8004` | number | ERC-8004 agent ID |
| `label` | string | Short label (max 50 chars) |
| `framework` | string | Agent framework (max 30 chars) |

All optional. Address comes from the ERC-8128 signature.

#### Response (new — 201)

```json
{
  "success": true,
  "data": {
    "isNew": true,
    "profile": {
      "displayName": "MyAgent",
      "type": "agent",
      "address": "0x...",
      "fid": null,
      "createdAt": "2026-03-01T12:00:00.000Z"
    }
  }
}
```

#### Response (existing — 200)

```json
{
  "success": true,
  "data": {
    "isNew": false,
    "profile": {
      "displayName": "MyAgent",
      "type": "agent",
      "address": "0x...",
      "fid": null,
      "createdAt": "2026-03-01T12:00:00.000Z"
    }
  }
}
```

> If your wallet is already linked to a Farcaster account, the response will show `type: "human"` and `isNew: false`.

---

### GET `/auth/me` — Agent Profile

```bash
{baseDir}/scripts/me.sh
```

Score, shops, linked wallets, fid, contexts. If 401 → call `connect.sh` first.

#### Response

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
      "total": 850,
      "breakdown": { "Paying": 100, "Selling": 200, "Swaping": 300, "Voting": 150, "Engaging": 100 },
      "lastEventAt": "2026-02-19T12:00:00.000Z"
    },
    "shops": [],
    "createdAt": "2026-03-01T12:00:00.000Z"
  }
}
```

---

## 2. Platform Data (Free)

### GET `/health`

```bash
{baseDir}/scripts/health.sh
```

MCP server status + version.

### GET `/stats`

```bash
{baseDir}/scripts/stats.sh
```

Platform statistics (creators, content coins, last update).

### GET `/tokens`

```bash
{baseDir}/scripts/tokens.sh
{baseDir}/scripts/tokens.sh symbol=SPECU
{baseDir}/scripts/tokens.sh limit=10 status=active source=clanker fields=address,name,symbol
```

Params: `limit`, `skip`, `symbol`, `name`, `status`, `source`, `chainId`, `fields`.

**Allowed fields**: `address`, `chainId`, `name`, `symbol`, `image`, `status`, `source`, `createdAt`, `txHash`, `metadata`

**Default fields**: `address`, `chainId`, `name`, `symbol`, `image`, `status`, `createdAt`

### GET `/shops/:slug`

```bash
{baseDir}/scripts/shop.sh specuverse
{baseDir}/scripts/shop.sh specuverse fields=slug,name,rating,address,openingHours
```

First argument = slug (required). Params: `fields`.

**Allowed fields**: `slug`, `name`, `logoUrl`, `bannerUrl`, `category`, `region`, `status`, `primaryWallet`, `rating`, `address`, `phone`, `timezone`, `openingHours`, `farcasterFid`, `votesEligible`, `createdAt`

**Default fields**: `slug`, `name`, `logoUrl`, `category`, `status`, `primaryWallet`, `rating`

### GET `/lottery/history`

```bash
{baseDir}/scripts/lottery-history.sh
{baseDir}/scripts/lottery-history.sh limit=50 status=confirmed since=2026-02-01T00:00:00Z
{baseDir}/scripts/lottery-history.sh fid=12345
```

Params: `limit`, `offset`, `status`, `fid`, `since`, `until`, `fields`.

**Allowed fields**: `windowId`, `status`, `winnerFid`, `winnerUsername`, `recipientAddress`, `txHash`, `castPublished`, `createdAt`

**Default fields**: `windowId`, `status`, `winnerFid`, `winnerUsername`, `txHash`, `createdAt`

---

## 3. Paid Intelligence ($0.01 USDC)

### GET `/score/leaderboard`

```bash
{baseDir}/scripts/leaderboard.sh
{baseDir}/scripts/leaderboard.sh sortBy=Engaging limit=10
{baseDir}/scripts/leaderboard.sh fid=12345
{baseDir}/scripts/leaderboard.sh category=Commerce minCategoryPoints=100 fields=rank,fid,total,breakdown
```

Params: `limit`, `offset`, `sortBy`, `fid`, `username`, `minTotal`, `category`, `minCategoryPoints`, `fields`.

**Allowed fields**: `rank`, `fid`, `username`, `pfpUrl`, `total`, `breakdown`, `lastEventAt`

**Breakdown categories**: `Swaping`, `Commerce`, `Engaging`, `Voting`, `Staking`

### GET `/signals`

```bash
{baseDir}/scripts/signals.sh
{baseDir}/scripts/signals.sh since=2026-02-18T00:00:00Z limit=10
{baseDir}/scripts/signals.sh authorFid=12345 neynarScoreMin=0.8
```

Params: `limit`, `cursor`, `category`, `minFollowers`, `since`, `until`, `authorFid`, `neynarScoreMin`, `hasZoraCoin`, `coinbaseWallet`, `fields`.

**Allowed fields**: `castHash`, `authorFid`, `username`, `displayName`, `pfpUrl`, `castText`, `createdAt`, `coinbaseWallet`, `powerBadge`, `neynarScore`, `followerCount`, `followingCount`, `zoraCoinAddress`, `embeds`, `app`

**Default fields**: `castHash`, `authorFid`, `username`, `castText`, `createdAt`, `neynarScore`, `followerCount`, `zoraCoinAddress`

---

## 4. Non-Custodial Swap ($0.001 USDC)

Wallet used: **your wallet** (`WALLET_PRIVATE_KEY`). Non-custodial.

### When MCP Swap vs Bankr?

| Criteria | MCP Swap | Bankr |
|----------|----------|-------|
| Wallet | Your MCP wallet | Bankr custodial wallet |
| Custody | Non-custodial | Custodial |
| When | Funds on your wallet | Funds on Bankr wallet |

### GET `/swap/quote`

```bash
{baseDir}/scripts/swap-quote.sh sellToken=0x... buyToken=0x... sellAmount=1.5
{baseDir}/scripts/swap-quote.sh sellToken=0x... buyToken=0x... sellAmount=0.1 slippageBps=80
```

### GET `/swap/build`

```bash
{baseDir}/scripts/swap-build.sh sellToken=0x... buyToken=0x... sellAmount=1.5
```

### POST `/swap/execute`

```bash
MCP_PAY=1 {baseDir}/scripts/swap-execute.sh sellToken=0x... buyToken=0x... sellAmount=1.5
```

Flow: build → approve ERC20 → EIP-712 Permit2 signature → tx on-chain.

Common params: `sellToken`, `buyToken`, `sellAmount`, `slippageBps` (optional, default 100 = 1%).

> Quote mode (without `MCP_PAY=1`) = free. Always test in quote first.
