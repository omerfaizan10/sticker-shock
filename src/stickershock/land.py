"""Land raw MRFs into the bronze layer.

Bronze keeps hospital data as close to the source as possible:

* mrf_files: one row per downloaded file version. Header metadata exactly as
  published (CSV rows 1 and 2, or the top-level JSON keys), the column header row,
  and full-file row accounting (records seen, malformed, retained).
* mrf_records: one JSON document per retained record. For CSV that is the row as
  {column header: cell}; for JSON it is the standard_charge_information item as
  published. Blank CSV cells are omitted (a missing key means blank).

Only records that carry one of the target billing codes (config/shoppable_services.csv)
are retained, because a full MRF can hold tens of millions of rows. Every record
is still read and counted, so parse-rate figures cover the whole file.

The only change made to CSV header text is whitespace around "|" separators
("code | 1" becomes "code|1"); the original header row is kept in mrf_files.
"""
from __future__ import annotations

import csv
import gzip
import hashlib
import io
import json
import re
import sys
import zipfile
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass, field
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from typing import IO, Iterator

import ijson

from .config import BRONZE_DIR, ROOT

csv.field_size_limit(sys.maxsize)

ARRAY_KEYS = {"standard_charge_information", "modifier_information"}
CMS_CODE_HEADER = re.compile(r"^code\|\d+$", re.I)


def load_target_codes(path: Path | None = None) -> set[str]:
    path = path or ROOT / "dbt" / "seeds" / "shoppable_services.csv"
    with path.open() as fh:
        return {row["code"].strip().upper() for row in csv.DictReader(fh)}


def norm_code(value) -> str:
    return str(value).strip().upper()


def code_matches(value, targets: set[str]) -> bool:
    if value is None:
        return False
    v = norm_code(value)
    if v in targets:
        return True
    # MS-DRGs are often zero padded ("0470") or written with a prefix ("MS-DRG 470")
    stripped = v.lstrip("0")
    if stripped in targets:
        return True
    tail = re.sub(r"^(MS-?DRG|DRG)[\s:-]*", "", v)
    return tail != v and tail.lstrip("0") in targets


def norm_header(h: str) -> str:
    return re.sub(r"\s*\|\s*", "|", (h or "").replace("﻿", "").strip())


class _Default(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, Decimal):
            # keep the published digits; dbt does the typing
            return str(o)
        return super().default(o)


def dumps(obj) -> str:
    return json.dumps(obj, cls=_Default, ensure_ascii=False, separators=(",", ":"))


@dataclass
class FileResult:
    file_id: str
    hospital_id: str
    sha256: str
    mrf_url: str
    local_path: str
    container: str | None = None
    inner_name: str | None = None
    detected_format: str | None = None
    layout: str | None = None
    encoding: str | None = None
    header_meta: dict | None = None
    header_row_raw: list | None = None
    column_headers: list | None = None
    duplicate_headers: list = field(default_factory=list)
    records_total: int = 0
    records_malformed: int = 0
    records_retained: int = 0
    modifiers_total: int = 0
    parse_notes: list = field(default_factory=list)
    parse_status: str = "not_started"
    parse_error: str | None = None
    landed_at: str = ""


# ---------------------------------------------------------------- opening files

def open_payload(path: Path) -> tuple[IO[bytes], str | None, str | None, zipfile.ZipFile | None]:
    """Return a binary stream of the MRF, unwrapping zip archives."""
    with path.open("rb") as fh:
        magic = fh.read(4)
    if magic == b"PK\x03\x04":
        zf = zipfile.ZipFile(path)
        members = [m for m in zf.infolist() if not m.is_dir()
                   and m.filename.lower().endswith((".json", ".csv", ".txt"))]
        if not members:
            raise ValueError("zip archive has no .json or .csv member")
        member = max(members, key=lambda m: m.file_size)
        return zf.open(member), "zip", member.filename, zf
    if magic[:2] == b"\x1f\x8b":
        return gzip.open(path, "rb"), "gzip", None, None
    return path.open("rb", buffering=1 << 22), None, None, None


def sniff_stream(head: bytes) -> str:
    s = head.lstrip(b"\xef\xbb\xbf \r\n\t")
    if s[:1] in (b"{", b"["):
        return "json"
    if s[:1] == b"<":
        return "html"
    return "csv"


def pick_encoding(head: bytes) -> str:
    try:
        head.decode("utf-8")
        return "utf-8-sig"
    except UnicodeDecodeError as exc:
        # a multi-byte char cut at the sample boundary is not a real error
        if exc.start >= len(head) - 4:
            return "utf-8-sig"
        return "cp1252"


# ---------------------------------------------------------------- CSV

