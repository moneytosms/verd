#!/bin/sh
# Linux-only, disposable production WebView probe. Never modifies packaged code.
set -eu
cd "$(dirname "$0")/.."
cli="$PWD/dist/verd-linux/verd"
[ -x "$cli" ] || { echo 'Run ./desktop/build.sh first' >&2; exit 1; }
probe=$(mktemp -d "$PWD/.verd-webview-XXXXXXXX")
trap 'rm -rf "$probe"' EXIT
cp -R desktop/. "$probe/"
cd "$probe"
cat >> frontend/app.js <<'JS'

;(async () => {
  // This file is loaded by the same native WebKit and CSP as the real app.
  // A marker is only created after the actual reader displays all three cases.
  const wait = () => new Promise(resolve => setTimeout(resolve, 100));
  try {
    const health = await request('doctor');
    if (!health.languages.includes('python')) throw Error('doctor failed');
    document.getElementById('start').click();
    for (let i=0; i<150 && document.querySelectorAll('#content .samples .case').length !== 3; i++) await wait();
    if (document.querySelectorAll('#content .samples .case').length !== 3) throw Error('lesson unavailable');
    await request('edit', ['0First','--lang','python']);
  } finally { window.runtime.Quit(); }
})();
JS
CGO_ENABLED=1 go build -mod=readonly -trimpath -tags desktop,production,webkit2_41 -o "$probe/probe" .
export HOME="$probe/home" XDG_CONFIG_HOME="$probe/config" XDG_CACHE_HOME="$probe/cache" XDG_DATA_HOME="$probe/data"
mkdir -p "$HOME"
"$cli" config set workspace "$probe/solutions"
export VERD_CLI="$cli" LIBGL_ALWAYS_SOFTWARE=1
timeout 60s xvfb-run -a dbus-run-session -- "$probe/probe"
test -s "$probe/solutions/0/First/main.py"
echo 'WebKit loaded the local app, rendered the offline lesson and prepared a solution.'
