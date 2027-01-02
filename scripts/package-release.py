"""Build and validate the public desktop and standalone pet ZIPs after npm run build."""
import argparse
import json
from pathlib import Path
from shutil import copyfile
from subprocess import check_output
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
NAME = "busy-clawd-for-codex"
PLUGIN = f"plugins/{NAME}"
APP = f"{PLUGIN}/runtime/Busy Clawd for Codex.app/Contents/MacOS/BusyClawdForCodex"
CMD = "Busy Clawd for Codex.cmd"
MARKET = ".agents/plugins/marketplace.json"
PREVIEWS = ("crew-layout.png", "crew-replay.gif", "helper-actions.gif", "plan-and-tools.gif",
            "visit-dispatch.gif", "visit-nap.gif", "visit-peek.gif", "visit-nuzzle.gif", "visit-rescue.gif", "visit-depart.gif")


def check(condition, message):
    if not condition:
        raise ValueError(message)


def desktop_zip(output, package):
    version = package["version"]
    prefix = f"{NAME}-{version}-desktop/"
    # Use the Git index as an allowlist. Never include local Electron installs.
    tracked = check_output(["git", "ls-files", "-z", "--", PLUGIN], cwd=ROOT)
    names = tracked.decode().rstrip("\0").split("\0")
    files = {n: ROOT / n for n in names + [MARKET, "LICENSE", "vendor/busy-clawd/LICENSE"]}
    files["README.md"] = ROOT / "scripts/desktop-install.md"
    files["clawd-workbench.html"] = ROOT / "dist/clawd-workbench.html"
    for name in PREVIEWS:
        files[f"previews/{name}"] = ROOT / "docs/actions" / name
    metadata = {k: package[k] for k in ("name", "version", "license", "engines")}
    metadata["private"] = True
    metadata["scripts"] = {"setup:windows": package["scripts"]["setup:windows"]}

    with ZipFile(output, "w") as archive:
        def add(name, data):
            item = ZipInfo(prefix + name)
            item.create_system = 3
            item.external_attr = (0o100755 if name == APP else 0o100644) << 16
            archive.writestr(item, data, compress_type=ZIP_DEFLATED)

        for name, path in sorted(files.items()):
            check(not path.is_symlink() and "node_modules" not in path.parts, name)
            add(name, path.read_bytes())
        add(CMD, (ROOT / CMD).read_text().replace("\n", "\r\n").encode())
        add("package.json", (json.dumps(metadata, indent=2) + "\n").encode())

    with ZipFile(output) as archive:
        check(archive.testzip() is None, "Damaged desktop archive")
        check(archive.getinfo(prefix + APP).external_attr >> 16 & 0o111, "Missing executable bit")
        for name in (MARKET, CMD, "clawd-workbench.html", f"{PLUGIN}/ANTIGRAVITY-LICENSE.txt", f"{PLUGIN}/hooks/start.sh",
                     f"{PLUGIN}/hooks/hooks.json", f"{PLUGIN}/runtime/live.mjs",
                     f"{PLUGIN}/runtime/web.js", f"{PLUGIN}/runtime/windows/preload.cjs",
                     f"{PLUGIN}/runtime/windows/main.cjs", f"{PLUGIN}/runtime/windows/package-lock.json"):
            check(archive.getinfo(prefix + name).file_size, name)
        manifest = json.loads(archive.read(prefix + PLUGIN + "/.codex-plugin/plugin.json"))
        check(manifest["version"] == version, "Stale plugin version")
        check(b"\r\n" in archive.read(prefix + CMD), "Launcher needs CRLF")
        check(b"/* PLAYER */" not in archive.read(prefix + "clawd-workbench.html"), "Missing player")


def pet_zip(output):
    assets = ROOT / PLUGIN / "skills" / NAME / "assets"
    copyfile(ROOT / f"docs/pets/{NAME}.zip", output)
    with ZipFile(output) as archive:
        check(archive.comment == (ROOT / "LICENSE").read_bytes(), "Missing license in pet ZIP")
        check(sorted(archive.namelist()) == [f"{NAME}/pet.json", f"{NAME}/spritesheet.webp"], "Unexpected pet files")
        for name in archive.namelist():
            check(archive.read(name) == (assets / name).read_bytes(), f"Stale pet asset {name}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "dist")
    target = parser.parse_args().out
    target.mkdir(parents=True, exist_ok=True)
    desktop_zip(target / f"{NAME}-desktop.zip", json.loads((ROOT / "package.json").read_bytes()))
    pet_zip(target / f"{NAME}-pet.zip")
    print(f"Both release ZIPs verified in {target}")
