#!/bin/bash
# swap-execute.sh — Swap non-custodial complet (build + approve + sign + send)
# PAID $0.001 USDC + gas Base | flow: /mcp/swap/build → approve → EIP-712 → tx
#
# Usage:
#   MCP_PAY=1 swap-execute.sh sellToken=0x... buyToken=0x... sellAmount=1.5
#
# Params (key=value):
#   sellToken    Adresse token vendu (obligatoire)
#   buyToken     Adresse token acheté (obligatoire)
#   sellAmount   Montant humain e.g. "1.5" (obligatoire)
#   slippageBps  Slippage en bps (optionnel, défaut 100 = 1%)
#
# ⚠️  Exécution on-chain — gas réseau Base supplémentaire.
# ⚠️  Toujours tester avec swap-quote.sh d'abord.
# Sans MCP_PAY=1 → swap-build en mode quote (pas de tx). Avec → exécution réelle.

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo '⚠️  Route payante — 0.001 USDC + gas Base | mode: '${MCP_PAY:+PAY}${MCP_PAY:-QUOTE} >&2
if [[ "${MCP_PAY:-}" == "1" ]]; then
    echo '⚠️  Exécution on-chain — gas réseau Base supplémentaire' >&2
fi
exec node --experimental-strip-types "$DIR/mcp-client.ts" swap-execute "$@"
