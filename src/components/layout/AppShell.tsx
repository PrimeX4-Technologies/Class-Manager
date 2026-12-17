"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session, hydrated } = useAuth();

  useEffect(() => {
    if (hydrated && !session) router.replace("/login");
  }, [hydrated, session, router]);

  if (!hydrated || !session)
    return <div className="min-h-dvh" aria-busy="true" />;

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[232px_1fr]">
      <Sidebar />
      <div className="min-w-0 pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <Topbar />
        <main className="mx-auto w-full max-w-[1760px] p-4 md:p-6 2xl:px-10">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
