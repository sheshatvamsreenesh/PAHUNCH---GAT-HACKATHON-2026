"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/shared/Button";
import { ChoiceGroup, TextInput } from "@/components/shared/Form";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { LanguageSelector } from "@/components/shared/LanguageSelector";

type Role = "patient" | "hospital";

export default function RegisterPage() {
  const [role, setRole] = useState<Role>("patient");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", hospitalName: "", title: "" });
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role, ...form }),
      });
      const body = (await res.json().catch(() => null)) as { error?: string; status?: string; redirect?: string } | null;
      if (!res.ok) return setError(body?.error ?? "Could not create the account.");
      if (body?.status === "pending") return setPending(true);
      window.location.href = body?.redirect ?? "/patient";
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-5 py-12">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="heading text-[26px]">
          Pahunch
        </Link>
        <div className="flex items-center gap-2"><LanguageSelector /><ThemeToggle /></div>
      </div>
      <h1 className="display mt-8 text-[44px] leading-[1.02] sm:text-[52px]">Create an account</h1>
      {pending ? (
        <div className="mt-8 bg-panel p-6">
          <h2 className="heading text-[22px]">Request sent</h2>
          <p className="mt-2 text-[15px] text-ink-2">
            The Pahunch team checks every hospital account before it can see patient data. You can sign in once it is approved.
          </p>
          <Link href="/login" className="mt-4 inline-block font-semibold underline">
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
          {error && (
            <p role="alert" className="bg-danger-soft px-4 py-3 text-[13px] text-danger">
              {error}
            </p>
          )}
          <ChoiceGroup
            legend="I am"
            value={role}
            onChange={setRole}
            options={[
              { value: "patient", label: "A patient or caregiver", description: "Use the mobile number your hospital has on file" },
              { value: "hospital", label: "Hospital staff", description: "Approved by the Pahunch team before first use" },
            ]}
          />
          <TextInput label="Full name" required autoComplete="name" value={form.name} onChange={set("name")} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Email" type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
            <TextInput label="Password" type="password" required autoComplete="new-password" hint="8+ characters, a letter and a number" value={form.password} onChange={set("password")} />
          </div>
          {role === "patient" ? (
            <TextInput label="Mobile number" required inputMode="tel" placeholder="98350 41126" hint="Must match the number on your discharge record." value={form.phone} onChange={set("phone")} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Hospital name" required placeholder="District Hospital, Muzaffarpur" value={form.hospitalName} onChange={set("hospitalName")} />
              <TextInput label="Your role" placeholder="Discharge coordinator" value={form.title} onChange={set("title")} />
            </div>
          )}
          <Button type="submit" size="lg" loading={busy}>
            Create account
          </Button>
          <p className="text-[14px] text-ink-2">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-ink underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </main>
  );
}
