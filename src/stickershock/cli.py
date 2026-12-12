"""Command line entry point: python -m stickershock <step>."""
from __future__ import annotations

import argparse


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(prog="stickershock")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("discover", help="fetch cms-hpt.txt for every domain in config/hospital_domains.csv")
    d = sub.add_parser("download", help="stream selected MRFs to data/raw")
    d.add_argument("--only", nargs="*")
    d.add_argument("--force", action="store_true")
    d.add_argument("--workers", type=int, default=4)
    l = sub.add_parser("land", help="parse raw MRFs into bronze NDJSON and the DuckDB bronze schema")
    l.add_argument("--only", nargs="*")
    sub.add_parser("geocode", help="geocode hospital addresses with the US Census geocoder")
    sub.add_parser("load-duckdb", help="(re)load bronze NDJSON into data/warehouse.duckdb")
    sub.add_parser("report", help="export marts to web/data and write reports/data_quality_report.md")
    sub.add_parser("web-export", help="write the per-service, lineage, quarantine and parity files for the web UI")
    sub.add_parser("load-snowflake", help="PUT bronze NDJSON to a Snowflake stage and COPY INTO raw tables")
    args = p.parse_args(argv)

    if args.cmd == "discover":
        from . import discover
        discover.run()
    elif args.cmd == "download":
        from . import download
        download.run(only=args.only, force=args.force, workers=args.workers)
    elif args.cmd == "land":
        from . import land
        land.run(only=args.only)
    elif args.cmd == "geocode":
        from . import geocode
        geocode.run()
    elif args.cmd == "load-duckdb":
        from . import warehouse
        warehouse.load_duckdb()
    elif args.cmd == "report":
        from . import report
        report.run()
    elif args.cmd == "web-export":
        from . import web_export
        web_export.run()
    elif args.cmd == "load-snowflake":
        from . import snowflake_load
        snowflake_load.run()


if __name__ == "__main__":
    main()
