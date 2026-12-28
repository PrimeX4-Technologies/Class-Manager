"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";

export type StaffRole = "teacher" | "assistant" | "accountant";
export type SessionRole = StaffRole | "student";
export interface Session {
  name: string;
  role: SessionRole;
  /** Set for students only (e.g. "TCM-00124"). */
  studentId?: string;
}

const KEY = "cm.session";
const EVENT = "cm-session";

interface AuthValue {
  session: Session | null;
  /** false during server render and first hydration pass. */
  hydrated: boolean;
  login: (s: Session) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}
const read = () => localStorage.getItem(KEY);
const noop = () => () => {};

/**
 * MOCK AUTH. Replace with real auth (SRS §3: role checks must be enforced
 * server-side; this client session only drives the UI).
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  const session = useMemo<Session | null>(() => {
    try {
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      return null;
    }
  }, [raw]);

  const login = useCallback((s: Session) => {
    localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event(EVENT));
  }, []);
  const logout = useCallback(() => {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const value = useMemo(
    () => ({ session, hydrated, login, logout }),
    [session, hydrated, login, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
