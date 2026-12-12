#!/usr/bin/env bash
# Build exactly the four installer targets in .goreleaser.yaml, without tagging.
set -euo pipefail
sha=$(git rev-parse HEAD)
out=$(mktemp -d)
mkdir -p artifacts
for os in linux darwin; do
  for arch in amd64 arm64; do
    CGO_ENABLED=0 GOOS=$os GOARCH=$arch go build -trimpath -mod=readonly \
      -ldflags="-s -w -X main.version=1.0.0 -X main.commit=$sha" -o "$out/verd" ./cmd/verd
    tar -czf "artifacts/verd_1.0.0_${os}_${arch}.tar.gz" LICENSE README.md -C "$out" verd
  done
done
node --test extension/test.cjs
python3 extension/pack.py
for browser in chrome firefox; do
  unzip -t "dist/verd-$browser.zip"
  cp "dist/verd-$browser.zip" artifacts/
done
(cd artifacts && sha256sum verd_1.0.0_*.tar.gz verd-*.zip > cli.sha256)
