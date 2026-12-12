import { readFileSync } from "node:fs";
import path from "node:path";

// JSON written by `python -m stickershock report` from the dbt marts.
const DATA_DIR = path.join(process.cwd(), "data");

function load<T>(name: string): T {
  return JSON.parse(readFileSync(path.join(DATA_DIR, `${name}.json`), "utf8")) as T;
}

export type Service = {
  service_id: number;
  category: string;
  code_type: string;
  codes: string;
  cms_description: string;
  short_label: string;
};

export type Hospital = {
  hospital_id: string;
  hospital_name: string;
  state: string;
  system_name: string | null;
  miles_from_newark: number | null;
  mrf_url: string | null;
  mrf_last_updated_on: string | null;
  template_version: string | null;
  layout: string | null;
  detected_format: string | null;
  download_status: string | null;
  mrf_http_status: number | null;
  downloaded_bytes: number | null;
  hospital_address_published: string | null;
};

export type HospitalServicePrice = {
  hospital_id: string;
  hospital_name: string;
  state: string;
  service_id: number;
  setting: string;
  rate_count: number;
  payer_count: number;
  min_negotiated: number;
  median_negotiated: number;
  max_negotiated: number;
  median_gross_charge: number | null;
  median_cash_price: number | null;
  miles_from_newark: number | null;
  mrf_last_updated_on: string | null;
};

export type PayerServicePrice = {
  hospital_id: string;
  service_id: number;
  setting: string;
  payer_family: string;
  rate_count: number;
  plan_count: number;
  min_negotiated: number;
  median_negotiated: number;
  max_negotiated: number;
};

export type Spread = {
  service_id: number;
  short_label: string;
  codes: string;
  hospitals_with_rates: number;
  lowest_hospital_median: number | null;
  median_of_hospital_medians: number | null;
  highest_hospital_median: number | null;
  p25_hospital_median: number | null;
  p75_hospital_median: number | null;
  p75_to_p25_ratio: number | null;
  high_to_low_ratio: number | null;
};

export type Scorecard = {
  hospital_id: string;
  hospital_name: string;
  state: string;
  system_name: string | null;
  miles_from_newark: number | null;
  mrf_url: string | null;
  download_status: string | null;
  mrf_http_status: number | null;
  downloaded_bytes: number | null;
  layout: string | null;
  template_version: string | null;
  mrf_last_updated_on: string | null;
  parse_status: string | null;
  parse_error: string | null;
  records_total: number | null;
  records_malformed: number | null;
  pct_records_parsed_clean: number | null;
  records_with_shoppable_codes: number | null;
  rate_lines_in_scope: number;
  rate_lines_clean: number;
  rate_lines_quarantined: number;
  rate_lines_in_mart: number;
  rate_lines_clean_without_dollar: number;
  rate_lines_with_warnings: number;
  pct_rate_lines_clean: number | null;
  services_in_mart: number;
  header_checks: number | null;
  header_checks_passed: number | null;
  header_checks_failed: string | null;
  pipeline_outcome: string;
};

export type Issue = {
  hospital_id: string;
  hospital_name: string;
  issue_code: string;
  severity: "blocking" | "warning";
  rate_lines_affected: number;
  services_affected: number;
};

export type Check = {
  hospital_id: string;
  hospital_name: string;
  check_name: string;
  passed: boolean;
};

export type Meta = {
  exported_at: string;
  totals: Record<string, number>;
  tests: {
    generated_at?: string;
    dbt_version?: string;
    tests_total?: number;
    tests_by_status?: Record<string, number>;
    non_passing_tests?: { test: string; status: string; failures: number | null }[];
    nodes_by_type?: Record<string, number>;
  };
};

export const getServices = () => load<Service[]>("services");
export const getHospitals = () => load<Hospital[]>("hospitals");
export const getHospitalServicePrices = () => load<HospitalServicePrice[]>("hospital_service_prices");
export const getPayerServicePrices = () => load<PayerServicePrice[]>("payer_service_prices");
export const getSpread = () => load<Spread[]>("service_spread");
export const getScorecard = () => load<Scorecard[]>("scorecard");
export const getIssues = () => load<Issue[]>("issues");
export const getChecks = () => load<Check[]>("compliance");
export const getMeta = () => load<Meta>("meta");

