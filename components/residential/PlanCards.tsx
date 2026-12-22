import Link from "next/link";
import { IconCheck, IconMessage } from "@tabler/icons-react";
import { enabledPlans, money } from "@/config/residential";

// asterisk: mark monthly prices with * for the multi-property discount footnote (pricing page).
export default function PlanCards({ asterisk = false }: { asterisk?: boolean }) {
  const plans = enabledPlans();
  return (
    <div className={`grid gap-5 ${plans.length > 2 ? "md:grid-cols-3 max-w-5xl" : "md:grid-cols-2 max-w-4xl"} mx-auto`}>
      {plans.map((p) => {
        const badge = p.mostPopular ? "Most popular" : p.badge;
        return (
          <div
            key={p.id}
            className={`relative rounded-2xl border bg-white p-6 flex flex-col border-l-[6px] ${p.mostPopular ? "border-res-teal border-2 border-l-[6px] border-l-res-teal-dark shadow-lg" : "border-slate-200 border-l-[#C9622B]"}`}
          >
            {badge && (
              <span className={`absolute -top-3 left-6 rounded-full text-white text-xs font-semibold px-3 py-1 ${p.mostPopular ? "bg-res-teal-dark" : "bg-[#C9622B]"}`}>{badge}</span>
            )}
            <h3 className="text-lg font-semibold">{p.name}</h3>
            <p className="mt-1 text-sm text-slate-600">{p.blurb}</p>
            <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
              <span className={`text-5xl font-bold ${p.mostPopular ? "text-res-teal-dark" : "text-[#9A4519]"}`}>{money(p.basePrice)}{asterisk && p.billing === "monthly" && <sup className="text-2xl">*</sup>}</span>
              <span className="text-slate-600">{p.billing === "monthly" ? "/ month" : "one time"}</span>
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Up to {p.includedBins} cans. Extra cans {money(p.extraBinPrice)} each{p.billing === "monthly" ? " per month" : ""}.
            </p>
            <ul className="mt-4 space-y-2 text-sm flex-1">
              {p.includes.map((i) => (
                <li key={i} className="flex gap-2">
                  <IconCheck size={18} className="text-res-teal-dark shrink-0" aria-hidden="true" />
                  {i}
                </li>
              ))}
              <li className="flex gap-2 text-slate-600">
                <IconMessage size={18} className="text-[#9A4519] shrink-0" aria-hidden="true" />
                Steep driveway, stairs or a long walk to the curb? We&apos;ll text you a custom price first.
              </li>
            </ul>
            <Link
              href={`/residential/service-area?plan=${p.id}`}
              className={`mt-6 text-center rounded-full px-5 py-3 font-semibold transition-colors ${p.mostPopular ? "bg-res-teal-dark text-white hover:bg-res-navy" : "border-2 border-res-navy hover:bg-res-navy hover:text-white"}`}
            >
              Check my address
            </Link>
          </div>
        );
      })}
    </div>
  );
}
