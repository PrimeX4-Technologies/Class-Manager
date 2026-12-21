import type { ShopProfile } from "@/types";
import { api } from "./client";

export const getShopProfile = () => api<ShopProfile>("/api/settings/shop");
/** Used by the Settings page (to be built). */
export const updateShopProfile = (input: Partial<ShopProfile>) => api<ShopProfile>("/api/settings/shop", { method: "PATCH", body: JSON.stringify(input) });