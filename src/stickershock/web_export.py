"""Extra exports for the multi-page web UI.

Writes, next to the files `report.run()` already writes in web/data:

- by_service/<service_id>.json  hospital rows and payer-family rows for one
  service, as compact arrays, so a page only ships the service it shows
- geo.json                      hospital coordinates and the Newark reference point
- quarantine.json               quarantined and warned rate lines by hospital,
                                rule and service, with real sample lines
- lineage.json                  the dbt DAG from target/manifest.json with row
                                counts from the warehouse and test counts per node
- parity.json                   DuckDB row counts and sums beside the row counts
                                dbt reported for the Snowflake build

Everything is read from data/warehouse.duckdb and dbt's own target folders.
"""
from __future__ import annotations

import json
from collections import Counter, defaultdict
from pathlib import Path

import duckdb

from .config import ROOT, WAREHOUSE

WEB_DATA = ROOT / "web" / "data"
DBT_TARGET = ROOT / "dbt" / "target"
DBT_TARGET_SNOWFLAKE = ROOT / "dbt" / "target_snowflake"

# the seven tables compared between DuckDB and Snowflake
PARITY_TABLES = [
    "fct_negotiated_rates",
    "mart_hospital_service_prices",
    "mart_payer_service_prices",
    "mart_service_spread",
    "mart_dq_hospital_scorecard",
    "mart_dq_issue_summary",
    "mart_file_compliance_checks",
]


def _r(v):
    return None if v is None else round(float(v), 2)


def _write(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, separators=(",", ":")))


def export_by_service(con) -> None:
    hsp = con.execute("""
        select service_id, hospital_id, setting, rate_count, payer_count,
               min_negotiated, median_negotiated, max_negotiated,
               median_gross_charge, median_cash_price
        from marts.mart_hospital_service_prices
        order by service_id, hospital_id, setting""").fetchall()
    psp = con.execute("""
        select service_id, hospital_id, setting, payer_family, rate_count, plan_count,
               min_negotiated, median_negotiated, max_negotiated
        from marts.mart_payer_service_prices
        order by service_id, hospital_id, setting, payer_family""").fetchall()
    out: dict[int, dict] = defaultdict(lambda: {"h": [], "p": []})
    for sid, hid, setting, rc, pc, lo, med, hi, gross, cash in hsp:
        out[sid]["h"].append([hid, setting, rc, pc, _r(lo), _r(med), _r(hi), _r(gross), _r(cash)])
    for sid, hid, setting, fam, rc, plans, lo, med, hi in psp:
        out[sid]["p"].append([hid, setting, fam, rc, plans, _r(lo), _r(med), _r(hi)])
    folder = WEB_DATA / "by_service"
    for old in folder.glob("*.json"):
        old.unlink()
    sids = [r[0] for r in con.execute("select service_id from marts.dim_services").fetchall()]
    for sid in sids:
        _write(folder / f"{sid}.json", {
            "service_id": sid,
            "hospital_cols": ["hospital_id", "setting", "rate_count", "payer_count", "min",
                              "median", "max", "median_gross_charge", "median_cash_price"],
            "payer_cols": ["hospital_id", "setting", "payer_family", "rate_count", "plan_count",
                           "min", "median", "max"],
            "hospitals": out[sid]["h"],
            "payers": out[sid]["p"],
        })


def export_geo(con) -> None:
    rows = con.execute("""
        select hospital_id, lat, lon, miles_from_newark, hospital_address_published, matched_address
        from marts.dim_hospitals where lat is not null order by hospital_id""").fetchall()
    ref = con.execute("""
        select lat, lon, matched_address from bronze.hospital_geo
        where hospital_id = '__newark_city_hall__'""").fetchone()
    _write(WEB_DATA / "geo.json", {
        "origin": {"label": "Newark City Hall", "lat": ref[0], "lon": ref[1], "address": ref[2]},
        "hospitals": [{"hospital_id": h, "lat": la, "lon": lo, "miles_from_newark": m,
                       "address_published": a, "address_matched": ma}
                      for h, la, lo, m, a, ma in rows],
    })


def export_quarantine(con) -> None:
    by_service = con.execute("""
        select i.hospital_id, i.issue_code, i.severity, i.service_id,
               count(distinct i.rate_line_id) as lines
        from intermediate.int_rate_line_issues i
        group by all order by all""").fetchall()
    # lines can fail several blocking rules at once; count each line once per hospital
    distinct_lines = con.execute("""
        select hospital_id, severity, count(distinct rate_line_id)
        from intermediate.int_rate_line_issues group by all order by all""").fetchall()
    combos = con.execute("""
        with per_line as (
            select rate_line_id, hospital_id,
                   string_agg(issue_code, '+' order by issue_code) as combo
            from intermediate.int_rate_line_issues
            where severity = 'blocking' group by 1, 2)
        select hospital_id, combo, count(*) from per_line group by all order by all""").fetchall()
    samples = con.execute("""
        with s as (
            select i.hospital_id, i.issue_code, v.service_code, v.setting, v.payer_name,
                   v.plan_name, v.dollar_raw, v.percentage_raw, v.algorithm_raw,
                   v.methodology_raw, left(v.description, 90) as description,
                   row_number() over (partition by i.hospital_id, i.issue_code
                                      order by v.payer_name, v.plan_name, v.service_code,
                                               v.setting, v.dollar_raw, i.rate_line_id) as rn
            from intermediate.int_rate_line_issues i
            join intermediate.int_rate_lines_validated v using (rate_line_id))
        select * exclude (rn) from s where rn <= 8 order by hospital_id, issue_code, rn""")
    cols = [d[0] for d in samples.description]
    sample_rows = samples.fetchall()
    _write(WEB_DATA / "quarantine.json", {
        "by_service_cols": ["hospital_id", "issue_code", "severity", "service_id", "lines"],
        "by_service": [list(r) for r in by_service],
        "distinct_lines": [list(r) for r in distinct_lines],
        "blocking_combos": [list(r) for r in combos],
        "sample_cols": cols,
        "samples": [[None if v is None else (str(v)[:120]) for v in r] for r in sample_rows],
    })


