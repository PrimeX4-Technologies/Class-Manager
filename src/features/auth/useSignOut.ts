"use client";

import { toast } from "@/lib/toast";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { useAuth } from "./AuthProvider";

/** One sign-out action shared by the desktop sidebar and the mobile top bar. */
export function useSignOut() {
  const router = useRouter();
  const { logout } = useAuth();
  return useCallback(() => {
    logout();
    toast("Signed out.");
    router.replace("/login");
  }, [logout, router]);
}
