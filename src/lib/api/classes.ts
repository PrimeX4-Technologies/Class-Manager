import type { ClassItem, NewClassInput } from "@/types";
import { api } from "./client";

export const listClasses = () => api<{ items: ClassItem[] }>("/api/classes");
export const getClass = (id: string) => api<ClassItem>(`/api/classes/${id}`);
export const createClass = (input: NewClassInput) =>
  api<ClassItem>("/api/classes", {
    method: "POST",
    body: JSON.stringify(input),
  });
export const updateClass = (id: string, input: NewClassInput) =>
  api<ClassItem>(`/api/classes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
