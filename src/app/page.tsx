import type { Metadata } from "next";
import Link from "next/link";
import { BloodTubeArt, StethoscopeArt, XRayArt } from "@/components/shared/Illustrations";
import { DemoSettingsPanel } from "@/components/shared/DemoSettingsPanel";
import { ThemeToggle } from "@/components/shared/ThemeToggle";

export const metadata: Metadata = { title: "Choose a portal" };

const portals = [
  {
    href: "/hospital",
    index: "01",
    name: "Hospital",
    persona: "Dr. Anjali Sinha · District Hospital, Muzaffarpur",
    does: "Writes the discharge plan, prescribes tests, reviews reports as they come back.",
    tone: "bg-paper text-ink",
    art: <StethoscopeArt className="h-[96px] w-auto" />,
  },
  {
    href: "/patient",
    index: "02",
    name: "Patient",
    persona: "Ramesh Kumar, 61 · Mushahari block",
    does: "Sees each prescribed test as a task, finds a verified centre, books, gets reports.",
    tone: "bg-amber text-ink-static",
    art: <BloodTubeArt className="h-[96px] w-auto" />,
  },
  {
    href: "/admin",
    index: "03",
    name: "Pahunch team",
    persona: "Vikram Tiwari · Verification lead",
    does: "Checks centres in person, investigates complaints, keeps trust scores honest.",
    tone: "bg-teal text-ink-static",
    art: <XRayArt className="h-[96px] w-auto" />,
  },
];

const flow = [
  ["Hospital", "Creates a discharge plan with prescribed tests"],
  ["Patient", "Receives each test as a pending task"],
  ["Patient", "Finds a centre and requests a booking"],
  ["Pahunch team", "Keeps verification records, complaints and scores"],
  ["Patient", "Sees availability and trust before travelling"],
  ["Patient", "Tracks booking, test and report upload"],
  ["Hospital", "Receives the report for review"],
  ["Patient", "Task updates to done"],
];

export default function Home() {
  return (
    <div className="mx-auto min-h-dvh max-w-[1240px] px-5 pb-16 pt-8 sm:px-8">
      <header className="flex items-center justify-between gap-3">
        <span className="heading text-[26px] tracking-[-0.045em]">Pahunch</span>
        <div className="flex items-center gap-2.5">
          <span className="bg-amber-soft px-2.5 py-1 text-[12px] font-semibold text-amber-deep">Synthetic demo data</span>
          <ThemeToggle />
        </div>
      </header>

      <section className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end">
        <div>
          <h1 className="display text-balance text-[44px] sm:text-[60px] xl:text-[68px]">
            From a hospital prescription to a test that actually gets done.
          </h1>
        </div>
        <p className="max-w-[52ch] text-[17px] leading-relaxed text-ink-2 lg:pb-2">
          One platform, three views. Choose a portal and sign in. Each role sees only its own data, and every change is saved
          to the database. <a href="/login" className="font-semibold text-ink underline">Sign in</a> or{" "}
          <a href="/register" className="font-semibold text-ink underline">create an account</a>.
        </p>
      </section>

      <section aria-label="Portals" className="mt-12 grid gap-3 md:grid-cols-3">
        {portals.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            className={`${p.tone} group flex min-h-[340px] flex-col p-5 transition-transform duration-200 hover:-translate-y-1`}
          >
            <div className="flex items-start justify-between">
              <span className="text-[13px] font-semibold tabular-nums">{p.index}</span>
              <span className="text-[13px] font-semibold opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                Open ↗
              </span>
            </div>
            <div className="heading mt-6 text-[34px]">{p.name}</div>
            <div className="mt-1 text-[13px] opacity-80">{p.persona}</div>
            <p className="mt-4 max-w-[34ch] text-[14px] leading-relaxed">{p.does}</p>
            <div className="mt-auto pt-6">{p.art}</div>
          </Link>
        ))}
      </section>

      <section className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <h2 className="heading text-[28px]">How the portals hand work to each other</h2>
          <ol className="mt-6 grid gap-x-6 sm:grid-cols-2">
            {flow.map(([who, what], i) => (
              <li key={i} className="flex gap-4 border-t border-line py-4">
                <span className="w-6 shrink-0 text-[13px] font-semibold tabular-nums text-muted">{i + 1}</span>
                <span>
                  <span className="block text-[12px] font-semibold text-teal-deep">{who}</span>
                  <span className="block text-[15px] text-ink">{what}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <DemoSettingsPanel />
      </section>
    </div>
  );
}
