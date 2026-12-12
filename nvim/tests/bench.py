"""Run from repo root with Neovim on PATH. No project config, plugins or network."""
import math
import statistics
import subprocess

runs = []
for _ in range(40):
    stdout = subprocess.check_output(
        ["nvim", "-u", "NONE", "-i", "NONE", "--headless", "-l", "nvim/tests/bench.lua"],
        text=True,
    )
    runs.append(list(map(float, stdout.split())))

print(subprocess.check_output(["nvim", "--version"], text=True).splitlines()[0])
print("40 fresh processes; microseconds inside Neovim, excluding process startup")
for label, times in zip(("register", "require", "format 50 tests"), zip(*runs)):
    p95 = sorted(times)[math.ceil(0.95 * len(times)) - 1]
    print(f"{label:16} median {statistics.median(times):7.2f} us    p95 {p95:7.2f} us")
