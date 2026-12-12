"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { count, median, money, ratio } from "@/lib/format";

export type PriceVsRegion = {
  id: number;
  slug: string;
  label: string;
  codes: string;
  category: string;
  setting: string;
  median: number;
  rates: number;
  regional: number;
  hospitals: number;
};

type Sort = "ratio" | "name" | "price";
const R_MIN = 1 / 8;
const R_MAX = 8;
const TICKS = [0.125, 0.25, 0.5, 1, 2, 4, 8];

export default function HospitalPrices({
  prices,
}: {
  prices: PriceVsRegion[];
}) {
  const categories = useMemo(
    () => [...new Set(prices.map((p) => p.category))].sort(),
    [prices],
  );
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<Sort>("ratio");
  const [minHospitals, setMinHospitals] = useState(5);

  const list = useMemo(() => {
    const l = prices.filter(
      (p) =>
        (cat === "all" || p.category === cat) && p.hospitals >= minHospitals,
    );
    l.sort((a, b) =>
      sort === "name"
        ? a.label.localeCompare(b.label)
        : sort === "price"
          ? a.median - b.median
          : a.median / a.regional - b.median / b.regional,
    );
    return l;
  }, [prices, cat, sort, minHospitals]);

  const ratios = list.map((p) => p.median / p.regional);
  const typical = median(ratios);
  const below = ratios.filter((r) => r < 1).length;
  const pos = (r: number) =>
    (100 * (Math.log(Math.min(Math.max(r, R_MIN), R_MAX)) - Math.log(R_MIN))) /
    (Math.log(R_MAX) - Math.log(R_MIN));

  return (
    <>
      <div
        className="toolbar toolbar-inline"
        role="group"
        aria-label="Filter services"
      >
        <div className="field">
          <label htmlFor="hp-cat" className="field-label">
            Category
          </label>
          <select
            id="hp-cat"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="hp-min" className="field-label">
            Compared at
          </label>
          <select
            id="hp-min"
            value={minHospitals}
            onChange={(e) => setMinHospitals(Number(e.target.value))}
          >
            <option value={2}>2 or more hospitals</option>
            <option value={5}>5 or more hospitals</option>
            <option value={10}>10 or more hospitals</option>
            <option value={20}>20 or more hospitals</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="hp-sort" className="field-label">
            Order
          </label>
          <select
            id="hp-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
          >
            <option value="ratio">Cheapest relative to region first</option>
            <option value="price">Median rate, low to high</option>
            <option value="name">Service name</option>
          </select>
        </div>
      </div>
      <p className="small" aria-live="polite">
        {list.length === 0 ? (
          "No service matches these filters."
        ) : (
          <>
            Across these {list.length} services the typical ratio is{" "}
            <span className="num">{ratio(typical)}</span>; {below} are below the
            regional median and {list.length - below} at or above it.
          </>
        )}
      </p>
      {list.length > 0 && (
        <div className="strips">
          <div className="strip-row strip-axis strip-row-3" aria-hidden="true">
            <span>Service</span>
            <span className="r">Median</span>
            <span className="strip-cell">
              {TICKS.map((t) => (
                <span
                  key={t}
                  className="tick-label"
                  style={{ left: `${pos(t)}%` }}
                >
                  {t < 1 ? `1/${1 / t}` : `${t}x`}
                </span>
              ))}
            </span>
          </div>
          <ol className="strip-list">
            {list.map((p) => {
              const r = p.median / p.regional;
              const a = pos(Math.min(r, 1)),
                b = pos(Math.max(r, 1));
              return (
                <li key={p.id}>
                  <div className="strip-row strip-row-3 static">
                    <span className="strip-name">
                      <Link href={`/compare/${p.slug}`}>{p.label}</Link>
                      <span className="sub">
                        {p.codes}, {p.setting}, {count(p.rates)} rates; region{" "}
                        {money(p.regional)} across {p.hospitals}
                      </span>
                    </span>
                    <span className="r num strip-median">
                      {money(p.median)}
                      <span className="sub">{ratio(r)}</span>
                    </span>
                    <span className="strip-cell" aria-hidden="true">
                      <span className="strip">
                        {TICKS.map((t) => (
                          <span
                            key={t}
                            className={t === 1 ? "ref ref-solid" : "grid"}
                            style={{ left: `${pos(t)}%` }}
                          />
                        ))}
                        <span
                          className={`bar ${r >= 1 ? "bar-hi" : "bar-lo"}`}
                          style={{
                            left: `${a}%`,
                            width: `${Math.max(b - a, 0.4)}%`,
                          }}
                        />
                        <span className="tick" style={{ left: `${pos(r)}%` }} />
                      </span>
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="small muted note">
            Log scale, clipped at 1/8 and 8x. Each service uses the setting the
            compare page uses: outpatient or &ldquo;both&rdquo; for CPT codes,
            inpatient or &ldquo;both&rdquo; for DRGs, whichever has more rates.
          </p>
        </div>
      )}
    </>
  );
}
