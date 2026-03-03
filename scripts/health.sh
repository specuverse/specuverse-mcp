#!/bin/bash
# health.sh — Status serveur MCP Specuverse
# FREE | GET /mcp/health
#
# Usage:
#   health.sh

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node --experimental-strip-types "$DIR/mcp-client.ts" health "$@"
