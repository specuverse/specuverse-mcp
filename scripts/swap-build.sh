#!/bin/bash
# swap-build.sh — Transaction swap prête à signer + payload Permit2 EIP-712
# PAID $0.001 USDC | GET /mcp/swap/build
#
# Usage:
#   swap-build.sh sellToken=0x... buyToken=0x... sellAmount=1.5
#
# Params (key=value):
#   sellToken    Adresse token vendu (obligatoire)
#   buyToken     Adresse token acheté (obligatoire)
#   sellAmount   Montant humain e.g. "1.5" (obligatoire)
#   slippageBps  Slippage en bps (optionnel, défaut 100 = 1%)
#
# Sans MCP_PAY=1 → mode quote. Avec MCP_PAY=1 → 0.001 USDC.

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo '⚠️  Route payante — 0.001 USDC (Base) | mode: '${MCP_PAY:+PAY}${MCP_PAY:-QUOTE} >&2
exec node --experimental-strip-types "$DIR/mcp-client.ts" swap-build "$@"
