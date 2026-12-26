"""Check the frozen comparison inputs, run offline and tabulate every case."""
import hashlib
import json
import platform
import subprocess
import sys
from pathlib import Path

import numpy
import scipy


def capture(*args):
    return subprocess.check_output(args, text=True).strip()


def main():
    for line in Path("docs/research/replication.sha256").read_text().splitlines():
        expected, name = line.split("  ", 1)
        if hashlib.sha256(Path(name).read_bytes()).hexdigest() != expected:
            raise SystemExit(f"Input mismatch in {name}")
    output = Path("results")
    output.mkdir(exist_ok=True)
    metadata = dict(
        commit=capture("git", "rev-parse", "HEAD"),
        dirty=bool(capture("git", "status", "--porcelain")),
        system=platform.system(), machine=platform.machine(),
        python=platform.python_version(), node=capture("node", "--version"),
        numpy=numpy.__version__, scipy=scipy.__version__,
    )
    run = subprocess.run([sys.executable, "scripts/research/reference.py"], capture_output=True, text=True)
    report = {"environment": metadata, "exitCode": run.returncode,
              "rows": json.loads(run.stdout) if run.stdout else []}
    target = output / "replication.json"
    target.write_text(json.dumps(report, indent=2, allow_nan=False) + "\n")
    print("| Case | h (ms) | DOP853 peak (ms) | RK4 peak (ms) | Max absolute error | Pass |")
    print("| --- | ---: | ---: | ---: | ---: | --- |")
    for row in report["rows"]:
        a, b = row["peakMs"]
        print(f'| {row["name"]} | {row["stepMs"]} | {a:g} | {b:g} | {max(row["maxErrors"]):.5g} | {row["passed"]} |')
    if run.returncode:
        sys.stderr.write(run.stderr)
        raise SystemExit(run.returncode)


if __name__ == "__main__":
    main()
