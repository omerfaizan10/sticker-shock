"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  count,
  logTicks,
  median,
  money,
  moneyShort,
  ratio,
} from "@/lib/format";
import {
  UNMAPPED,
  type HospitalLite,
  type PRow,
  type ServiceLite,
} from "@/lib/model";

const BINS = [-1, -0.4, -0.15, 0.15, 0.4, 1]; // log2 of rate / median across hospitals
const BIN_LABELS = [
  "under 0.5x",
  "0.5x to 0.76x",
  "0.76x to 0.9x",
  "0.9x to 1.1x",
  "1.1x to 1.3x",
  "1.3x to 2x",
  "over 2x",
];

function bin(r: number): number {
  const l = Math.log2(r);
  let i = 0;
  while (i < BINS.length && l > BINS[i]) i++;
  return i; // 0..6, 3 is the neutral middle
}

export default function PayerView({
  service,
  hospitals,
  payers,
  hospitalMedians,
}: {
  service: ServiceLite;
  hospitals: HospitalLite[];
  payers: PRow[];
  hospitalMedians: { id: string; median: number; setting: string }[];
}) {
  const byId = useMemo(
    () => new Map(hospitals.map((h) => [h.id, h])),
    [hospitals],
  );
  const regional = median(hospitalMedians.map((h) => h.median));
  const families = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of payers)
      if (p.family !== UNMAPPED) m.set(p.family, (m.get(p.family) ?? 0) + 1);
    return [...m.entries()]
      .filter(([, n]) => n >= 2)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([f, n]) => ({ f, n }));
  }, [payers]);
  const [fam, setFam] = useState<string | null>(families[0]?.f ?? null);
  const [hover, setHover] = useState<{ h: string; f: string } | null>(null);

  // allow /payers/73721?family=Aetna from the compare page
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("family");
    if (q && families.some((x) => x.f === q)) setFam(q);
  }, [families]);

  function choose(f: string) {
    setFam(f);
    const u = new URL(window.location.href);
    u.searchParams.set("family", f);
    window.history.replaceState(null, "", u);
  }

  const cell = useMemo(() => {
    const m = new Map<string, PRow>();
    for (const p of payers) m.set(`${p.hospital_id}|${p.family}`, p);
    return m;
  }, [payers]);
  const rows = [...hospitalMedians].sort((a, b) => a.median - b.median);

  if (!regional || families.length === 0) {
    return (
      <section>
        <p>
          Fewer than two hospitals publish a rate for this service under the
          same insurer family, so there is nothing to compare here.
        </p>
      </section>
    );
  }

  const hv = hover ? cell.get(`${hover.h}|${hover.f}`) : undefined;
  const selected = fam
    ? payers.filter((p) => p.family === fam).sort((a, b) => a.median - b.median)
    : [];
  const selMedians = selected.map((p) => p.median);
  const lo = selected.length
    ? Math.min(...selected.map((p) => p.min), regional)
    : 1;
  const hi = selected.length
    ? Math.max(...selected.map((p) => p.max), regional)
    : 10;
  const L = (v: number) => Math.log(Math.max(v, 0.01));
  const pos = (v: number) =>
    hi > lo ? (100 * (L(v) - L(lo))) / (L(hi) - L(lo)) : 50;
  const ticks = logTicks(lo, hi);

  return (
    <>
      <section>
        <div className="chart-head">
          <h2>Every insurer at every hospital</h2>
          <p className="small muted readout" aria-hidden="true">
            {hv && hover ? (
              <>
                <strong>{hover.f}</strong> at {byId.get(hover.h)?.name}: median{" "}
                <span className="num">{money(hv.median)}</span>,{" "}
                <span className="num">{ratio(hv.median / regional)}</span> the
                median across hospitals, {count(hv.rate_count)} rates
              </>
            ) : (
              <>
                Median across hospitals:{" "}
                <span className="num">{money(regional)}</span>. Hover a cell for
                its rate; choose a column to line it up below.
              </>
            )}
          </p>
        </div>
        <div className="matrix-scroll">
          <table className="matrix">
            <caption className="visually-hidden">
              Insurer family median rate at each hospital, relative to the
              median across hospitals
            </caption>
            <thead>
              <tr>
                <th scope="col" className="matrix-corner">
                  Hospital, by its median
                </th>
                {families.map(({ f, n }) => (
                  <th key={f} scope="col" className="matrix-col">
                    <button
                      type="button"
                      aria-pressed={fam === f}
                      onClick={() => choose(f)}
                      title={`${f}: ${n} hospitals`}
                    >
                      <span>{f}</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row">
                    <Link href={`/hospitals/${r.id}`}>
                      {byId.get(r.id)?.name ?? r.id}
                    </Link>
                  </th>
                  {families.map(({ f }) => {
                    const p = cell.get(`${r.id}|${f}`);
                    const b = p ? bin(p.median / regional) : null;
                    return (
                      <td
                        key={f}
                        className={`mcell${p ? ` d${b}` : " empty"}${fam === f ? " sel" : ""}`}
                        onMouseEnter={() => p && setHover({ h: r.id, f })}
                        onMouseLeave={() => setHover(null)}
                        onClick={() => choose(f)}
                      >
                        <span className="visually-hidden">
                          {p
                            ? `${money(p.median)}, ${BIN_LABELS[b!]}`
                            : "no rate"}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="legend small" aria-label="Shading key">
          {BIN_LABELS.map((l, i) => (
            <span key={l}>
              <i className={`swatch d${i}`} /> {l}
            </span>
          ))}
          <span>
            <i className="swatch empty" /> no rate published
          </span>
        </div>
        <p className="small muted note">
          Ratios are to the median of hospital medians for this service,{" "}
          {money(regional)}. Each hospital is read in the setting it is compared
          in on the compare page. Payer names my family rules do not recognise
          are left out instead of guessed. A family groups plans, so
          &ldquo;Aetna&rdquo; at one hospital can be a different mix of plans
          than at another.
        </p>
      </section>

      {fam && (
        <section aria-live="polite">
          <h2>{fam}</h2>
          <div className="figures figures-inline">
            <div className="figure">
              <div className="v">{selected.length}</div>
              <div className="k">hospitals that publish a rate for this insurer</div>
            </div>
            <div className="figure">
              <div className="v">{money(Math.min(...selMedians))}</div>
              <div className="k">lowest hospital median</div>
            </div>
            <div className="figure">
              <div className="v">{money(Math.max(...selMedians))}</div>
              <div className="k">highest hospital median</div>
            </div>
            <div className="figure">
              <div className="v">
                {ratio(Math.max(...selMedians) / Math.min(...selMedians), 1)}
              </div>
              <div className="k">highest to lowest, same insurer</div>
            </div>
          </div>
          <div className="strips">
            <div
              className="strip-row strip-axis strip-row-3"
              aria-hidden="true"
            >
              <span>Hospital</span>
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
              {selected.map((p) => (
                <li key={p.hospital_id}>
                  <div className="strip-row strip-row-3 static">
                    <span className="strip-name">
                      <Link href={`/hospitals/${p.hospital_id}`}>
                        {byId.get(p.hospital_id)?.name}
                      </Link>
                      <span className="sub">
                        {p.setting}, {count(p.rate_count)} rates across{" "}
                        {p.plan_count} {p.plan_count === 1 ? "plan" : "plans"}
                        {p.min !== p.max
                          ? `, ${money(p.min)} to ${money(p.max)}`
                          : ""}
                      </span>
                    </span>
                    <span className="r num strip-median">
                      {money(p.median)}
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
                        <span
                          className="ref"
                          style={{ left: `${pos(regional)}%` }}
                        />
                        <span
                          className="line"
                          style={{
                            left: `${pos(p.min)}%`,
                            width: `${Math.max(pos(p.max) - pos(p.min), 0.4)}%`,
                          }}
                        />
                        <span
                          className="tick"
                          style={{ left: `${pos(p.median)}%` }}
                        />
                      </span>
                    </span>
                  </div>
                </li>
              ))}
            </ol>
            <div className="legend small" aria-hidden="true">
              <span>
                <i className="lg-line" /> lowest to highest {fam} rate at that
                hospital
              </span>
              <span>
                <i className="lg-tick" /> {fam} median
              </span>
              <span>
                <i className="lg-ref" /> median across hospitals, all insurers
              </span>
            </div>
          </div>
          <p className="small">
            <Link href={`/compare/${service.slug}`}>
              Compare {service.label} across all insurers
            </Link>
          </p>
        </section>
      )}
    </>
  );
}
