import Link from "next/link";
import {
  count,
  getChecks,
  getMeta,
  getQuarantine,
  getScorecard,
  getServicesLite,
  label,
  pct,
} from "@/lib/data";
import ComplianceMatrix from "./compliance-matrix";
import QuarantineDrill from "./quarantine-drill";

export const metadata = { title: "Data quality: Sticker Shock" };

const OUTCOME: Record<string, string> = {
  in_mart: "in price table",
  no_usable_rates: "no usable rates",
  not_parseable: "file did not parse",
  not_retrievable: "file not retrievable",
};

export default function QualityPage() {
  const meta = getMeta();
  const t = meta.totals;
  const cards = getScorecard().sort((a, b) =>
    a.hospital_name.localeCompare(b.hospital_name),
  );
  const checks = getChecks();
  const q = getQuarantine();
  const hospitalNames = Object.fromEntries(cards.map((c) => [c.hospital_id, c.hospital_name]));
  const serviceNames = Object.fromEntries(getServicesLite().map((s) => [s.id, { label: s.label, codes: s.codes, slug: s.slug }]));
  const ruleHits = q.by_service.filter((r) => r[2] === "blocking").reduce((n, r) => n + r[4], 0);

  const status = meta.tests.tests_by_status ?? {};

  return (
    <>
      <div className="head">
        <p className="kicker">Reconciliation</p>
        <h1>
          What it took to get from {t.hospitals_selected} files to one table
        </h1>
        <p className="lede">
          Every selected hospital is accounted for here, including the ones that
          never made it into the price table. Rate lines that break a CMS rule
          are quarantined before the mart and counted below.
        </p>
      </div>

      <div className="figures">
        <div className="figure">
          <div className="v">
            {t.hospitals_in_mart} of {t.hospitals_selected}
          </div>
          <div className="k">hospitals in the price table</div>
        </div>
        <div className="figure">
          <div className="v">{count(t.records_read)}</div>
          <div className="k">
            MRF records read; {count(t.records_malformed)} malformed rows
          </div>
        </div>
        <div className="figure">
          <div className="v">{count(t.rate_lines_quarantined)}</div>
          <div className="k">
            rate lines quarantined of {count(t.rate_lines_in_scope)} in scope
          </div>
        </div>
        <div className="figure">
          <div className="v">
            {count(status.pass ?? 0)} of {count(meta.tests.tests_total ?? 0)}
          </div>
          <div className="k">dbt tests passing on the last build</div>
        </div>
      </div>

      <section id="quarantine">
        <h2>Quarantined and flagged lines</h2>
        <p className="small muted">
          {count(t.rate_lines_quarantined)} distinct lines were quarantined by blocking rules, but the rules fired{" "}
          {count(ruleHits)} times, because one line can break several. Pick a rule, then a hospital, to see which services
          it hit and the lines as the file published them.
        </p>
        <QuarantineDrill
          byService={q.by_service}
          combos={q.blocking_combos}
          sampleCols={q.sample_cols}
          samples={q.samples}
          hospitals={hospitalNames}
          services={serviceNames}
        />
      </section>

      <section id="checks">
        <h2>File header checks</h2>
        <p className="small muted">
          17 checks per parsed file: required header elements, the CMS file naming convention, date format and plausibility,
          template version and row integrity. Two files are dated 2026-12-31, after my run date.
        </p>
        <ComplianceMatrix checks={checks} />
        <p className="small muted">
          Last dbt build: {meta.tests.generated_at?.slice(0, 19).replace("T", " ")} UTC, dbt {meta.tests.dbt_version}. Test
          status counts:{" "}
          {Object.entries(status)
            .map(([k, v]) => `${k} ${v}`)
            .join(", ")}
          .
        </p>
      </section>
      <section id="ledger">
        <h2>Per hospital, from file to table</h2>
        <p className="small muted">
          Records are rows of a CSV file or items of a JSON file. Lines are one
          payer and plan rate for a CMS shoppable service. &ldquo;No
          dollar&rdquo; lines are clean but published only as a percentage or an
          algorithm.
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Hospital</th>
                <th>Outcome</th>
                <th>File</th>
                <th className="r">Records</th>
                <th className="r">Parsed</th>
                <th className="r">Lines</th>
                <th className="r">Quarantined</th>
                <th className="r">No dollar</th>
                <th className="r">In table</th>
                <th className="r">Services</th>
                <th>Header checks</th>
              </tr>
            </thead>
            <tbody>
              {cards.map((c) => (
                <tr key={c.hospital_id}>
                  <td>
                    <Link href={`/hospitals/${c.hospital_id}`}>{c.hospital_name}</Link>
                    <span className="sub">{c.system_name ?? c.state}</span>
                  </td>
                  <td
                    className={
                      c.pipeline_outcome === "in_mart" ? undefined : "fail"
                    }
                  >
                    {OUTCOME[c.pipeline_outcome] ?? c.pipeline_outcome}
                    {c.mrf_http_status && c.mrf_http_status >= 400 ? (
                      <span className="sub">HTTP {c.mrf_http_status}</span>
                    ) : null}
                  </td>
                  <td>
                    {c.layout ? label(c.layout) : ""}
                    <span className="sub num">
                      {c.downloaded_bytes
                        ? `${(c.downloaded_bytes / 1e6).toFixed(0)} MB`
                        : ""}
                      {c.mrf_last_updated_on
                        ? `, ${c.mrf_last_updated_on}`
                        : ""}
                    </span>
                  </td>
                  <td className="r num">{count(c.records_total)}</td>
                  <td className="r num">
                    {pct(c.pct_records_parsed_clean, 2)}
                  </td>
                  <td className="r num">{count(c.rate_lines_in_scope)}</td>
                  <td
                    className={`r num${c.rate_lines_quarantined > 0 ? " fail" : ""}`}
                  >
                    {count(c.rate_lines_quarantined)}
                  </td>
                  <td className="r num">
                    {count(c.rate_lines_clean_without_dollar)}
                  </td>
                  <td className="r num">{count(c.rate_lines_in_mart)}</td>
                  <td className="r num">{c.services_in_mart} / 70</td>
                  <td>
                    {c.header_checks ? (
                      <span className="num">
                        {c.header_checks_passed}/{c.header_checks}
                      </span>
                    ) : (
                      ""
                    )}
                    {c.header_checks_failed ? (
                      <span className="sub fail">
                        {label(c.header_checks_failed)}
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

    </>
  );
}
