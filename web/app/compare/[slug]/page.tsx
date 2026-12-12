import { notFound } from "next/navigation";
import {
  getGeo,
  getHospitalsLite,
  getServiceData,
  getServices,
  getServicesLite,
  getSpread,
  serviceBySlug,
} from "@/lib/data";
import ServicePicker from "../../components/service-picker";
import CompareView from "./compare-view";

export function generateStaticParams() {
  return getServicesLite().map((s) => ({ slug: s.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const s = serviceBySlug(slug);
  return {
    title: s
      ? `${s.label} (${s.codes}): compare prices, Sticker Shock`
      : "Compare prices",
  };
}

export default async function ComparePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = serviceBySlug(slug);
  if (!service) notFound();
  const full = getServices().find((s) => s.service_id === service.id)!;
  const data = getServiceData(service.id);
  const spread = getSpread().find((s) => s.service_id === service.id) ?? null;
  const geo = getGeo();

  return (
    <>
      <div className="head">
        <p className="kicker">
          Compare a procedure &middot; {service.codeType} {service.codes}{" "}
          &middot; {service.category}
        </p>
        <h1>{service.label}</h1>
        <p className="lede">
          CMS describes it as{" "}
          <span className="muted">&ldquo;{full.cms_description}&rdquo;</span>.
          Each row is one hospital. The line runs from its lowest to its highest
          negotiated rate, the tick is its median, and the small circles are the
          median for each insurer family.
        </p>
      </div>
      <div className="toolbar toolbar-service">
        <ServicePicker
          services={getServicesLite()}
          current={service.id}
          hrefBase="/compare"
          labelText="Service"
        />
      </div>
      <CompareView
        service={service}
        hospitals={getHospitalsLite()}
        hRows={data.hospitals}
        pRows={data.payers}
        origin={geo.origin}
        spread={
          spread
            ? {
                hospitals: spread.hospitals_with_rates,
                median: spread.median_of_hospital_medians,
                p25: spread.p25_hospital_median,
                p75: spread.p75_hospital_median,
              }
            : null
        }
      />
    </>
  );
}
