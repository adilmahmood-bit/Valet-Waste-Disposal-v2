"use client";
import { useRouter } from "next/navigation";
import { trackEvent } from "@/lib/client/gtag";
import { addToCart } from "./cart";

// Puts a plan in the cart and opens it. With no `plan`, one already in the cart stays. The cart checks
// the area first if we don't have one yet.
export default function AddToCart({ plan, area, className }: { plan?: string; area?: string; className: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        trackEvent("add_to_cart", { plan: addToCart({ plan, area }) });
        router.push("/residential/cart");
      }}
      className={className}
    >
      Add to cart
    </button>
  );
}
