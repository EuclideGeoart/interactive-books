#!/usr/bin/env bash
# Book IV local production build and preview. Never installs dependencies or deploys.
# FluxGeo M4/M5 resource hold: --help and --status only until BOTH are complete.
set -Eeuo pipefail

fail() { printf 'Book IV launcher: %s\n' "$*" >&2; exit 1; }
BOOK="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
GIT_COMMON="$(git -C "$BOOK" rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" || fail 'Git worktree not found.'
MAIN="$(dirname -- "$GIT_COMMON")"
# The D-volume Book II node_modules contains links to a partial dependency set.
# In particular it lacks @rollup/rollup-linux-x64-gnu and @esbuild/linux-x64.
# Prefer the already-installed complete Linux tree (read-only from Book IV).
LEGACY_SHARED="$MAIN/Interactive-Mathematical-Foundations-Book/node_modules"
COMPLETE_SHARED="/work/interactive-books/Interactive-Mathematical-Foundations-Book/node_modules"
if [[ -f "$COMPLETE_SHARED/@rollup/rollup-linux-x64-gnu/rollup.linux-x64-gnu.node" &&
      -x "$COMPLETE_SHARED/@esbuild/linux-x64/bin/esbuild" ]]; then
  SHARED="$COMPLETE_SHARED"
else
  SHARED="$LEGACY_SHARED"
fi
LOCAL="$BOOK/node_modules"
DIST="$BOOK/dist"
GATE="/tmp/interactive-books-heavy-gate.lock"
PORT="${BOOK_IV_PORT:-4357}"
URL="http://127.0.0.1:${PORT}/"

help() {
  cat <<'HELP'
Book IV launcher — build first, then preview the actual static production edition.

  ./launch-book-iv.sh --status
     Read-only status; safe during the FluxGeo M4/M5 resource hold.
  ./launch-book-iv.sh --build
     Produce dist/ (no preview).
  ./launch-book-iv.sh --preview
     Serve EXISTING dist/ at localhost (does not rebuild).
  ./launch-book-iv.sh --build-preview
     Build fresh dist/, then serve it and open the browser.
  ./launch-book-iv.sh --build-preview --no-browser
     Build and serve, but don't open the browser.

For --build, --preview and --build-preview you must first confirm that BOTH
FluxGeo M4 and M5 are finished and authorize Book IV machine use. Then prefix:
    FLUXGEO_M4_M5_DONE=yes ./launch-book-iv.sh --build-preview

Optional: BOOK_IV_PORT=4358 (default 4357). Press Ctrl+C to stop preview.
Reuses exact-version Book II dependencies; no npm install, tests or deployment.
Local preview is NOT mathematical, accessibility or release acceptance.
HELP
}

