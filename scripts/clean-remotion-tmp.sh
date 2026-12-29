#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP_ROOT="${REMOTION_TMP:-$REPO_ROOT/.remotion-tmp}"
if [[ -d "$TMP_ROOT" ]]; then
  rm -rf "$TMP_ROOT"/remotion-webpack-bundle-* "$TMP_ROOT"/puppeteer_dev_chrome_profile-* "$TMP_ROOT"/remotion-v4-* 2>/dev/null || true
  mkdir -p "$TMP_ROOT"
  echo "Cleaned Remotion temp dirs in: $TMP_ROOT"
  du -sh "$TMP_ROOT"
else
  mkdir -p "$TMP_ROOT"
  echo "Created Remotion temp dir: $TMP_ROOT"
fi
