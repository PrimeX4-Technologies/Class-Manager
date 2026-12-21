"use client";

import { useQuery } from "@tanstack/react-query";
import { getShopProfile } from "@/lib/api/settings";

/** Business name, address, logo and receipt options. Receipts read from here. */
export function useShopProfile() {
  return useQuery({
    queryKey: ["shop-profile"],
    queryFn: getShopProfile,
    staleTime: 5 * 60_000,
  });
}
