import { notFound } from "next/navigation";
import {
  getHospitalsLite,
  getServiceData,
  getServicesLite,
  serviceBySlug,
} from "@/lib/data";
import { pickPerHospital } from "@/lib/model";
import ServicePicker from "../../components/service-picker";
import PayerView from "./payer-view";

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
      ? `${s.label} (${s.codes}) by insurer: Sticker Shock`
      : "By insurer",
  };
}

export default async function PayersPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = serviceBySlug(slug);
  if (!service) notFound();
  const data = getServiceData(service.id);
  const picked = pickPerHospital(data.hospitals, service.codeType);
  // only the payer rows in the setting each hospital is compared in
  const payers = data.payers.filter(
    (p) => picked.get(p.hospital_id)?.setting === p.setting,
  );
  const hospitalMedians = [...picked.values()].map((r) => ({
    id: r.hospital_id,
    median: r.median,
    setting: r.setting,
  }));

  return (
    <>
      <div className="head">
        <p className="kicker">
          By insurer &middot; {service.codeType} {service.codes}
        </p>
        <h1>{service.label}: one insurer, many prices</h1>
        <p className="lede">
          The same insurer negotiates a different rate with every hospital. Each
          cell is one insurer family&rsquo;s median rate at one hospital, shaded
          by how far it sits from the median across hospitals for this service.
          Pick an insurer to line its rates up.
        </p>
      </div>
      <div className="toolbar toolbar-service">
        <ServicePicker
          services={getServicesLite()}
          current={service.id}
          hrefBase="/payers"
        />
      </div>
      <PayerView
        service={service}
        hospitals={getHospitalsLite()}
        payers={payers}
        hospitalMedians={hospitalMedians}
      />
    </>
  );
}
