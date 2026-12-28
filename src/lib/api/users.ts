import type { Account, AccountInput } from "@/types/users";
import { api } from "./client";

const send = <T>(path: string, method: string, body?: unknown) =>
  api<T>(path, { method, body: body ? JSON.stringify(body) : undefined });

export const listUsers = () => api<{ items: Account[] }>("/api/users");
export const createUser = (input: AccountInput) =>
  send<Account>("/api/users", "POST", input);
export const updateUser = (id: string, input: AccountInput) =>
  send<Account>(`/api/users/${id}`, "PATCH", input);
export const removeUser = (id: string) =>
  send<void>(`/api/users/${id}`, "DELETE");
export const staffLogin = (input: { email: string; password: string }) =>
  send<Account>("/api/auth/staff/login", "POST", input);
