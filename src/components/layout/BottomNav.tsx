"use client";

import { Ellipsis } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Modal, ModalBody, ModalHeader } from "@/components/ui/Modal";
import { cn } from "@/lib/cn";
import { ALL_NAV } from "./nav";

const ITEM_W = 72; // minimum width of one tab, in px
const MIN_VISIBLE = 3;

/** Phone tab order from the Figma design: the daily screens come first. */
const FIRST = ["/dashboard", "/students", "/attendance", "/fees"];
const rank = (href: string) =>
  FIRST.includes(href) ? FIRST.indexOf(href) : FIRST.length;
const TABS = [...ALL_NAV].sort((a, b) => rank(a.href) - rank(b.href));

/**
 * Mobile tab bar that adapts to the screen width. It shows as many tabs as fit.
 * Any tabs that do not fit move into a "More" sheet. The current page is always kept
 * visible in the bar, so users can see where they are.
 */
export function BottomNav() {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  const [capacity, setCapacity] = useState(5); // reasonable guess before the first measurement
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setCapacity(Math.floor(entry.contentRect.width / ITEM_W)),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fitsAll = capacity >= ALL_NAV.length;
  const slots = fitsAll ? ALL_NAV.length : Math.max(MIN_VISIBLE, capacity - 1); // one slot is kept for "More"
  const visible = TABS.slice(0, slots);
  const activeIndex = TABS.findIndex((n) => path.startsWith(n.href));
  if (!fitsAll && activeIndex >= slots) visible[slots - 1] = TABS[activeIndex]; // keep the current tab in the bar
  const overflow = fitsAll ? [] : TABS.filter((n) => !visible.includes(n));

  const tab =
    "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-xs font-semibold text-muted";

  return (
    <>
      <nav
        ref={nav}
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {visible.map((n) => {
          const active = path.startsWith(n.href);
          const Icon = n.icon;
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active ? "page" : undefined}
              className={cn(tab, active && "text-brand-dark")}
            >
              <span className="relative">
                <Icon size={18} aria-hidden />
                {n.badge ? (
                  <Badge
                    tone="danger"
                    solid
                    className="absolute -right-3.5 -top-2 !min-w-4 !px-1 !text-[10px]"
                  >
                    {n.badge}
                    <span className="sr-only"> overdue</span>
                  </Badge>
                ) : null}
              </span>
              <span className="max-w-full truncate">{n.short}</span>
              {active && (
                <span
                  aria-hidden
                  className="absolute inset-x-4 top-0 h-0.5 rounded-b bg-brand"
                />
              )}
            </Link>
          );
        })}

        {overflow.length > 0 && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setMoreOpen(true)}
            className={tab}
          >
            <span className="relative">
              <Ellipsis size={18} aria-hidden />
              {overflow.some((n) => n.badge) && (
                <span
                  aria-hidden
                  className="absolute -right-1.5 -top-1 size-2 rounded-full bg-danger"
                />
              )}
            </span>
            More
          </button>
        )}
      </nav>

      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} label="More">
        <ModalHeader title="More" onClose={() => setMoreOpen(false)} />
        <ModalBody>
          <ul className="-mx-2 -my-2 space-y-0.5">
            {overflow.map((n) => {
              const Icon = n.icon;
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    onClick={() => setMoreOpen(false)}
                    className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-[14px] font-semibold hover:bg-hover"
                  >
                    <Icon size={18} aria-hidden className="text-muted" />
                    {n.label}
                    {n.badge ? (
                      <Badge tone="danger" className="ml-auto">
                        {n.badge}
                      </Badge>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </ModalBody>
        <div className="pb-[env(safe-area-inset-bottom)]" />
      </Modal>
    </>
  );
}
