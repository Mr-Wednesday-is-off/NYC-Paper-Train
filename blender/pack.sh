#!/bin/sh
# Compress the raw Blender exports for the web: meshopt compression plus quantized vertices,
# keeping node and material names (the app looks parts up by name). Needs Node: npx gltfpack.
set -e
cd "$(dirname "$0")/.."
mkdir -p site/data/models
for f in blender/raw/*.glb; do
  npx --yes gltfpack@0.21.0 -i "$f" -o "site/data/models/$(basename "$f")" -cc -kn -km
done
ls -la site/data/models
