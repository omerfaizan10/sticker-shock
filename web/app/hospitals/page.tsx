import {
  getHospitalServicePrices,
  getHospitalsLite,
  getScorecard,
  getServicesLite,
  getSpread,
} from "@/lib/data";
import { median } from "@/lib/format";
import { pickPerHospital, type HRow } from "@/lib/model";
import HospitalTable, { type HospitalSummary } from "./hospital-table";

export const metadata = { title: "Hospitals: Sticker Shock" };

export default function HospitalsPage() {
  const lite = new Map(getHospitalsLite().map((h) => [h.id, h]));
  const services = getServicesLite();
  const spread = new Map(getSpread().map((s) => [s.service_id, s]));
  const all = getHospitalServicePrices();
  const ratios = new Map<string, number[]>();
  for (const s of services) {
    const sp = spread.get(s.id);
    if (!sp?.median_of_hospital_medians || sp.hospitals_with_rates < 5)
      continue;
    const rows: HRow[] = all
      .filter((r) => r.service_id === s.id)
      .map((r) => ({
        hospital_id: r.hospital_id,
        setting: r.setting as HRow["setting"],
        rate_count: r.rate_count,
        payer_count: r.payer_count,
        min: r.min_negotiated,
        median: r.median_negotiated,
        max: r.max_negotiated,
        gross: null,
        cash: null,
      }));
    for (const [hid, r] of pickPerHospital(rows, s.codeType)) {
      if (!ratios.has(hid)) ratios.set(hid, []);
      ratios.get(hid)!.push(r.median / sp.median_of_hospital_medians);
    }
  }
  const rows: HospitalSummary[] = getScorecard().map((c) => ({
    id: c.hospital_id,
    name: c.hospital_name,
    town: lite.get(c.hospital_id)?.town ?? null,
    state: c.state,
    miles: c.miles_from_newark,
    outcome: c.pipeline_outcome,
    layout: c.layout,
    sizeMb: c.downloaded_bytes ? c.downloaded_bytes / 1e6 : null,
    services: c.services_in_mart,
    rates: c.rate_lines_in_mart,
    quarantined: c.rate_lines_quarantined,
    checksPassed: c.header_checks_passed,
    checks: c.header_checks,
    typicalRatio: median(ratios.get(c.hospital_id) ?? []),
    ratioServices: ratios.get(c.hospital_id)?.length ?? 0,
  }));

  return (
    <>
      <div className="head">
        <p className="kicker">Hospitals</p>
        <h1>28 hospitals, 27 files that made it</h1>
        <p className="lede">
          Every hospital I selected in northern New Jersey and New York City,
          with what its file gave and how its prices sit against the region. The
          typical ratio is the median, across services published by 5 or more
          hospitals, of this hospital&rsquo;s median rate divided by the median
          across hospitals. Select a column heading to sort.
        </p>
      </div>
      <section>
        <HospitalTable rows={rows} />
      </section>
    </>
  );
}
