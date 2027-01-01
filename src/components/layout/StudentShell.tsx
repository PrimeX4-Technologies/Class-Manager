"use client";

import { GraduationCap, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/AuthProvider";
import { useSignOut } from "@/features/auth/useSignOut";
import { cn } from "@/lib/cn";
import { STUDENT_NAV, studentTitleFor } from "./studentNav";

const active = (path: string, n: (typeof STUDENT_NAV)[number]) =>
  n.exact ? path === n.href : path.startsWith(n.href);

/** Layout for signed-in students: a simple header and tabs. Staff screens are not reachable from here. */
export function StudentShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const signOut = useSignOut();
  const { session, hydrated } = useAuth();

  useEffect(() => {
    if (!hydrated) return;
    if (!session) router.replace("/login");
    else if (session.role !== "student") router.replace("/dashboard");
  }, [hydrated, session, router]);

  if (!hydrated || !session || session.role !== "student")
    return <div className="min-h-dvh" aria-busy="true" />;

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[232px_1fr]">
      {/* Desktop and tablet: sidebar with the tabs and Sign out. */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-0.5 border-r border-line bg-surface p-3 md:flex">
        <div className="flex items-center gap-2.5 px-2 pb-4 pt-1">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand font-bold text-white">
            <GraduationCap size={17} aria-hidden />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-bold">Class Manager</div>
            <div className="text-xs text-muted">Student portal</div>
          </div>
        </div>
        <nav aria-label="Student" className="flex flex-col gap-0.5">
          {STUDENT_NAV.map((n) => {
            const Icon = n.icon;
            const on = active(path, n);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium hover:bg-hover",
                  on &&
                    "bg-brand-soft font-semibold text-brand-dark hover:bg-brand-soft",
                )}
              >
                <Icon size={16} aria-hidden />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={signOut}
          className="mt-auto flex w-full items-center gap-2.5 rounded-lg border border-line px-2.5 py-2 text-[13.5px] font-semibold hover:bg-hover"
        >
          <LogOut size={16} aria-hidden />
          Sign out
        </button>
      </aside>

      <div className="min-w-0 pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-surface px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] md:px-6">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand font-bold text-white md:hidden">
            <GraduationCap size={17} aria-hidden />
          </span>
          <span aria-hidden className="hidden text-[13px] text-muted md:inline">
            Student portal /
          </span>
          <h1 className="text-base font-bold md:text-lg">
            {studentTitleFor(path)}
          </h1>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden text-right leading-tight sm:block">
              <div className="text-[13px] font-semibold">{session.name}</div>
              <div className="text-xs text-muted">{session.studentId}</div>
            </div>
            {/* Phones have no sidebar, so Sign out stays here for them. */}
            <Button
              variant="ghost"
              size="sm"
              aria-label="Sign out"
              className="md:hidden"
              onClick={signOut}
            >
              <LogOut size={15} aria-hidden />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1760px] p-4 md:p-6 2xl:px-10">
          {children}
        </main>
      </div>

      <nav
        aria-label="Student"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {STUDENT_NAV.map((n) => {
          const Icon = n.icon;
          const on = active(path, n);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 text-[11px] font-semibold text-muted",
                on && "text-brand-dark",
              )}
            >
              <Icon size={18} aria-hidden />
              <span className="max-w-full truncate">{n.short ?? n.label}</span>
              {on && (
                <span
                  aria-hidden
                  className="absolute inset-x-4 top-0 h-0.5 rounded-b bg-brand"
                />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
