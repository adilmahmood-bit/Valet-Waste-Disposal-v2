"use client";
import { useSyncExternalStore } from "react";
import { enabledPlans, isServiceZip } from "@/config/residential";
import { checkPlace } from "./servedPlaces";

// The cart: the chosen plan and, once checked, the area (a ZIP or city we serve). Kept in this browser until checkout is done.
// One plan covers the whole order; more properties are added during checkout (SignupFlow).
export type Cart = { plan: string; area?: string };

const KEY = "vwd_res_cart";
const CHANGED = "vwd-cart";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange); // another tab
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function setCart(cart: Cart | null) {
  try {
    if (cart) localStorage.setItem(KEY, JSON.stringify(cart));
    else localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new Event(CHANGED));
}

// Puts a plan and/or area in the cart, keeping whatever isn't given: a checked area survives picking a
// plan, and a chosen plan survives checking an area. With no plan yet, the first one. Returns the plan.
export function addToCart(add: Partial<Cart>) {
  const now = parse(read());
  const plan = add.plan ?? now?.plan ?? enabledPlans()[0].id;
  setCart({ plan, area: add.area ?? now?.area });
  return plan;
}

export const useCart = (): Cart | null => parse(useSyncExternalStore(subscribe, read, () => null));

// null = empty. A plan we no longer sell counts as empty; an area we don't serve is ignored.
function parse(raw: string | null): Cart | null {
  if (!raw) return null;
  try {
    const { plan, area } = JSON.parse(raw);
    if (!enabledPlans().some((p) => p.id === plan)) return null;
    return { plan, area: typeof area === "string" && (/^\d{5}$/.test(area) ? isServiceZip(area) : checkPlace(area).kind === "city") ? area : undefined };
  } catch {
    return null;
  }
}
