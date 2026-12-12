import Link from "next/link";
import { notFound } from "next/navigation";
import {
  count,
  getChecks,
  getHospitals,
  getHospitalServicePrices,
  getHospitalsLite,
  getIssues,
  getScorecard,
  getServicesLite,
  getSpread,
  label,
  pct,
} from "@/lib/data";
import { pickPerHospital, type HRow } from "@/lib/model";
import HospitalPrices, { type PriceVsRegion } from "./hospital-prices";

export function generateStaticParams() {
  return getHospitals().map((h) => ({ id: h.hospital_id }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const h = getHospitals().find((x) => x.hospital_id === id);
  return { title: h ? `${h.hospital_name}: Sticker Shock` : "Hospital" };
}

const OUTCOME: Record<string, string> = {
  in_mart: "In the price table",
  no_usable_rates: "No usable rates",
  not_parseable: "File did not parse",
  not_retrievable: "File not retrievable",
};

const LAYOUT: Record<string, string> = {
  cms_csv_tall: "CMS CSV, tall",
  cms_csv_wide: "CMS CSV, wide",
  cms_json: "CMS JSON",
};

export default async function HospitalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const h = getHospitals().find((x) => x.hospital_id === id);
  if (!h) notFound();
  const lite = getHospitalsLite().find((x) => x.id === id)!;
  const sc = getScorecard().find((x) => x.hospital_id === id)!;
  const checks = getChecks()
    .filter((c) => c.hospital_id === id)
    .sort(
      (a, b) =>
        Number(a.passed) - Number(b.passed) ||
        a.check_name.localeCompare(b.check_name),
    );
  const issues = getIssues().filter((i) => i.hospital_id === id);

  const services = getServicesLite();
  const spread = new Map(getSpread().map((s) => [s.service_id, s]));
  const hsp = getHospitalServicePrices().filter((r) => r.hospital_id === id);
  const prices: PriceVsRegion[] = [];
  for (const s of services) {
    const rows: HRow[] = hsp
      .filter((r) => r.service_id === s.id)
      .map((r) => ({
        hospital_id: r.hospital_id,
        setting: r.setting as HRow["setting"],
        rate_count: r.rate_count,
        payer_count: r.payer_count,
        min: r.min_negotiated,
        median: r.median_negotiated,
        max: r.max_negotiated,
        gross: r.median_gross_charge,
        cash: r.median_cash_price,
      }));
    const pick = pickPerHospital(rows, s.codeType).get(id);
    const sp = spread.get(s.id);
    if (pick && sp?.median_of_hospital_medians) {
      prices.push({
        id: s.id,
        slug: s.slug,
        label: s.label,
        codes: s.codes,
        category: s.category,
        setting: pick.setting,
        median: pick.median,
        rates: pick.rate_count,
        regional: sp.median_of_hospital_medians,
        hospitals: sp.hospitals_with_rates,
      });
    }
  }

  const ledger = [
    { k: "Records read from the file", v: sc.records_total },
    {
      k: "Records with a shoppable-service code",
      v: sc.records_with_shoppable_codes,
    },
    {
      k: "Rate lines in scope (one per payer and plan)",
      v: sc.rate_lines_in_scope,
    },
    { k: "Rate lines that pass every blocking rule", v: sc.rate_lines_clean },
    {
      k: "Negotiated dollar rates in the price table",
      v: sc.rate_lines_in_mart,
    },
  ];
  const maxLedger = Math.max(...ledger.map((l) => l.v ?? 0), 1);
  const failed = checks.filter((c) => !c.passed);
  let address: string[] = [];
  if (h.hospital_address_published) {
    try {
      const parsed = JSON.parse(h.hospital_address_published);
      address = Array.isArray(parsed) ? parsed : [String(parsed)];
    } catch {
      address = h.hospital_address_published
        .split("|")
        .map((a) => a.trim())
        .filter(Boolean);
    }
  }

  return (
    <>
      <div className="head">
        <p className="kicker">
          <Link href="/hospitals">Hospitals</Link> &middot; {h.state}
          {h.system_name ? ` · ${h.system_name}` : ""}
        </p>
        <h1>{h.hospital_name}</h1>
        <p className="lede">
          {sc.pipeline_outcome === "in_mart" ? (
            <>
              {lite.town ? `${lite.town}, ` : ""}
              {h.miles_from_newark} straight-line miles from Newark City Hall.
              Its file gave {count(sc.rate_lines_in_mart)} negotiated dollar
              rates across {sc.services_in_mart} of the 70 CMS shoppable
              services.
            </>
          ) : (
            <>
              {OUTCOME[sc.pipeline_outcome]}
              {sc.mrf_http_status
                ? `: the file URL answered HTTP ${sc.mrf_http_status}`
                : ""}
              . I record that as a finding and do not work around a refusal, so
              this hospital has no prices here.
            </>
          )}
        </p>
      </div>

      {sc.pipeline_outcome === "in_mart" && (
        <div className="figures">
          <div className="figure">
            <div className="v">{count(sc.records_total)}</div>
            <div className="k">
              records read, {pct(sc.pct_records_parsed_clean, 2)} parsed cleanly
            </div>
          </div>
          <div className="figure">
            <div className="v">{count(sc.rate_lines_quarantined)}</div>
            <div className="k">
              rate lines quarantined of {count(sc.rate_lines_in_scope)}
            </div>
          </div>
          <div className="figure">
            <div className="v">{sc.services_in_mart} / 70</div>
            <div className="k">shoppable services with a dollar rate</div>
          </div>
          <div className="figure">
            <div className={`v${failed.length ? " fail" : ""}`}>
              {sc.header_checks_passed} / {sc.header_checks}
            </div>
            <div className="k">file header checks passed</div>
          </div>
        </div>
      )}

      <section className="two-col">
        <div>
          <h2>The file</h2>
          <dl className="facts facts-list">
            <div>
              <dt>Format</dt>
              <dd>
                {h.layout ? (LAYOUT[h.layout] ?? label(h.layout)) : "none"}
                {h.detected_format &&
                h.detected_format !== "csv" &&
                h.detected_format !== "json"
                  ? ` (delivered as ${h.detected_format})`
                  : ""}
                {h.template_version ? `, template ${h.template_version}` : ""}
              </dd>
            </div>
            <div>
              <dt>Size</dt>
              <dd className="num">
                {h.downloaded_bytes
                  ? `${(h.downloaded_bytes / 1e6).toLocaleString("en-US", { maximumFractionDigits: 0 })} MB`
                  : "not downloaded"}
              </dd>
            </div>
            <div>
              <dt>Last updated (as the file says)</dt>
              <dd className="num">{h.mrf_last_updated_on ?? "unknown"}</dd>
            </div>
            <div>
              <dt>Download</dt>
              <dd>
                {h.download_status ?? ""}
                {h.mrf_http_status ? `, HTTP ${h.mrf_http_status}` : ""}
              </dd>
            </div>
            {h.mrf_url && (
              <div>
                <dt>File URL, from its cms-hpt.txt</dt>
                <dd className="url">
                  <a href={h.mrf_url} rel="nofollow noopener">
                    {h.mrf_url}
                  </a>
                </dd>
              </div>
            )}
            {address.length > 0 && (
              <div>
                <dt>Address published in the file</dt>
                <dd>
                  {address.slice(0, 4).join("; ")}
                  {address.length > 4 ? `; and ${address.length - 4} more` : ""}
                </dd>
              </div>
            )}
          </dl>
        </div>
        {sc.pipeline_outcome === "in_mart" && (
          <div>
            <h2>From file to price table</h2>
            <ol className="ledger">
              {ledger.map((l) => (
                <li key={l.k}>
                  <span className="ledger-k">{l.k}</span>
                  <span className="num ledger-v">{count(l.v)}</span>
                  <span className="ledger-bar" aria-hidden="true">
                    <span
                      style={{
                        width: `${(100 * Math.log10(1 + (l.v ?? 0))) / Math.log10(1 + maxLedger)}%`,
                      }}
                    />
                  </span>
                </li>
              ))}
            </ol>
            <p className="small muted">
              Bars are on a log scale. Between the last two steps,{" "}
              {count(sc.rate_lines_clean_without_dollar)} clean lines published
              only a percentage or an algorithm, so they carry no dollar figure.
              {sc.records_malformed
                ? ` ${count(sc.records_malformed)} records were malformed.`
                : ""}
            </p>
            {issues.length > 0 && (
              <table className="compact">
                <caption>Rules that caught something in this file</caption>
                <thead>
                  <tr>
                    <th>Rule</th>
                    <th>Severity</th>
                    <th className="r">Lines</th>
                    <th className="r">Services</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.map((i) => (
                    <tr key={i.issue_code}>
                      <td>
                        <Link
                          href={`/quality?rule=${i.issue_code}&hospital=${id}#quarantine`}
                        >
                          {label(i.issue_code)}
                        </Link>
                      </td>
                      <td
                        className={
                          i.severity === "blocking" ? "fail" : undefined
                        }
                      >
                        {i.severity}
                      </td>
                      <td className="r num">{count(i.rate_lines_affected)}</td>
                      <td className="r num">{i.services_affected}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>

      {checks.length > 0 && (
        <section>
          <h2>Header checks</h2>
          <p className="small muted">
            17 checks on the file&rsquo;s header and conventions against the CMS
            template.{" "}
            {failed.length === 0
              ? "This file passes all of them."
              : `This file fails ${failed.length}.`}
          </p>
          <ul className="checklist">
            {checks.map((c) => (
              <li key={c.check_name} className={c.passed ? "pass" : "fail"}>
                <span className="mark" aria-hidden="true">
                  {c.passed ? "pass" : "fail"}
                </span>
                <span>{label(c.check_name)}</span>
                <span className="visually-hidden">
                  {c.passed ? "passed" : "failed"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {prices.length > 0 && (
        <section>
          <h2>Its prices against the region</h2>
          <p className="small muted">
            For each service, this hospital&rsquo;s median negotiated rate
            divided by the median across all hospitals that publish one. Left of
            the line is cheaper than the middle hospital, right is dearer.
          </p>
          <HospitalPrices prices={prices} />
        </section>
      )}
    </>
  );
}