def iter_csv(stream: IO[bytes], res: FileResult, targets: set[str]) -> Iterator[dict]:
    head = stream.peek(1 << 22)[: 1 << 22] if hasattr(stream, "peek") else b""
    res.encoding = pick_encoding(head)
    if head.startswith(b"\xef\xbb\xbf"):
        res.parse_notes.append("csv_utf8_bom")
    if res.encoding == "cp1252":
        res.parse_notes.append("csv_not_utf8")
    text = io.TextIOWrapper(stream, encoding=res.encoding, errors="replace", newline="")
    reader = csv.reader(text)
    first = next(reader, None)
    if first is None:
        raise ValueError("empty CSV")
    first_norm = [norm_header(h).lower() for h in first]
    if "hospital_name" in first_norm:
        values = next(reader, [])
        res.header_meta = {norm_header(k): (values[i] if i < len(values) else None)
                           for i, k in enumerate(first) if norm_header(k)}
        headers = next(reader, None)
        if headers is None:
            raise ValueError("CMS-style CSV ends before the column header row (row 3)")
        res.layout = "cms_csv"
    else:
        # not the CMS template: look for a header row in the first 25 lines
        buffered = [first]
        headers = None
        for _ in range(25):
            row = next(reader, None)
            if row is None:
                break
            buffered.append(row)
        for i, row in enumerate(buffered):
            low = [norm_header(c).lower() for c in row]
            if any("description" in c for c in low) and any("code" in c or "cpt" in c for c in low):
                headers = row
                res.header_meta = {"preamble_rows": buffered[:i]}
                leftover = buffered[i + 1:]
                break
        if headers is None:
            raise ValueError("no recognisable header row in the first 25 lines")
        res.layout = "non_cms_csv"
        reader = _chain(leftover, reader)
    res.header_row_raw = headers
    keys, seen = [], {}
    for h in headers:
        k = norm_header(h)
        if k in seen:
            seen[k] += 1
            res.duplicate_headers.append(k)
            k = f"{k}__dup{seen[k]}"
        else:
            seen[k] = 1
        keys.append(k)
    res.column_headers = keys
    lower = [k.lower() for k in keys]
    if res.layout == "cms_csv":
        res.layout = "cms_csv_tall" if "payer_name" in lower else "cms_csv_wide"
        code_idx = [i for i, k in enumerate(lower) if CMS_CODE_HEADER.match(k)]
    else:
        code_idx = [i for i, k in enumerate(lower)
                    if ("code" in k or "cpt" in k or "hcpcs" in k or "drg" in k)
                    and "type" not in k and "modifier" not in k and "revenue" not in k]
    width = len(keys)
    for row_number, row in enumerate(reader, start=1):
        if not row or (len(row) == 1 and not row[0].strip()):
            continue  # blank line
        res.records_total += 1
        if len(row) != width:
            # tolerate trailing empty cells, nothing else
            if len(row) > width and not any(c.strip() for c in row[width:]):
                row = row[:width]
            else:
                res.records_malformed += 1
                continue
        if not any(code_matches(row[i], targets) for i in code_idx if row[i]):
            continue
        rec = {keys[i]: row[i] for i in range(width) if row[i] != ""}
        res.records_retained += 1
        yield {"record_type": "csv_row", "record_index": row_number, "record": rec}


def _chain(first_rows, reader):
    yield from first_rows
    yield from reader


# ---------------------------------------------------------------- JSON

def iter_json(stream: IO[bytes], res: FileResult, targets: set[str]) -> Iterator[dict]:
    """Single streaming pass with ijson events.

    Top-level keys other than the two big arrays become header_meta. Each array
    item is rebuilt with ijson's ObjectBuilder and dropped unless it carries a
    target code.
    """
    res.encoding = "utf-8"
    res.layout = "cms_json"
    if stream.peek(3)[:3] == b"\xef\xbb\xbf":
        # RFC 8259 says JSON text must not start with a byte order mark; we skip it
        # and record it rather than fail the whole file
        stream.read(3)
        res.parse_notes.append("json_utf8_bom")
    header: dict = {}
    builder = None
    depth = 0
    current_key = None
    array_mode = None  # which ARRAY_KEYS array we are inside
    item_index = 0
    events = ijson.parse(stream, use_float=False)
    for prefix, event, value in events:
        if builder is not None:
            builder.event(event, value)
            if event in ("start_map", "start_array"):
                depth += 1
            elif event in ("end_map", "end_array"):
                depth -= 1
            if depth == 0:
                obj = builder.value
                builder = None
                if array_mode is None:
                    header[current_key] = obj
                else:
                    item_index += 1
                    out = _finish_item(obj, array_mode, item_index, res, targets)
                    if out:
                        yield out
            continue
        if prefix == "" and event == "map_key":
            current_key = value
            array_mode = None
            continue
        if prefix == "" and event in ("start_map", "end_map"):
            continue
        if prefix == "" and event == "start_array":
            raise ValueError("top-level JSON is an array, not the CMS object")
        if array_mode is None and current_key in ARRAY_KEYS and prefix == current_key:
            if event == "start_array":
                array_mode = current_key
                continue
        if array_mode is not None and prefix == f"{array_mode}.item":
            builder = ijson.ObjectBuilder()
            builder.event(event, value)
            depth = 1 if event in ("start_map", "start_array") else 0
            if depth == 0:  # scalar array item
                obj = builder.value
                builder = None
                item_index += 1
                out = _finish_item(obj, array_mode, item_index, res, targets)
                if out:
                    yield out
            continue
        if array_mode is not None and prefix == array_mode and event == "end_array":
            array_mode = None
            continue
        if array_mode is None and prefix == current_key:
            # start of a top-level value
            builder = ijson.ObjectBuilder()
            builder.event(event, value)
            depth = 1 if event in ("start_map", "start_array") else 0
            if depth == 0:
                header[current_key] = builder.value
                builder = None
    res.header_meta = header