def _layer(node: dict) -> str:
    rt = node["resource_type"]
    if rt in ("source", "seed", "snapshot", "exposure"):
        return rt
    return node["fqn"][1] if len(node["fqn"]) > 2 else "model"


def export_lineage(con) -> None:
    manifest = json.loads((DBT_TARGET / "manifest.json").read_text())
    tests: Counter = Counter()
    kind_totals: Counter = Counter()
    tests_by_kind: dict[str, Counter] = defaultdict(Counter)
    singular = []
    for n in manifest["nodes"].values():
        if n["resource_type"] != "test":
            continue
        targets = [d for d in n["depends_on"]["nodes"] if not d.startswith("macro.")]
        attached = n.get("attached_node") or (targets[0] if len(targets) == 1 else None)
        kind = (n.get("test_metadata") or {}).get("name") or "singular"
        kind_totals[kind] += 1
        if kind == "singular":
            singular.append({"name": n["name"], "refs": targets})
        for t in ([attached] if attached else targets):
            tests[t] += 1
            tests_by_kind[t][kind] += 1
    nodes = []
    all_nodes = {**manifest["nodes"], **manifest["sources"], **manifest["exposures"]}
    for uid, n in all_nodes.items():
        if n["resource_type"] == "test":
            continue
        schema_name = {"source": "bronze", "seed": "reference", "snapshot": "snapshots"}.get(
            n["resource_type"])
        layer = _layer(n)
        schema_name = schema_name or layer
        rows = None
        if n["resource_type"] != "exposure":
            try:
                rows = con.execute(f'select count(*) from {schema_name}."{n["name"]}"').fetchone()[0]
            except duckdb.Error:
                rows = None
        nodes.append({
            "id": uid,
            "name": n["name"],
            "type": n["resource_type"],
            "layer": layer,
            "materialized": (n.get("config") or {}).get("materialized"),
            "description": (n.get("description") or "").strip(),
            "depends_on": [d for d in (n.get("depends_on") or {}).get("nodes", [])
                           if not d.startswith("macro.")],
            "rows": rows,
            "tests": tests.get(uid, 0),
            "tests_by_kind": dict(tests_by_kind.get(uid, {})),
        })
    nodes.sort(key=lambda x: x["id"])
    _write(WEB_DATA / "lineage.json", {
        "dbt_version": manifest["metadata"].get("dbt_version"),
        "tests_total": sum(1 for n in manifest["nodes"].values() if n["resource_type"] == "test"),
        "tests_by_kind": dict(kind_totals.most_common()),
        "singular_tests": singular,
        "nodes": nodes,
    })


def export_parity(con) -> None:
    rr_path = DBT_TARGET_SNOWFLAKE / "run_results.json"
    if not rr_path.exists():
        return
    rr = json.loads(rr_path.read_text())
    sf_rows = {}
    for r in rr["results"]:
        name = r["unique_id"].split(".")[-1]
        sf_rows[name] = (r.get("adapter_response") or {}).get("rows_affected")
    sf_tests = Counter(r["status"] for r in rr["results"] if r["unique_id"].startswith("test."))
    sf_nodes = Counter(r["unique_id"].split(".")[0] for r in rr["results"])
    tables = []
    for t in PARITY_TABLES:
        tables.append({"table": t,
                       "duckdb_rows": con.execute(f"select count(*) from marts.{t}").fetchone()[0],
                       "snowflake_rows": sf_rows.get(t)})
    sums = con.execute("""
        select sum(negotiated_dollar), sum(negotiated_percentage), sum(gross_charge)
        from marts.fct_negotiated_rates""").fetchone()
    _write(WEB_DATA / "parity.json", {
        "snowflake_build_at": rr["metadata"]["generated_at"],
        "snowflake_dbt_version": rr["metadata"]["dbt_version"],
        "snowflake_tests_by_status": dict(sf_tests),
        "snowflake_nodes_by_type": dict(sf_nodes),
        "tables": tables,
        "duckdb_sums": {"negotiated_dollar": _r(sums[0]), "negotiated_percentage": _r(sums[1]),
                        "gross_charge": _r(sums[2])},
    })


def run() -> None:
    con = duckdb.connect(str(WAREHOUSE), read_only=True)
    export_by_service(con)
    export_geo(con)
    export_quarantine(con)
    export_lineage(con)
    export_parity(con)
    print(f"wrote web view exports to {WEB_DATA}")
