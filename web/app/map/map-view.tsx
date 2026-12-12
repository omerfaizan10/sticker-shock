"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { count, median, money, quantile, ratio } from "@/lib/format";
import type { HospitalLite, ServiceLite } from "@/lib/model";
import ServicePicker from "../components/service-picker";

const W = 760;
const PAD = 36;
const LAT0 = 40.77;
const KX = Math.cos((LAT0 * Math.PI) / 180);
const MI_PER_DEG_LAT = 69.05;

export default function MapView({
  services,
  hospitals,
  medians,
  origin,
}: {
  services: ServiceLite[];
  hospitals: HospitalLite[];
  medians: Record<number, [string, number, string, number][]>;
  origin: { label: string; lat: number; lon: number };
}) {
  const [sid, setSid] = useState(33);
  const [focus, setFocus] = useState<string | null>(null);
  const service = services.find((s) => s.id === sid)!;

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("service");
    const s = services.find((x) => x.slug === q);
    if (s) setSid(s.id);
  }, [services]);

  function choose(s: ServiceLite) {
    setSid(s.id);
    const u = new URL(window.location.href);
    u.searchParams.set("service", s.slug);
    window.history.replaceState(null, "", u);
  }

  const placed = useMemo(() => hospitals.filter((h) => h.lat !== null && h.lon !== null), [hospitals]);
  const proj = useMemo(() => {
    const lats = [...placed.map((h) => h.lat!), origin.lat];
    const lons = [...placed.map((h) => h.lon!), origin.lon];
    const minLat = Math.min(...lats),
      maxLat = Math.max(...lats);
    const minLon = Math.min(...lons),
      maxLon = Math.max(...lons);
    const spanX = (maxLon - minLon) * KX;
    const spanY = maxLat - minLat;
    const s = (W - 2 * PAD) / spanX;
    const H = Math.round(spanY * s + 2 * PAD);
    return {
      H,
      s,
      x: (lon: number) => PAD + (lon - minLon) * KX * s,
      y: (lat: number) => H - PAD - (lat - minLat) * s,
    };
  }, [placed, origin]);

  const rows = medians[sid] ?? [];
  const byH = new Map(rows.map(([h, m, setting, n]) => [h, { m, setting, n }]));
  const values = rows.map((r) => r[1]);
  const regional = median(values);
  // five quantile classes across the hospitals that publish a rate
  const breaks = [0.2, 0.4, 0.6, 0.8].map((p) => quantile(values, p) ?? 0);
  const cls = (v: number) => breaks.filter((b) => v > b).length; // 0..4
  const ranges = [0, 1, 2, 3, 4].map((i) => {
    const inBin = values.filter((v) => cls(v) === i);
    return inBin.length ? [Math.min(...inBin), Math.max(...inBin)] : null;
  });
  const ranked = [...placed].sort(
    (a, b) => (byH.get(a.id)?.m ?? Infinity) - (byH.get(b.id)?.m ?? Infinity),
  );
  const f = focus ? placed.find((h) => h.id === focus) : null;
  const fv = f ? byH.get(f.id) : undefined;
  const pxPerMile = proj.s / MI_PER_DEG_LAT;
  const ox = proj.x(origin.lon),
    oy = proj.y(origin.lat);

  return (
    <>
      <div className="toolbar toolbar-service">
        <ServicePicker services={services} current={sid} onSelect={choose} />
        <p className="small muted toolbar-note">
          {service.label}, {service.codeType} {service.codes}: {rows.length} of{" "}
          {placed.length} mapped hospitals publish a rate. Median across them{" "}
          {money(regional)}.
        </p>
      </div>
      <section className="map-layout">
        <div className="map-figure">
          <svg
            viewBox={`0 0 ${W} ${proj.H}`}
            role="group"
            aria-label={`Map of hospitals shaded by median rate for ${service.label}`}
          >
            <defs>
              <clipPath id="map-clip">
                <rect x="0" y="0" width={W} height={proj.H} />
              </clipPath>
            </defs>
            <g clipPath="url(#map-clip)" aria-hidden="true">
              {[5, 10, 15, 20].map((m) => (
                <g key={m}>
                  <circle cx={ox} cy={oy} r={m * pxPerMile} className="ring" />
                  <text
                    x={ox + 4}
                    y={oy - m * pxPerMile - 4}
                    className="ring-label"
                  >
                    {m} mi
                  </text>
                </g>
              ))}
              <line
                x1={ox - 6}
                x2={ox + 6}
                y1={oy}
                y2={oy}
                className="origin-mark"
              />
              <line
                x1={ox}
                x2={ox}
                y1={oy - 6}
                y2={oy + 6}
                className="origin-mark"
              />
              <text x={ox + 8} y={oy + 14} className="origin-label">
                Newark City Hall
              </text>
            </g>
            {[...placed.filter((h) => h.id !== focus), ...placed.filter((h) => h.id === focus)].map((h) => {
              const v = byH.get(h.id);
              const x = proj.x(h.lon!),
                y = proj.y(h.lat!);
              const on = focus === h.id;
              return (
                <a
                  key={h.id}
                  href={`/hospitals/${h.id}`}
                  aria-label={`${h.name}: ${v ? `median ${money(v.m)}` : "no rate published"}`}
                  onMouseEnter={() => setFocus(h.id)}
                  onMouseLeave={() => setFocus(null)}
                  onFocus={() => setFocus(h.id)}
                  onBlur={() => setFocus(null)}
                  className="map-dot"
                >
                  <circle cx={x} cy={y} r={14} className="hit" />
                  <circle
                    cx={x}
                    cy={y}
                    r={on ? 9 : 7}
                    className={v ? `seq seq${cls(v.m)}` : "none"}
                  />
                  {on && (
                    <text
                      x={x + (x > W - 200 ? -12 : 12)}
                      y={y + 4}
                      textAnchor={x > W - 200 ? "end" : "start"}
                      className="dot-label"
                    >
                      {h.name}
                    </text>
                  )}
                </a>
              );
            })}
          </svg>
          <div
            className="legend small"
            aria-label="Shading key, median negotiated rate"
          >
            {ranges.map((r, i) =>
              r ? (
                <span key={i}>
                  <i className={`swatch seq seq${i}`} /> {money(r[0])}
                  {r[1] !== r[0] ? ` to ${money(r[1])}` : ""}
                </span>
              ) : null,
            )}
            <span>
              <i className="swatch none" /> no rate
            </span>
          </div>
        </div>
        <aside className="map-side">
          <div className="readout-box" aria-live="polite">
            {f ? (
              <>
                <p className="readout-name">{f.name}</p>
                <p className="small muted">
                  {f.town}, {f.state} &middot; {f.milesFromNewark} miles from
                  Newark City Hall
                </p>
                {fv ? (
                  <p className="readout-value">
                    <span className="num">{money(fv.m)}</span>{" "}
                    <span className="small muted">
                      median, {fv.setting} setting, {count(fv.n)} rates,{" "}
                      {regional ? ratio(fv.m / regional) : ""} the median across
                      hospitals
                    </span>
                  </p>
                ) : (
                  <p className="small">
                    No clean negotiated dollar rate published for this service.
                  </p>
                )}
              </>
            ) : (
              <p className="small muted">
                Hover or tab to a hospital on the map or in the list.
              </p>
            )}
          </div>
          <ol className="rank-list">
            {ranked.map((h) => {
              const v = byH.get(h.id);
              return (
                <li key={h.id} className={focus === h.id ? "on" : undefined}>
                  <Link
                    href={`/hospitals/${h.id}`}
                    onMouseEnter={() => setFocus(h.id)}
                    onMouseLeave={() => setFocus(null)}
                    onFocus={() => setFocus(h.id)}
                    onBlur={() => setFocus(null)}
                  >
                    <i
                      className={`swatch ${v ? `seq seq${cls(v.m)}` : "none"}`}
                      aria-hidden="true"
                    />
                    <span className="rank-name">{h.name}</span>
                    <span className="num">{v ? money(v.m) : "none"}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <p className="small">
            <Link href={`/compare/${service.slug}`}>
              Compare {service.label} in detail
            </Link>
          </p>
        </aside>
      </section>
    </>
  );
}
