import {
  count,
  getChecks,
  getIssues,
  getMeta,
  getScorecard,
  label,
  pct,
} from "@/lib/data";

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
  const issues = getIssues();
  const checks = getChecks();

  const issueTotals = new Map<
    string,
    { severity: string; lines: number; hospitals: Set<string> }
  >();
  for (const i of issues) {
    const cur = issueTotals.get(i.issue_code) ?? {
      severity: i.severity,
      lines: 0,
      hospitals: new Set<string>(),
    };
    cur.lines += i.rate_lines_affected;
    cur.hospitals.add(i.hospital_id);
    issueTotals.set(i.issue_code, cur);
  }
  const issueRows = [...issueTotals.entries()].sort((a, b) =>
    a[1].severity === b[1].severity
      ? b[1].lines - a[1].lines
      : a[1].severity === "blocking"
        ? -1
        : 1,
  );

  const checkNames = [...new Set(checks.map((c) => c.check_name))];
  const checkRows = checkNames
    .map((name) => {
      const rows = checks.filter((c) => c.check_name === name);
      const failing = rows.filter((c) => !c.passed).map((c) => c.hospital_name);
      return { name, total: rows.length, failing };
    })
    .sort(
      (a, b) =>
        b.failing.length - a.failing.length || a.name.localeCompare(b.name),
    );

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

      <section>
        <h2>Per hospital</h2>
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
                    {c.hospital_name}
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

      <section>
        <h2>Rules that caught something</h2>
        <p className="small muted">
          Blocking rules keep a line out of the price table. Warnings are
          counted and the line stays.
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Rule</th>
                <th>Severity</th>
                <th className="r">Rate lines</th>
                <th className="r">Hospitals</th>
              </tr>
            </thead>
            <tbody>
              {issueRows.map(([code, v]) => (
                <tr key={code}>
                  <td>{label(code)}</td>
                  <td
                    className={v.severity === "blocking" ? "fail" : undefined}
                  >
                    {v.severity}
                  </td>
                  <td className="r num">{count(v.lines)}</td>
                  <td className="r num">{v.hospitals.size}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>File header checks</h2>
        <p className="small muted">
          One check per required header element or file convention, on each
          parsed file.
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Check</th>
                <th className="r">Files failing</th>
                <th>Which</th>
              </tr>
            </thead>
            <tbody>
              {checkRows.filter((r) => r.failing.length > 0).map((r) => (
                <tr key={r.name}>
                  <td>{label(r.name)}</td>
                  <td className={`r num${r.failing.length ? " fail" : ""}`}>
                    {r.failing.length} / {r.total}
                  </td>
                  <td className="small">{r.failing.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small">
          Passed by every parsed file:{" "}
          {checkRows
            .filter((r) => r.failing.length === 0)
            .map((r) => label(r.name))
            .join(", ")}
          .
        </p>
        <p className="small muted">
          Last dbt build:{" "}
          {meta.tests.generated_at?.slice(0, 19).replace("T", " ")} UTC, dbt{" "}
          {meta.tests.dbt_version}. Test status counts:{" "}
          {Object.entries(status)
            .map(([k, v]) => `${k} ${v}`)
            .join(", ")}
          .
        </p>
      </section>
    </>
  );
}
