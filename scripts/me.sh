#!/bin/bash
# me.sh — Mon profil complet Specuverse (score, shops, wallets, fid)
# FREE | GET /mcp/auth/me
#
# Usage:
#   me.sh
#
# Aucun paramètre. Retourne tout ce que Specuverse sait de l'agent.
# Si pas connecté → 401, appeler connect.sh d'abord.

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node --experimental-strip-types "$DIR/mcp-client.ts" me "$@"
