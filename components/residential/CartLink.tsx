"use client";
import Link from "next/link";
import { IconShoppingCart } from "@tabler/icons-react";
import { useCart } from "./cart";

// Cart icon at the top right of every page.
export default function CartLink() {
  const cart = useCart();
  return (
    <Link href="/residential/cart" aria-label={cart ? "Cart, 1 plan" : "Cart, empty"} className="relative grid place-items-center size-11 shrink-0 rounded-full hover:bg-white/10">
      <IconShoppingCart size={24} aria-hidden="true" />
      {cart && <span aria-hidden="true" className="absolute right-0.5 top-0.5 grid place-items-center size-[18px] rounded-full bg-[#40D6DC] text-[11px] font-bold text-res-navy">1</span>}
    </Link>
  );
}
