"""Parser tests against the CMS-published example MRFs (synthetic data from CMS)."""
from pathlib import Path

import pytest

from stickershock import land
from stickershock.discover import parse_cms_hpt_txt

FIX = Path(__file__).parent / "fixtures" / "cms_examples"
TARGETS = {"70551", "70553", "73721", "470"}


def _run(name):
    res = land.FileResult(file_id="t", hospital_id="t", sha256="x", mrf_url="u",
                          local_path=str(FIX / name))
    stream, *_ = land.open_payload(FIX / name)
    fmt = land.sniff_stream(stream.peek(4096)[:4096])
    it = land.iter_json if fmt == "json" else land.iter_csv
    recs = list(it(stream, res, TARGETS))
    return res, recs


def test_v3_tall_csv():
    res, recs = _run("v3_tall_example.csv")
    assert res.layout == "cms_csv_tall"
    assert res.header_meta["hospital_name"] == "West Mercy Hospital"
    assert res.records_malformed == 0
    assert recs and all(TARGETS & {r["record"].get("code|1"), r["record"].get("code|2")}
                        for r in recs)


def test_v3_wide_csv_keeps_payer_columns():
    res, recs = _run("v3_wide_example.csv")
    assert res.layout == "cms_csv_wide"
    keys = set().union(*(r["record"].keys() for r in recs))
    assert any(k.endswith("|negotiated_dollar") and k.count("|") == 3 for k in keys)


def test_v3_json_items_and_header():
    res, recs = _run("v3_json_example.json")
    assert res.layout == "cms_json"
    assert res.header_meta["version"] == "3.0.0"
    assert "standard_charge_information" not in res.header_meta
    items = [r for r in recs if r["record_type"] == "json_item"]
    assert items and res.records_retained == len(items)
    assert res.records_total >= len(items)
    assert res.modifiers_total > 0


@pytest.mark.parametrize("value,expected", [
    ("73721", True), (" 73721 ", True), ("0470", True), ("MS-DRG 470", True),
    ("73722", False), (None, False), ("", False)])
def test_code_matches(value, expected):
    assert land.code_matches(value, TARGETS) is expected


def test_parse_txt_multiple_locations():
    body = ("location-name: A\nsource-page-url: https://x/p\nmrf-url: https://x/a.csv\n"
            "contact-name: N\ncontact-email: n@x\n\nlocation-name: B\n"
            "source-page-url: https://x/p\nmrf-url: https://x/b.json\n")
    entries = parse_cms_hpt_txt(body, "x", "https://x/cms-hpt.txt")
    assert [e.location_name for e in entries] == ["A", "B"]
    assert entries[1].mrf_url == "https://x/b.json"
