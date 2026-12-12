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

const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = new Intl.NumberFormat("en-US");

export function money(v: number | null | undefined): string {
  if (v === null || v === undefined) return "";
  return v < 100 ? usd2.format(v) : usd0.format(v);
}

export function count(v: number | null | undefined): string {
  if (v === null || v === undefined) return "";
  return int.format(v);
}

export function pct(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined) return "";
  return `${v.toFixed(digits)}%`;
}

export function label(code: string): string {
  return code.replaceAll("_", " ");
}
