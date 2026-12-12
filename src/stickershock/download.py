"""Stream the selected hospitals' MRFs to data/raw and record a manifest.

Every attempt is logged to data/bronze/downloads.jsonl, including failures,
because an MRF that cannot be fetched is itself a compliance finding.
"""
from __future__ import annotations

import csv
import hashlib
import json
import re
import shutil
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

import requests

from .config import (BRONZE_DIR, DISK_BUDGET_BYTES, MAX_FILE_BYTES, RAW_DIR, ROOT,
                     USER_AGENT)

_budget_lock = threading.Lock()
_bytes_committed = 0


def load_selection(path: Path | None = None) -> list[dict]:
    path = path or ROOT / "dbt" / "seeds" / "hospitals.csv"
    with path.open() as fh:
        return list(csv.DictReader(fh))


def load_discovery() -> dict[tuple[str, str], dict]:
    """Map (domain, location-name) to the txt entry that names it."""
    out = {}
    with (BRONZE_DIR / "discovery.jsonl").open() as fh:
        for line in fh:
            rec = json.loads(line)
            for entry in rec["entries"]:
                key = (rec["domain"], (entry.get("location_name") or "").strip())
                out.setdefault(key, entry)
    return out


def sniff(path: Path) -> str:
    with path.open("rb") as fh:
        head = fh.read(4096)
    if head.startswith(b"PK\x03\x04"):
        return "zip"
    stripped = head.lstrip(b"\xef\xbb\xbf \r\n\t")
    if stripped[:1] in (b"{", b"["):
        return "json"
    if stripped[:1] == b"<":
        return "html"
    if not stripped:
        return "empty"
    return "csv"


def _safe_name(url: str) -> str:
    name = url.split("?")[0].rstrip("/").split("/")[-1] or "mrf"
    return re.sub(r"[^A-Za-z0-9._-]", "_", name)[:120]


def _get(url: str, ua: str, timeout: int = 60) -> requests.Response:
    return requests.get(url, stream=True, timeout=timeout, allow_redirects=True,
                        headers={"User-Agent": ua, "Accept-Encoding": "gzip, deflate"})


def fetch_one(hospital: dict, entry: dict | None, force: bool = False) -> dict:
    global _bytes_committed
    rec = {
        "hospital_id": hospital["hospital_id"],
        "domain": hospital["domain"],
        "location_name": hospital["location_name"],
        "mrf_url": entry.get("mrf_url") if entry else None,
        "source_page_url": entry.get("source_page_url") if entry else None,
        "started_at": datetime.now(timezone.utc).isoformat(),
        "status": None, "http_status": None, "content_type": None,
        "declared_bytes": None, "bytes": None, "sha256": None, "local_path": None,
        "detected_format": None, "error": None,
    }
    if not entry or not entry.get("mrf_url"):
        rec.update(status="not_in_txt", error="location not found in the domain's cms-hpt.txt")
        return rec
    url = entry["mrf_url"].strip()
    dest_dir = RAW_DIR / hospital["hospital_id"]
    dest = dest_dir / _safe_name(url)
    if dest.exists() and not force and dest.stat().st_size > 0:
        rec.update(status="cached", bytes=dest.stat().st_size, local_path=str(dest),
                   detected_format=sniff(dest), sha256=_sha256(dest))
        return rec
    try:
        # One identified request, no evasion: a 401/403 here is recorded as a finding.
        resp = _get(url, USER_AGENT)
    except requests.RequestException as exc:
        rec.update(status="network_error", error=f"{type(exc).__name__}: {exc}"[:400])
        return rec
    rec["http_status"] = resp.status_code
    rec["content_type"] = resp.headers.get("content-type")
    declared = resp.headers.get("content-length")
    # content-length describes the encoded body; with gzip transfer it is not the file size
    if declared and declared.isdigit() and not resp.headers.get("content-encoding"):
        rec["declared_bytes"] = int(declared)
    if not resp.ok:
        rec.update(status="http_error", error=f"HTTP {resp.status_code}")
        resp.close()
        return rec
    if rec["declared_bytes"] and rec["declared_bytes"] > MAX_FILE_BYTES:
        rec.update(status="skipped_too_large",
                   error=f"declared {rec['declared_bytes']} bytes > cap {MAX_FILE_BYTES}")
        resp.close()
        return rec
    with _budget_lock:
        reserve = rec["declared_bytes"] or 0
        if _bytes_committed + reserve > DISK_BUDGET_BYTES:
            rec.update(status="skipped_disk_budget", error="would exceed disk budget")
            resp.close()
            return rec
        _bytes_committed += reserve
    dest_dir.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    sha = hashlib.sha256()
    written = 0
    try:
        with tmp.open("wb") as out:
            for chunk in resp.iter_content(chunk_size=1 << 20):
                if not chunk:
                    continue
                out.write(chunk)
                sha.update(chunk)
                written += len(chunk)
                if written > MAX_FILE_BYTES:
                    raise IOError(f"stream exceeded cap {MAX_FILE_BYTES} bytes")
    except (requests.RequestException, IOError) as exc:
        tmp.unlink(missing_ok=True)
        rec.update(status="network_error", bytes=written,
                   error=f"{type(exc).__name__}: {exc}"[:400])
        return rec
    finally:
        resp.close()
    shutil.move(tmp, dest)
    with _budget_lock:
        _bytes_committed += written - (rec["declared_bytes"] or 0)
    fmt = sniff(dest)
    rec.update(status="ok" if written else "empty_body", bytes=written, sha256=sha.hexdigest(),
               local_path=str(dest), detected_format=fmt,
               finished_at=datetime.now(timezone.utc).isoformat())
    if fmt == "html":
        rec.update(status="html_instead_of_mrf", error="server returned an HTML page")
    return rec


def _sha256(path: Path) -> str:
    sha = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            sha.update(chunk)
    return sha.hexdigest()


def run(only: list[str] | None = None, force: bool = False, workers: int = 4) -> Path:
    disc = load_discovery()
    hospitals = [h for h in load_selection() if not only or h["hospital_id"] in only]
    out = BRONZE_DIR / "downloads.jsonl"
    previous = {}
    if out.exists() and only:
        for line in out.open():
            r = json.loads(line)
            previous[r["hospital_id"]] = r
    results = {}

    def task(h):
        entry = disc.get((h["domain"], h["location_name"].strip()))
        rec = fetch_one(h, entry, force=force)
        print(f"{h['hospital_id']:24s} {rec['status']:20s} {rec.get('bytes') or 0:>14,} "
              f"{rec.get('detected_format') or ''} {rec.get('error') or ''}", flush=True)
        return rec

    with ThreadPoolExecutor(workers) as ex:
        for rec in ex.map(task, hospitals):
            results[rec["hospital_id"]] = rec
    previous.update(results)
    with out.open("w") as fh:
        for rec in previous.values():
            fh.write(json.dumps(rec) + "\n")
    return out
