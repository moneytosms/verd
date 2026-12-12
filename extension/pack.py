"""Build local, unsigned ZIPs from a fixed allowlist, without npm or store credentials."""

import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "dist"
ASSETS = (
    "background.js",
    "content.js",
    "icon.png",
    "popup.css",
    "popup.html",
    "popup.js",
    "reader.css",
    "shared.js",
)


def pack(browser):
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    if browser == "chrome":
        del manifest["background"]["scripts"]
        del manifest["browser_specific_settings"]
    else:
        del manifest["background"]["service_worker"]

    path = OUT / f"verd-{browser}.zip"
    with ZipFile(path, "w") as archive:
        assets = {"manifest.json": json.dumps(manifest, indent=2).encode("utf-8")}
        assets.update({name: (ROOT / name).read_bytes() for name in ASSETS})
        for name, data in assets.items():
            archive.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)
    with ZipFile(path) as archive:
        if archive.testzip() is not None:
            raise ValueError(f"Corrupt archive: {path}")
    print(f"{path.name}: {path.stat().st_size:,} bytes, {len(assets)} files")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for target in ("chrome", "firefox"):
        pack(target)
