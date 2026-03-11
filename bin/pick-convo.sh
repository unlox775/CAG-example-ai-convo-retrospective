#!/usr/bin/env bash
# Interactive picker for conversation. Outputs CONVO_ID and SOURCE_PATH for extract.
# Usage: MODE=cursor ./bin/pick-convo.sh
# DEBUG=1 to print progress to stderr

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
export RETROS_DIR="${RETROS_DIR:-$ROOT/retros}"
export MODE="${MODE:-cursor}"
export UNRETROED_ONLY=1

dbg() { [ -n "$DEBUG" ] && echo "[picker] $*" >&2 || true; }

dbg "starting, MODE=$MODE"
cd "$ROOT"

# Get list as tab-separated: id \t date \t path
dbg "calling list-convos.js"
if [ -n "$DEBUG" ]; then
  LIST="$("$SCRIPT_DIR/list-convos.js")"
else
  LIST="$("$SCRIPT_DIR/list-convos.js" 2>/dev/null)"
fi
dbg "list-convos returned $(echo "$LIST" | wc -l) lines"

if [ -z "$LIST" ]; then
  if [ "$MODE" = "cursor-online" ]; then
    echo "No cursor-online (background/cloud agent) conversations with transcripts found. Use MODE=cursor to list all Cursor conversations." >&2
  else
    echo "No unretroed conversations found for MODE=$MODE" >&2
  fi
  exit 1
fi

# Build lines for picker: "id | date | title" (parseable: id = first part before " | ")
LINES=""
while IFS=$'\t' read -r id date path title; do
  [ -n "$id" ] || continue
  display_title="${title:-${path##*/}}"
  LINES="$LINES${LINES:+$'\n'}$id | $date | $display_title"
done <<< "$LIST"

# Try gum choose (charmbracelet) first for arrow-key selection
if command -v gum >/dev/null 2>&1 && [ -e /dev/tty ]; then
  dbg "using gum choose (TTY available)"
  SELECTED=$(echo "$LINES" | gum choose --height=20 --cursor="> " </dev/tty 2>/dev/tty || true)
elif [ -e /dev/tty ]; then
  # Fallback: numbered list, user types number via /dev/tty
  dbg "using fallback (numbered list), waiting for input"
  echo "" >&2
  echo "Select conversation (1-$(echo "$LINES" | wc -l | tr -d ' ')):" >&2
  echo "$LINES" | nl -w2 -s'. ' >&2
  echo -n "> " >&2
  read -r NUM </dev/tty
  SELECTED=$(echo "$LINES" | sed -n "${NUM}p")
else
  echo "No TTY available for interactive selection" >&2
  exit 1
fi

if [ -z "$SELECTED" ]; then
  echo "No selection" >&2
  exit 1
fi

# Extract id (first part before " | ")
CONVO_ID="${SELECTED%% | *}"

# Find path from list
SOURCE_PATH=$(echo "$LIST" | awk -v id="$CONVO_ID" -F'\t' '$1==id {print $3; exit}')

echo "CONVO_ID=$CONVO_ID"
echo "SOURCE_PATH=$SOURCE_PATH"
