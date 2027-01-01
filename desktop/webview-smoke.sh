#!/bin/sh
# Linux-only, disposable production WebView probe. Never modifies packaged code.
set -eu
cd "$(dirname "$0")/.."
cli="$PWD/dist/verd-linux/verd"
[ -x "$cli" ] || { echo 'Run ./desktop/build.sh first' >&2; exit 1; }
probe=$(mktemp -d "$PWD/.verd-webview-XXXXXXXX")
# WebKit's helpers outlive the window for a moment and may still be writing here.
trap 'for _ in 1 2 3 4 5; do rm -rf "$probe" 2>/dev/null && break; sleep 1; done' EXIT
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
    const lesson = () => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Start in C++'));
    for (let i=0; i<50 && !lesson(); i++) await wait();
    lesson().click();
    for (let i=0; i<150 && document.querySelectorAll('#detail .samples .case').length !== 3; i++) await wait();
    if (document.querySelectorAll('#detail .samples .case').length !== 3) throw Error('lesson unavailable');
    const {formatted} = await import('./statement.js');
    const probe = formatted([{kind:'strong',children:[{kind:'text',text:'math'}]},
      {kind:'text',text:'$$$\\frac{1}{2}$$$'}]);
    document.getElementById('detail').append(probe);
    for (let i=0; i<50 && !probe.querySelector('math mfrac'); i++) await wait();
    if (!probe.querySelector('strong') || !probe.querySelector('math mfrac')) throw Error('MathML unavailable');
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
echo 'WebKit loaded the local app, rendered the offline lesson and MathML, and prepared a solution.'
