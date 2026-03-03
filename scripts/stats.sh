#!/bin/bash
# stats.sh — Statistiques globales plateforme Specuverse
# FREE | GET /mcp/stats
#
# Usage:
#   stats.sh

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node --experimental-strip-types "$DIR/mcp-client.ts" stats "$@"
