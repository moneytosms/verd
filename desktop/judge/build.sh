#!/bin/sh
# Same system WebKit SDK as the Wails shell; no bindings or shared webview.
set -eu
out=${1:?pass an absolute output directory}
cd "$(dirname "$0")"
cc=${CC:-cc}
tmp=$(mktemp -d)
trap 'rm -f "$tmp/policy"; rmdir "$tmp"' EXIT
"$cc" -std=c11 -Wall -Wextra -Werror -DPOLICY_TEST judge.c policy_test.c -o "$tmp/policy"
"$tmp/policy"
case "$(uname -s)" in
  Linux)
    # shellcheck disable=SC2046
    "$cc" -std=c11 -O2 -Wall -Wextra -Wno-unused-parameter judge.c linux.c -o "$out/verd-judge" \
      $(pkg-config --cflags --libs gtk+-3.0 webkit2gtk-4.1)
    ;;
  Darwin)
    "$cc" -O2 -Wall -fobjc-arc judge.c macos.m -framework Cocoa -framework WebKit -o "$out/verd-judge"
    ;;
  *) exit 1 ;;
esac
"$out/verd-judge" --check
# Reject non-submit input before any display or network work, in the packaged executable too.
code=0
"$out/verd-judge" file:///dev/null 2>/dev/null || code=$?
[ "$code" -eq 2 ]
