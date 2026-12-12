"""PUT bronze NDJSON to the Snowflake stage and COPY INTO the bronze tables.

Needs these environment variables (same ones profiles.yml reads):
SNOWFLAKE_ACCOUNT, SNOWFLAKE_USER, SNOWFLAKE_PRIVATE_KEY_PATH, optional
SNOWFLAKE_PRIVATE_KEY_PASSPHRASE, SNOWFLAKE_ROLE, SNOWFLAKE_WAREHOUSE,
SNOWFLAKE_DATABASE (default STICKER_SHOCK). Run snowflake/setup.sql once first.
"""
from __future__ import annotations

import os
import re
import sys

from .config import BRONZE_DIR, ROOT

META_FILES = ["mrf_files.jsonl", "downloads.jsonl", "discovery_txt.ndjson", "hospital_geo.jsonl"]
META_TABLES = ["MRF_FILES", "DOWNLOAD_LOG", "DISCOVERY_TXT", "HOSPITAL_GEO"]


def _connect():
    import snowflake.connector
    missing = [v for v in ("SNOWFLAKE_ACCOUNT", "SNOWFLAKE_PRIVATE_KEY_PATH")
               if not os.environ.get(v)]
    if missing:
        sys.exit(f"Snowflake credentials not set: {', '.join(missing)}. "
                 "Nothing was loaded; the DuckDB target does not need them.")
    params = {
        "account": os.environ["SNOWFLAKE_ACCOUNT"],
        "user": os.environ.get("SNOWFLAKE_USER", "DBT_STICKER_SHOCK"),
        "authenticator": "SNOWFLAKE_JWT",
        "private_key_file": os.path.expanduser(os.environ["SNOWFLAKE_PRIVATE_KEY_PATH"]),
        "role": os.environ.get("SNOWFLAKE_ROLE", "TRANSFORMER"),
        "warehouse": os.environ.get("SNOWFLAKE_WAREHOUSE", "TRANSFORMING"),
        "database": os.environ.get("SNOWFLAKE_DATABASE", "STICKER_SHOCK"),
        "schema": "BRONZE",
    }
    if os.environ.get("SNOWFLAKE_PRIVATE_KEY_PASSPHRASE"):
        params["private_key_password"] = os.environ["SNOWFLAKE_PRIVATE_KEY_PASSPHRASE"]
    return snowflake.connector.connect(**params)


def run() -> None:
    from .warehouse import flatten_discovery
    flatten_discovery()
    con = _connect()
    cur = con.cursor()
    try:
        for f in sorted((BRONZE_DIR / "records").glob("*.ndjson.gz")):
            # auto_compress=false: the files are already gzip; overwrite=false keeps
            # load metadata stable so COPY skips files it has seen
            cur.execute(f"put 'file://{f.as_posix()}' @BRONZE_STAGE/records/ "
                        "auto_compress=false overwrite=false")
        for name in META_FILES:
            p = BRONZE_DIR / name
            if p.exists():
                cur.execute(f"put 'file://{p.as_posix()}' @BRONZE_STAGE/meta/ "
                            "auto_compress=false overwrite=true")
        for t in META_TABLES:
            cur.execute(f"truncate table if exists {t}")
        sql = (ROOT / "snowflake" / "copy_into.sql").read_text()
        statements = [s.strip() for s in re.split(r";\s*\n", sql) if s.strip()
                      and not all(l.startswith("--") or not l.strip() for l in s.splitlines())]
        for stmt in statements:
            cur.execute(stmt)
            print(cur.fetchall()[:3])
    finally:
        cur.close()
        con.close()
