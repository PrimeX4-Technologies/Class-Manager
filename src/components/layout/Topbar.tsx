"use client";

import { usePathname } from "next/navigation";
import { Bell, BookOpen, LogOut, MessageSquare, Search } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/features/auth/AuthProvider";
import { useSignOut } from "@/features/auth/useSignOut";
import { Button, buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { titleFor } from "./nav";

export function Topbar() {
  const path = usePathname();
  const { session } = useAuth();
  const signOut = useSignOut();
  // The Figma phone screen for Attendance has its own top bar: logo, title, Send alerts.
  const attendance = path.startsWith("/attendance");
  const initials = (session?.name ?? "")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  // The quiz builder draws its own header with Preview, Save draft and Publish.
  if (/^\/quizzes\/./.test(path)) return null;

  return (
    <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-surface px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] md:px-6">
      {attendance && (
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-white md:hidden">
          <BookOpen size={16} aria-hidden />
        </span>
      )}
      <span aria-hidden className="hidden text-[13px] text-muted md:inline">
        Class Manager /
      </span>
      <h1 className="text-base font-bold md:text-lg">{titleFor(path)}</h1>
      {attendance && (
        <Link
          href="/messages"
          className={buttonClass("primary", "sm", "ml-auto md:hidden")}
        >
          <MessageSquare size={14} aria-hidden /> Send alerts
        </Link>
      )}
      <div
        className={cn(
          "ml-auto flex items-center gap-2",
          attendance && "max-md:hidden",
        )}
      >
        <label className="hidden min-h-9 w-72 items-center gap-2 rounded-lg border border-line px-3 text-muted lg:flex">
          <Search size={15} aria-hidden />
          <span className="sr-only">Search</span>
          <input
            className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-muted"
            placeholder="Search students, IDs, or classes…"
          />
        </label>
        <button
          aria-label="Notifications"
          className="relative flex size-9 items-center justify-center rounded-lg border border-line hover:bg-hover"
        >
          <Bell size={16} aria-hidden />
          <span
            className="absolute right-2 top-2 size-1.5 rounded-full bg-danger"
            aria-hidden
          />
        </button>
        <div className="hidden text-right leading-tight sm:block">
          <div className="text-[13px] font-semibold">{session?.name}</div>
          <div className="text-xs capitalize text-muted">{session?.role}</div>
        </div>
        <span className="flex size-9 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand-dark">
          {initials}
        </span>
        {/* Mobile only. On desktop, Sign out lives at the bottom of the sidebar. */}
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
  );
}
