"use client";

import { Phone } from "lucide-react";
import { Skeleton } from "@/components/shared/States";
import { PageHeader, Panel } from "@/components/shared/Surfaces";
import { useQuery } from "@/hooks/useQuery";
import { patientApi } from "@/lib/api";

const faqs = [
  {
    q: "Where do my tests come from?",
    a: "Your doctor adds them to your discharge plan before you leave the hospital. Each one appears here as a task with a due date.",
  },
  {
    q: "Do I have to pay through Pahunch?",
    a: "No. You pay the centre directly. Government centres are free. The price shown is what the centre listed.",
  },
  {
    q: "What if the test is not available when I arrive?",
    a: "Please tell us using “Report a problem”. Three reports about the same test hide it from “Available today” until our team checks.",
  },
  {
    q: "Who sees my reports?",
    a: "You, your doctor at the hospital, and your caregiver if you added one. Centres only see the tests you booked with them.",
  },
];

export default function HelpPage() {
  const model = useQuery(() => patientApi.getTrustModel(), []);
  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader title="Help" description="Short answers to common questions. For anything urgent, call the numbers below." />
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-12">
          <dl className="divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <div key={f.q} className="py-5">
                <dt className="heading text-[20px]">{f.q}</dt>
                <dd className="mt-2 max-w-[65ch] text-[15px] leading-relaxed text-ink-2">{f.a}</dd>
              </div>
            ))}
          </dl>
          <section id="verification" className="scroll-mt-24">
            <h2 className="heading text-[28px]">How we verify centres</h2>
            <p className="mt-3 max-w-[65ch] text-[15px] leading-relaxed text-ink-2">
              Every centre gets a trust score out of 100. It is made of five parts. Centres update their own test list; our team
              visits in person to check it; and patients tell us what really happened.
            </p>
            {!model.data && <Skeleton className="mt-6 h-64 w-full" />}
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {model.data?.components.map((c) => (
                <li key={c.key} className="grid gap-1 py-4 sm:grid-cols-[1fr_auto] sm:gap-6">
                  <div>
                    <div className="font-semibold">{c.label}</div>
                    <div className="text-[13px] text-ink-2">{c.description}</div>
                  </div>
                  <div className="num text-[28px]">{c.weight}</div>
                </li>
              ))}
            </ul>
            {model.data && <p className="mt-3 text-[12px] text-muted">Illustrative model, {model.data.version}. Points out of 100.</p>}
          </section>
        </div>
        <aside className="space-y-4">
          <Panel>
            <h2 className="heading text-[20px]">Talk to someone</h2>
            <ul className="mt-3 space-y-3 text-sm">
              <li>
                <a href="tel:108" className="flex items-center gap-2 font-bold text-danger">
                  <Phone className="size-4" aria-hidden /> 108 · Ambulance
                </a>
              </li>
              <li>
                <a href="tel:+916212240101" className="flex items-center gap-2 font-semibold">
                  <Phone className="size-4" aria-hidden /> District Hospital emergency
                </a>
              </li>
              <li className="text-ink-2">Pahunch helpline (demo): 1800 000 0000, 9 AM – 6 PM</li>
            </ul>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
