#!/bin/sh
# Linux only. Never use a real profile or open a browser.
set -eu
cd "$(dirname "$0")"
probe=$(mktemp -d)
trap 'rm -rf "$probe"' EXIT
# shellcheck disable=SC2046
cc -std=c11 -Wall -Wextra -Wno-unused-parameter -DPOLICY_TEST judge.c layout_test.c \
  -o "$probe/layout" $(pkg-config --cflags --libs gtk+-3.0 webkit2gtk-4.1)
export HOME="$probe/home" XDG_DATA_HOME="$probe/data" XDG_CONFIG_HOME="$probe/config" XDG_CACHE_HOME="$probe/cache"
export LIBGL_ALWAYS_SOFTWARE=1 GDK_BACKEND=x11
mkdir -p "$HOME"
for page in https://codeforces.com/contest/42/submit/B https://cses.fi/problemset/submit/1000/; do
  timeout 30s xvfb-run -a dbus-run-session -- "$probe/layout" "$page"
  timeout 30s xvfb-run -a dbus-run-session -- "$probe/layout" "$page" --remember
done
