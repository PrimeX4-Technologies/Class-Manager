"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, HelpCircle, LogOut } from "lucide-react";
import { useSignOut } from "@/features/auth/useSignOut";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { ADMIN_NAV, LMS_NAV, MAIN_NAV, type NavItem } from "./nav";

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium hover:bg-hover",
        active &&
          "bg-brand-soft font-semibold text-brand-dark hover:bg-brand-soft",
      )}
    >
      <Icon size={16} aria-hidden />
      {item.label}
      {item.badge ? (
        <Badge tone="danger" className="ml-auto">
          {item.badge}
        </Badge>
      ) : null}
    </Link>
  );
}

export function Sidebar() {
  const path = usePathname();
  const signOut = useSignOut();
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col gap-0.5 border-r border-line bg-surface p-3 md:flex">
      <div className="flex items-center gap-2.5 px-2 pb-4 pt-1">
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand font-bold text-white">
          <GraduationCap size={17} aria-hidden />
        </span>
        <div className="leading-tight">
          <div className="text-sm font-bold">Class Manager</div>
          <div className="text-xs text-muted">Tuition management</div>
        </div>
      </div>
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {MAIN_NAV.map((n) => (
          <NavLink key={n.href} item={n} active={path.startsWith(n.href)} />
        ))}
      </nav>
      <div className="px-2.5 pb-1 pt-4 text-xs font-semibold text-muted">
        Learning management
      </div>
      <nav aria-label="Learning management" className="flex flex-col gap-0.5">
        {LMS_NAV.map((n) => (
          <NavLink key={n.href} item={n} active={path.startsWith(n.href)} />
        ))}
      </nav>
      <div className="px-2.5 pb-1 pt-4 text-xs font-semibold text-muted">
        Administration
      </div>
      <nav aria-label="Administration" className="flex flex-col gap-0.5">
        {ADMIN_NAV.map((n) => (
          <NavLink key={n.href} item={n} active={path.startsWith(n.href)} />
        ))}
      </nav>
      <div className="mt-auto space-y-2">
        <div className="flex items-center gap-2 px-2.5 py-1.5 text-[13px] text-muted">
          <HelpCircle size={16} aria-hidden /> Help center
        </div>
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center gap-2.5 rounded-lg border border-line px-2.5 py-2 text-[13.5px] font-semibold hover:bg-hover"
        >
          <LogOut size={16} aria-hidden />
          Sign out
        </button>
      </div>
    </aside>
  );
}
