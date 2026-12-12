# Sticker Shock

Since 2021, US hospitals have had to publish every negotiated rate they hold with every insurer, in machine-readable files (45 CFR 180.50). In practice those files are hard to use. They run to several gigabytes, come in three layouts, and follow the CMS template only loosely. Every hospital system also bends it in its own way.

I wanted to answer one plain question with them: **what does an MRI of the knee (CPT 73721) cost at hospitals near Newark, NJ, and how much does it depend on the insurer?** Answering it properly means turning 27 hospitals' files into one tested table, with every dropped row accounted for.

This repo is that pipeline. A Python step discovers and lands the files. dbt then stages, validates and models them, and a small Next.js site shows the result. It runs fully on a laptop against DuckDB, and the same dbt project targets Snowflake.

## Results (DuckDB run, 2026-12-11)

Every number below comes from `reports/data_quality_report.md`, which `make report` writes from the warehouse and `dbt/target/run_results.json`.

**Coverage**

- 28 hospitals selected in northern NJ and NYC. 27 reached the price table.
- Mount Sinai Hospital answered HTTP 403 to my identified downloader. I recorded that as a finding and did not work around it.
- 20.61 GB of price files downloaded. Nothing was skipped for size: the largest was Hospital for Special Surgery at 4.87 GB of JSON.

**Parsing**

- 39,379,119 MRF records read. 67 were malformed, all in Montefiore's CSV, where the row width does not match the header. That is 99.9998% parsed cleanly.
- 238,056 records carry one of the 70 CMS shoppable-service codes. These become 307,864 rate lines in scope.

**Validation**

- 2,366 rate lines (0.77%) were quarantined by blocking rules before the mart:
  - payer rate missing: 2,174
  - methodology outside the CMS enumeration: 705
  - DRG code with an ambiguous code type: 138
  - the same payer and plan listed twice with different rates: 54
- 51,734 clean lines publish only a percentage or an algorithm, so they have no dollar figure.
- 253,764 negotiated dollar rates made it to the mart.
- 9,940 lines carry a non-blocking warning, mostly Northwell using `gross_charges` instead of `gross_charge`.

**File header compliance**

- 17 header checks run on all 27 files. 14 files fail at least one:
  - 7 do not follow the CMS file naming convention.
  - 4 write `last_updated_on` as MM/DD/YYYY instead of ISO 8601.
  - 2 (Hackensack UMC, Palisades) are dated 2026-12-31, after the run date.
  - 1 (Montefiore) has malformed rows.

**Tests**

- dbt: 90 of 90 data tests pass (generic, dbt-expectations and six singular reconciliation tests).
- dbt build overall: 125 nodes OK, 0 errors.
- Python: 11 parser tests pass against the CMS example files.

**The knee MRI answer**

- All 27 hospitals publish rates for 73721.
- Taking each hospital's median negotiated rate across its payers:
  - middle half of hospitals: $368 to $587 (p75/p25 = 1.6x)
  - median: $512
  - full range: $63 (Maimonides) to $1,270 (HSS)
- Within a single hospital the spread is much wider than between hospitals. Englewood's payer rates run from $72 to $7,783, and St. Joseph's from $283 to $6,443. Which insurer you have matters more than which hospital you pick.

**Spread across all services**

- The service with the widest spread across hospitals (p75/p25 of hospital medians, among services with rates at 5 or more hospitals) is a routine ECG (93000), at 8.9x.

The per-hospital table, the full rule list and the spread for every service are in the report.

## What I would not claim from this

- **These are negotiated rates, not what a patient pays.** Deductibles and coinsurance sit on top.
- **Setting changes the price.** Some hospitals publish 73721 under the setting "both" at far lower rates than their outpatient rows: Maimonides at $63 vs $348, and Montefiore. That may be a professional component, but I did not verify it. The compare page uses the setting with more rates for each hospital, and the spread mart uses the same rule so the two agree.
- **Comparison is per code.** A plan name like "Aetna PPO" is not comparable across hospitals, so I group payers into families with regex rules (`dbt/seeds/payer_families.csv`) and only compare at that level.

## How it works

```
cms-hpt.txt  ->  download  ->  land (stream parse)  ->  bronze (NDJSON.gz)
                                                          |
                         DuckDB read_json / Snowflake COPY INTO VARIANT
                                                          |
   dbt: staging -> intermediate (explode, validate, quarantine) -> marts
                                                          |
                         report.py -> reports/*.md + web/data/*.json -> Next.js
```

### Ingestion (`src/stickershock`)

1. **`discover`** reads `cms-hpt.txt` at each hospital domain root, the discovery file the rule requires. It records every location and MRF URL listed there.
2. **`download`** streams the selected files with a sha256, under a 20 GiB disk budget and a 6 GiB per-file cap. It makes one identified request per file and records the status as data (403, HTML instead of a file, empty body).
3. **`land`** stream-parses each file without loading it into memory: `ijson` for JSON, the csv module for CSV. It detects the CMS layout (CSV tall, CSV wide, JSON) and the version, and handles zip/gzip wrappers, UTF-8 BOMs and cp1252 files.
   - It keeps only records that carry a shoppable-service code, as raw JSON.
   - It counts every record read, retained and malformed, so dbt can reconcile against the source.
4. **`geocode`** places each hospital with the Census geocoder, falling back to Nominatim, so distance from Newark City Hall can be computed.
5. **`load-duckdb`** builds the `bronze` schema. On Snowflake, `snowflake/setup.sql` creates the stage and NDJSON file format, and `snowflake/copy_into.sql` loads the same files into VARIANT columns.

