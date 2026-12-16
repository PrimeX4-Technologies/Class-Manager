import type { Metadata } from "next";
import { PermissionsPage } from "@/features/permissions/PermissionsPage";

export const metadata: Metadata = { title: "Permissions" };

export default function Page() {
  return <PermissionsPage />;
}
