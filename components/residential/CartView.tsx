"use client";
import Link from "next/link";
import { IconCircleCheck } from "@tabler/icons-react";
import { residential, enabledPlans, money, planById } from "@/config/residential";
import { trackEvent } from "@/lib/client/gtag";
import { setCart, useCart } from "./cart";
import ZipCheck from "./ZipCheck";

const link = "font-semibold text-res-teal-dark underline underline-offset-4";

export default function CartView() {
  const cart = useCart();
  if (!cart) {
    return (
      <div className="mt-6 rounded-2xl bg-res-mist p-6">
        <p className="font-semibold">Your cart is empty.</p>
        <Link href="/residential/pricing" className="mt-4 inline-block rounded-full bg-res-teal-dark px-6 py-3 font-semibold text-white hover:bg-res-navy">See plans and pricing</Link>
      </div>
    );
  }
  const plan = planById(cart.plan)!;
  const step = "text-xl font-bold";
  return (
    <div className="mt-6 space-y-8">
      <section aria-label="Your plan" className="rounded-2xl border border-slate-200 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <label htmlFor="cart-plan" className="block text-sm font-semibold">Plan</label>
            <select id="cart-plan" value={plan.id} onChange={(e) => setCart({ ...cart, plan: e.target.value })} className="mt-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base focus:border-res-teal focus:outline-none">
              {enabledPlans().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <p className="text-right"><span className="text-2xl font-bold">{money(plan.basePrice)}</span><span className="block text-sm text-slate-600">per month</span></p>
        </div>
        <p className="mt-4 text-sm text-slate-700">
          Up to {plan.includedBins} cans. Extra cans {money(plan.extraBinPrice)} each per month. No setup cost.
        </p>
        <p className="mt-1 text-sm text-slate-700">Price is per property. You can add up to {residential.maxPropertiesPerSignup} properties at checkout.</p>
        <button type="button" onClick={() => setCart(null)} className={`mt-3 text-sm ${link}`}>Remove</button>
      </section>

      {cart.area ? (
        <section>
          <p className="flex items-center gap-2 font-semibold" role="status">
            <IconCircleCheck size={22} className="shrink-0 text-res-teal-dark" aria-hidden="true" /> We serve {cart.area}.
            <button type="button" onClick={() => setCart({ plan: cart.plan })} className={`text-sm ${link}`}>Change</button>
          </p>
          <Link
            href={`/residential/signup/full?${new URLSearchParams({ ...(/^\d{5}$/.test(cart.area) && { zip: cart.area }), plan: cart.plan })}`}
            onClick={() => trackEvent("begin_checkout")}
            className="mt-4 block rounded-full bg-res-teal-dark px-6 py-3.5 text-center text-lg font-semibold text-white hover:bg-res-navy"
          >
            Check out
          </Link>
          {residential.payments.enabled && <p className="mt-2 text-center text-sm text-slate-600">You&apos;ll save a card at checkout. We won&apos;t charge it until we approve your property.</p>}
        </section>
      ) : (
        <section>
          <h2 className={step}>Check if we serve your street</h2>
          <div className="mt-3"><ZipCheck onServed={(area) => setCart({ ...cart, area })} /></div>
        </section>
      )}
      <p className="text-slate-700">Questions first? <Link href="/contact" className={link}>Contact us</Link>.</p>
    </div>
  );
}
