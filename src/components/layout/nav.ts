import {
  BarChart3,
  AlertTriangle,
  Banknote,
  ClipboardCheck,
  FileText,
  GraduationCap,
  KeyRound,
  ListChecks,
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

/** v2.0 pages. Add Quizzes, Marks and Access here as they are built. */
export const LMS_NAV: NavItem[] = [
  {
    href: "/materials",
    label: "Materials",
    short: "Materials",
    icon: FileText,
  },
  { href: "/quizzes", label: "Quizzes", short: "Quizzes", icon: ListChecks },
  { href: "/marks", label: "Marks", short: "Marks", icon: BarChart3 },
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
export const ALL_NAV = [...MAIN_NAV, ...LMS_NAV, ...ADMIN_NAV];
export const titleFor = (path: string) =>
  ALL_NAV.find((n) => path.startsWith(n.href))?.label ?? "Class Manager";
