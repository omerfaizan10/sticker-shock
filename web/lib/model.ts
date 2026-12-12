// Types and selection rules shared by server pages and client views.

export type Setting = "inpatient" | "outpatient" | "both";

export type ServiceLite = {
  id: number;
  slug: string;
  label: string;
  codes: string;
  codeType: string;
  category: string;
};

/** One hospital, service and setting from mart_hospital_service_prices. */
export type HRow = {
  hospital_id: string;
  setting: Setting;
  rate_count: number;
  payer_count: number;
  min: number;
  median: number;
  max: number;
  gross: number | null;
  cash: number | null;
};

/** One hospital, service, setting and payer family from mart_payer_service_prices. */
export type PRow = {
  hospital_id: string;
  setting: Setting;
  family: string;
  rate_count: number;
  plan_count: number;
  min: number;
  median: number;
  max: number;
};

export type HospitalLite = {
  id: string;
  name: string;
  state: string;
  town: string | null;
  lat: number | null;
  lon: number | null;
  milesFromNewark: number | null;
  fileDate: string | null;
};

export const UNMAPPED = "Other / unmapped";

/** The settings a service is compared in: CPT in outpatient or both, MS-DRG in inpatient or both. */
export function comparableSettings(codeType: string): Setting[] {
  return codeType === "MS-DRG" ? ["inpatient", "both"] : ["outpatient", "both"];
}

/**
 * One row per hospital: among the comparable settings, the one with more rates,
 * ties to the alphabetically first setting. Same rule as mart_service_spread.
 */
export function pickPerHospital(
  rows: HRow[],
  codeType: string,
): Map<string, HRow> {
  const wanted = comparableSettings(codeType);
  const out = new Map<string, HRow>();
  for (const r of rows) {
    if (!wanted.includes(r.setting)) continue;
    const cur = out.get(r.hospital_id);
    if (
      !cur ||
      r.rate_count > cur.rate_count ||
      (r.rate_count === cur.rate_count && r.setting < cur.setting)
    ) {
      out.set(r.hospital_id, r);
    }
  }
  return out;
}

export function serviceSlug(codes: string): string {
  return codes.split(",")[0].trim();
}
