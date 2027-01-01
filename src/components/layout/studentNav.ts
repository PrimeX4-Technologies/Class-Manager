import {
  Banknote,
  ClipboardCheck,
  ClipboardList,
  FileText,
  LayoutDashboard,
  QrCode,
  type LucideIcon,
} from "lucide-react";

export interface StudentNavItem {
  href: string;
  label: string;
  /** Shorter label for the phone tab bar. */
  short?: string;
  icon: LucideIcon;
  /** Match the path exactly (the home tab would otherwise match every student page). */
  exact?: boolean;
}

/** Add Materials, Quizzes and Marks here as those pages are built (SRS 4.3, 4.4). */
export const STUDENT_NAV: StudentNavItem[] = [
  { href: "/student", label: "Home", icon: LayoutDashboard, exact: true },
  { href: "/student/materials", label: "Materials", icon: FileText },
  { href: "/student/quizzes", label: "Quizzes", icon: ClipboardList },
  { href: "/student/fees", label: "Fees", icon: Banknote },
  {
    href: "/student/attendance",
    label: "Attendance",
    short: "Attend",
    icon: ClipboardCheck,
  },
  { href: "/student/qr", label: "My QR card", short: "QR", icon: QrCode },
];

export const studentTitleFor = (path: string) =>
  STUDENT_NAV.find((n) => (n.exact ? path === n.href : path.startsWith(n.href)))
    ?.label ?? "Class Manager";
