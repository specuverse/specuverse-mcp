#!/bin/bash
# tokens.sh — Liste des tokens trackés sur Specuverse (triés par marketCap)
# FREE | GET /mcp/tokens
#
# Usage:
#   tokens.sh
#   tokens.sh limit=10 skip=20
#   tokens.sh symbol=SPECU
#   tokens.sh status=active source=clanker fields=address,name,symbol,image
#   tokens.sh name=specu chainId=8453
#
# Params (key=value):
#   limit     Max résultats (1-100, défaut 50)
#   skip      Offset pagination (défaut 0)
#   symbol    Filtre exact (uppercased)
#   name      Filtre regex (case-insensitive)
#   status    Filtre exact (e.g. active)
#   source    Filtre exact (e.g. clanker, zora)
#   chainId   Filtre exact (e.g. 8453)
#   fields    Projection comma-separated

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node --experimental-strip-types "$DIR/mcp-client.ts" tokens "$@"
