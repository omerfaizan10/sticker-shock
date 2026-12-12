import Link from "next/link";
import {
  count,
  getHospitalsLite,
  getMeta,
  getServiceData,
  getServicesLite,
  getSpread,
  money,
} from "@/lib/data";
import { logTicks, moneyShort } from "@/lib/format";
import { pickPerHospital } from "@/lib/model";
import ServicePicker from "./components/service-picker";

const KNEE = 33; // CPT 73721

const PAGES = [
  {
    href: "/compare/73721",
    title: "Compare a procedure",
    text: "Every hospital's rates for one service, filtered by insurer, setting and distance.",
  },
  {
    href: "/map",
    title: "Map",
    text: "The hospitals placed by their published addresses, shaded by the price of the service you pick.",
  },
  {
    href: "/payers/73721",
    title: "By insurer",
    text: "How one insurer's negotiated rate for the same code moves from hospital to hospital.",
  },
  {
    href: "/hospitals",
    title: "Hospitals",
    text: "One page per hospital: its file, the checks it passed and its prices against the region.",
  },
  {
    href: "/quality",
    title: "Data quality",
    text: "Every quarantined line by rule, hospital and service, and the header checks for each file.",
  },
  {
    href: "/method",
    title: "Method",
    text: "The dbt lineage, the tests, and the DuckDB and Snowflake builds side by side.",
  },
];

