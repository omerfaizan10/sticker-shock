"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { count, ratio } from "@/lib/format";
import SortHeader, { type SortState } from "../components/sort-header";

export type HospitalSummary = {
  id: string;
  name: string;
  town: string | null;
  state: string;
  miles: number | null;
  outcome: string;
  layout: string | null;
  sizeMb: number | null;
  services: number;
  rates: number;
  quarantined: number;
  checksPassed: number | null;
  checks: number | null;
  typicalRatio: number | null;
  ratioServices: number;
};

const LAYOUT: Record<string, string> = {
  cms_csv_tall: "CSV tall",
  cms_csv_wide: "CSV wide",
  cms_json: "JSON",
};

type Key = keyof HospitalSummary;

export default function HospitalTable({ rows }: { rows: HospitalSummary[] }) {
  const [sort, setSort] = useState<SortState<Key>>({
    key: "typicalRatio",
    dir: 1,
  });
  const [state, setState] = useState("all");

  const list = useMemo(() => {
    const l = rows.filter((r) => state === "all" || r.state === state);
    l.sort((a, b) => {
      const x = a[sort.key],
        y = b[sort.key];
      if (x === null) return 1;
      if (y === null) return -1;
      return (
        (typeof x === "string"
          ? x.localeCompare(String(y))
          : (x as number) - (y as number)) * sort.dir
      );
    });
    return l;
  }, [rows, sort, state]);

  const th = (key: Key, text: string, right = false) => (
    <SortHeader<Key> k={key} sort={sort} onSort={setSort} right={right}>
      {text}
    </SortHeader>
  );

  return (
    <>
      <div className="toolbar toolbar-inline">
        <div className="field">
          <label htmlFor="h-state" className="field-label">
            State
          </label>
          <select
            id="h-state"
            value={state}
            onChange={(e) => setState(e.target.value)}
          >
            <option value="all">NJ and NY</option>
            <option value="NJ">New Jersey</option>
            <option value="NY">New York</option>
          </select>
        </div>
      </div>
      <div className="table-scroll">
        <table className="sortable">
          <thead>
            <tr>
              {th("name", "Hospital")}
              {th("miles", "Miles", true)}
              {th("layout", "File")}
              {th("services", "Services", true)}
              {th("rates", "Dollar rates", true)}
              {th("quarantined", "Quarantined", true)}
              {th("checksPassed", "Header checks", true)}
              {th("typicalRatio", "Typical vs region", true)}
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/hospitals/${r.id}`}>{r.name}</Link>
                  <span className="sub">
                    {r.town ? `${r.town}, ` : ""}
                    {r.state}
                  </span>
                </td>
                <td className="r num">{r.miles ?? ""}</td>
                <td>
                  {r.outcome === "in_mart" ? (
                    r.layout ? (
                      (LAYOUT[r.layout] ?? r.layout)
                    ) : (
                      ""
                    )
                  ) : (
                    <span className="fail">not retrievable</span>
                  )}
                  {r.sizeMb ? (
                    <span className="sub num">
                      {Math.round(r.sizeMb).toLocaleString("en-US")} MB
                    </span>
                  ) : null}
                </td>
                <td className="r num">
                  {r.outcome === "in_mart" ? `${r.services} / 70` : ""}
                </td>
                <td className="r num">{r.rates ? count(r.rates) : ""}</td>
                <td className={`r num${r.quarantined ? " fail" : ""}`}>
                  {r.outcome === "in_mart" ? count(r.quarantined) : ""}
                </td>
                <td
                  className={`r num${r.checks && r.checksPassed !== r.checks ? " fail" : ""}`}
                >
                  {r.checks ? `${r.checksPassed} / ${r.checks}` : ""}
                </td>
                <td className="r num">
                  {ratio(r.typicalRatio)}
                  {r.ratioServices ? (
                    <span className="sub">{r.ratioServices} services</span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