mode="${1:---status}"
case "$mode" in
  --help|-h) help; exit 0 ;;
  --status)
    printf 'Book IV directory: %s\nCanonical monorepo: %s\nPreview URL: %s\n' "$BOOK" "$MAIN" "$URL"
    if [[ -f "$DIST/index.html" ]]; then
      echo 'Production build: dist/index.html exists (not validated)'
    else
      echo 'Production build: not present'
    fi
    if [[ -d "$LOCAL" ]]; then
      echo 'Local dependencies: present (not validated)'
    else
      echo 'Local dependencies: absent'
    fi
    if [[ -d "$SHARED" ]]; then
      printf 'Reusable package source: %s\n' "$SHARED"
      if [[ -f "$SHARED/@rollup/rollup-linux-x64-gnu/rollup.linux-x64-gnu.node" &&
            -x "$SHARED/@esbuild/linux-x64/bin/esbuild" ]]; then
        echo 'Native Rollup/esbuild binaries: present (not executed)'
      else
        echo 'Native Rollup/esbuild binaries: missing'
      fi
    else
      echo 'Reusable Book II dependencies: unavailable'
    fi
    echo 'FluxGeo hold: build/preview gated until M4 and M5 finish and user authorizes.'
    exit 0
    ;;
  --build)
    [[ $# -eq 1 ]] || fail '--build takes no additional argument.'
    ;;
  --preview|--build-preview)
    if [[ $# -gt 2 || ( $# -eq 2 && "${2:-}" != '--no-browser' ) ]]; then
      fail "Use $mode [--no-browser]."
    fi
    ;;
  *) help; fail "Unknown argument: $mode" ;;
esac

# No build/server/browser is started merely because the launcher exists.
if [[ "${FLUXGEO_M4_M5_DONE:-no}" != yes ]]; then
  echo 'NOT STARTED: FluxGeo M4/M5 resource hold is still active.' >&2
  echo 'After BOTH milestones finish and you approve preview:' >&2
  echo '  FLUXGEO_M4_M5_DONE=yes ./launch-book-iv.sh --build-preview' >&2
  exit 2
fi

[[ "$PORT" =~ ^[0-9]+$ ]] || fail 'BOOK_IV_PORT must be numeric.'
(( PORT >= 1024 && PORT <= 65535 )) || fail 'BOOK_IV_PORT must be 1024..65535.'
command -v node >/dev/null 2>&1 || fail 'Node.js is missing.'
command -v npm >/dev/null 2>&1 || fail 'npm is missing.'
[[ -f "$BOOK/package.json" ]] || fail 'Book IV package.json is missing.'
[[ -d "$SHARED" && -x "$SHARED/.bin/astro" ]] || fail 'Preinstalled Astro packages are missing. No installation is permitted.'
[[ -f "$SHARED/@rollup/rollup-linux-x64-gnu/rollup.linux-x64-gnu.node" &&
   -x "$SHARED/@esbuild/linux-x64/bin/esbuild" ]] ||
  fail 'The reused package tree lacks native Rollup/esbuild bindings. No reinstall or modification of Book II will be attempted.'

# Verify exact package versions before borrowing any preinstalled dependency.
node --input-type=commonjs - "$BOOK/package.json" "$SHARED" <<'NODE_CHECK'
const fs = require('node:fs');
const path = require('node:path');
const [manifest, installed] = process.argv.slice(2);
const book = JSON.parse(fs.readFileSync(manifest, 'utf8'));
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 12)) {
  console.error('Book IV requires Node.js >=22.12.0');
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

# Link individual preinstalled packages into Book IV only, never the whole root.
# The earlier launcher created symlinks to the partial D-volume Book II tree.
# Preflight each existing entry before safely retargeting those known links.
# Refuse unexpected real directories, user-installed modules or foreign links.
[[ ! -L "$LOCAL" ]] || fail 'Refusing to modify a symlinked node_modules directory.'
mkdir -p -- "$LOCAL"
for target in "$LOCAL"/* "$LOCAL"/.[!.]* "$LOCAL"/..?*; do
  [[ -e "$target" || -L "$target" ]] || continue
  [[ -L "$target" ]] || fail "Refusing to replace local non-symlink dependency: ${target##*/}"
  name="${target##*/}"
  previous="$(readlink -- "$target")"
  if [[ "$previous" != "$LEGACY_SHARED/$name" &&
        "$previous" != "$COMPLETE_SHARED/$name" ]]; then
    fail "Refusing to replace unknown dependency link: $name"
  fi
  [[ -e "$SHARED/$name" ]] || fail "Dependency is unavailable in complete tree: $name"
done

for package in "$SHARED"/* "$SHARED"/.bin; do
  [[ -e "$package" ]] || continue
  target="$LOCAL/${package##*/}"
  if [[ -L "$target" ]]; then
    if [[ "$(readlink -- "$target")" != "$package" ]]; then
      ln -sfnT -- "$package" "$target"
    fi
  elif [[ ! -e "$target" ]]; then
    ln -s -- "$package" "$target"
  else
    fail "Unexpected local dependency directory: ${target##*/}"
  fi
done

# Refuse an occupied port BEFORE spending machine resources on build.
if [[ "$mode" != '--build' ]] && command -v ss >/dev/null 2>&1; then
  if ss -H -ltn "sport = :${PORT}" | grep -q .; then
    fail "Local port ${PORT} is busy. Override BOOK_IV_PORT."
  fi
fi

cd -- "$BOOK"
export BOOK_BASE=/
export ASTRO_TELEMETRY_DISABLED=1

if [[ "$mode" == '--build' || "$mode" == '--build-preview' ]]; then
  command -v flock >/dev/null 2>&1 || fail 'flock is required to serialize expensive interactive-books builds.'
  echo 'Building Book IV production edition into dist/ ...'
  if flock -n -E 75 "$GATE" npm run build; then
    :
  else
    build_status=$?
    if (( build_status == 75 )); then
      fail 'Another interactive-books heavy job holds the lock; build was not started.'
    fi
    fail "Production build failed (exit $build_status). Preview was not started."
  fi
  [[ -f "$DIST/index.html" && -f "$DIST/sw.js" && -f "$DIST/offline-inventory.json" ]] ||
    fail 'Production build did not produce the expected files.'
  echo 'Production build completed.'
  if [[ "$mode" == '--build' ]]; then
    echo 'Use --preview to inspect dist/, or --build-preview to rebuild and inspect.'
    exit 0
  fi
fi

[[ -f "$DIST/index.html" && -f "$DIST/sw.js" && -f "$DIST/offline-inventory.json" ]] ||
  fail 'No complete dist/ found. Run --build first or choose --build-preview.'
printf '\nServing Book IV static production edition: %s\n' "$URL"
printf 'Not runtime-validated or published. Press Ctrl+C to stop.\n\n'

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

# 'astro preview' serves dist/; 'astro dev' is deliberately not used.
node node_modules/astro/astro.js preview --host 127.0.0.1 --port "$PORT"
