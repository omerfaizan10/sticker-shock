import {
  getGeo,
  getHospitalServicePrices,
  getHospitalsLite,
  getServicesLite,
} from "@/lib/data";
import { pickPerHospital, type HRow } from "@/lib/model";
import MapView from "./map-view";

export const metadata = { title: "Map of hospital prices: Sticker Shock" };

export default function MapPage() {
  const services = getServicesLite();
  const all = getHospitalServicePrices();
  // service id -> [hospital id, median, setting, rate count] under the compare rule
  const medians: Record<number, [string, number, string, number][]> = {};
  for (const s of services) {
    const rows: HRow[] = all
      .filter((r) => r.service_id === s.id)
      .map((r) => ({
        hospital_id: r.hospital_id,
        setting: r.setting as HRow["setting"],
        rate_count: r.rate_count,
        payer_count: r.payer_count,
        min: r.min_negotiated,
        median: r.median_negotiated,
        max: r.max_negotiated,
        gross: r.median_gross_charge,
        cash: r.median_cash_price,
      }));
    medians[s.id] = [...pickPerHospital(rows, s.codeType).values()].map((r) => [
      r.hospital_id,
      r.median,
      r.setting,
      r.rate_count,
    ]);
  }
  const hospitals = getHospitalsLite();
  const unplaced = hospitals.filter((h) => h.lat === null).map((h) => h.name);

  return (
    <>
      <div className="head">
        <p className="kicker">Map</p>
        <h1>Where the expensive hospitals are</h1>
        <p className="lede">
          Each dot is a hospital, placed from the coordinates I geocoded from
          the address in its own file, and shaded by its median negotiated rate
          for the service you pick. Rings are 5, 10, 15 and 20 straight-line
          miles from Newark City Hall. There is no basemap, only the positions.
        </p>
      </div>
      <MapView
        services={services}
        hospitals={hospitals}
        medians={medians}
        origin={getGeo().origin}
      />
      {unplaced.length > 0 && (
        <p className="small muted">
          Not on the map: {unplaced.join(", ")}, because its price file could
          not be downloaded and so has no published address to place.
        </p>
      )}
    </>
  );
}
