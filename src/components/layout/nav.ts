import {
  AlertTriangle,
  Banknote,
  ClipboardCheck,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  MessageSquare,
  Settings,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  /** Short label for the mobile tab bar. */
  short: string;
  icon: LucideIcon;
  badge?: number;
}

export const MAIN_NAV: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    short: "Home",
    icon: LayoutDashboard,
  },
  { href: "/students", label: "Students", short: "Students", icon: Users },
  { href: "/classes", label: "Classes", short: "Classes", icon: GraduationCap },
  {
    href: "/attendance",
    label: "Attendance",
    short: "Attend",
    icon: ClipboardCheck,
  },
  { href: "/fees", label: "Fees", short: "Fees", icon: Banknote },
  {
    href: "/overdue",
    label: "Overdue Payments",
    short: "Overdue",
    icon: AlertTriangle,
    badge: 14,
  },
  {
    href: "/messages",
    label: "Messages",
    short: "Messages",
    icon: MessageSquare,
  },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/users", label: "Users", short: "Users", icon: UserCog },
  {
    href: "/permissions",
    label: "Permissions",
    short: "Access",
    icon: KeyRound,
  },
  { href: "/settings", label: "Settings", short: "Settings", icon: Settings },
];

/** Same tabs as the sidebar. The mobile bar scrolls horizontally to reach all of them. */
export const ALL_NAV = [...MAIN_NAV, ...ADMIN_NAV];
export const titleFor = (path: string) =>
  ALL_NAV.find((n) => path.startsWith(n.href))?.label ?? "Class Manager";
