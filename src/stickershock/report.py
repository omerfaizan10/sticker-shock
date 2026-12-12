"""Export marts to JSON for the web UI and write the data-quality report.

Every number in reports/data_quality_report.md is read from the DuckDB marts
or from dbt's own target/run_results.json, so the report regenerates exactly
from `make all`.
"""
from __future__ import annotations

import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import duckdb

from .config import ROOT, WAREHOUSE

WEB_DATA = ROOT / "web" / "data"
REPORT = ROOT / "reports" / "data_quality_report.md"


def _rows(con, sql: str) -> list[dict]:
    cur = con.execute(sql)
    cols = [d[0] for d in cur.description]
    out = []
    for row in cur.fetchall():
        rec = {}
        for c, v in zip(cols, row):
            if hasattr(v, "isoformat"):
                v = v.isoformat()
            elif isinstance(v, float):
                v = round(v, 2)
            elif v is not None and not isinstance(v, (int, str, bool, list, dict)):
                v = float(v) if hasattr(v, "__float__") else str(v)
            rec[c] = v
        out.append(rec)
    return out


def test_summary() -> dict:
    path = ROOT / "dbt" / "target" / "run_results.json"
    if not path.exists():
        return {}
    rr = json.loads(path.read_text())
    tests = [r for r in rr["results"] if r["unique_id"].startswith("test.")]
    counts = Counter(r["status"] for r in tests)
    failing = [{"test": r["unique_id"].split(".")[-2] if r["unique_id"].count(".") > 2
                else r["unique_id"], "status": r["status"], "failures": r.get("failures")}
               for r in tests if r["status"] not in ("pass",)]
    other = Counter(r["unique_id"].split(".")[0] for r in rr["results"]
                    if not r["unique_id"].startswith("test."))
    return {"generated_at": rr["metadata"]["generated_at"],
            "dbt_version": rr["metadata"]["dbt_version"],
            "tests_total": len(tests), "tests_by_status": dict(counts),
            "non_passing_tests": failing, "nodes_by_type": dict(other)}


def run() -> None:
    con = duckdb.connect(str(WAREHOUSE), read_only=True)
    WEB_DATA.mkdir(parents=True, exist_ok=True)
    exports = {
        "services": "select * from marts.dim_services order by service_id",
        "hospitals": "select * from marts.dim_hospitals order by hospital_id",
        "hospital_service_prices": "select * from marts.mart_hospital_service_prices",
        "payer_service_prices": "select * from marts.mart_payer_service_prices",
        "service_spread": "select * from marts.mart_service_spread order by service_id",
        "scorecard": "select * from marts.mart_dq_hospital_scorecard order by hospital_id",
        "issues": "select * from marts.mart_dq_issue_summary order by hospital_id, issue_code",
        "compliance": "select * from marts.mart_file_compliance_checks order by hospital_id, check_name",
    }
    data = {name: _rows(con, sql) for name, sql in exports.items()}
    tests = test_summary()
    totals = _rows(con, """
        select
            count(*) as hospitals_selected,
            sum(case when pipeline_outcome = 'in_mart' then 1 else 0 end) as hospitals_in_mart,
            sum(case when pipeline_outcome = 'not_retrievable' then 1 else 0 end) as hospitals_not_retrievable,
            sum(case when pipeline_outcome = 'not_parseable' then 1 else 0 end) as hospitals_not_parseable,
            sum(coalesce(downloaded_bytes, 0)) as bytes_downloaded,
            sum(coalesce(records_total, 0)) as records_read,
            sum(coalesce(records_malformed, 0)) as records_malformed,
            sum(coalesce(records_with_shoppable_codes, 0)) as records_retained,
            sum(rate_lines_in_scope) as rate_lines_in_scope,
            sum(rate_lines_quarantined) as rate_lines_quarantined,
            sum(rate_lines_in_mart) as rate_lines_in_mart,
            sum(rate_lines_clean_without_dollar) as rate_lines_clean_without_dollar,
            sum(rate_lines_with_warnings) as rate_lines_with_warnings
        from marts.mart_dq_hospital_scorecard""")[0]
    meta = {"exported_at": datetime.now(timezone.utc).isoformat(), "totals": totals, "tests": tests}
    for name, rows in data.items():
        (WEB_DATA / f"{name}.json").write_text(json.dumps(rows, indent=0))
    (WEB_DATA / "meta.json").write_text(json.dumps(meta, indent=1))
    write_report(con, data, meta)
    from . import web_export
    web_export.run()
    print(f"wrote {len(data)} JSON files to {WEB_DATA} and {REPORT}")


def _md_table(rows: list[dict], cols: list[tuple[str, str]]) -> str:
    head = "| " + " | ".join(label for _, label in cols) + " |"
    sep = "|" + "|".join("---" for _ in cols) + "|"
    body = []
    for r in rows:
        cells = []
        for key, _ in cols:
            v = r.get(key)
            if v is None:
                v = ""
            elif isinstance(v, float):
                v = f"{v:,.2f}"
            elif isinstance(v, int) and not isinstance(v, bool):
                v = f"{v:,}"
            cells.append(str(v).replace("|", "/"))
        body.append("| " + " | ".join(cells) + " |")
    return "\n".join([head, sep, *body])


