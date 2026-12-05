"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { Button } from "@/components/shared/Button";
import { TextInput } from "@/components/shared/Form";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { LanguageSelector } from "@/components/shared/LanguageSelector";
import { Tx } from "@/components/shared/Tx";

const DEMO = [
  { role: "Patient", email: "patient@pahunch.demo", password: "Patient@123" },
  { role: "Hospital", email: "hospital@pahunch.demo", password: "Hospital@123" },
  { role: "Pahunch admin", email: "admin@pahunch.demo", password: "Admin@123" },
];

const statusMessage: Record<string, string> = {
  pending: "Your account is waiting for approval by the Pahunch team.",
  suspended: "This account is suspended. Contact the Pahunch team.",
  registered: "Account requested. You can sign in once the Pahunch team approves it.",
};

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(sp.get("error") ? statusMessage[sp.get("error")!] : "");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const body = (await res.json().catch(() => null)) as { error?: string; redirect?: string } | null;
      if (!res.ok) {
        setError(body?.error ?? "Could not sign in.");
        return;
      }
      const next = sp.get("next");
      const role = body?.redirect ?? "/";
      window.location.href = next && next.startsWith(role) ? next : role;
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl gap-12 px-5 py-12 lg:grid-cols-[1fr_380px] lg:items-center">
      <section>
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="heading text-[26px]">
            Pahunch
          </Link>
          <div className="flex items-center gap-2"><LanguageSelector /><ThemeToggle /></div>
        </div>
        <h1 className="display mt-8 text-[44px] leading-[1.02] sm:text-[56px]"><Tx>Sign in</Tx></h1>
        <p className="mt-4 max-w-[46ch] text-[16px] text-ink-2">Patients, hospital staff and the Pahunch verification team each see their own portal.</p>
        <form onSubmit={submit} className="mt-8 max-w-md space-y-4" noValidate>
          {error && (
            <p role="alert" className="bg-danger-soft px-4 py-3 text-[13px] text-danger">
              {error}
            </p>
          )}
          <TextInput label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextInput label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" size="lg" loading={busy} disabled={!email || !password} block>
            <Tx>Sign in</Tx>
          </Button>
          <p className="text-[14px] text-ink-2">
            New here?{" "}
            <Link href="/register" className="font-semibold text-ink underline">
              Create an account
            </Link>
          </p>
        </form>
      </section>
      <aside className="bg-panel p-5">
        <h2 className="heading text-[20px]">Demo accounts</h2>
        <p className="mt-1 text-[13px] text-muted">Synthetic data only. Click to fill in.</p>
        <ul className="mt-4 space-y-2">
          {DEMO.map((d) => (
            <li key={d.email}>
              <button
                type="button"
                onClick={() => {
                  setEmail(d.email);
                  setPassword(d.password);
                }}
                className="w-full border border-line-strong bg-paper p-3 text-left text-[13px] hover:border-ink"
              >
                <span className="block font-semibold">{d.role}</span>
                <span className="block text-ink-2">{d.email}</span>
                <span className="block text-muted">{d.password}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </main>
  );
}
