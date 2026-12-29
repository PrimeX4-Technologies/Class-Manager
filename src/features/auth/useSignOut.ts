"use client";

import { confirm } from "@/lib/confirm";
import { toast } from "@/lib/toast";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { useAuth } from "./AuthProvider";

/** One sign-out action shared by the desktop sidebar and the mobile top bar. */
export function useSignOut() {
  const router = useRouter();
  const { logout } = useAuth();
  return useCallback(async () => {
    const ok = await confirm({
      title: "Sign out?",
      text: "You will need to sign in again to continue.",
      action: "Sign out",
    });
    if (!ok) return;
    logout();
    toast("Signed out.");
    router.replace("/login");
  }, [logout, router]);
}