def _finish_item(obj, array_mode, idx, res: FileResult, targets) -> dict | None:
    if array_mode == "modifier_information":
        res.modifiers_total += 1
        return {"record_type": "json_modifier", "record_index": idx, "record": obj}
    res.records_total += 1
    if not isinstance(obj, dict):
        res.records_malformed += 1
        return None
    codes = obj.get("code_information")
    if not isinstance(codes, list):
        # v2 and v3 both require code_information to be an array of {code, type}
        res.records_malformed += 1
        return None
    if not any(isinstance(c, dict) and code_matches(c.get("code"), targets) for c in codes):
        return None
    res.records_retained += 1
    return {"record_type": "json_item", "record_index": idx, "record": obj}


# ---------------------------------------------------------------- driver

def file_id_for(hospital_id: str, sha256: str) -> str:
    return hashlib.sha1(f"{hospital_id}:{sha256}".encode()).hexdigest()[:16]


def land_one(dl: dict, targets: set[str]) -> dict:
    res = FileResult(file_id=file_id_for(dl["hospital_id"], dl["sha256"]),
                     hospital_id=dl["hospital_id"], sha256=dl["sha256"], mrf_url=dl["mrf_url"],
                     local_path=dl["local_path"])
    out_path = BRONZE_DIR / "records" / f"{res.hospital_id}__{res.file_id}.ndjson.gz"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp = out_path.with_suffix(".tmp")
    landed_at = datetime.now(timezone.utc).isoformat()
    zf = None
    try:
        stream, res.container, res.inner_name, zf = open_payload(Path(dl["local_path"]))
        if not hasattr(stream, "peek"):
            stream = io.BufferedReader(stream, buffer_size=1 << 22)
        res.detected_format = sniff_stream(stream.peek(4096)[:4096])
        if res.detected_format == "html":
            raise ValueError("payload is an HTML page, not an MRF")
        it = iter_json(stream, res, targets) if res.detected_format == "json" else iter_csv(
            stream, res, targets)
        with gzip.open(tmp, "wt", encoding="utf-8", compresslevel=5) as out:
            for rec in it:
                rec.update(file_id=res.file_id, hospital_id=res.hospital_id, landed_at=landed_at)
                out.write(dumps(rec) + "\n")
        tmp.replace(out_path)
        res.parse_status = "parsed"
    except Exception as exc:  # recorded, not raised: a broken file is a finding
        res.parse_status = "failed"
        res.parse_error = f"{type(exc).__name__}: {exc}"[:500]
        tmp.unlink(missing_ok=True)
        # keep whatever was written before the failure out of bronze
        out_path.unlink(missing_ok=True)
    finally:
        if zf is not None:
            zf.close()
    res.landed_at = landed_at
    return res.__dict__


def run(only: list[str] | None = None, workers: int = 4) -> Path:
    targets = load_target_codes()
    downloads = [json.loads(l) for l in (BRONZE_DIR / "downloads.jsonl").open()]
    todo = [d for d in downloads if d.get("status") in ("ok", "cached") and d.get("local_path")
            and (not only or d["hospital_id"] in only)]
    manifest_path = BRONZE_DIR / "mrf_files.jsonl"
    existing = {}
    if manifest_path.exists():
        for line in manifest_path.open():
            r = json.loads(line)
            existing[r["file_id"]] = r
    with ProcessPoolExecutor(workers) as ex:
        futures = {ex.submit(land_one, d, targets): d for d in todo}
        for fut in futures:
            r = fut.result()
            existing[r["file_id"]] = r
            print(f"{r['hospital_id']:24s} {r['parse_status']:7s} {r['layout'] or '':14s} "
                  f"total={r['records_total']:>10,} malformed={r['records_malformed']:>8,} "
                  f"kept={r['records_retained']:>8,} {r['parse_error'] or ''}", flush=True)
    with manifest_path.open("w") as fh:
        for r in existing.values():
            fh.write(dumps(r) + "\n")
    return manifest_path
