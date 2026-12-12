"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { count, label } from "@/lib/format";

type Sev = "blocking" | "warning";

export const RULE_TEXT: Record<string, string> = {
  payer_rate_missing:
    "A payer is named, but the line gives no dollar amount, no percentage and no algorithm.",
  methodology_invalid:
    "A payer rate whose methodology is missing or is not one of the values in the CMS data dictionary.",
  drg_type_ambiguous:
    "The code is labelled plain DRG rather than MS-DRG, so I cannot tell which DRG system it belongs to.",
  conflicting_rates_same_plan:
    "The same payer and plan appear more than once on one charge with different dollar amounts, so there is no single rate to take.",
  nonstandard_field_name:
    "The gross charge sits under a field name outside the CMS template (gross_charges instead of gross_charge). I keep the value and count the line.",
  dollar_outside_file_minmax:
    "The negotiated dollar is more than 1% outside the de-identified minimum and maximum the same file publishes for that charge.",
};

export default function QuarantineDrill({
  byService,
  combos,
  sampleCols,
  samples,
  hospitals,
  services,
}: {
  byService: [string, string, Sev, number, number][];
  combos: [string, string, number][];
  sampleCols: string[];
  samples: (string | null)[][];
  hospitals: Record<string, string>;
  services: Record<number, { label: string; codes: string; slug: string }>;
}) {
  const rules = useMemo(() => {
    const m = new Map<
      string,
      { sev: Sev; lines: number; hospitals: Set<string> }
    >();
    for (const [h, rule, sev, , n] of byService) {
      if (!m.has(rule)) m.set(rule, { sev, lines: 0, hospitals: new Set() });
      const r = m.get(rule)!;
      r.lines += n;
      r.hospitals.add(h);
    }
    return [...m.entries()]
      .map(([rule, v]) => ({ rule, ...v }))
      .sort((a, b) =>
        a.sev === b.sev ? b.lines - a.lines : a.sev === "blocking" ? -1 : 1,
      );
  }, [byService]);

  const [rule, setRule] = useState(rules[0]?.rule);
  const [hospital, setHospital] = useState<string | null>(null);
  const [allServices, setAllServices] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const r = q.get("rule");
    if (r && rules.some((x) => x.rule === r)) {
      setRule(r);
      const h = q.get("hospital");
      if (h) setHospital(h);
    }
  }, [rules]);

  const perHospital = useMemo(() => {
    const m = new Map<string, number>();
    for (const [h, r, , , n] of byService)
      if (r === rule) m.set(h, (m.get(h) ?? 0) + n);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [byService, rule]);
  const activeHospital =
    hospital && perHospital.some(([h]) => h === hospital)
      ? hospital
      : perHospital[0]?.[0];
  const perService = byService
    .filter(([h, r]) => h === activeHospital && r === rule)
    .map(([, , , sid, n]) => ({ sid, n }))
    .sort((a, b) => b.n - a.n);
  const shownServices = allServices ? perService : perService.slice(0, 8);
  const ruleSamples = samples.filter(
    (s) => s[0] === activeHospital && s[1] === rule,
  );
  const col = (name: string) => sampleCols.indexOf(name);
  const maxH = perHospital[0]?.[1] ?? 1;
  const maxS = perService[0]?.n ?? 1;
  const current = rules.find((r) => r.rule === rule);
  const hospitalCombos = combos.filter(([h]) => h === activeHospital);

  function pickRule(r: string) {
    setRule(r);
    setHospital(null);
    setAllServices(false);
  }

  return (
    <div className="drill">
      <div className="drill-rules" role="group" aria-label="Rule">
        {rules.map((r) => (
          <button
            key={r.rule}
            type="button"
            aria-pressed={r.rule === rule}
            onClick={() => pickRule(r.rule)}
            className="drill-rule"
          >
            <span className="drill-rule-name">{label(r.rule)}</span>
            <span
              className={`drill-rule-sev${r.sev === "blocking" ? " fail" : ""}`}
            >
              {r.sev}
            </span>
            <span className="num drill-rule-n">
              {count(r.lines)} lines, {r.hospitals.size}{" "}
              {r.hospitals.size === 1 ? "hospital" : "hospitals"}
            </span>
          </button>
        ))}
      </div>

      {current && (
        <div className="drill-body" aria-live="polite">
          <p className="drill-desc">
            <strong>{label(current.rule)}.</strong>{" "}
            {RULE_TEXT[current.rule] ?? ""}{" "}
            {current.sev === "blocking"
              ? "Blocking: the line stays out of the price table."
              : "Warning: the line stays in."}
          </p>
          <div className="drill-cols">
            <div>
              <h3>By hospital</h3>
              <ul className="bars" role="list">
                {perHospital.map(([h, n]) => (
                  <li key={h}>
                    <button
                      type="button"
                      aria-pressed={h === activeHospital}
                      onClick={() => {
                        setHospital(h);
                        setAllServices(false);
                      }}
                    >
                      <span className="bar-label">{hospitals[h] ?? h}</span>
                      <span className="num bar-n">{count(n)}</span>
                      <span className="bar-track" aria-hidden="true">
                        <span style={{ width: `${(100 * n) / maxH}%` }} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>
                By service at{" "}
                <Link href={`/hospitals/${activeHospital}`}>
                  {hospitals[activeHospital!] ?? activeHospital}
                </Link>
              </h3>
              <ul className="bars bars-static" role="list">
                {shownServices.map(({ sid, n }) => (
                  <li key={sid}>
                    <div>
                      <span className="bar-label">
                        {services[sid]?.label ?? sid}{" "}
                        <span className="muted num">
                          {services[sid]?.codes}
                        </span>
                      </span>
                      <span className="num bar-n">{count(n)}</span>
                      <span className="bar-track" aria-hidden="true">
                        <span style={{ width: `${(100 * n) / maxS}%` }} />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              {perService.length > 8 && (
                <button
                  type="button"
                  className="btn-quiet"
                  aria-expanded={allServices}
                  onClick={() => setAllServices((v) => !v)}
                >
                  {allServices
                    ? "Show the top 8"
                    : `Show all ${perService.length} services`}
                </button>
              )}
            </div>
          </div>

          {current.sev === "blocking" && hospitalCombos.length > 1 && (
            <p className="small muted">
              One line can break more than one rule. At this hospital:{" "}
              {hospitalCombos.map(([, c, n], i) => (
                <span key={c}>
                  {i > 0 ? "; " : ""}
                  {count(n)} lines broke {c.split("+").map(label).join(" and ")}
                </span>
              ))}
              .
            </p>
          )}

          {ruleSamples.length > 0 && (
            <>
              <h3>Lines as published</h3>
              <p className="small muted">
                The first {ruleSamples.length} caught lines from this file,
                ordered by payer and plan, exactly as the file wrote them. A
                blank cell means the file left the field empty.
              </p>
              <div className="table-scroll">
                <table className="compact samples">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Description</th>
                      <th>Setting</th>
                      <th>Payer</th>
                      <th>Plan</th>
                      <th className="r">Dollar</th>
                      <th className="r">Percent</th>
                      <th>Methodology</th>
                      <th>Algorithm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ruleSamples.map((s, i) => (
                      <tr key={i}>
                        <td className="num">{s[col("service_code")]}</td>
                        <td className="small">
                          {s[col("description")]}
                          {(s[col("description")] ?? "").length >= 90 ? "..." : ""}
                        </td>
                        <td>{s[col("setting")]}</td>
                        <td>{s[col("payer_name")]}</td>
                        <td>{s[col("plan_name")]}</td>
                        <td className="r num">{s[col("dollar_raw")]}</td>
                        <td className="r num">{s[col("percentage_raw")]}</td>
                        <td>{s[col("methodology_raw")]}</td>
                        <td className="small">{s[col("algorithm_raw")]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
