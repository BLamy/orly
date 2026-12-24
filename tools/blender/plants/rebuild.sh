#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
"${BLENDER_BIN:-/opt/homebrew/bin/blender}" -b -t 4 --python-exit-code 1 --python tools/blender/plants/build.py -- "$@"
node tools/blender/plants/compress.mjs "$@"
node --test tools/blender/plants/plants.test.mjs
