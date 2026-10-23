#!/usr/bin/env bash
# Book IV local preview. No dependency installation, tests, production build or deploy.
# The FluxGeo M4/M5 hold also covers servers; only --status is allowed until cleared.
set -Eeuo pipefail

fail() { printf 'Book IV launcher: %s\n' "$*" >&2; exit 1; }
BOOK="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
GIT_COMMON="$(git -C "$BOOK" rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" || fail 'Git worktree not found.'
MAIN="$(dirname -- "$GIT_COMMON")"
SHARED="$MAIN/Interactive-Mathematical-Foundations-Book/node_modules"
LOCAL="$BOOK/node_modules"
PORT="${BOOK_IV_PORT:-4357}"
URL="http://127.0.0.1:${PORT}/"

help() {
  cat <<'HELP'
Book IV launcher — local preview (NOT a validation campaign).

  bash ./launch-book-iv.sh --status
    Safe read-only status while the FluxGeo M4/M5 resource hold is active.

  FLUXGEO_M4_M5_DONE=yes bash ./launch-book-iv.sh --preview
    Start Astro ONLY after BOTH FluxGeo milestones finish and you approve preview.
    Opens the local page in your browser when a graphical session is available.

  FLUXGEO_M4_M5_DONE=yes bash ./launch-book-iv.sh --preview --no-browser
    Start the server without automatically opening a browser.

  BOOK_IV_PORT=4358  (optional local port override; default 4357)
  Ctrl+C stops the server. Does not install, test, build or deploy.
HELP
}

mode="${1:---status}"
case "$mode" in
  --help|-h) help; exit 0 ;;
  --status)
    printf 'Book IV directory: %s\nCanonical monorepo: %s\nPreview URL: %s\n' "$BOOK" "$MAIN" "$URL"
    if [[ -d "$LOCAL" ]]; then
      echo 'Local packages: present (not verified)'
    else
      echo 'Local packages: absent'
    fi
    if [[ -d "$SHARED" ]]; then
      echo 'Reusable Book II packages: available (not linked yet)'
    else
      echo 'Reusable Book II packages: unavailable'
    fi
    echo 'Resource hold: no server starts until M4 and M5 are finished and preview is authorized.'
    exit 0
    ;;
  --preview)
    if [[ $# -gt 2 || ( $# -eq 2 && "${2:-}" != '--no-browser' ) ]]; then
      fail 'Use --preview [--no-browser].'
    fi
    ;;
  *) help; fail "Unrecognized option: $mode" ;;
esac

# An explicit --preview requests a dev server, but M4/M5 must also be completed.
if [[ "${FLUXGEO_M4_M5_DONE:-no}" != yes ]]; then
  echo 'NOT STARTED: FluxGeo M4/M5 resource hold is still active.' >&2
  echo 'After BOTH milestones are complete, run:' >&2
  echo '  FLUXGEO_M4_M5_DONE=yes bash ./launch-book-iv.sh --preview' >&2
  exit 2
fi

[[ "$PORT" =~ ^[0-9]+$ ]] || fail 'BOOK_IV_PORT must be numeric.'
(( PORT >= 1024 && PORT <= 65535 )) || fail 'BOOK_IV_PORT must be 1024..65535.'
command -v node >/dev/null 2>&1 || fail 'Node.js is missing.'
command -v npm >/dev/null 2>&1 || fail 'npm is missing.'
[[ -f "$BOOK/package.json" ]] || fail 'Book IV package.json is missing.'
[[ -d "$SHARED" && -x "$SHARED/.bin/astro" ]] || fail 'Compatible preinstalled Book II dependencies not found. Nothing will be installed.'

# Compare the exact manifest versions before borrowing preinstalled dependencies.
node --input-type=commonjs - "$BOOK/package.json" "$SHARED" <<'NODE_CHECK'
const fs = require('node:fs');
const path = require('node:path');
const [manifest, installed] = process.argv.slice(2);
const book = JSON.parse(fs.readFileSync(manifest, 'utf8'));
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 12)) {
  console.error('Book IV requires Node.js >= 22.12');
  process.exitCode = 2;
}
for (const [name, version] of Object.entries({ ...book.dependencies, ...book.devDependencies })) {
  const filename = path.join(installed, name, 'package.json');
  if (!fs.existsSync(filename)) {
    console.error(`Missing ${name} (expected ${version})`);
    process.exitCode = 2;
    continue;
  }
  const actual = JSON.parse(fs.readFileSync(filename, 'utf8')).version;
  if (actual !== version) {
    console.error(`Version mismatch for ${name}: expected ${version}, installed ${actual}`);
    process.exitCode = 2;
  }
}
NODE_CHECK

# Symlink individual packages, not the whole node_modules directory. This
# ensures Vite's local node_modules/.vite cache stays inside Book IV.
[[ ! -L "$LOCAL" ]] || fail 'Refusing to modify a symlinked node_modules directory.'
mkdir -p -- "$LOCAL"
for package in "$SHARED"/*; do
  [[ -e "$package" ]] || continue
  target="$LOCAL/${package##*/}"
  if [[ ! -e "$target" && ! -L "$target" ]]; then
    ln -s -- "$package" "$target"
  fi
done
if [[ ! -e "$LOCAL/.bin" && ! -L "$LOCAL/.bin" ]]; then
  ln -s -- "$SHARED/.bin" "$LOCAL/.bin"
fi

# Do not automatically open an unrelated service on an occupied local port.
if command -v ss >/dev/null 2>&1 && ss -H -ltn "sport = :${PORT}" | grep -q .; then
  fail "Port ${PORT} is already in use. Override BOOK_IV_PORT."
fi

cd -- "$BOOK"
export BOOK_BASE=/
export ASTRO_TELEMETRY_DISABLED=1
printf '\nBook IV local preview: %s\n' "$URL"
printf 'SOURCE COMPLETE — RUNTIME UNVALIDATED. Ctrl+C stops the server.\n\n'

if [[ "${2:-}" != '--no-browser' && -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ]] &&
   command -v curl >/dev/null 2>&1 && command -v xdg-open >/dev/null 2>&1; then
  (
    for ((attempt=0; attempt<45; attempt++)); do
      if curl -fsS --max-time 2 --output /dev/null "$URL"; then
        xdg-open "$URL" >/dev/null 2>&1 || true
        exit 0
      fi
      sleep 1
    done
  ) &
  opener_pid=$!
  trap 'kill "$opener_pid" 2>/dev/null || true' EXIT
fi

npm run dev -- --host 127.0.0.1 --port "$PORT"
