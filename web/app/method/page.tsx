import { count, getLineage, getMeta, getParity } from "@/lib/data";

const cents = (v: number) => `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
import Lineage from "./lineage";

export const metadata = { title: "Method: Sticker Shock" };

const KIND_GROUP: Record<string, string> = {
  not_null: "generic",
  unique: "generic",
  accepted_values: "generic",
  relationships: "generic",
  singular: "singular",
};

export default function MethodPage() {
  const lineage = getLineage();
  const parity = getParity();
  const meta = getMeta();
  const groups = { generic: 0, package: 0, singular: 0 };
  for (const [k, v] of Object.entries(lineage.tests_by_kind)) {
    const g = KIND_GROUP[k] ?? "package";
    groups[g as keyof typeof groups] += v;
  }
  const models = lineage.nodes.filter((n) => n.type === "model").length;
  const allMatch = parity.tables.every((t) => t.duckdb_rows === t.snowflake_rows);
  const sfNodes = Object.entries(parity.snowflake_nodes_by_type)
    .filter(([k]) => k !== "exposure")
    .reduce((n, [, v]) => n + v, 0);
  return (
    <>
      <div className="head">
        <p className="kicker">Method</p>
        <h1>How the numbers are made</h1>
        <p className="lede">
          I wanted to answer a plain question, what a knee MRI costs at
          hospitals near Newark and for which insurer, from the files hospitals
          are legally required to publish. Most of the work is in making those
          files agree.
        </p>
      </div>
      <section>
        <h2>The dbt project, layer by layer</h2>
        <p className="small muted">
          {models} models, {lineage.nodes.filter((n) => n.type === "seed").length} seeds,{" "}
          {lineage.nodes.filter((n) => n.type === "snapshot").length} snapshots and{" "}
          {lineage.nodes.filter((n) => n.type === "source").length} bronze sources. Select any node to see what feeds it,
          what is built from it, its row count in DuckDB and the tests attached to it.
        </p>
        <Lineage nodes={lineage.nodes} />
      </section>

      <section className="two-col">
        <div>
          <h2>{lineage.tests_total} data tests</h2>
          <p className="small muted">
            All {meta.tests.tests_by_status?.pass ?? 0} passed on the last DuckDB build and all{" "}
            {parity.snowflake_tests_by_status.pass ?? 0} on Snowflake.
          </p>
          <table className="compact">
            <tbody>
              <tr>
                <th scope="row">Generic (not null, unique, accepted values, relationships)</th>
                <td className="r num">{groups.generic}</td>
              </tr>
              <tr>
                <th scope="row">From dbt-utils and dbt-expectations (ranges, row counts, combinations)</th>
                <td className="r num">{groups.package}</td>
              </tr>
              <tr>
                <th scope="row">Singular reconciliation tests</th>
                <td className="r num">{groups.singular}</td>
              </tr>
            </tbody>
          </table>
          <ul className="small plain-list">
            {lineage.singular_tests.map((t) => (
              <li key={t.name} className="num">
                {t.name}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>DuckDB and Snowflake agree</h2>
          <p className="small muted">
            On {parity.snowflake_build_at.slice(0, 10)} I loaded the same bronze files into a Snowflake trial account and ran{" "}
            <span className="num">dbt build --target snowflake</span>: {sfNodes} nodes, 0 errors. Row counts on the Snowflake
            side are the ones dbt reported for that build.
          </p>
          <table className="compact">
            <thead>
              <tr>
                <th>Table</th>
                <th className="r">DuckDB</th>
                <th className="r">Snowflake</th>
                <th className="r">Match</th>
              </tr>
            </thead>
            <tbody>
              {parity.tables.map((t) => (
                <tr key={t.table}>
                  <td className="num">{t.table}</td>
                  <td className="r num">{count(t.duckdb_rows)}</td>
                  <td className="r num">{count(t.snowflake_rows)}</td>
                  <td className={`r${t.duckdb_rows === t.snowflake_rows ? "" : " fail"}`}>
                    {t.duckdb_rows === t.snowflake_rows ? "same" : "differs"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small">
            {allMatch ? "All 7 tables have identical row counts. " : ""}I also summed the fact table on both sides and the
            totals matched to the cent: negotiated dollars{" "}
            <span className="num">{cents(parity.duckdb_sums.negotiated_dollar)}</span>, gross charges{" "}
            <span className="num">{cents(parity.duckdb_sums.gross_charge)}</span>, and negotiated percentages{" "}
            <span className="num">{parity.duckdb_sums.negotiated_percentage.toLocaleString("en-US")}</span> (figures shown
            from DuckDB). The models have no dialect-specific SQL: JSON access, flattening, regex, medians and percentiles go
            through dispatch macros.
          </p>
        </div>
      </section>

      <section className="notes">
        <p>
          <strong>Finding the files.</strong> 45 CFR 180.50 requires each
          hospital to post a text file named cms-hpt.txt at the root of its
          website, listing each location, the page that hosts its file and a
          direct link to it. I read that file for every hospital system on my
          list instead of scraping web pages.
        </p>
        <p>
          <strong>Downloading.</strong> Files are streamed to disk with a 20 GB
          budget. A hospital whose file returns an error is recorded as not
          retrievable. I do not try to get around a refusal.
        </p>
        <p>
          <strong>Landing.</strong> CSV files (tall and wide CMS templates) and
          JSON files are read in one streaming pass. Every record is counted.
          Records carrying one of the 70 CMS shoppable-service codes are kept
          exactly as published in a bronze layer.
        </p>
        <p>
          <strong>Modelling.</strong> dbt turns bronze into one rate line per
          payer and plan. Wide CSV columns such as
          standard_charge|Aetna|PPO|negotiated_dollar are unpivoted in SQL, and
          JSON is flattened through adapter macros so the same models run on
          DuckDB and Snowflake.
        </p>
        <p>
          <strong>Rules.</strong> Each line is checked against the CMS data
          dictionary: valid code type, setting and methodology, numeric and
          positive dollar amounts, a rate for every listed payer, no conflicting
          duplicate rates. Lines that fail a blocking rule are quarantined and
          counted, never silently dropped.
        </p>
        <p>
          <strong>Comparing.</strong> A hospital&rsquo;s price for a service is
          the median of its clean negotiated dollar rates across payers and
          plans. Payer names are grouped into families with a short list of
          patterns, and names that match nothing are labelled as unmapped rather
          than guessed.
        </p>
        <p>
          <strong>Limits.</strong> These are contracted rates, not patient
          bills. Hospitals bundle services differently, so one hospital&rsquo;s
          rate for a code may cover more or less than another&rsquo;s. Distance
          is straight-line miles from Newark City Hall to the address each
          hospital publishes in its own file.
        </p>
        <p>
          <strong>History.</strong> dbt snapshots keep each hospital&rsquo;s
          file version and every rate as a slowly changing dimension, so a price
          change between file versions is kept with the dates it was valid.
        </p>
      </section>
    </>
  );
}
