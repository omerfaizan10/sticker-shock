# Sticker Shock: hospital price transparency pipeline.
# `make all` reproduces every reported number from the public files.
PY      := .venv/bin/python
# dbt runs from inside dbt/ so the relative DuckDB path in profiles.yml resolves
DBT     := cd dbt && ../.venv/bin/dbt
DBTARGS := --profiles-dir .

.PHONY: setup discover download land geocode load deps build freshness docs report all \
        test-python ci-fixture ci snowflake-load snowflake-build web clean-warehouse

setup:
	uv venv --python 3.12 .venv
	uv pip install --python $(PY) -e ".[dbt,snowflake,dev]"
	cd dbt && ../.venv/bin/dbt deps --profiles-dir .

discover:          ## read cms-hpt.txt for every domain in config/hospital_domains.csv
	$(PY) -m stickershock discover

download:          ## stream selected MRFs to data/raw (20 GB budget, see config.py)
	$(PY) -m stickershock download

land:              ## parse raw MRFs into bronze NDJSON
	$(PY) -m stickershock land

geocode:
	$(PY) -m stickershock geocode

load:              ## rebuild the DuckDB bronze schema from data/bronze
	$(PY) -m stickershock load-duckdb

deps:
	$(DBT) deps $(DBTARGS)

build: deps        ## seeds, models, snapshots and every test
	$(DBT) build $(DBTARGS)

freshness:
	$(DBT) source freshness $(DBTARGS)

docs:
	$(DBT) docs generate $(DBTARGS)

report:            ## export marts for the web UI and write reports/data_quality_report.md
	$(PY) -m stickershock report

all: discover download land geocode load build report

test-python:
	$(PY) -m pytest -q

ci-fixture:        ## cut the small real sample used by GitHub Actions
	$(PY) scripts/make_ci_fixture.py

ci:                ## what the GitHub Actions job runs, locally
	rm -f data/ci.duckdb
	$(PY) -c "from pathlib import Path; from stickershock.warehouse import load_duckdb; load_duckdb(Path('data/ci.duckdb'), Path('ci/fixtures/bronze'))"
	cd dbt && DBT_TARGET=ci DBT_TARGET_PATH=target_ci ../.venv/bin/dbt build --profiles-dir .

snowflake-load:    ## needs SNOWFLAKE_* env vars and snowflake/setup.sql run once
	$(PY) -m stickershock load-snowflake

snowflake-build:
	cd dbt && DBT_TARGET=snowflake ../.venv/bin/dbt build --profiles-dir .

web:
	cd web && npm install && npm run dev

clean-warehouse:
	rm -f data/warehouse.duckdb data/ci.duckdb
