#!/usr/bin/env bash
# No credentials or public downloads. Exercise the actual installer against this build.
set -euo pipefail
export ASSETS="$PWD/artifacts"
cd "$ASSETS"
sha256sum --check cli.sha256
sha256sum --check linux.sha256
sha256sum --check darwin.sha256
expected=(verd_1.0.0_{linux,darwin}_{amd64,arm64}.tar.gz verd-desktop-preview_1.0.0_{linux_amd64,darwin_arm64}.tar.gz verd-{chrome,firefox}.zip)
diff -u <(printf '%s\n' "${expected[@]}" | sort) <(printf '%s\n' *.tar.gz *.zip | sort)
sha256sum "${expected[@]}" > checksums.txt
for a in *.tar.gz; do tar -tzf "$a" >/dev/null; done
cd ..
tmp=$(mktemp -d)
cat > "$tmp/curl" <<'CURL'
#!/bin/sh
set -eu
[ "$1" = -fsSL ] && [ "$2" = -o ] || exit 2
case "$4" in
  https://github.com/moneytosms/verd/releases/download/v1.0.0/*) cp "$ASSETS/${4##*/}" "$3";;
  *) exit 2;;
esac
CURL
chmod +x "$tmp/curl"
PATH="$tmp:$PATH" VERD_INSTALL_DIR="$tmp/bin" VERD_VERSION=v1.0.0 sh install.sh
test "$("$tmp/bin/verd" --version)" = "verd 1.0.0 ($(git rev-parse HEAD))"
