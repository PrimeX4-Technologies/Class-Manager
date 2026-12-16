import {
  AlertTriangle,
  Banknote,
  ClipboardCheck,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

export const MAIN_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/students", label: "Students", icon: Users },
  { href: "/classes", label: "Classes", icon: GraduationCap },
  { href: "/attendance", label: "Attendance", icon: ClipboardCheck },
  { href: "/fees", label: "Fees", icon: Banknote },
  {
    href: "/overdue",
    label: "Overdue Payments",
    icon: AlertTriangle,
    badge: 14,
  },
  { href: "/messages", label: "Messages", icon: MessageSquare },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/permissions", label: "Permissions", icon: KeyRound },
  { href: "/settings", label: "Settings", icon: Settings },
];

/** Mobile bottom bar: the four daily screens plus access control. */
export const TAB_NAV: (NavItem & { short: string })[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    short: "Home",
    icon: LayoutDashboard,
  },
  { href: "/students", label: "Students", short: "Students", icon: Users },
  {
    href: "/attendance",
    label: "Attendance",
    short: "Attend",
    icon: ClipboardCheck,
  },
  { href: "/fees", label: "Fees", short: "Fees", icon: Banknote },
  {
    href: "/permissions",
    label: "Permissions",
    short: "Access",
    icon: KeyRound,
  },
];

export const ALL_NAV = [...MAIN_NAV, ...ADMIN_NAV];
export const titleFor = (path: string) =>
  ALL_NAV.find((n) => path.startsWith(n.href))?.label ?? "Class Manager";
