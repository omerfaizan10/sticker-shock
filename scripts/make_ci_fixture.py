"""Cut a small, real bronze sample for CI from the full local bronze layer.

Keeps three hospitals (one tall CSV, one wide CSV, one JSON) and only the
records for a few services, so GitHub Actions can run `dbt build` on DuckDB
without downloading gigabytes. The rows are unmodified hospital data.
Usage: python scripts/make_ci_fixture.py
"""
from __future__ import annotations

import gzip
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "data" / "bronze"
DST = ROOT / "ci" / "fixtures" / "bronze"
HOSPITALS = {"uh_newark", "valley_hospital", "trinitas_elizabeth"}
CODES = {"73721", "70450", "80053", "470"}


def has_code(rec: dict) -> bool:
    r = rec["record"]
    if rec["record_type"] == "json_item":
        return any(str(c.get("code", "")).strip().lstrip("0") in CODES or
                   str(c.get("code", "")).strip() in CODES
                   for c in r.get("code_information", []) if isinstance(c, dict))
    return any(k.lower().startswith("code|") and not k.lower().endswith("|type")
               and str(v).strip() in CODES for k, v in r.items())


def main() -> None:
    if DST.exists():
        shutil.rmtree(DST)
    (DST / "records").mkdir(parents=True)
    files = [json.loads(l) for l in (SRC / "mrf_files.jsonl").open()]
    keep_files = [f for f in files if f["hospital_id"] in HOSPITALS and f["parse_status"] == "parsed"]
    with (DST / "mrf_files.jsonl").open("w") as out:
        for f in keep_files:
            f["local_path"] = None
            out.write(json.dumps(f) + "\n")
    for f in keep_files:
        src = SRC / "records" / f"{f['hospital_id']}__{f['file_id']}.ndjson.gz"
        dst = DST / "records" / src.name
        n = 0
        with gzip.open(src, "rt") as fin, gzip.open(dst, "wt") as fout:
            for line in fin:
                rec = json.loads(line)
                if rec["record_type"] != "json_modifier" and has_code(rec):
                    fout.write(line)
                    n += 1
        print(f"{f['hospital_id']}: {n} records")
    for name in ("downloads.jsonl", "discovery_txt.ndjson", "hospital_geo.jsonl"):
        with (SRC / name).open() as fin, (DST / name).open("w") as fout:
            for line in fin:
                r = json.loads(line)
                if "local_path" in r:
                    r["local_path"] = None
                fout.write(json.dumps(r) + "\n")


if __name__ == "__main__":
    main()
