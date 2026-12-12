"""Discover hospital machine-readable files (MRFs) through cms-hpt.txt.

45 CFR 180.50 requires each hospital to post a .txt file at the root of the
domain that hosts its MRF. CMS names it cms-hpt.txt and defines the keys
location-name, source-page-url, mrf-url, contact-name and contact-email.
One txt file can list many hospital locations.
"""
from __future__ import annotations

import csv
import json
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path

import requests

from .config import BRONZE_DIR, CONFIG_DIR, USER_AGENT

TXT_KEYS = {"location-name", "source-page-url", "mrf-url", "contact-name", "contact-email"}


@dataclass
class TxtEntry:
    domain: str
    txt_url: str
    location_name: str | None = None
    source_page_url: str | None = None
    mrf_url: str | None = None
    contact_name: str | None = None
    contact_email: str | None = None
    unknown_keys: list[str] = field(default_factory=list)


@dataclass
class TxtResult:
    domain: str
    txt_url: str | None
    http_status: int | None
    content_type: str | None
    fetched_at: str
    error: str | None
    entries: list[TxtEntry]


def parse_cms_hpt_txt(text: str, domain: str, txt_url: str) -> list[TxtEntry]:
    """Parse a cms-hpt.txt body into entries.

    A new entry starts at every location-name line. Keys are matched
    case-insensitively; blank lines are ignored.
    """
    entries: list[TxtEntry] = []
    current: TxtEntry | None = None
    for raw_line in text.lstrip("﻿").splitlines():
        line = raw_line.strip()
        if not line or ":" not in line:
            continue
        key, _, value = line.partition(":")
        key = key.strip().lower()
        value = value.strip()
        if key == "location-name" or current is None:
            current = TxtEntry(domain=domain, txt_url=txt_url)
            entries.append(current)
        if key in TXT_KEYS:
            attr = key.replace("-", "_")
            # keep the first value if a key repeats inside one entry
            if getattr(current, attr) is None:
                setattr(current, attr, value)
        else:
            current.unknown_keys.append(key)
    return entries


def fetch_txt(domain: str, session: requests.Session, timeout: int = 30) -> TxtResult:
    now = datetime.now(timezone.utc).isoformat()
    last_error = None
    last = (None, None, None)
    candidates = [f"https://{domain}/cms-hpt.txt"]
    if not domain.startswith("www."):
        candidates.append(f"https://www.{domain}/cms-hpt.txt")
    for url in candidates:
        try:
            resp = session.get(url, timeout=timeout, allow_redirects=True)
        except requests.RequestException as exc:  # network level failure
            last_error = f"{type(exc).__name__}: {exc}"[:300]
            continue
        ctype = resp.headers.get("content-type")
        body = resp.text if resp.ok else ""
        looks_like_txt = "mrf-url" in body.lower()
        if resp.ok and looks_like_txt:
            return TxtResult(domain, resp.url, resp.status_code, ctype, now, None,
                             parse_cms_hpt_txt(body, domain, resp.url))
        last_error = (f"HTTP {resp.status_code}" if not resp.ok
                      else "200 but body has no mrf-url key (likely an HTML page)")
        last = (resp.url, resp.status_code, ctype)
    url, status, ctype = last
    return TxtResult(domain, url, status, ctype, now, last_error, [])


def load_domains(path: Path | None = None) -> list[dict]:
    path = path or CONFIG_DIR / "hospital_domains.csv"
    with path.open() as fh:
        return [row for row in csv.DictReader(fh) if not row["domain"].startswith("#")]


def run(domains_csv: Path | None = None) -> Path:
    session = requests.Session()
    session.headers["User-Agent"] = USER_AGENT
    out = BRONZE_DIR / "discovery.jsonl"
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w") as fh:
        for row in load_domains(domains_csv):
            res = fetch_txt(row["domain"], session)
            rec = asdict(res)
            rec["system_name"] = row["system_name"]
            fh.write(json.dumps(rec) + "\n")
            print(f"{row['domain']:40s} status={res.http_status} entries={len(res.entries)} "
                  f"{res.error or ''}")
    return out
