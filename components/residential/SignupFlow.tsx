"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { residential, enabledPlans, planPrice, isServiceZip, quoteRequiredFlags, money, type Plan } from "@/config/residential";
import DraftNotice from "@/components/DraftNotice";
import { createDraft } from "@/lib/client/form-draft";
import WaitlistForm from "./WaitlistForm";

type Property = {
  street: string;
  city: string;
  zip: string;
  trashDay: string;
  bins: number;
  accessFlags: string[];
  gateCode: string;
  accessNotes: string;
};

type Form = Property & {
  propertyType: string;
  plan: string;
  name: string;
  mobile: string;
  email: string;
  password: string;
  confirm: string;
  source: string;
  referralCode: string;
  termsAccepted: boolean;
};

const blankProperty: Property = { street: "", city: "", zip: "", trashDay: "", bins: 2, accessFlags: [], gateCode: "", accessNotes: "" };
const MAX = residential.maxPropertiesPerSignup;

const propertyOf = (f: Form): Property => ({
  street: f.street, city: f.city, zip: f.zip, trashDay: f.trashDay, bins: f.bins, accessFlags: f.accessFlags, gateCode: f.accessFlags.includes("gate_code") ? f.gateCode : "", accessNotes: f.accessNotes,
});
const quoteOf = (p: Property) => quoteRequiredFlags(p.accessFlags).length > 0;
// What the plan costs across these properties.
const totalOf = (plan: Plan, props: Property[]) => Math.round(props.reduce((n, p) => n + planPrice(plan, p.bins), 0) * 100) / 100;

const STEPS = ["Address", "Service", "Plan", "Contact", "Terms"];
// Kept in this tab so a host can add another property without retyping their details.
const CONTACT_KEY = "vwd_res_contact";

function savedContact(addAnother?: boolean): Partial<Form> {
  if (!addAnother || typeof window === "undefined") return {};
  try {
    return JSON.parse(sessionStorage.getItem(CONTACT_KEY) ?? "null") ?? {};
  } catch {
    return {};
  }
}

// Same minimum as the account's password rules (lib/residential/portal-auth.ts).
const PASSWORD_MIN = 10;

const input = "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base focus:border-res-teal focus:outline-none";
const label = "block text-sm font-semibold mb-1.5";

