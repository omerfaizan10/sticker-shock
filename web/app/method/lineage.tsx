"use client";
import { useMemo, useState } from "react";
import { count, label } from "@/lib/format";
import type { LineageNode } from "@/lib/data";

const BANDS: { key: string; title: string; note: string; layers: string[] }[] =
  [
    {
      key: "in",
      title: "Bronze and seeds",
      note: "Landed files and reference CSVs",
      layers: ["source", "seed"],
    },
    {
      key: "staging",
      title: "Staging",
      note: "Views that type the raw fields",
      layers: ["staging"],
    },
    {
      key: "intermediate",
      title: "Intermediate",
      note: "Explode, match, validate, quarantine",
      layers: ["intermediate"],
    },
    {
      key: "marts",
      title: "Marts",
      note: "What the site and report read",
      layers: ["marts"],
    },
    {
      key: "out",
      title: "History and use",
      note: "SCD2 snapshots and the web exposure",
      layers: ["snapshot", "exposure"],
    },
  ];

export default function Lineage({ nodes }: { nodes: LineageNode[] }) {
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const children = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const n of nodes)
      for (const d of n.depends_on) m.set(d, [...(m.get(d) ?? []), n.id]);
    return m;
  }, [nodes]);
  const [sel, setSel] = useState<string>(
    "model.sticker_shock.int_rate_lines_validated",
  );

  const walk = (start: string, next: (id: string) => string[]) => {
    const seen = new Set<string>();
    const stack = [...next(start)];
    while (stack.length) {
      const id = stack.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...next(id));
    }
    return seen;
  };
  const up = useMemo(
    () => walk(sel, (id) => byId.get(id)?.depends_on ?? []),
    [sel, byId],
  );
  const down = useMemo(
    () => walk(sel, (id) => children.get(id) ?? []),
    [sel, children],
  );
  const s = byId.get(sel)!;
  const parents = s.depends_on
    .map((d) => byId.get(d))
    .filter(Boolean) as LineageNode[];
  const kids = (children.get(sel) ?? [])
    .map((d) => byId.get(d)!)
    .filter(Boolean);

  const order = (n: LineageNode) => {
    // inside a band, sort by depth so upstream models come first
    let depth = 0;
    let frontier = n.depends_on;
    const seen = new Set<string>();
    while (frontier.length && depth < 30) {
      depth++;
      frontier = frontier.flatMap((d) =>
        seen.has(d) ? [] : (seen.add(d), byId.get(d)?.depends_on ?? []),
      );
    }
    return depth;
  };

  return (
    <div className="lineage">
      <div className="lineage-bands">
        {BANDS.map((b) => {
          const list = nodes
            .filter((n) => b.layers.includes(n.layer))
            .sort(
              (a, z) => order(a) - order(z) || a.name.localeCompare(z.name),
            );
          return (
            <div key={b.key} className="band">
              <div className="band-head">
                <span className="band-title">{b.title}</span>
                <span className="band-note">
                  {b.note}, {list.length}
                </span>
              </div>
              <ul className="band-nodes" role="list">
                {list.map((n) => {
                  const rel =
                    n.id === sel
                      ? "sel"
                      : up.has(n.id)
                        ? "up"
                        : down.has(n.id)
                          ? "down"
                          : "off";
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        className={`lnode ${rel}`}
                        aria-pressed={n.id === sel}
                        onClick={() => setSel(n.id)}
                        aria-label={`${n.name}${rel === "up" ? ", upstream of selection" : rel === "down" ? ", downstream of selection" : ""}`}
                      >
                        <span className="lnode-name">{n.name}</span>
                        <span className="lnode-meta num">
                          {n.rows !== null ? `${count(n.rows)} rows` : n.type}
                          {n.tests ? ` · ${n.tests} tests` : ""}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      <div className="lineage-key small" aria-hidden="true">
        <span>
          <i className="lk sel" /> selected
        </span>
        <span>
          <i className="lk up" /> feeds it ({up.size})
        </span>
        <span>
          <i className="lk down" /> built from it ({down.size})
        </span>
      </div>
      <div className="lineage-detail" aria-live="polite">
        <p className="kicker">
          {s.type}
          {s.materialized ? `, ${s.materialized}` : ""}
        </p>
        <h3 className="num">{s.name}</h3>
        {s.description && <p>{s.description}</p>}
        <dl className="facts">
          {s.rows !== null && (
            <div>
              <dt>Rows in DuckDB</dt>
              <dd className="num">{count(s.rows)}</dd>
            </div>
          )}
          <div>
            <dt>Tests attached</dt>
            <dd className="num">
              {s.tests
                ? Object.entries(s.tests_by_kind)
                    .map(([k, v]) => `${v} ${label(k)}`)
                    .join(", ")
                : "none"}
            </dd>
          </div>
        </dl>
        <div className="lineage-links">
          <div>
            <span className="field-label">Reads from</span>
            {parents.length ? (
              <ul role="list">
                {parents.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => setSel(p.id)}
                    >
                      {p.name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small muted">Nothing: it is an input.</p>
            )}
          </div>
          <div>
            <span className="field-label">Read by</span>
            {kids.length ? (
              <ul role="list">
                {kids.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => setSel(p.id)}
                    >
                      {p.name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small muted">Nothing in the dbt project.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
