"""Load bronze NDJSON into the local DuckDB warehouse (schema "bronze").

Bronze tables are rebuilt from the NDJSON files on every load, so the files in
data/bronze are the system of record and the database can be thrown away.
Record files accumulate one per (hospital, file version), which is what gives
the snapshot models a history to track.
"""
from __future__ import annotations

from pathlib import Path

import duckdb

from .config import BRONZE_DIR, WAREHOUSE

TABLES = {
    "discovery_txt": {
        "path": "discovery_txt.ndjson",
        "columns": {
            "domain": "VARCHAR", "system_name": "VARCHAR", "txt_url": "VARCHAR",
            "http_status": "INTEGER", "content_type": "VARCHAR", "error": "VARCHAR",
            "fetched_at": "TIMESTAMPTZ", "entry_index": "INTEGER", "location_name": "VARCHAR",
            "source_page_url": "VARCHAR", "mrf_url": "VARCHAR", "contact_name": "VARCHAR",
            "contact_email": "VARCHAR", "unknown_keys": "JSON"},
    },
    "download_log": {
        "path": "downloads.jsonl",
        "columns": {
            "hospital_id": "VARCHAR", "domain": "VARCHAR", "location_name": "VARCHAR",
            "mrf_url": "VARCHAR", "source_page_url": "VARCHAR", "started_at": "TIMESTAMPTZ",
            "finished_at": "TIMESTAMPTZ", "status": "VARCHAR", "http_status": "INTEGER",
            "content_type": "VARCHAR", "declared_bytes": "BIGINT", "bytes": "BIGINT",
            "sha256": "VARCHAR", "local_path": "VARCHAR", "detected_format": "VARCHAR",
            "error": "VARCHAR"},
    },
    "mrf_files": {
        "path": "mrf_files.jsonl",
        "columns": {
            "file_id": "VARCHAR", "hospital_id": "VARCHAR", "sha256": "VARCHAR",
            "mrf_url": "VARCHAR", "local_path": "VARCHAR", "container": "VARCHAR",
            "inner_name": "VARCHAR", "detected_format": "VARCHAR", "layout": "VARCHAR",
            "encoding": "VARCHAR", "header_meta": "JSON", "header_row_raw": "JSON",
            "column_headers": "JSON", "duplicate_headers": "JSON", "records_total": "BIGINT",
            "records_malformed": "BIGINT", "records_retained": "BIGINT",
            "modifiers_total": "BIGINT", "parse_notes": "JSON", "parse_status": "VARCHAR",
            "parse_error": "VARCHAR",
            "landed_at": "TIMESTAMPTZ"},
    },
    "mrf_records": {
        "path": "records/*.ndjson.gz",
        "columns": {
            "file_id": "VARCHAR", "hospital_id": "VARCHAR", "record_type": "VARCHAR",
            "record_index": "BIGINT", "record": "JSON", "landed_at": "TIMESTAMPTZ"},
    },
    "hospital_geo": {
        "path": "hospital_geo.jsonl",
        "columns": {
            "hospital_id": "VARCHAR", "address_published": "VARCHAR",
            "address_simplified": "VARCHAR", "matched_address": "VARCHAR", "lat": "DOUBLE",
            "lon": "DOUBLE", "geocoder": "VARCHAR", "geocoded_at": "TIMESTAMPTZ",
            "error": "VARCHAR"},
    },
}


def flatten_discovery(bronze_dir: Path | None = None) -> Path:
    """discovery.jsonl nests entries per domain; bronze wants one row per entry."""
    import json
    bronze_dir = bronze_dir or BRONZE_DIR
    src = bronze_dir / "discovery.jsonl"
    dst = bronze_dir / "discovery_txt.ndjson"
    with src.open() as fh, dst.open("w") as out:
        for line in fh:
            r = json.loads(line)
            base = {k: r.get(k) for k in ("domain", "system_name", "txt_url", "http_status",
                                          "content_type", "error", "fetched_at")}
            if not r["entries"]:
                out.write(json.dumps(base | {"entry_index": None}) + "\n")
            for i, e in enumerate(r["entries"], start=1):
                row = base | {"entry_index": i, "txt_url": e.get("txt_url") or r.get("txt_url")}
                row |= {k: e.get(k) for k in ("location_name", "source_page_url", "mrf_url",
                                               "contact_name", "contact_email", "unknown_keys")}
                out.write(json.dumps(row) + "\n")
    return dst


def load_duckdb(db_path: Path | None = None, bronze_dir: Path | None = None) -> None:
    bronze_dir = bronze_dir or BRONZE_DIR
    db_path = db_path or WAREHOUSE
    if (bronze_dir / "discovery.jsonl").exists():
        flatten_discovery(bronze_dir)
    con = duckdb.connect(str(db_path))
    con.execute("create schema if not exists bronze")
    for name, spec in TABLES.items():
        pattern = bronze_dir / spec["path"]
        if not list(pattern.parent.glob(pattern.name)):
            print(f"bronze.{name}: no input at {pattern}, creating empty table")
            cols = ", ".join(f'"{c}" {t}' for c, t in spec["columns"].items())
            con.execute(f"create or replace table bronze.{name} ({cols})")
            continue
        cols = "{" + ", ".join(f"'{c}': '{t}'" for c, t in spec["columns"].items()) + "}"
        con.execute(f"""
            create or replace table bronze.{name} as
            select * from read_json('{pattern.as_posix()}', format='newline_delimited',
                                    columns={cols}, maximum_object_size=67108864)
        """)
        n = con.execute(f"select count(*) from bronze.{name}").fetchone()[0]
        print(f"bronze.{name}: {n:,} rows")
    con.close()
