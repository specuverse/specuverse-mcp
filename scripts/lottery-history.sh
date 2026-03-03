#!/bin/bash
# lottery-history.sh — Historique tirages quotidiens $SPECU (@specubot daily draw)
# FREE | GET /mcp/lottery/history
#
# Usage:
#   lottery-history.sh
#   lottery-history.sh limit=50
#   lottery-history.sh status=confirmed since=2026-02-01T00:00:00Z
#   lottery-history.sh fid=12345
#   lottery-history.sh fields=windowId,winnerUsername,txHash,createdAt
#
# Params (key=value):
#   limit     Max résultats (1-200, défaut 30)
#   offset    Offset pagination (défaut 0)
#   status    confirmed | pending | sent | skipped_no_voters | skipped_no_wallet | failed
#   fid       Filtre exact FID du gagnant
#   since     Tirages après cette date ISO
#   until     Tirages avant cette date ISO
#   fields    Projection comma-separated

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node --experimental-strip-types "$DIR/mcp-client.ts" lottery-history "$@"
