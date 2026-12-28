import type { Metadata } from "next";
import { residential } from "@/config/residential";
import Link from "next/link";
import ZipCheck from "@/components/residential/ZipCheck";
import { cityPages } from "@/components/residential/cities";
import JsonLd from "@/components/JsonLd";
import { residentialBusiness, breadcrumbs } from "@/components/residential/schema";

export const metadata: Metadata = {
  title: { absolute: "Trash Can Valet Service Area: San Diego & North County" },
  description: `Curbside trash can service in ${residential.serviceCities.slice(0, 4).join(", ")} and more. Check your ZIP code to see if we serve your street.`,
  alternates: { canonical: "/residential/service-area" },
};

export default async function ServiceAreaPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan } = await searchParams;
  return (
    <div className="max-w-xl mx-auto px-4 py-12 md:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            residentialBusiness(),
            breadcrumbs([{ name: "For Homes", path: "/" }, { name: "Service area", path: "/residential/service-area" }]),
          ],
        }}
      />
      <h1 className="text-4xl font-bold">Do we serve your street?</h1>
      <p className="mt-3 text-slate-600">Enter your ZIP code or city. If we&apos;re not there yet, join the waitlist and we&apos;ll let you know.</p>
      <div className="mt-8">
        <ZipCheck plan={plan} />
      </div>
      <section className="mt-12">
        <h2 className="text-lg font-semibold">ZIP codes we serve today</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {residential.serviceZips.map((z) => (
            <li key={z} className="rounded-full bg-res-mist px-3 py-1 text-sm font-medium">{z}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-slate-600">
          Across San Diego and{" "}
          <Link href="/residential/north-county" className="font-semibold text-res-teal-dark underline underline-offset-4">North County</Link>.
        </p>
      </section>
      <section className="mt-10">
        <h2 className="text-lg font-semibold">Popular areas</h2>
        <ul className="mt-3 grid grid-cols-2 gap-2">
          <li className="col-span-2">
            <Link href="/residential/north-county" className="lift block rounded-xl border border-slate-200 px-4 py-3 font-medium hover:border-res-teal">
              North County San Diego: all cities <span className="text-res-teal-dark">→</span>
            </Link>
          </li>
          {cityPages.map((c) => (
            <li key={c.slug}>
              <Link href={`/residential/${c.slug}`} className="lift block rounded-xl border border-slate-200 px-4 py-3 font-medium hover:border-res-teal">
                {c.name} <span className="text-res-teal-dark">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-slate-700">
          Need your pickup day? See the{" "}
          <Link href="/residential/trash-day" className="font-semibold text-res-teal-dark underline underline-offset-4">San Diego trash pickup schedule</Link>.
        </p>
      </section>
    </div>
  );
}
