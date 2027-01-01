"""Verify the licensed row without importing the full table into the viewer."""
import csv
import hashlib
import io
import json
from urllib.request import urlopen

base = "https://cdn.humanatlas.io/digital-objects/asct-b/kidney/v1.3/"
with urlopen(base + "metadata.json", timeout=30) as response:
    metadata = json.load(response)
url = base + "assets/asct-b-vh-kidney.csv"
if (metadata["license"] != "https://creativecommons.org/licenses/by/4.0/"
        or metadata["was_derived_from"]["doi"] != "https://doi.org/10.48539/HBM944.SVLH.825"
        or url not in [r["downloadUrl"] for r in metadata["was_derived_from"]["distributions"]]):
    raise ValueError("Check license and DOI")
with urlopen(url, timeout=30) as response:
    raw = response.read()
if hashlib.sha256(raw).hexdigest() != "996ff3187cd8f4ac95dcfcc8c49daa8907c59e2917b5cc1eb02af936f1700629":
    raise ValueError("Source changed")
rows = list(csv.reader(io.StringIO(raw.decode("utf8"))))
row = dict(zip(rows[10], rows[12], strict=True))
path = [row[f"AS/{i}/ID"] for i in range(1, 6)]
if path != ["UBERON:0002113", "UBERON:0001225", "UBERON:0002189", "UBERON:0004188", "UBERON:0005751"] or row["CT/1/ID"] != "CL:0000653":
    raise ValueError("Check cell and anatomical path against the cited record")
print(path, row["CT/1/LABEL"], row["CT/1/ID"])
