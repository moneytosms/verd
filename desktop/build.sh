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
CGO_ENABLED=0 go build -mod=readonly -trimpath -ldflags="-s -w" -o "$out/verd" ./cmd/verd
if command -v sha256sum >/dev/null; then
  sum=$(sha256sum < "$out/verd")
else
  sum=$(shasum -a 256 < "$out/verd")
fi
cd desktop
CGO_ENABLED=1 go build -mod=readonly -trimpath -tags "$tags" \
  -ldflags="-s -w -X main.cliSHA256=${sum%% *}" -o "$out/verd-desktop" .
printf 'Built %s\n' "$out/verd-desktop"
