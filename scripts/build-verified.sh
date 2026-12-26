#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ "${SITES_ENV_READY:-}" != "1" ]]; then
  exec "${script_dir}/sites-env.sh" -- "$0" "$@"
fi

command -v timeout >/dev/null || {
  echo "build-verified.sh requires GNU timeout." >&2
  exit 69
}

vinext="${SITES_PROJECT_ROOT}/node_modules/.bin/vinext"
if [[ ! -x "${vinext}" ]]; then
  echo "vinext is unavailable. Run npm run install:ci and wait for it to finish before building." >&2
  exit 69
fi

node "${SITES_PROJECT_ROOT}/scripts/validate-content.mjs"
node "${SITES_PROJECT_ROOT}/scripts/generate-editorial-directory.mjs" --check
node "${SITES_PROJECT_ROOT}/scripts/generate-guide-cms-seeds.mjs" --check

# Vite transpiles TSX without checking missing JSX component names. Fail before
# packaging if a final source edit would crash a screen at runtime.
echo "Checking TypeScript before build..."
timeout \
  --signal=TERM \
  --kill-after="${SITES_BUILD_KILL_AFTER:-10s}" \
  "${SITES_BUILD_TIMEOUT:-3m}" \
  "${SITES_PROJECT_ROOT}/node_modules/.bin/tsc" --noEmit

# Vinext's multiple build environments may retain old hashed CSS and public
# assets. Only package output produced from this source state.
echo "Preparing clean deployment output..."
rm -rf -- "${SITES_PROJECT_ROOT}/dist"

echo "Running bounded vinext build..."
timeout \
  --signal=TERM \
  --kill-after="${SITES_BUILD_KILL_AFTER:-10s}" \
  "${SITES_BUILD_TIMEOUT:-3m}" \
  "${vinext}" build

# Trang đọc nhẹ của từng món trong Khám phá, sitemap.xml và robots.txt.
node "${SITES_PROJECT_ROOT}/scripts/build-explore-pages.mjs"

"${script_dir}/validate-artifact.sh"
