"use client";

import { useEffect } from "react";
import { useCartStore } from "@/lib/cart-store";

// Очищає кошик після підтвердженого замовлення (накладений платіж або оплачена картка).
export function ClearCartOnMount() {
  const clear = useCartStore((state) => state.clear);
  useEffect(() => {
    clear();
  }, [clear]);
  return null;
}
