#!/bin/sh
# Native build: execute on the target OS/architecture with its own SDK.
set -eu
cd "$(dirname "$0")/.."
case "$(go env GOOS)" in
  darwin)
    bundle="$PWD/dist/Verd.app"
    out="$bundle/Contents/MacOS"
    tags=desktop,production
    mkdir -p "$out"
    cp desktop/Info.plist "$bundle/Contents/"
    ;;
  linux)
    out="$PWD/dist/verd-linux"
    tags=desktop,production,webkit2_41
    pkg-config --exists gtk+-3.0 webkit2gtk-4.1 || {
      echo 'Install GTK 3 and WebKitGTK 4.1 development packages (see desktop/README.md).' >&2
      exit 1
    }
    mkdir -p "$out"
    ;;
  *) echo 'Build Verd Desktop on Linux or macOS.' >&2; exit 1 ;;
esac
sh desktop/judge/build.sh "$out"
checksum() {
  if command -v sha256sum >/dev/null; then
    sum=$(sha256sum < "$1")
  else
    sum=$(shasum -a 256 < "$1")
  fi
  printf '%s' "${sum%% *}"
}
judge_hash=$(checksum "$out/verd-judge")
cli_flags="-s -w -X main.judgeSHA256=$judge_hash"
if [ -n "${VERD_BUILD_VERSION:-}" ]; then
  case "$VERD_BUILD_VERSION" in *[!0-9.]*) echo 'Expected a numeric release version' >&2; exit 1 ;; esac
  cli_flags="$cli_flags -X main.version=$VERD_BUILD_VERSION -X main.commit=$(git rev-parse HEAD)"
fi
CGO_ENABLED=0 go build -mod=readonly -trimpath -ldflags="$cli_flags" -o "$out/verd" ./cmd/verd
cli_hash=$(checksum "$out/verd")
cd desktop
CGO_ENABLED=1 go build -mod=readonly -trimpath -tags "$tags" \
  -ldflags="-s -w -X main.cliSHA256=$cli_hash -X main.judgeSHA256=$judge_hash" -o "$out/verd-desktop" .
printf 'Built %s\n' "$out/verd-desktop"
