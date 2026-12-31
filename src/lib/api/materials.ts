import type { Material, MaterialInput } from "@/types/materials";
import { api } from "./client";

export const listMaterials = () => api<{ items: Material[] }>("/api/materials");
export const saveMaterial = (input: MaterialInput, id?: string) =>
  api<Material>(id ? `/api/materials/${id}` : "/api/materials", {
    method: id ? "PATCH" : "POST",
    body: JSON.stringify(input),
  });
