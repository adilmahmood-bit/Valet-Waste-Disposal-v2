"use client";
import { useEffect } from "react";
import { setCart } from "./cart";

// Empties the cart once the sign-up is finished.
export default function ClearCart() {
  useEffect(() => setCart(null), []);
  return null;
}
