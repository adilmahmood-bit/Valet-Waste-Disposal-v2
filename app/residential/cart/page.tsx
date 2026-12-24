import type { Metadata } from "next";
import CartView from "@/components/residential/CartView";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-10 md:py-14">
      <h1 className="text-3xl md:text-4xl font-bold">Your cart</h1>
      <CartView />
    </div>
  );
}
