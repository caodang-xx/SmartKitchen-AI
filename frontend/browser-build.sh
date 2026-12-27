#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
test -f "$1"
VITE_BROWSER_AI=1 npm run build
mkdir -p dist/ai
cp "$1" dist/ai/ingredient-v3.onnx
cp "$2"/dist/{ort.wasm.min.mjs,ort-wasm-simd-threaded.mjs,ort-wasm-simd-threaded.wasm} dist/ai/
test -f "$3"
cp "$3" dist/ai/ingredient-v5a.onnx
