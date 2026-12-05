#!/bin/sh
set -eu

release=b12760
hash=aabd4debf0c8f08881923f2c25fc0fdeed24435271c2b3e92c4af36704040dbc
model=deepseek-r1-distill-qwen-1.5b-q4_k_m.gguf

if [ "${1:-}" = '--check' ]; then
  lscpu | awk -F: '/^(Architecture|Model name|CPU\(s\)):/{print}'
  awk '/^flags/ { print ($0 ~ /[[:space:]]avx[[:space:]]/) ? "AVX disponível" : "AVX ausente"; exit }' /proc/cpuinfo
  free -m
  df -h .
  if command -v sensors >/dev/null 2>&1; then sensors; fi
  if command -v docker >/dev/null 2>&1; then docker ps --format '{{.Names}} {{.Status}}' || true; fi
  exit 0
fi

if [ "${1:-}" != '--prepare' ] || [ -z "${2:-}" ] || [ "$#" -ne 2 ]; then
  printf '%s\n' 'Uso: sh prepare-zorin.sh --check ou --prepare /caminho/exclusivo/forja-model' >&2
  exit 2
fi
if [ -e "$2" ]; then
  printf '%s\n' 'Use um diretório exclusivo e inexistente.' >&2
  exit 1
fi
for tool in git cmake curl sha256sum nice; do command -v "$tool" >/dev/null; done
sh "$(dirname "$0")/check-model-memory.sh"
mkdir -p -- "$2"
cd -- "$2"
target=$(pwd -P)

nice -n 15 git clone --depth 1 --branch "$release" https://github.com/ggml-org/llama.cpp.git source
cmake -S source -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_PREFIX="$target" \
  -DGGML_NATIVE=OFF -DGGML_AVX=OFF -DGGML_AVX2=OFF -DGGML_AVX512=OFF \
  -DGGML_AVX_VNNI=OFF -DGGML_FMA=OFF -DGGML_F16C=OFF -DGGML_LLAMAFILE=OFF \
  -DGGML_CPU_ALL_VARIANTS=OFF -DGGML_BACKEND_DL=OFF -DBUILD_SHARED_LIBS=OFF \
  -DLLAMA_BUILD_SERVER=ON -DLLAMA_BUILD_TESTS=OFF -DLLAMA_BUILD_EXAMPLES=OFF -DLLAMA_BUILD_TOOLS=ON
nice -n 15 cmake --build build --target llama-server --parallel 1
mkdir bin
cp -- build/bin/llama-server bin/llama-server

curl --fail --location --retry 2 --limit-rate 8M --output "$model.part" "https://registry.ollama.ai/v2/library/deepseek-r1/blobs/sha256:$hash"
printf '%s  %s\n' "$hash" "$model.part" | sha256sum -c -
mv -- "$model.part" "$model"
printf '%s\n' 'Build portátil preparado. Não foi iniciado nenhum serviço.'
