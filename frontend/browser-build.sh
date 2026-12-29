#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
test -f "$1"
test -f "$3"
test -f "$2/dist/ort.wasm.min.mjs"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
VITE_BROWSER_AI=0 npm run build
node preview.mjs "$tmp/SmartKitchen-offline.html"
VITE_BROWSER_AI=1 npm run build
cp "$tmp/SmartKitchen-offline.html" dist/
mkdir -p dist/ai
cp "$1" dist/ai/ingredient-v3.onnx
cp "$2"/dist/{ort.wasm.min.mjs,ort-wasm-simd-threaded.mjs,ort-wasm-simd-threaded.wasm} dist/ai/
cp "$3" dist/ai/ingredient-v5a.onnx
