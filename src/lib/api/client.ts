import type { ApiErrorBody } from "@/types";

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: ApiErrorBody,
  ) {
    super(body.reason ?? body.error);
  }
  /** SRS access gate: 403 { error: "access_denied", reason: "overdue" } */
  get isAccessDenied() {
    return this.status === 403 && this.body.error === "access_denied";
  }
}

/** Every request goes through here so the backend can be swapped without touching screens. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    let body: ApiErrorBody = { error: "unknown" };
    try {
      body = await res.json();
    } catch {}
    throw new ApiError(res.status, body);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}
