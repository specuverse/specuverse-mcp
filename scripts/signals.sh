#!/bin/bash
# signals.sh — Signaux Zora curatés (utilisateurs sélectionnés)
# PAID $0.01 USDC | GET /mcp/signals
#
# Usage:
#   signals.sh
#   signals.sh since=2026-02-18T00:00:00Z limit=10
#   signals.sh authorFid=12345 neynarScoreMin=0.8
#   signals.sh hasZoraCoin=true coinbaseWallet=true fields=castHash,authorFid,neynarScore,zoraCoinAddress
#
# Params (key=value):
#   limit           Max résultats (1-100, défaut 20)
#   cursor          ISO datetime pagination (via nextCursor)
#   category        Filtre catégorie utilisateurs
#   minFollowers    Min followers
#   since           Signaux après date ISO
#   until           Signaux avant date ISO
#   authorFid       Filtre exact FID auteur
#   neynarScoreMin  Score Neynar minimum (0.0—1.0)
#   hasZoraCoin     true | false
#   coinbaseWallet  true | false
#   fields          Projection comma-separated
#
# Sans MCP_PAY=1 → mode quote. Avec MCP_PAY=1 → 0.01 USDC.

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo '⚠️  Route payante — 0.01 USDC (Base) | mode: '${MCP_PAY:+PAY}${MCP_PAY:-QUOTE} >&2
exec node --experimental-strip-types "$DIR/mcp-client.ts" signals "$@"
