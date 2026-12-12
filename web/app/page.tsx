import {
  count,
  getHospitalServicePrices,
  getPayerServicePrices,
  getServices,
  getSpread,
  money,
  type HospitalServicePrice,
} from "@/lib/data";

type Search = Promise<{ [k: string]: string | string[] | undefined }>;

const DEFAULT_SERVICE = 33; // CPT 73721, MRI of a lower-extremity joint

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Search;
}) {
  const sp = await searchParams;
  const services = getServices();
  const serviceId = Number(one(sp.service)) || DEFAULT_SERVICE;
  const service =
    services.find((s) => s.service_id === serviceId) ?? services[0];
  const sort = one(sp.sort) === "distance" ? "distance" : "price";

  // CPT services are priced in outpatient (or "both"); DRGs are inpatient stays.
  const wanted =
    service.code_type === "MS-DRG"
      ? ["inpatient", "both"]
      : ["outpatient", "both"];
  const rows = getHospitalServicePrices().filter(
    (r) => r.service_id === service.service_id && wanted.includes(r.setting),
  );
  // one row per hospital: the setting with more rates, ties to the first
  // setting alphabetically (same rule as mart_service_spread)
  const byHospital = new Map<string, HospitalServicePrice>();
  for (const r of rows) {
    const cur = byHospital.get(r.hospital_id);
    if (
      !cur ||
      r.rate_count > cur.rate_count ||
      (r.rate_count === cur.rate_count && r.setting < cur.setting)
    )
      byHospital.set(r.hospital_id, r);
  }
  const list = [...byHospital.values()].sort((a, b) =>
    sort === "distance"
      ? (a.miles_from_newark ?? 999) - (b.miles_from_newark ?? 999)
      : a.median_negotiated - b.median_negotiated,
  );
  const payers = getPayerServicePrices().filter(
    (p) => p.service_id === service.service_id,
  );
  const spread = getSpread().find((s) => s.service_id === service.service_id);

  const lo = Math.min(...list.map((r) => r.min_negotiated));
  const hi = Math.max(...list.map((r) => r.max_negotiated));
  // log scale: negotiated rates for one service often span two orders of magnitude
  const pos = (v: number) =>
    list.length && hi > lo
      ? (100 * (Math.log(v) - Math.log(lo))) / (Math.log(hi) - Math.log(lo))
      : 0;
  const maxMedian = Math.max(...list.map((r) => r.median_negotiated));

  const categories = [...new Set(services.map((s) => s.category))];

  return (
    <>
      <div className="head">
        <p className="kicker">
          {service.code_type} {service.codes}
        </p>
        <h1>{service.short_label}</h1>
        <p className="lede">
          Negotiated rates published by {list.length} hospitals near Newark for{" "}
          <span className="muted">&ldquo;{service.cms_description}&rdquo;</span>
          . Each row is one hospital; the line runs from its lowest to its
          highest payer rate, the tick is the median.
        </p>
      </div>

      <form className="picker" method="get">
        <label>
          Service
          <select name="service" defaultValue={String(service.service_id)}>
            {categories.map((c) => (
              <optgroup key={c} label={c}>
                {services
                  .filter((s) => s.category === c)
                  .map((s) => (
                    <option key={s.service_id} value={s.service_id}>
                      {s.short_label} ({s.codes})
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          Order
          <select name="sort" defaultValue={sort}>
            <option value="price">Median rate, low to high</option>
            <option value="distance">Distance from Newark</option>
          </select>
        </label>
        <button type="submit">Show</button>
      </form>

      {spread && spread.hospitals_with_rates > 0 && (
        <div className="figures">
          <div className="figure">
            <div className="v">{money(spread.lowest_hospital_median)}</div>
            <div className="k">lowest hospital median</div>
          </div>
          <div className="figure">
            <div className="v">{money(spread.median_of_hospital_medians)}</div>
            <div className="k">median across hospitals</div>
          </div>
          <div className="figure">
            <div className="v">{money(spread.highest_hospital_median)}</div>
            <div className="k">highest hospital median</div>
          </div>
          <div className="figure">
            <div className="v">
              {spread.p75_to_p25_ratio
                ? `${spread.p75_to_p25_ratio.toFixed(1)}x`
                : ""}
            </div>
            <div className="k">upper to lower quartile hospital</div>
          </div>
        </div>
      )}

      <section>
        {list.length === 0 ? (
          <p>
            No hospital in this set published a clean dollar rate for this
            service.
          </p>
        ) : (
          <div className="table-scroll">
            <table className="stack">
              <thead>
                <tr>
                  <th>Hospital</th>
                  <th className="r">Miles</th>
                  <th className="r">Payers</th>
                  <th className="r">Lowest</th>
                  <th className="r">Median</th>
                  <th className="r">Highest</th>
                  <th className="r">Cash</th>
                  <th style={{ width: "24%" }}>
                    <div className="axis">
                      <span>{money(lo)}</span>
                      <span>{money(hi)}</span>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => {
                  const fam = payers
                    .filter(
                      (p) =>
                        p.hospital_id === r.hospital_id &&
                        p.setting === r.setting,
                    )
                    .sort((a, b) => a.median_negotiated - b.median_negotiated);
                  return (
                    <tr
                      key={r.hospital_id}
                      className={
                        r.median_negotiated === maxMedian ? "hi" : undefined
                      }
                    >
                      <td className="first">
                        <details>
                          <summary>
                            {r.hospital_name}
                            <span className="hint">by payer</span>
                          </summary>
                          <table className="payers">
                            <tbody>
                              {fam.map((p) => (
                                <tr key={p.payer_family}>
                                  <td>{p.payer_family}</td>
                                  <td className="r num">
                                    {money(p.median_negotiated)}
                                  </td>
                                  <td className="r num muted">
                                    {count(p.rate_count)} rates
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </details>
                        <span className="sub">
                          {r.state}, {r.setting} setting, file dated{" "}
                          {r.mrf_last_updated_on ?? "unknown"}
                        </span>
                      </td>
                      <td className="r num" data-label="Miles">
                        {r.miles_from_newark ?? ""}
                      </td>
                      <td className="r num" data-label="Payers">
                        {r.payer_count}
                      </td>
                      <td className="r num" data-label="Lowest">
                        {money(r.min_negotiated)}
                      </td>
                      <td className="r num median" data-label="Median">
                        {money(r.median_negotiated)}
                      </td>
                      <td className="r num" data-label="Highest">
                        {money(r.max_negotiated)}
                      </td>
                      <td className="r num" data-label="Cash">
                        {money(r.median_cash_price)}
                      </td>
                      <td className="strip-cell" aria-hidden="true">
                        <div className="strip">
                          <div
                            className="line"
                            style={{
                              left: `${pos(r.min_negotiated)}%`,
                              width: `${Math.max(pos(r.max_negotiated) - pos(r.min_negotiated), 0.5)}%`,
                            }}
                          />
                          <div
                            className="tick"
                            style={{
                              left: `calc(${pos(r.median_negotiated)}% - 1px)`,
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="small muted">
          The strip uses a log scale so a $40 rate and a $4,000 rate both stay
          readable. The highest median is marked in red. Cash is the
          hospital&rsquo;s published discounted cash price where it gave one.
        </p>
      </section>
    </>
  );
}
