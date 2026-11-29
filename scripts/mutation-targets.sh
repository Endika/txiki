#!/usr/bin/env bash
# Comma-separated logic files a PR must leave without surviving mutants: every changed
# source file plus every source a changed test imports directly. The entry point, the app
# shell, the generated world map, the views that build DOM and the translation tables are
# covered by behaviour tests instead; pure modules under src/views still count.
set -euo pipefail
base="$1"

resolve() {
  local p="$1"
  for c in "$p" "$p.ts" "$p/index.ts"; do [ -f "$c" ] && { echo "$c"; return; }; done
}

# A deleted test counts too, through the imports it had on the base branch.
git diff --name-only --diff-filter=AMRD "$base"...HEAD -- src tests supabase/functions |
  while read -r f; do
    case "$f" in
      tests/*.test.ts)
        { [ -f "$f" ] && cat "$f" || git show "$base:$f"; } |
          grep -oE "from '[^']+'" | sed -E "s/from '(.*)'/\1/" |
          while read -r spec; do
            case "$spec" in
              @/*) resolve "src/${spec#@/}" ;;
              .*) resolve "$(realpath -m --relative-to=. "$(dirname "$f")/$spec")" ;;
            esac
          done
        ;;
      *) [ -f "$f" ] && echo "$f" ;;
    esac
  done |
  sed -E 's/\.ts\.ts$/.ts/' |
  grep -E '^(src|supabase/functions/_shared)/.*\.ts$' |
  grep -vE '\.d\.ts$|^src/(main|app|world-data)\.ts$|^src/i18n/[a-z]{2}\.ts$' |
  sort -u |
  while read -r f; do
    case "$f" in src/views/*) grep -qE "document\.|\bh\(" "$f" && continue ;; esac
    echo "$f"
  done |
  paste -sd, -
