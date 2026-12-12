"use client";
import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import {
  count,
  logTicks,
  median,
  miles,
  money,
  moneyShort,
  quantile,
  ratio,
} from "@/lib/format";
import {
  comparableSettings,
  pickPerHospital,
  UNMAPPED,
  type HospitalLite,
  type HRow,
  type PRow,
  type ServiceLite,
  type Setting,
} from "@/lib/model";
import OriginControl, { type Origin } from "../../components/origin-control";

type SettingMode = "auto" | Setting;
type Sort = "price" | "distance" | "name";

type Row = {
  h: HospitalLite;
  setting: Setting;
  min: number;
  median: number;
  max: number;
  rates: number;
  payers: number | null;
  plans: number | null;
  gross: number | null;
  cash: number | null;
  dist: number | null;
  families: PRow[];
};

const MILE_STEPS = [5, 10, 15, 20, 25];

export default function CompareView({
  service,
  hospitals,
  hRows,
  pRows,
  origin: newark,
  spread,
}: {
  service: ServiceLite;
  hospitals: HospitalLite[];
  hRows: HRow[];
  pRows: PRow[];
  origin: { lat: number; lon: number };
  spread: {
    hospitals: number;
    median: number | null;
    p25: number | null;
    p75: number | null;
  } | null;
}) {
  const [mode, setMode] = useState<SettingMode>("auto");
  const [family, setFamily] = useState<string>("all");
  const [origin, setOrigin] = useState<Origin>({
    key: "newark",
    label: "Newark City Hall",
    ...newark,
  });
  const [within, setWithin] = useState<number | null>(null);
  const [sort, setSort] = useState<Sort>("price");
  const [open, setOpen] = useState<string | null>(null);
  const [asTable, setAsTable] = useState(false);

  const byId = useMemo(
    () => new Map(hospitals.map((h) => [h.id, h])),
    [hospitals],
  );
  const settingsPresent = useMemo(
    () => new Set(hRows.map((r) => r.setting)),
    [hRows],
  );
  const familyOptions = useMemo(() => {
    const c = new Map<string, Set<string>>();
    for (const p of pRows) {
      if (!c.has(p.family)) c.set(p.family, new Set());
      c.get(p.family)!.add(p.hospital_id);
    }
    return [...c.entries()]
      .map(([f, s]) => ({ f, n: s.size }))
      .sort((a, b) => b.n - a.n || a.f.localeCompare(b.f));
  }, [pRows]);

  // one row per hospital under the current setting mode
  const base = useMemo(() => {
    let chosen: HRow[];
    if (mode === "auto")
      chosen = [...pickPerHospital(hRows, service.codeType).values()];
    else chosen = hRows.filter((r) => r.setting === mode);
    return chosen;
  }, [hRows, mode, service.codeType]);

  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    for (const r of base) {
      const h = byId.get(r.hospital_id);
      if (!h) continue;
      const fams = pRows
        .filter(
          (p) => p.hospital_id === r.hospital_id && p.setting === r.setting,
        )
        .sort((a, b) => a.median - b.median);
      const dist =
        h.lat !== null && h.lon !== null
          ? miles(origin, { lat: h.lat, lon: h.lon })
          : null;
      if (family === "all") {
        out.push({
          h,
          setting: r.setting,
          min: r.min,
          median: r.median,
          max: r.max,
          rates: r.rate_count,
          payers: r.payer_count,
          plans: null,
          gross: r.gross,
          cash: r.cash,
          dist,
          families: fams,
        });
      } else {
        const f = fams.find((p) => p.family === family);
        if (!f) continue;
        out.push({
          h,
          setting: r.setting,
          min: f.min,
          median: f.median,
          max: f.max,
          rates: f.rate_count,
          payers: null,
          plans: f.plan_count,
          gross: r.gross,
          cash: r.cash,
          dist,
          families: fams,
        });
      }
    }
    return out;
  }, [base, byId, pRows, family, origin]);

  const visible = useMemo(() => {
    const v = rows.filter(
      (r) => within === null || (r.dist !== null && r.dist <= within),
    );
    v.sort((a, b) =>
      sort === "distance"
        ? (a.dist ?? 1e9) - (b.dist ?? 1e9)
        : sort === "name"
          ? a.h.name.localeCompare(b.h.name)
          : a.median - b.median,
    );
    return v;
  }, [rows, within, sort]);

  const medians = visible.map((r) => r.median);
  const regional = median(medians);
  const p25 = quantile(medians, 0.25);
  const p75 = quantile(medians, 0.75);
  const lo = visible.length ? Math.min(...visible.map((r) => r.min)) : 1;
  const hi = visible.length ? Math.max(...visible.map((r) => r.max)) : 10;
  const L = (v: number) => Math.log(Math.max(v, 0.01));
  const pos = (v: number) =>
    hi > lo ? (100 * (L(v) - L(lo))) / (L(hi) - L(lo)) : 50;
  const ticks = logTicks(lo, hi);
  const maxMedian = Math.max(...medians);
  const isDefaultView = mode === "auto" && family === "all" && within === null;
  const excluded = rows.length - visible.length;
  const missingForFamily = family !== "all" ? base.length - rows.length : 0;

  return (
    <>
      <div className="toolbar" role="group" aria-label="Filters">
        <div className="field">
          <label htmlFor="setting" className="field-label">
            Setting
          </label>
          <select
            id="setting"
            value={mode}
            onChange={(e) => setMode(e.target.value as SettingMode)}
          >
            <option value="auto">
              Usual for this code (
              {comparableSettings(service.codeType).join(" or ")})
            </option>
            {(["outpatient", "inpatient", "both"] as Setting[]).map((s) => (
              <option key={s} value={s} disabled={!settingsPresent.has(s)}>
                {s} only{settingsPresent.has(s) ? "" : " (none published)"}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="family" className="field-label">
            Insurer
          </label>
          <select
            id="family"
            value={family}
            onChange={(e) => setFamily(e.target.value)}
          >
            <option value="all">All insurers</option>
            {familyOptions.map(({ f, n }) => (
              <option key={f} value={f}>
                {f} ({n} {n === 1 ? "hospital" : "hospitals"})
              </option>
            ))}
          </select>
        </div>
        <OriginControl
          hospitals={hospitals}
          newark={newark}
          value={origin}
          onChange={setOrigin}
        />
        <div className="field">
          <label htmlFor="within" className="field-label">
            Within
          </label>
          <select
            id="within"
            value={within ?? ""}
            onChange={(e) =>
              setWithin(e.target.value ? Number(e.target.value) : null)
            }
          >
            <option value="">Any distance</option>
            {MILE_STEPS.map((m) => (
              <option key={m} value={m}>
                {m} miles
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="sort" className="field-label">
            Order
          </label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
          >
            <option value="price">Median rate, low to high</option>
            <option value="distance">Distance, nearest first</option>
            <option value="name">Hospital name</option>
          </select>
        </div>
      </div>

      <div className="figures" aria-live="polite">
        <div className="figure">
          <div className="v">{visible.length}</div>
          <div className="k">
            hospitals shown
            {excluded > 0 ? `, ${excluded} outside ${within} miles` : ""}
          </div>
        </div>
        <div className="figure">
          <div className="v">{money(regional)}</div>
          <div className="k">median across these hospitals</div>
        </div>
        <div className="figure">
          <div className="v v-sm">
            {money(visible.length ? Math.min(...medians) : null)} to{" "}
            {money(visible.length ? maxMedian : null)}
          </div>
          <div className="k">lowest to highest hospital median</div>
        </div>
        <div className="figure">
          <div className="v">
            {p25 && p75 && visible.length >= 4 ? ratio(p75 / p25, 1) : "n/a"}
          </div>
          <div className="k">upper to lower quartile hospital</div>
        </div>
      </div>

      <section className="chart-section">
        <div className="chart-head">
          <p className="small muted">
            {family === "all" ? "All insurers" : family},{" "}
            {mode === "auto" ? "usual setting" : `${mode} setting`}, distance
            from {origin.label}.
            {isDefaultView && spread?.median != null && (
              <>
                {" "}
                These figures match the spread mart: {spread.hospitals}{" "}
                hospitals, median {money(spread.median)}.
              </>
            )}
            {missingForFamily > 0 && (
              <>
                {" "}
                {missingForFamily} hospitals publish no {family} rate for this
                service.
              </>
            )}
          </p>
          <button
            type="button"
            className="btn-quiet"
            aria-pressed={asTable}
            onClick={() => setAsTable((v) => !v)}
          >
            {asTable ? "Show the chart" : "Show as a table"}
          </button>
        </div>

        {visible.length === 0 ? (
          <p>
            No hospital matches these filters. Try a wider distance or another
            insurer.
          </p>
        ) : asTable ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Hospital</th>
                  <th>Setting</th>
                  <th className="r">Miles</th>
                  <th className="r">Rates</th>
                  <th className="r">Lowest</th>
                  <th className="r">Median</th>
                  <th className="r">Highest</th>
                  <th className="r">Gross charge</th>
                  <th className="r">Cash</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.h.id}>
                    <td>
                      <Link href={`/hospitals/${r.h.id}`}>{r.h.name}</Link>
                    </td>
                    <td>{r.setting}</td>
                    <td className="r num">{r.dist?.toFixed(1)}</td>
                    <td className="r num">{count(r.rates)}</td>
                    <td className="r num">{money(r.min)}</td>
                    <td className="r num">{money(r.median)}</td>
                    <td className="r num">{money(r.max)}</td>
                    <td className="r num">{money(r.gross)}</td>
                    <td className="r num">{money(r.cash)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="strips">
            <div className="strip-row strip-axis" aria-hidden="true">
              <span>Hospital</span>
              <span className="r">Miles</span>
              <span className="r">Median</span>
              <span className="strip-cell">
                {ticks.map((t) => (
                  <span
                    key={t}
                    className="tick-label"
                    style={{ left: `${pos(t)}%` }}
                  >
                    {moneyShort(t)}
                  </span>
                ))}
              </span>
            </div>
            <ol className="strip-list">
              {visible.map((r) => {
                const isOpen = open === r.h.id;
                const hiRow = r.median === maxMedian && visible.length > 1;
                return (
                  <li
                    key={r.h.id}
                    className={`${isOpen ? "open" : ""}${hiRow ? " hi" : ""}`}
                  >
                    <button
                      type="button"
                      className="strip-row"
                      aria-expanded={isOpen}
                      onClick={() => setOpen(isOpen ? null : r.h.id)}
                    >
                      <span className="strip-name">
                        {r.h.name}
                        <span className="sub">
                          {r.h.town ? `${r.h.town}, ` : ""}
                          {r.setting}, {count(r.rates)} rates
                        </span>
                      </span>
                      <span className="r num strip-miles">
                        {r.dist !== null ? r.dist.toFixed(1) : ""}
                      </span>
                      <span className="r num strip-median">
                        {money(r.median)}
                      </span>
                      <span className="strip-cell" aria-hidden="true">
                        <span className="strip">
                          {ticks.map((t) => (
                            <span
                              key={t}
                              className="grid"
                              style={{ left: `${pos(t)}%` }}
                            />
                          ))}
                          {regional !== null && (
                            <span
                              className="ref"
                              style={{ left: `${pos(regional)}%` }}
                            />
                          )}
                          <span
                            className="line"
                            style={{
                              left: `${pos(r.min)}%`,
                              width: `${Math.max(pos(r.max) - pos(r.min), 0.4)}%`,
                            }}
                          />
                          {family === "all" &&
                            r.families.map((f) => (
                              <span
                                key={f.family}
                                className="dot"
                                style={{ left: `${pos(f.median)}%` }}
                              />
                            ))}
                          <span
                            className="tick"
                            style={{ left: `${pos(r.median)}%` }}
                          />
                        </span>
                      </span>
                      <span className="visually-hidden">
                        lowest {money(r.min)}, highest {money(r.max)}.{" "}
                        {isOpen ? "Hide" : "Show"} details.
                      </span>
                    </button>
                    {isOpen && (
                      <RowDetail r={r} regional={regional} service={service} family={family} />
                    )}
                  </li>
                );
              })}
            </ol>
            <div className="legend small" aria-hidden="true">
              <span>
                <i className="lg-line" /> lowest to highest rate
              </span>
              <span>
                <i className="lg-tick" /> hospital median
              </span>
              {family === "all" && (
                <span>
                  <i className="lg-dot" /> one insurer family&rsquo;s median
                </span>
              )}
              <span>
                <i className="lg-ref" /> median across the hospitals shown
              </span>
            </div>
          </div>
        )}
        <p className="small muted note">
          The scale is logarithmic so a $40 rate and a $4,000 rate both stay
          readable. The hospital with the highest median is marked in red.
          Select a row for its insurer breakdown, gross charge and cash price.
          These are negotiated rates, not what a patient pays.
          {service.codeType === "CPT" && (
            <>
              {" "}
              Some hospitals publish this code under the setting
              &ldquo;both&rdquo; at much lower rates than their outpatient rows.
              That may be a professional fee only; I have not verified it.
              Switch the setting to compare like with like.
            </>
          )}
        </p>
      </section>
    </>
  );
}

function RowDetail({
  r,
  regional,
  service,
  family,
}: {
  r: Row;
  regional: number | null;
  service: ServiceLite;
  family: string;
}) {
  const fams = r.families.filter((f) => f.family !== UNMAPPED);
  const unmapped = r.families.find((f) => f.family === UNMAPPED);
  return (
    <div className="row-detail">
      <dl className="facts">
        <div>
          <dt>{family === "all" ? "Lowest / median / highest" : `${family}: lowest / median / highest`}</dt>
          <dd className="num">
            {money(r.min)} / {money(r.median)} / {money(r.max)}
          </dd>
        </div>
        <div>
          <dt>Vs median across hospitals</dt>
          <dd className="num">{regional ? ratio(r.median / regional) : ""}</dd>
        </div>
        <div>
          <dt>Gross charge (median)</dt>
          <dd className="num">{money(r.gross) || "not published"}</dd>
        </div>
        <div>
          <dt>Cash price (median)</dt>
          <dd className="num">{money(r.cash) || "not published"}</dd>
        </div>
        <div>
          <dt>File dated</dt>
          <dd className="num">{r.h.fileDate ?? "unknown"}</dd>
        </div>
      </dl>
      {fams.length > 0 && (
        <table className="payers">
          <caption className="visually-hidden">
            Median rate by insurer family
          </caption>
          <thead>
            <tr>
              <th>Insurer family</th>
              <th className="r">Median</th>
              <th className="r">Range</th>
              <th className="r">Rates</th>
            </tr>
          </thead>
          <tbody>
            {fams.map((p) => (
              <tr key={p.family}>
                <td>
                  <Link
                    href={`/payers/${service.slug}?family=${encodeURIComponent(p.family)}`}
                  >
                    {p.family}
                  </Link>
                </td>
                <td className="r num">{money(p.median)}</td>
                <td className="r num muted">
                  {p.min === p.max ? (
                    ""
                  ) : (
                    <Fragment>
                      {money(p.min)} to {money(p.max)}
                    </Fragment>
                  )}
                </td>
                <td className="r num muted">{count(p.rate_count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {unmapped && (
        <p className="small muted">
          Plus {count(unmapped.rate_count)} rates from payer names my family
          rules do not map (median {money(unmapped.median)}).
        </p>
      )}
      <p className="small">
        <Link href={`/hospitals/${r.h.id}`}>
          Hospital profile: file, checks and prices across all services
        </Link>
      </p>
    </div>
  );
}