### dbt (`dbt/`)

- **Sources** carry freshness thresholds (warn at 35 days, error at 100).
- **Staging** types the header fields and picks the latest parsed file per hospital.
- **Intermediate**
  - Explodes CSV cells and JSON arrays into one rate line per hospital, code, setting, payer and plan. Wide CSV columns are unpivoted from `standard_charge|payer|plan|negotiated_dollar`.
  - Matches lines to the 70 services by code and code type.
  - Runs 11 blocking rules and 5 warnings. Each rule is a column, so quarantined lines stay queryable in `int_rate_line_issues`.
  - Runs 17 header checks in `int_file_compliance_checks`.
- **Marts**
  - `fct_negotiated_rates`: incremental, delete+insert per hospital, only re-processing hospitals whose file changed.
  - Dimensions for hospitals, services and payers.
  - Price marts per hospital and per payer family, cross-hospital spread, a per-hospital data-quality scorecard, and an issue summary.
- **Snapshots** keep SCD2 history of each hospital's file version and of each rate key's min, max and line count.
- **Tests**
  - Generic: not_null, unique, relationships, accepted_values.
  - dbt-expectations: ranges and row-count checks.
  - Singular, which are the reconciliation tests:
    - every selected hospital has a scorecard row
    - the fact table equals the clean validated lines
    - no quarantined line reaches the mart
    - every rate line traces to a bronze record
    - row accounting adds up per file
    - knee MRI is comparable at 3 or more hospitals
- **Semantic layer**: a semantic model on `fct_negotiated_rates` with count, median, min and max rate metrics, plus a daily time spine.
- **Exposure**: the web UI.
- **Cross-database SQL**: everything that differs between DuckDB and Snowflake goes through dispatch macros in `macros/cross_db.sql`, so the models themselves are dialect-free. That covers JSON access, lateral flatten vs `json_each`, regex, median and percentiles.

### Web (`web/`)

Next.js on port 3107, reading the JSON that `make report` exports to `web/data`. Every page is prerendered at build time, and the per-service data is split into one small file per service (`web/data/by_service/`), so a page only carries the service it shows.

- **Overview:** the knee MRI answer, a search over all 70 services, and the caveats.
- **Compare a procedure** (`/compare/<code>`): one row per hospital with the price strip on a log scale. Filter by insurer family, setting and distance (from Newark City Hall, any hospital, or the browser's own location, which never leaves the device); sort; open a row for the insurer breakdown, gross charge and cash price.
- **Map:** hospitals placed from their geocoded addresses with rings at 5 to 20 miles, shaded by the median rate for the chosen service.
- **By insurer** (`/payers/<code>`): a hospitals by insurer-family matrix shaded against the regional median, and one family's rates lined up across hospitals.
- **Hospitals** (`/hospitals/<id>`): each hospital's file, format, header checks, the count from records to price table, and its median for every service against the regional median.
- **Data quality:** quarantined lines drilled down by rule, hospital and service with sample lines as published, the header-check matrix, and the per-hospital ledger.
- **Method:** the dbt lineage as a clickable diagram with row and test counts, and the DuckDB and Snowflake row counts side by side.

`python -m stickershock web-export` writes the extra view files (per-service prices, geo, quarantine samples, lineage from `dbt/target/manifest.json`, and the Snowflake row counts from `dbt/target_snowflake/run_results.json`); `make report` runs it too.

## Running it

Requires Python 3.12 with [uv](https://docs.astral.sh/uv/) and Node 20 or later.

```bash
make setup          # .venv, the package, dbt and dbt packages
make all            # discover, download (about 21 GB), land, geocode, load, dbt build, report
make freshness      # dbt source freshness
make docs           # dbt docs generate
cd web && npm install && npm run dev   # http://localhost:3107
```

Each step can be run on its own (`make land`, `make build`, ...). `make test-python` runs the parser tests.

**CI** (`.github/workflows/dbt-ci.yml`) runs the parser tests, then `dbt build` on DuckDB against a small real-data sample in `ci/fixtures/bronze`:

- 3 hospitals and 4 codes, cut from the real files by `scripts/make_ci_fixture.py`
- `make ci` runs the same steps locally (125 nodes OK, 0 errors)

**Snowflake.** Copy `.env.example` to `.env` and set the account. Authentication is key-pair: `SNOWFLAKE_PRIVATE_KEY_PATH` points at a key outside the repo. Then:

```bash
snowsql -f snowflake/setup.sql      # database, schemas, stage, file format, raw tables
make snowflake-load                 # PUT bronze files, COPY INTO
make snowflake-build                # dbt build --target snowflake
```

## Status

- **Snowflake matches DuckDB.** On 2026-12-12 I loaded the same bronze files into a Snowflake trial account (X-Small warehouse) and ran `dbt build --target snowflake`: 125 nodes passed with 0 errors and 0 warnings. Row counts in all 7 mart and fact tables are identical to DuckDB (253,764 negotiated rates), and the summed negotiated dollars, percentages and gross charges match to the cent. The numbers in this README come from the DuckDB run.
- **Snapshots hold one version so far.** SCD2 history starts once a hospital republishes its file and the pipeline runs again.
- **Mount Sinai Hospital is missing** because its file is not retrievable without impersonating a browser.

## Repo layout

```
src/stickershock/   ingestion package (discover, download, land, geocode, load, report)
dbt/                dbt project: models, seeds, snapshots, tests, macros, profiles
snowflake/          setup.sql and copy_into.sql
ci/fixtures/        real-data sample for CI
tests/              parser tests against CMS example files
reports/            generated data quality report
web/                Next.js UI
```