export default function Home() {
  const meta = getMeta();
  const t = meta.totals;
  const services = getServicesLite();
  const knee = services.find((s) => s.id === KNEE)!;
  const spread = getSpread().find((s) => s.service_id === KNEE)!;
  const names = new Map(getHospitalsLite().map((h) => [h.id, h.name]));
  const picked = [
    ...pickPerHospital(getServiceData(KNEE).hospitals, knee.codeType).values(),
  ].sort((a, b) => a.median - b.median);
  const lo = picked[0];
  const hi = picked[picked.length - 1];
  const vmin = Math.min(...picked.map((r) => r.median)) * 0.8;
  const vmax = Math.max(...picked.map((r) => r.median)) * 1.25;
  const pos = (v: number) =>
    (100 * (Math.log(v) - Math.log(vmin))) / (Math.log(vmax) - Math.log(vmin));
  const ticks = logTicks(vmin, vmax);
  const englewood = picked.find((r) => r.hospital_id === "englewood_hospital");

  return (
    <>
      <div className="head">
        <p className="kicker">
          Hospital price transparency, northern New Jersey and New York City
        </p>
        <h1>What does a knee MRI cost near Newark?</h1>
        <p className="lede">
          Since 2021, US hospitals have had to publish every rate they negotiate
          with every insurer. I downloaded{" "}
          {(t.bytes_downloaded / 1e9).toFixed(2)} GB of those files from{" "}
          {t.hospitals_selected} hospitals, turned them into one tested price
          table with dbt, and kept count of every line I dropped. This site is
          what came out.
        </p>
      </div>

      <section className="answer">
        <div className="answer-text">
          <p className="kicker">
            {knee.label}, CPT {knee.codes}
          </p>
          <p className="answer-big">
            <span className="num">{money(spread.p25_hospital_median)}</span> to{" "}
            <span className="num">{money(spread.p75_hospital_median)}</span>
          </p>
          <p>
            for the middle half of the {spread.hospitals_with_rates} hospitals,
            taking each hospital&rsquo;s median rate across its insurers. The
            full range runs from {money(lo.median)} at{" "}
            {names.get(lo.hospital_id)} to {money(hi.median)} at{" "}
            {names.get(hi.hospital_id)}.
            {englewood && (
              <>
                {" "}
                Inside one hospital the spread is wider still: Englewood&rsquo;s
                insurer rates run from {money(englewood.min)} to{" "}
                {money(englewood.max)}. Which insurer you have matters more than
                which hospital you pick.
              </>
            )}
          </p>
          <p>
            <Link href="/compare/73721">
              See every hospital and insurer for this scan
            </Link>
          </p>
        </div>
        <figure className="answer-chart">
          <div
            className="onestrip"
            role="img"
            aria-label={`Hospital medians for ${knee.label}, from ${money(lo.median)} to ${money(hi.median)}; the middle half runs from ${money(spread.p25_hospital_median)} to ${money(spread.p75_hospital_median)}.`}
          >
            <span
              className="iqr"
              style={{
                left: `${pos(spread.p25_hospital_median!)}%`,
                width: `${pos(spread.p75_hospital_median!) - pos(spread.p25_hospital_median!)}%`,
              }}
            />
            {ticks.map((v) => (
              <span key={v} className="grid" style={{ left: `${pos(v)}%` }} />
            ))}
            {picked.map((r) => (
              <span
                key={r.hospital_id}
                className={`hosp${r === hi ? " hi" : ""}`}
                style={{ left: `${pos(r.median)}%` }}
                title={`${names.get(r.hospital_id)}: ${money(r.median)}`}
              />
            ))}
            <span
              className="ref"
              style={{ left: `${pos(spread.median_of_hospital_medians!)}%` }}
            />
          </div>
          <div className="onestrip-axis" aria-hidden="true">
            {ticks.map((v) => (
              <span key={v} style={{ left: `${pos(v)}%` }}>
                {moneyShort(v)}
              </span>
            ))}
          </div>
          <figcaption className="small muted">
            One tick per hospital at its median negotiated rate, on a log scale.
            The shaded band is the middle half; the long tick is the median
            across hospitals, {money(spread.median_of_hospital_medians)}.
          </figcaption>
        </figure>
      </section>

      <section>
        <h2>Look up any of the 70 shoppable services</h2>
        <p className="small muted">
          CMS names 70 services every hospital must price. Search by name or by
          CPT or DRG code.
        </p>
        <div className="search-wide">
          <ServicePicker
            services={services}
            hrefBase="/compare"
            labelText="Service"
          />
        </div>
      </section>

      <div className="figures">
        <div className="figure">
          <div className="v">{t.hospitals_in_mart}</div>
          <div className="k">
            hospitals in the price table, of {t.hospitals_selected} selected
          </div>
        </div>
        <div className="figure">
          <div className="v">{count(t.records_read)}</div>
          <div className="k">records read from the files</div>
        </div>
        <div className="figure">
          <div className="v">{count(t.rate_lines_in_mart)}</div>
          <div className="k">negotiated dollar rates in the table</div>
        </div>
        <div className="figure">
          <div className="v">{count(t.rate_lines_quarantined)}</div>
          <div className="k">rate lines quarantined, each one counted</div>
        </div>
      </div>

      <section>
        <h2>Ways in</h2>
        <ol className="index-list">
          {PAGES.map((p, i) => (
            <li key={p.href}>
              <span className="num index-n">
                {String(i + 1).padStart(2, "0")}
              </span>
              <Link href={p.href} className="index-title">
                {p.title}
              </Link>
              <span className="index-text">{p.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2>What I would not claim from this</h2>
        <ul className="claims">
          <li>
            <strong>
              These are negotiated rates, not what a patient pays.
            </strong>{" "}
            Deductibles and coinsurance sit on top.
          </li>
          <li>
            <strong>Setting changes the price.</strong> Some hospitals publish
            73721 under the setting &ldquo;both&rdquo; at far lower rates than
            their outpatient rows, Maimonides at $63 against $348 among them.
            That may be a professional fee only, but I have not verified it.
            Each hospital is compared in the setting where it publishes more
            rates.
          </li>
          <li>
            <strong>Comparison is per code and per insurer family.</strong> A
            plan name like &ldquo;Aetna PPO&rdquo; is not comparable across
            hospitals, so I group payers into families with pattern rules and
            compare at that level.
          </li>
          <li>
            <strong>One hospital is missing.</strong> Mount Sinai Hospital
            answered HTTP 403 to my identified downloader, and I did not work
            around it.
          </li>
        </ul>
      </section>
    </>
  );
}
