import type { Material } from "@/types/materials";
import { api } from "./client";

export const getMyMaterials = (studentId: string) =>
  api<{ items: Material[]; className: string; graceLeft: number | null }>(
    `/api/me/materials?${new URLSearchParams({ studentId })}`,
  );
