"""Geocode each hospital's published address with the US Census Bureau geocoder.

The address comes from the MRF header itself (hospital_address), so a hospital
that omits it cannot be placed on the map; that is reported, not patched.
"""
from __future__ import annotations

import json
import re
import time
from datetime import datetime, timezone

import requests

from .config import BRONZE_DIR, USER_AGENT

CENSUS_URL = "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress"
# Reference point for "near Newark": Newark City Hall, geocoded the same way.
REFERENCE = {"hospital_id": "__newark_city_hall__", "address": "920 Broad St, Newark, NJ 07102"}


def _addresses(meta: dict) -> tuple[list[str], list[str]]:
    def as_list(v):
        if v is None:
            return []
        if isinstance(v, list):
            return [str(x).strip() for x in v if str(x).strip()]
        return [p.strip() for p in str(v).split("|") if p.strip()]
    locs = as_list(meta.get("location_name") or meta.get("hospital_location"))
    addrs = as_list(meta.get("hospital_address"))
    return locs, addrs


def pick_address(meta: dict, location_name: str) -> str | None:
    locs, addrs = _addresses(meta or {})
    if not addrs:
        return None
    target = location_name.strip().lower()
    for i, loc in enumerate(locs):
        if loc.lower() == target and i < len(addrs):
            return addrs[i]
    return addrs[0]


NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"


def _census(address: str, benchmark: str, session: requests.Session) -> dict | None:
    r = session.get(CENSUS_URL, params={"address": address, "benchmark": benchmark,
                                        "format": "json"}, timeout=60)
    r.raise_for_status()
    matches = r.json()["result"]["addressMatches"]
    if not matches:
        return None
    m = matches[0]
    return {"matched_address": m["matchedAddress"], "lat": m["coordinates"]["y"],
            "lon": m["coordinates"]["x"], "geocoder": f"census_onelineaddress_{benchmark}"}


def _nominatim(address: str, session: requests.Session) -> dict | None:
    # OpenStreetMap Nominatim, last resort; their policy allows at most 1 request/second
    time.sleep(1.1)
    r = session.get(NOMINATIM_URL, params={"q": address, "format": "jsonv2", "limit": 1,
                                           "countrycodes": "us"}, timeout=60)
    r.raise_for_status()
    hits = r.json()
    if not hits:
        return None
    return {"matched_address": hits[0]["display_name"], "lat": float(hits[0]["lat"]),
            "lon": float(hits[0]["lon"]), "geocoder": "nominatim_openstreetmap"}


def geocode(address: str, session: requests.Session) -> dict:
    """Census (current, then 2020 benchmark), then Nominatim. First match wins."""
    simpler = re.sub(r",?\s*(suite|ste|floor|fl|unit|bldg)\b[^,]*", "", address, flags=re.I)
    for attempt in (lambda: _census(simpler, "Public_AR_Current", session),
                    lambda: _census(simpler, "Public_AR_Census2020", session),
                    lambda: _nominatim(simpler, session)):
        hit = attempt()
        if hit:
            return hit | ({"address_simplified": simpler} if simpler != address else {})
    return {"matched_address": None, "lat": None, "lon": None, "geocoder": None}


def run() -> None:
    from .download import load_selection
    sel = {h["hospital_id"]: h for h in load_selection()}
    files = {}
    path = BRONZE_DIR / "mrf_files.jsonl"
    for line in path.open():
        r = json.loads(line)
        if r["parse_status"] == "parsed":
            files[r["hospital_id"]] = r  # last landed version wins
    session = requests.Session()
    session.headers["User-Agent"] = USER_AGENT
    out = BRONZE_DIR / "hospital_geo.jsonl"
    with out.open("w") as fh:
        jobs = [REFERENCE] + [
            {"hospital_id": hid,
             "address": pick_address(files[hid].get("header_meta") or {}, sel[hid]["location_name"])
             if hid in files else None}
            for hid in sel]
        for job in jobs:
            rec = {"hospital_id": job["hospital_id"], "address_published": job["address"],
                   "geocoded_at": datetime.now(timezone.utc).isoformat()}
            if job["address"]:
                try:
                    rec |= geocode(job["address"], session)
                except requests.RequestException as exc:
                    rec |= {"matched_address": None, "lat": None, "lon": None,
                            "error": str(exc)[:200]}
            else:
                rec |= {"matched_address": None, "lat": None, "lon": None,
                        "error": "no hospital_address in MRF header"}
            fh.write(json.dumps(rec) + "\n")
            print(f"{rec['hospital_id']:26s} {rec.get('geocoder')} {rec.get('matched_address')}")
