#!/bin/bash
# leaderboard.sh — Classement scoré des utilisateurs Specuverse
# PAID $0.01 USDC | GET /mcp/score/leaderboard
#
# Usage:
#   leaderboard.sh
#   leaderboard.sh sortBy=Engaging limit=10
#   leaderboard.sh fid=12345
#   leaderboard.sh category=Commerce minCategoryPoints=100 fields=rank,fid,total,breakdown
#
# Params (key=value):
#   limit              Max résultats (1-100, défaut 30)
#   offset             Offset pagination (défaut 0)
#   sortBy             Total | Swaping | Commerce | Engaging | Voting | Staking
#   fid                Filtre exact FID
#   username           Filtre exact (case-insensitive)
#   minTotal           Seuil score minimum
#   category           Catégorie (avec minCategoryPoints)
#   minCategoryPoints  Points minimum dans la catégorie
#   fields             Projection comma-separated
#
# Sans MCP_PAY=1 → mode quote (affiche invoice, gratuit).
# Avec MCP_PAY=1 → paiement réel 0.01 USDC sur Base.

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo '⚠️  Route payante — 0.01 USDC (Base) | mode: '${MCP_PAY:+PAY}${MCP_PAY:-QUOTE} >&2
exec node --experimental-strip-types "$DIR/mcp-client.ts" leaderboard "$@"
