set -e
cd "$(dirname "$0")/.."
mkdir -p scratch
clang++ -std=c++17 -O3 -ffp-contract=off bake/light.cpp -o scratch/light
node bake/map.mjs
time scratch/light "${1:-5}" < scratch/scene.bin > scratch/atlas.ppm
cwebp -quiet -q 95 -m 4 scratch/atlas.ppm -o assets/atlas.webp
