from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONFIG_DIR = ROOT / "config"
DATA_DIR = Path(os.environ.get("STICKER_SHOCK_DATA", ROOT / "data"))
RAW_DIR = DATA_DIR / "raw"
BRONZE_DIR = DATA_DIR / "bronze"
WAREHOUSE = Path(os.environ.get("STICKER_SHOCK_DUCKDB", DATA_DIR / "warehouse.duckdb"))

# Generic client name; no personal details go to hospital servers.
USER_AGENT = "sticker-shock-hpt-research/0.1 (+price transparency analytics)"

# Disk budget for raw downloads (bytes). Files that would push us past it are skipped
# and logged with reason "disk_budget".
DISK_BUDGET_BYTES = int(os.environ.get("STICKER_SHOCK_DISK_BUDGET", 20 * 1024**3))
# Any single file larger than this is skipped (reason "too_large").
MAX_FILE_BYTES = int(os.environ.get("STICKER_SHOCK_MAX_FILE", 6 * 1024**3))
