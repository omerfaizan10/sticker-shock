"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { label } from "@/lib/format";

type Check = {
  hospital_id: string;
  hospital_name: string;
  check_name: string;
  passed: boolean;
};

export default function ComplianceMatrix({ checks }: { checks: Check[] }) {
  const [failingChecksOnly, setFailingChecksOnly] = useState(false);
  const [failingHospitalsOnly, setFailingHospitalsOnly] = useState(false);
  const [focusCheck, setFocusCheck] = useState<string | null>(null);
  const [hover, setHover] = useState<{
    h: string;
    c: string;
    passed: boolean;
  } | null>(null);

  const { names, hospitals, result, failsByCheck, failsByHospital } =
    useMemo(() => {
      const result = new Map<string, boolean>();
      const failsByCheck = new Map<string, number>();
      const failsByHospital = new Map<string, number>();
      const hospitals = new Map<string, string>();
      for (const c of checks) {
        result.set(`${c.hospital_id}|${c.check_name}`, c.passed);
        hospitals.set(c.hospital_id, c.hospital_name);
        failsByCheck.set(
          c.check_name,
          (failsByCheck.get(c.check_name) ?? 0) + (c.passed ? 0 : 1),
        );
        failsByHospital.set(
          c.hospital_id,
          (failsByHospital.get(c.hospital_id) ?? 0) + (c.passed ? 0 : 1),
        );
      }
      const names = [...failsByCheck.keys()].sort(
        (a, b) =>
          failsByCheck.get(b)! - failsByCheck.get(a)! || a.localeCompare(b),
      );
      return { names, hospitals, result, failsByCheck, failsByHospital };
    }, [checks]);

  const cols = names.filter(
    (n) => !failingChecksOnly || failsByCheck.get(n)! > 0,
  );
  const rows = [...hospitals.entries()]
    .filter(
      ([h]) =>
        (!failingHospitalsOnly || failsByHospital.get(h)! > 0) &&
        (!focusCheck || result.get(`${h}|${focusCheck}`) === false),
    )
    .sort(
      (a, b) =>
        failsByHospital.get(b[0])! - failsByHospital.get(a[0])! ||
        a[1].localeCompare(b[1]),
    );
  const failingFiles = [...failsByHospital.values()].filter(
    (n) => n > 0,
  ).length;

  return (
    <>
      <div
        className="toolbar toolbar-inline"
        role="group"
        aria-label="Matrix filters"
      >
        <label className="check-toggle">
          <input
            type="checkbox"
            checked={failingChecksOnly}
            onChange={(e) => setFailingChecksOnly(e.target.checked)}
          />
          Only checks that some file fails
        </label>
        <label className="check-toggle">
          <input
            type="checkbox"
            checked={failingHospitalsOnly}
            onChange={(e) => setFailingHospitalsOnly(e.target.checked)}
          />
          Only files that fail something ({failingFiles})
        </label>
        {focusCheck && (
          <button
            type="button"
            className="btn-quiet"
            onClick={() => setFocusCheck(null)}
          >
            Showing files failing {label(focusCheck)}. Show all
          </button>
        )}
      </div>
      <p className="small muted readout" aria-hidden="true">
        {hover
          ? `${hospitals.get(hover.h)}: ${label(hover.c)} ${hover.passed ? "passed" : "failed"}.`
          : "Hover a cell for the file and check. Select a check heading to list only the files that fail it."}
      </p>
      <div className="matrix-scroll">
        <table className="matrix matrix-checks">
          <caption className="visually-hidden">
            File header checks by hospital. Filled red squares are failures.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="matrix-corner">
                File
              </th>
              {cols.map((c) => (
                <th key={c} scope="col" className="matrix-col">
                  <button
                    type="button"
                    aria-pressed={focusCheck === c}
                    onClick={() => setFocusCheck(focusCheck === c ? null : c)}
                    disabled={failsByCheck.get(c) === 0}
                    title={`${label(c)}: ${failsByCheck.get(c)} failing`}
                  >
                    <span>
                      {label(c)}{" "}
                      <span className="num">({failsByCheck.get(c)})</span>
                    </span>
                  </button>
                </th>
              ))}
              <th scope="col" className="r matrix-total">
                Fails
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([h, name]) => (
              <tr key={h}>
                <th scope="row">
                  <Link href={`/hospitals/${h}`}>{name}</Link>
                </th>
                {cols.map((c) => {
                  const passed = result.get(`${h}|${c}`);
                  return (
                    <td
                      key={c}
                      className={`ccell ${passed ? "pass" : "fail"}${focusCheck === c ? " sel" : ""}`}
                      onMouseEnter={() => setHover({ h, c, passed: !!passed })}
                      onMouseLeave={() => setHover(null)}
                    >
                      <span className="visually-hidden">
                        {passed ? "pass" : "fail"}
                      </span>
                    </td>
                  );
                })}
                <td className={`r num${failsByHospital.get(h) ? " fail" : ""}`}>
                  {failsByHospital.get(h)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="legend small" aria-hidden="true">
        <span>
          <i className="swatch ccell-key pass" /> passed
        </span>
        <span>
          <i className="swatch ccell-key fail" /> failed
        </span>
      </div>
    </>
  );
}
