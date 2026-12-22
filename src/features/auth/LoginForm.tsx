"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { Field, Input } from "@/components/ui/Field";
import { cn } from "@/lib/cn";
import { useAuth, type StaffRole } from "./AuthProvider";
import { StudentLogin } from "./StudentLogin";

type Mode = "staff" | "student";

export function LoginForm() {
  const router = useRouter();
  const { session, hydrated, login } = useAuth();
  const [mode, setMode] = useState<Mode>("staff");
  const [email, setEmail] = useState("nimal@glowtuition.lk");
  const [password, setPassword] = useState("demo1234");
  const [role, setRole] = useState<StaffRole>("teacher");
  const [error, setError] = useState("");

  useEffect(() => {
    if (hydrated && session)
      router.replace(session.role === "student" ? "/student" : "/dashboard");
  }, [hydrated, session, router]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim()))
      return setError("Enter a valid email address.");
    if (password.length < 6)
      return setError("Password must be at least 6 characters.");
    setError("");
    login({ name: role === "teacher" ? "Nimal Perera" : "Dilani Silva", role });
    router.replace("/dashboard");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-8 pt-[max(2rem,env(safe-area-inset-top))]">
      <Card className="w-full max-w-sm p-6">
        <div className="flex items-center gap-2.5 font-bold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-white">
            C
          </span>
          Class Manager
        </div>
        <h1 className="mb-1 mt-6 text-2xl font-bold">Sign in</h1>
        <p className="mb-4 text-muted">
          {mode === "staff"
            ? "Use your staff account to manage classes and fees."
            : "Use your student ID to see your class and QR card."}
        </p>

        <div
          role="group"
          aria-label="Sign in as"
          className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-hover p-1"
        >
          {(["staff", "student"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                "min-h-9 rounded-md border text-[13px] font-semibold",
                mode === m
                  ? "border-line bg-surface text-brand-dark"
                  : "border-transparent text-muted hover:text-ink",
              )}
            >
              {m === "staff" ? "Staff" : "Student"}
            </button>
          ))}
        </div>

        {mode === "student" ? (
          <StudentLogin />
        ) : (
          <>
            <form onSubmit={onSubmit} noValidate className="space-y-4">
              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger"
                >
                  {error}
                </p>
              )}
              <Field label="Email" htmlFor="email">
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field label="Password" htmlFor="password">
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              <Field label="Demo: sign in as" htmlFor="role">
                <Dropdown
                  id="role"
                  fullWidth
                  value={role}
                  onChange={(v) => setRole(v as StaffRole)}
                  options={[
                    { value: "teacher", label: "Teacher" },
                    { value: "assistant", label: "Assistant" },
                  ]}
                />
              </Field>
              <Button
                type="submit"
                variant="primary"
                className="w-full min-h-11"
              >
                Sign in
              </Button>
            </form>
            <p className="mt-4 text-xs text-muted">
              Forgot your password? Ask the teacher account to reset it.
            </p>
          </>
        )}
      </Card>
    </main>
  );
}
