import type { NewStudentInput, Student, StudentList } from "@/types";
import { api } from "./client";

export interface StudentQuery {
  q: string;
  classId: string;
  status: string;
  page: number;
  pageSize: number;
}

export const listStudents = (p: StudentQuery) => {
  const qs = new URLSearchParams({
    page: String(p.page),
    pageSize: String(p.pageSize),
  });
  if (p.q) qs.set("q", p.q);
  if (p.classId) qs.set("class", p.classId);
  if (p.status) qs.set("status", p.status);
  return api<StudentList>(`/api/students?${qs}`);
};

export const getStudent = (id: string) => api<Student>(`/api/students/${id}`);
export const createStudent = (input: NewStudentInput) =>
  api<Student>("/api/students", {
    method: "POST",
    body: JSON.stringify(input),
  });
export const approveStudent = (id: string) =>
  api<Student>(`/api/students/${id}/approve`, { method: "POST" });
export const suspendStudent = (id: string, suspended: boolean) =>
  api<Student>(`/api/students/${id}/suspend`, {
    method: "POST",
    body: JSON.stringify({ suspended }),
  });
export const extendGrace = (id: string, reason: string, days = 7) =>
  api<Student>(`/api/students/${id}/grace-extend`, {
    method: "POST",
    body: JSON.stringify({ reason, days }),
  });

export const checkDuplicate = (name: string, phone: string) =>
  api<{ duplicate: boolean }>(
    `/api/students/duplicate?${new URLSearchParams({ name, phone })}`,
  );
export const exportStudent = (id: string) =>
  api<object>(`/api/students/${id}/export`);
export const deleteStudent = (id: string) =>
  api<{ ok: boolean }>(`/api/students/${id}`, { method: "DELETE" });