export default function SignupFlow(props: { zip?: string; plan?: string; source?: string; referralCode?: string; addAnother?: boolean; multi?: boolean }) {
  const router = useRouter();
  const plans = enabledPlans();
  const [step, setStep] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [draft] = useState(() => createDraft("signup"));
  // Contact details restored for "add another property" only render on the Contact step,
  // so the server and first client render still match.
  const [f, setF] = useState<Form>(() => ({
    ...blankProperty,
    zip: props.zip ?? "",
    propertyType: "",
    plan: plans.some((p) => p.id === props.plan) ? props.plan! : plans[0].id,
    name: "",
    mobile: "",
    email: "",
    password: "",
    confirm: "",
    source: props.source ?? "",
    referralCode: props.referralCode ?? "",
    termsAccepted: false,
    ...savedContact(props.addAnother),
  }));
  // Properties already filled in; the one being edited is in `f`. All go through one checkout.
  const [saved, setSaved] = useState<Property[]>([]);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  const zipOk = /^\d{5}$/.test(f.zip);
  const outOfArea = zipOk && !isServiceZip(f.zip);
  const quoteFlags = quoteRequiredFlags(f.accessFlags);
  const all = [...saved, propertyOf(f)];
  const many = all.length > 1;
  const ready = all.filter((p) => !quoteOf(p));
  // Every property needs a custom price, so there's nothing to pay yet.
  const needsQuote = ready.length === 0;
  const selectedPlan = plans.find((p) => p.id === f.plan)!;

  // From the Contact step on, so Adil can follow up if they stop. Never the password or gate code.
  const { name, email, mobile, street, city, zip } = f;
  useEffect(() => {
    if (step >= 3) draft.save({ name, email, phone: mobile, address: `${street}, ${city} ${zip}` });
  }, [draft, step, name, email, mobile, street, city, zip]);

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 3 && f.password !== f.confirm) return; // the mismatch note is already showing
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0 });
  };
  const back = () => setStep((s) => Math.max(s - 1, 0));
  const addProperty = () => {
    setSaved(all);
    setF((x) => ({ ...x, ...blankProperty }));
    setStep(0);
    window.scrollTo({ top: 0 });
  };
  // Makes property i the one being edited and goes to its address. Used by Edit.
  const editProperty = (i: number) => {
    setSaved(all.filter((_, n) => n !== i));
    setF((x) => ({ ...x, ...all[i] }));
    setStep(0);
    window.scrollTo({ top: 0 });
  };
  const removeProperty = (i: number) => {
    const rest = all.filter((_, n) => n !== i);
    setSaved(rest.slice(0, -1));
    setF((x) => ({ ...x, ...rest[rest.length - 1] }));
  };
  // Leaves a half-filled extra property and goes back to the list.
  const dropCurrent = () => {
    setF((x) => ({ ...x, ...saved[saved.length - 1] }));
    setSaved(saved.slice(0, -1));
    setStep(2);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError("");
    const res = await fetch("/api/residential/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...f, properties: all, termsVersion: residential.terms.version, pageUri: location.href }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) {
      setError(data?.error ?? `Something went wrong. Please call or text ${residential.contact.phone}.`);
      setSending(false);
      return;
    }
    try {
      sessionStorage.setItem(
        CONTACT_KEY,
        JSON.stringify({ name: f.name, mobile: f.mobile, email: f.email, propertyType: f.propertyType, source: f.source, referralCode: f.referralCode }),
      );
    } catch {}
    // Before leaving for Stripe, but never hold them up.
    await Promise.race([draft.done({ email: f.email, phone: f.mobile }), new Promise((r) => setTimeout(r, 1500))]);
    // Card checkout on: pay on Stripe's page, which returns to the thanks page.
    if (data.checkoutUrl) {
      window.location.assign(data.checkoutUrl);
      return;
    }
    const q = new URLSearchParams({ status: data.status, name: f.name.split(" ")[0] });
    if (data.startDate) q.set("start", data.startDate);
    if (data.newAccount) q.set("new", "1");
    if (many) q.set("n", String(data.properties));
    if (data.quotes && data.properties) q.set("quotes", String(data.quotes));
    router.push(`/residential/thanks?${q}`);
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-10 md:py-14">
      <h1 className="text-3xl font-bold">{props.addAnother ? "Add another property" : props.multi ? "Sign up your properties" : "Sign up"}</h1>
      {step === 0 && !saved.length && (
        <p className="mt-2 text-slate-600">
          {props.multi ? "Start with your first property. You can add" : "More than one property? You can add"} up to {MAX} and sign up with one checkout. For more than {MAX},{" "}
          <a href={`sms:${residential.contact.phoneHref}`} className="font-semibold text-res-teal-dark underline underline-offset-4">text us</a>. Questions first?{" "}
          <Link href="/contact" className="font-semibold text-res-teal-dark underline underline-offset-4">Contact us</Link>.
        </p>
      )}
      {step < 2 && saved.length > 0 && (
        <p className="mt-2 text-slate-600" role="status">
          Property {all.length} of up to {MAX}.{" "}
          <button type="button" onClick={dropCurrent} className="font-semibold text-res-teal-dark underline underline-offset-4">Discard this one</button>
        </p>
      )}

      <ol className="mt-6 flex gap-1.5" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <div className={`h-1.5 rounded-full ${i <= step ? "bg-res-teal" : "bg-slate-200"}`} />
            <span className={`mt-1.5 block text-[11px] sm:text-xs ${i === step ? "font-semibold" : "text-slate-500"}`} aria-current={i === step ? "step" : undefined}>
              {s}
            </span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <form onSubmit={next} className="mt-8 space-y-4">
          <div>
            <label htmlFor="street" className={label}>Street address</label>
            <input id="street" required autoComplete="address-line1" value={f.street} onChange={(e) => set("street", e.target.value)} className={input} />
          </div>
          <div className="grid grid-cols-[1fr_8rem] gap-3">
            <div>
              <label htmlFor="city" className={label}>City</label>
              <input id="city" required autoComplete="address-level2" value={f.city} onChange={(e) => set("city", e.target.value)} className={input} />
            </div>
            <div>
              <label htmlFor="zip" className={label}>ZIP</label>
              <input
                id="zip"
                required
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={5}
                pattern="\d{5}"
                value={f.zip}
                onChange={(e) => set("zip", e.target.value.replace(/\D/g, ""))}
                className={input}
              />
            </div>
          </div>
          {!outOfArea && <StepButtons />}
        </form>
      )}

      {step === 0 && outOfArea && (
        <div className="mt-4 rounded-2xl bg-res-mist p-4" role="status">
          <p className="font-semibold">We don&apos;t serve {f.zip} yet.</p>
          <p className="text-sm mt-1">Join the waitlist and we&apos;ll reach out when we start in your area.</p>
          <WaitlistForm zip={f.zip} />
        </div>
      )}

      {step === 1 && (
        <form onSubmit={next} className="mt-8 space-y-5">
          <div>
            <label htmlFor="trashDay" className={label}>Trash pickup day</label>
            <select id="trashDay" required value={f.trashDay} onChange={(e) => set("trashDay", e.target.value)} className={input}>
              <option value="">Choose a day</option>
              {residential.serviceDays.map((d) => (
                <option key={d} value={d}>{dayNames[d]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="bins" className={label}>Number of trash cans</label>
            <select id="bins" value={f.bins} onChange={(e) => set("bins", Number(e.target.value))} className={input}>
              {Array.from({ length: residential.bins.max - residential.bins.min + 1 }, (_, i) => residential.bins.min + i).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">Count trash, recycling and green waste. Plans cover {plans[0].includedBins}; extra cans are {money(plans[0].extraBinPrice)} each per month.</p>
          </div>
          <fieldset>
            <legend className={label}>Anything we should know about access?</legend>
            <div className="space-y-2">
              {residential.accessFlags.map((a) => (
                <label key={a.id} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 cursor-pointer has-[:checked]:border-res-teal has-[:checked]:bg-res-mist">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-[#137F8C]"
                    checked={f.accessFlags.includes(a.id)}
                    onChange={(e) => set("accessFlags", e.target.checked ? [...f.accessFlags, a.id] : f.accessFlags.filter((x) => x !== a.id))}
                  />
                  {a.label}
                </label>
              ))}
            </div>
          </fieldset>
          {f.accessFlags.includes("gate_code") && (
            <div>
              <label htmlFor="gateCode" className={label}>Gate code</label>
              <input id="gateCode" required autoComplete="off" value={f.gateCode} onChange={(e) => set("gateCode", e.target.value)} className={input} />
              <p className="mt-1 text-xs text-slate-500">Stored encrypted. Only our office and the person servicing your home can see it.</p>
            </div>
          )}
          <div>
            <label htmlFor="notes" className={label}>Where are your trash cans? Any notes?</label>
            <textarea id="notes" rows={3} placeholder="Side yard, left of the garage" value={f.accessNotes} onChange={(e) => set("accessNotes", e.target.value)} className={input} />
          </div>
          <div>
            <label htmlFor="ptype" className={label}>Property type</label>
            <select id="ptype" required value={f.propertyType} onChange={(e) => set("propertyType", e.target.value)} className={input}>
              <option value="">Choose one</option>
              {residential.propertyTypes.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          {quoteFlags.length > 0 && (
            <p className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm" role="status">
              Because of the {quoteFlags.map((q) => q.label.toLowerCase()).join(" and ")}, we&apos;ll text you a custom price before your service starts.
            </p>
          )}
          <StepButtons onBack={back} />
        </form>
      )}

      {step === 2 && (
        <form onSubmit={next} className="mt-8 space-y-3">
          <PropertyList all={all} onEdit={editProperty} onRemove={removeProperty} />
          {all.length < MAX ? (
            <button type="button" onClick={addProperty} className="w-full rounded-2xl border-2 border-dashed border-res-teal-dark px-4 py-3 font-semibold text-res-teal-dark hover:bg-res-mist">
              + Add another property
            </button>
          ) : (
            <p className="text-sm text-slate-600">
              That&apos;s the most for one sign-up. For more properties, call or text us at{" "}
              <a href={`tel:${residential.contact.phoneHref}`} className="font-semibold text-res-teal-dark whitespace-nowrap">{residential.contact.phone}</a>.
            </p>
          )}
          <h2 className="pt-4 text-xl font-bold">Choose a plan{many ? " for all of them" : ""}</h2>
          <p className="text-slate-600">
            {many ? `Prices are the total for ${needsQuote ? all.length : ready.length} ${(needsQuote ? all : ready).length === 1 ? "property" : "properties"}` : `Prices for ${f.bins} ${f.bins === 1 ? "can" : "cans"}`}
            {needsQuote ? ". Your final price may differ after we look at access." : ready.length < all.length ? ". We'll text you a custom price for the rest." : "."}
          </p>
          {plans.map((p) => (
            <label key={p.id} className="flex items-start gap-3 rounded-2xl border-2 border-slate-200 p-4 cursor-pointer has-[:checked]:border-res-teal has-[:checked]:bg-res-mist">
              <input type="radio" name="plan" className="mt-1 h-5 w-5 accent-[#137F8C]" checked={f.plan === p.id} onChange={() => set("plan", p.id)} />
              <span className="flex-1">
                <span className="flex justify-between gap-3 font-semibold">
                  <span>
                    {p.name}
                    {(p.mostPopular || p.badge) && (
                      <span className={`ml-2 rounded-full text-white text-[11px] px-2 py-0.5 align-middle ${p.mostPopular ? "bg-res-teal-dark" : "bg-[#C9622B]"}`}>{p.mostPopular ? "Most popular" : p.badge}</span>
                    )}
                  </span>
                  <span className="whitespace-nowrap text-right">
                    {money(totalOf(p, needsQuote ? all : ready))}{p.billing === "monthly" ? "/mo" : ""}
                  </span>
                </span>
                <span className="block text-sm text-slate-600 mt-1">{p.blurb}</span>
              </span>
            </label>
          ))}
          <StepButtons onBack={back} />
        </form>
      )}

      {step === 3 && (
        <form onSubmit={next} className="mt-8 space-y-4">
          <DraftNotice />
          <div>
            <label htmlFor="name" className={label}>Your name</label>
            <input id="name" required autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} className={input} />
          </div>
          <div>
            <label htmlFor="mobile" className={label}>Mobile number</label>
            <input id="mobile" required type="tel" autoComplete="tel" value={f.mobile} onChange={(e) => set("mobile", e.target.value)} className={input} />
            <p className="mt-1 text-xs text-slate-500">We text you about your service.</p>
          </div>
          <div>
            <label htmlFor="email" className={label}>Email</label>
            <input id="email" required type="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} className={input} />
          </div>
          <div>
            <label htmlFor="password" className={label}>Create a password</label>
            <input
              id="password"
              type="password"
              required={!props.addAnother}
              minLength={PASSWORD_MIN}
              autoComplete="new-password"
              value={f.password}
              onChange={(e) => set("password", e.target.value)}
              className={input}
            />
            <p className="mt-1 text-xs text-slate-500">
              At least {PASSWORD_MIN} characters. We&apos;ll email you a link to confirm your email, then you&apos;ll sign in with this password.
              {props.addAnother && " Already have an account with us? Leave this blank."}
            </p>
          </div>
          <div>
            <label htmlFor="confirm" className={label}>Type the password again</label>
            <input
              id="confirm"
              type="password"
              required={!props.addAnother || f.password !== ""}
              minLength={PASSWORD_MIN}
              autoComplete="new-password"
              value={f.confirm}
              onChange={(e) => set("confirm", e.target.value)}
              className={input}
            />
            {f.confirm !== "" && f.confirm !== f.password && <p className="mt-1 text-sm text-red-600">The two passwords don&apos;t match yet.</p>}
          </div>
          <div>
            <label htmlFor="source" className={label}>How did you hear about us? <span className="font-normal text-slate-500">(optional)</span></label>
            <select id="source" value={residential.sources.some((s) => s.id === f.source) ? f.source : ""} onChange={(e) => set("source", e.target.value)} className={input}>
              <option value="">Choose one</option>
              {residential.sources.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ref" className={label}>Referral code <span className="font-normal text-slate-500">(optional)</span></label>
            <input id="ref" autoComplete="off" value={f.referralCode} onChange={(e) => set("referralCode", e.target.value)} className={input} />
          </div>
          <StepButtons onBack={back} />
        </form>
      )}

      {step === 4 && (
        <form onSubmit={submit} className="mt-8 space-y-5">
          <div className="rounded-2xl bg-res-mist p-5 text-sm space-y-1.5">
            <p className="font-semibold text-base">Your service</p>
            {all.map((p, i) => (
              <p key={i}>
                {p.street}, {p.city} {p.zip}. {dayNames[p.trashDay]}, {p.bins} {p.bins === 1 ? "can" : "cans"}: {quoteOf(p) ? "custom price to follow" : money(planPrice(selectedPlan, p.bins))}
              </p>
            ))}
            <p className="pt-1 font-semibold">
              {selectedPlan.name}: {needsQuote ? "custom price to follow" : `${money(totalOf(selectedPlan, ready))}${selectedPlan.billing === "monthly" ? " per month" : ""}${many ? ` for ${ready.length} ${ready.length === 1 ? "property" : "properties"}` : ""}`}
            </p>
          </div>
          <div className="text-sm text-slate-700 space-y-1.5">
            <p className="font-semibold text-base text-res-navy">The short version of the terms</p>
            <ul className="list-disc list-inside space-y-1">
              <li>We move your trash cans on your trash pickup day and follow holiday shifts.</li>
              <li>{selectedPlan.id === "annual" ? "The annual agreement is a 12-month term, billed monthly." : "Monthly plans renew each month until you cancel."}</li>
              <li>You give us safe access to your trash cans.</li>
              <li>Bulky items, trash can cleaning and junk removal aren&apos;t included.</li>
            </ul>
            <p>
              <Link href="/residential/terms" target="_blank" className="font-semibold text-res-teal-dark underline underline-offset-4">Read the full Residential Service Terms</Link>
            </p>
            <p className="text-slate-600">
              We use your details only to provide and manage your service. We don&apos;t sell your information. See our{" "}
              <Link href="/privacy" target="_blank" className="font-semibold text-res-teal-dark underline underline-offset-4">Privacy Notice</Link>.
            </p>
          </div>
          <label className="flex items-start gap-3 rounded-xl border-2 border-slate-200 p-4 cursor-pointer has-[:checked]:border-res-teal">
            <input type="checkbox" required className="mt-0.5 h-5 w-5 accent-[#137F8C]" checked={f.termsAccepted} onChange={(e) => set("termsAccepted", e.target.checked)} />
            <span>I agree to the Residential Service Terms.</span>
          </label>
          {!residential.payments.enabled && !needsQuote && (
            <p className="text-sm text-slate-600">No card needed today. We&apos;ll text you to set up billing before your first visit.</p>
          )}
          {residential.payments.enabled && !needsQuote && (
            <p className="text-sm text-slate-600">Next, you&apos;ll save a card on Stripe&apos;s secure page. We won&apos;t charge it until we approve your {ready.length > 1 ? "properties" : "property"}.</p>
          )}
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={back} className="rounded-full border-2 border-slate-300 px-6 py-3 font-semibold">Back</button>
            <button type="submit" disabled={sending || !f.termsAccepted} className="flex-1 rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white hover:bg-res-navy disabled:opacity-60">
              {sending ? "Sending…" : needsQuote ? "Request my price" : residential.payments.enabled ? "Continue to save your card" : "Sign up"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

const dayNames: Record<string, string> = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday" };

function PropertyList({ all, onEdit, onRemove }: { all: Property[]; onEdit: (i: number) => void; onRemove: (i: number) => void }) {
  const link = "font-semibold text-res-teal-dark underline underline-offset-4";
  return (
    <div>
      <h2 className="text-xl font-bold">{all.length === 1 ? "Your property" : `Your ${all.length} properties`}</h2>
      <ul className="mt-2 divide-y divide-slate-200 rounded-2xl border border-slate-200">
        {all.map((p, i) => (
          <li key={i} className="flex items-start justify-between gap-3 px-4 py-3">
            <div>
              <p className="font-semibold">{p.street}</p>
              <p className="text-sm text-slate-600">
                {p.city} {p.zip} · {dayNames[p.trashDay]} · {p.bins} {p.bins === 1 ? "can" : "cans"}
              </p>
              {quoteOf(p) && <p className="text-sm font-medium text-[#9A4519]">Custom price: we&apos;ll text you</p>}
            </div>
            <div className="flex shrink-0 gap-3 text-sm">
              <button type="button" onClick={() => onEdit(i)} className={link} aria-label={`Edit ${p.street}`}>Edit</button>
              {all.length > 1 && <button type="button" onClick={() => onRemove(i)} className={link} aria-label={`Remove ${p.street}`}>Remove</button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StepButtons({ onBack }: { onBack?: () => void }) {
  return (
    <div className="flex gap-3 pt-2">
      {onBack && (
        <button type="button" onClick={onBack} className="rounded-full border-2 border-slate-300 px-6 py-3 font-semibold">Back</button>
      )}
      <button type="submit" className="flex-1 rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white hover:bg-res-navy">Continue</button>
    </div>
  );
}
