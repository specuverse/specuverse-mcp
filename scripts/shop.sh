#!/bin/bash
# shop.sh — Détails d'un shop Specuverse par slug
# FREE | GET /mcp/shops/:slug
#
# Usage:
#   shop.sh <slug>
#   shop.sh specuverse
#   shop.sh specuverse fields=slug,name,logoUrl,rating,address,openingHours
#
# Args:
#   <slug>    Slug du shop (obligatoire, positionnel)
#
# Params (key=value):
#   fields    Projection comma-separated

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ -z "${1:-}" ]]; then
    echo '{"success":false,"error":"Usage: shop.sh <slug> [fields=...]"}'
    exit 1
fi

exec node --experimental-strip-types "$DIR/mcp-client.ts" shop "$@"
