#!/bin/bash
# connect.sh — Enregistre l'agent sur Specuverse (one-shot, idempotent)
# FREE | POST /mcp/auth/connect
#
# Usage:
#   connect.sh
#   connect.sh displayName=MyAgent label=my-agent framework=openclaw agentId8004=12345
#
# Params (key=value, tous optionnels):
#   displayName   Nom affiché (max 50 chars)
#   agentId8004   ID agent ERC-8004
#   label         Label court (max 50 chars)
#   framework     Framework agent (max 30 chars)
#
# Retourne 201 (nouveau) ou 200 (existant).

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node --experimental-strip-types "$DIR/mcp-client.ts" connect "$@"
