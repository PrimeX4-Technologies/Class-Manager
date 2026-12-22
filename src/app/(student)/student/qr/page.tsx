import type { Metadata } from "next";
import { StudentQrPage } from "@/features/student-portal/StudentQrPage";

export const metadata: Metadata = { title: "My QR card" };

export default function Page() {
  return <StudentQrPage />;
}