def write_report(con, data: dict, meta: dict) -> None:
    t = meta["totals"]
    tests = meta["tests"]
    knee = sorted([r for r in data["hospital_service_prices"]
                   if r["service_id"] == 33 and r["setting"] in ("outpatient", "both")],
                  key=lambda r: r["median_negotiated"])
    spread = sorted([r for r in data["service_spread"] if (r["hospitals_with_rates"] or 0) >= 5],
                    key=lambda r: -(r["p75_to_p25_ratio"] or 0))
    issues = _rows(con, """
        select issue_code, severity, sum(rate_lines_affected) as rate_lines,
               count(distinct hospital_id) as hospitals
        from marts.mart_dq_issue_summary group by 1, 2 order by severity, rate_lines desc""")
    checks = _rows(con, """
        select check_name, sum(case when passed then 0 else 1 end) as files_failing,
               count(*) as files_checked,
               string_agg(case when not passed then hospital_id end, ', ' order by hospital_id) as failing_hospitals
        from marts.mart_file_compliance_checks group by 1 order by files_failing desc, check_name""")
    pct_parse = (100.0 * (t["records_read"] - t["records_malformed"]) / t["records_read"]
                 if t["records_read"] else 0)
    lines = [
        "# Data quality and reconciliation report",
        "",
        f"Generated {meta['exported_at'][:19]} UTC from `data/warehouse.duckdb` and "
        f"`dbt/target/run_results.json` (dbt {tests.get('dbt_version', '?')}). "
        "Regenerate with `make all`.",
        "",
        "## Pipeline totals",
        "",
        f"- Hospitals selected: {t['hospitals_selected']}; reached the price mart: "
        f"{t['hospitals_in_mart']}; file not retrievable: {t['hospitals_not_retrievable']}; "
        f"file not parseable: {t['hospitals_not_parseable']}.",
        f"- Bytes downloaded: {t['bytes_downloaded'] / 1e9:,.2f} GB.",
        f"- MRF records read: {t['records_read']:,}; malformed: {t['records_malformed']:,} "
        f"({pct_parse:.4f}% parsed cleanly).",
        f"- Records carrying a CMS shoppable-service code (retained in bronze): {t['records_retained']:,}.",
        f"- Rate lines in scope: {t['rate_lines_in_scope']:,}; quarantined by blocking rules: "
        f"{t['rate_lines_quarantined']:,}; clean without a dollar amount (percentage or "
        f"algorithm only): {t['rate_lines_clean_without_dollar']:,}; in the price mart: "
        f"{t['rate_lines_in_mart']:,}; carrying at least one warning: {t['rate_lines_with_warnings']:,}.",
        "",
        "## dbt test results",
        "",
        f"- Tests run: {tests.get('tests_total', 0)}; by status: {tests.get('tests_by_status', {})}.",
        f"- Other nodes built: {tests.get('nodes_by_type', {})}.",
    ]
    if tests.get("non_passing_tests"):
        lines += ["- Non-passing tests:"] + [
            f"  - `{x['test']}`: {x['status']} ({x['failures']} rows)" for x in tests["non_passing_tests"]]
    lines += [
        "",
        "## Per hospital",
        "",
        _md_table(data["scorecard"], [
            ("hospital_id", "hospital"), ("pipeline_outcome", "outcome"),
            ("download_status", "download"), ("mrf_http_status", "HTTP"),
            ("downloaded_bytes", "bytes"), ("layout", "layout"),
            ("template_version", "version"), ("mrf_last_updated_on", "last updated"),
            ("records_total", "records"), ("pct_records_parsed_clean", "% parsed"),
            ("rate_lines_in_scope", "lines in scope"), ("rate_lines_quarantined", "quarantined"),
            ("rate_lines_in_mart", "in mart"), ("services_in_mart", "services (of 70)"),
            ("header_checks_passed", "header checks passed"), ("header_checks", "of"),
            ("header_checks_failed", "failed checks")]),
        "",
        "## Issues caught before the mart (rate-line level)",
        "",
        _md_table(issues, [("issue_code", "issue"), ("severity", "severity"),
                           ("rate_lines", "rate lines"), ("hospitals", "hospitals")]),
        "",
        "## File-level compliance checks",
        "",
        _md_table(checks, [("check_name", "check"), ("files_failing", "files failing"),
                           ("files_checked", "files checked"),
                           ("failing_hospitals", "failing hospitals")]),
        "",
        "## Headline: MRI of a lower-extremity joint (CPT 73721), outpatient or both settings",
        "",
        _md_table(knee, [("hospital_name", "hospital"), ("miles_from_newark", "miles from Newark"),
                         ("setting", "setting"), ("rate_count", "rates"),
                         ("payer_count", "payers"), ("min_negotiated", "lowest"),
                         ("median_negotiated", "median"), ("max_negotiated", "highest"),
                         ("median_cash_price", "cash price")]),
        "",
        "## Price spread across hospitals (services with rates at 5 or more hospitals)",
        "",
        "Each hospital contributes its median clean negotiated rate. p75/p25 is the robust "
        "figure; max/min is shown because it is what a patient could actually hit.",
        "",
        _md_table(spread, [("short_label", "service"), ("codes", "codes"),
                           ("hospitals_with_rates", "hospitals"),
                           ("p25_hospital_median", "p25"),
                           ("median_of_hospital_medians", "median"),
                           ("p75_hospital_median", "p75"), ("p75_to_p25_ratio", "p75/p25"),
                           ("lowest_hospital_median", "lowest"),
                           ("highest_hospital_median", "highest"),
                           ("high_to_low_ratio", "max/min")]),
        "",
    ]
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text("\n".join(lines))