export { money, count, pct, label } from "./format";

/* ---------- views for the multi-page UI ---------- */

import { serviceSlug, type HRow, type PRow, type ServiceLite, type HospitalLite, type Setting } from "./model";

type ByServiceFile = {
  service_id: number;
  hospitals: [string, Setting, number, number, number, number, number, number | null, number | null][];
  payers: [string, Setting, string, number, number, number, number, number][];
};

export function getServiceData(serviceId: number): { hospitals: HRow[]; payers: PRow[] } {
  const raw = JSON.parse(
    readFileSync(path.join(DATA_DIR, "by_service", `${serviceId}.json`), "utf8"),
  ) as ByServiceFile;
  return {
    hospitals: raw.hospitals.map(([hospital_id, setting, rate_count, payer_count, min, median, max, gross, cash]) => ({
      hospital_id, setting, rate_count, payer_count, min, median, max, gross, cash,
    })),
    payers: raw.payers.map(([hospital_id, setting, family, rate_count, plan_count, min, median, max]) => ({
      hospital_id, setting, family, rate_count, plan_count, min, median, max,
    })),
  };
}

export function getServicesLite(): ServiceLite[] {
  return getServices().map((s) => ({
    id: s.service_id,
    slug: serviceSlug(s.codes),
    label: s.short_label,
    codes: s.codes,
    codeType: s.code_type,
    category: s.category,
  }));
}

export function serviceBySlug(slug: string): ServiceLite | undefined {
  return getServicesLite().find((s) => s.slug === slug);
}

export type Geo = {
  origin: { label: string; lat: number; lon: number; address: string };
  hospitals: {
    hospital_id: string;
    lat: number;
    lon: number;
    miles_from_newark: number;
    address_published: string | null;
    address_matched: string | null;
  }[];
};
export const getGeo = () => load<Geo>("geo");

/** Town from the geocoder's matched address (Census or Nominatim format). */
function townOf(matched: string | null): string | null {
  if (!matched) return null;
  const parts = matched.split(",").map((p) => p.trim());
  const county = parts.findIndex((p) => / County$/.test(p));
  const raw = county > 0 ? parts[county - 1] : parts.length >= 3 ? parts[parts.length - 3] : null;
  if (!raw) return null;
  return raw.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

export function getHospitalsLite(): HospitalLite[] {
  const geo = new Map(getGeo().hospitals.map((g) => [g.hospital_id, g]));
  return getHospitals()
    .map((h) => {
      const g = geo.get(h.hospital_id);
      return {
        id: h.hospital_id,
        name: h.hospital_name,
        state: h.state,
        town: townOf(g?.address_matched ?? null),
        lat: g?.lat ?? null,
        lon: g?.lon ?? null,
        milesFromNewark: h.miles_from_newark,
        fileDate: h.mrf_last_updated_on,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export type Quarantine = {
  by_service: [string, string, "blocking" | "warning", number, number][];
  distinct_lines: [string, "blocking" | "warning", number][];
  blocking_combos: [string, string, number][];
  sample_cols: string[];
  samples: (string | null)[][];
};
export const getQuarantine = () => load<Quarantine>("quarantine");

export type LineageNode = {
  id: string;
  name: string;
  type: string;
  layer: string;
  materialized: string | null;
  description: string;
  depends_on: string[];
  rows: number | null;
  tests: number;
  tests_by_kind: Record<string, number>;
};
export type Lineage = {
  dbt_version: string;
  tests_total: number;
  tests_by_kind: Record<string, number>;
  singular_tests: { name: string; refs: string[] }[];
  nodes: LineageNode[];
};
export const getLineage = () => load<Lineage>("lineage");

export type Parity = {
  snowflake_build_at: string;
  snowflake_dbt_version: string;
  snowflake_tests_by_status: Record<string, number>;
  snowflake_nodes_by_type: Record<string, number>;
  tables: { table: string; duckdb_rows: number; snowflake_rows: number | null }[];
  duckdb_sums: { negotiated_dollar: number; negotiated_percentage: number; gross_charge: number };
};
export const getParity = () => load<Parity>("parity");
