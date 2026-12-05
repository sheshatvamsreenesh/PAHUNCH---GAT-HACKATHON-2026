"use client";

import { useState } from "react";
import { Ambulance, Building2, MessageSquare, Phone, PhoneCall, Smartphone, Stethoscope, Sun, Sunrise, Moon, User } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { DemoNote } from "@/components/shared/Misc";
import { QueryView } from "@/components/shared/States";
import { PageHeader, Panel, SectionHeading, SplitLayout } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { CaregiverModal } from "@/components/patient/CaregiverModal";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { patientApi } from "@/lib/api";
import { cn, formatDate, formatDateTime, formatTime, relativeDue } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { trackingStatusMeta } from "@/lib/status";
import { Tx } from "@/components/shared/Tx";
import type { Reminder } from "@/types";

const timingIcon = { morning: Sunrise, afternoon: Sun, night: Moon };
const timingLabel = { morning: "Morning", afternoon: "Afternoon", night: "Night" };
const channelIcon = { sms: MessageSquare, app: Smartphone, "voice-call": PhoneCall };
const contactIcon = { ambulance: Ambulance, hospital: Building2, doctor: Stethoscope, caregiver: User };

export default function RemindersPage() {
  const q = useQuery(() => patientApi.getAftercare(), []);
  const autoTitle = (a: NonNullable<Reminder["auto"]>) => {
    const test = tr(a.testName);
    if (a.offsetDays === -1) return tr("{test} is overdue", { test });
    if (a.offsetDays === 0) return tr("{test} is due today", { test });
    if (a.offsetDays === 1) return tr("{test} is due tomorrow", { test });
    return tr("{test} is due in {n} days", { test, n: a.offsetDays });
  };
  const ack = useMutation(patientApi.acknowledgeReminder);
  const [cgOpen, setCgOpen] = useState(false);
  const toast = useToast();
  const { tr } = useT();

  return (
    <div className="pt-2 lg:pt-4">
      <QueryView query={q}>
        {(d) => (
          <>
            <PageHeader
              kicker={`After-care plan from ${d.doctor?.name ?? "your doctor"} · ${d.hospital.name}`}
              title={tr("Reminders and after-care")}
              description="What is coming up, which medicines to take, and when to get help. Your caregiver sees the same reminders."
            />

            <a
              href="tel:108"
              className="mb-10 flex flex-wrap items-center justify-between gap-4 bg-danger-fill px-5 py-4 text-white transition-colors hover:opacity-95"
            >
              <span className="flex items-center gap-3">
                <Ambulance className="size-6" aria-hidden />
                <span>
                  <span className="heading block text-[22px]"><Tx>Emergency? Call 108</Tx></span>
                  <span className="text-[13px] text-white/85">Free government ambulance. Calls go straight from your phone.</span>
                </span>
              </span>
              <span className="inline-flex h-11 items-center gap-2 bg-white px-4 text-sm font-bold text-[#b4372b]">
                <Phone className="size-4" aria-hidden /> Call 108
              </span>
            </a>

            <SplitLayout
              main={
                <div className="space-y-12">
                  <section>
                    <SectionHeading title="Coming up" />
                    <ul className="divide-y divide-line border-y border-line">
                      {d.upcomingTests.map((t) => (
                        <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                          <div>
                            <div className="font-semibold">{t.test.name}</div>
                            <div className="text-[13px] text-ink-2">
                              {t.booking
                                ? `${formatDate(t.booking.date, "medium")}, ${formatTime(t.booking.time)} · ${t.centre?.name}`
                                : `Due ${formatDate(t.dueDate)} (${relativeDue(t.dueDate)})`}
                            </div>
                          </div>
                          <StatusBadge meta={trackingStatusMeta[t.tracking]} />
                        </li>
                      ))}
                      {d.followUps
                        .filter((f) => f.status === "scheduled")
                        .map((f) => (
                          <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                            <div>
                              <div className="font-semibold">Doctor review with {f.doctor.name}</div>
                              <div className="text-[13px] text-ink-2">
                                {formatDate(f.date, "medium")}, {formatTime(f.time)} · {f.mode === "video" ? "Video call" : f.mode === "phone" ? "Phone call" : "At the hospital"} · {f.purpose}
                              </div>
                            </div>
                            <StatusBadge tone="navy" label="Follow-up" />
                          </li>
                        ))}
                    </ul>
                  </section>

                  <section>
                    <SectionHeading title="Medicines" kicker="As written in your discharge plan. Do not change doses without asking your doctor." />
                    {d.plan && d.plan.medications.length > 0 ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        {d.plan.medications.map((m) => (
                          <div key={m.id} className="border border-line bg-paper p-4">
                            <div className="font-semibold">{m.name}</div>
                            <div className="mt-0.5 text-[13px] text-ink-2">
                              {m.dose} · {m.frequency} · {m.withFood === "after" ? "after food" : m.withFood === "before" ? "before food" : "any time"} · {m.durationDays} days
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {m.timing.map((tm) => {
                                const Icon = timingIcon[tm];
                                return (
                                  <span key={tm} className="inline-flex items-center gap-1.5 bg-panel px-2 py-1 text-[12px] font-semibold">
                                    <Icon className="size-3.5 text-amber-deep" aria-hidden />
                                    {timingLabel[tm]}
                                  </span>
                                );
                              })}
                            </div>
                            {m.instructions && <p className="mt-2 text-[12px] text-muted">{m.instructions}</p>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted">No medicines in your plan.</p>
                    )}
                  </section>

                  <section>
                    <SectionHeading title="Messages sent to you" kicker="Reminders and alerts from the last two weeks" />
                    <ul className="space-y-2">
                      {d.reminders.map((r) => {
                        const Icon = channelIcon[r.channel];
                        return (
                          <li key={r.id} className={cn("flex items-start gap-4 border p-4", r.acknowledged ? "border-line bg-transparent" : "border-ink bg-paper")}>
                            <Icon className="mt-0.5 size-5 shrink-0 text-teal" aria-hidden />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <span className="font-semibold">{r.auto ? autoTitle(r.auto) : r.title}</span>
                                {r.auto && r.recipient === "patient" && <span className="bg-panel px-1.5 py-0.5 text-[11px] font-semibold text-ink-2"><Tx>To you</Tx></span>}
                                {r.recipient === "caregiver" && <span className="bg-amber-soft px-1.5 py-0.5 text-[11px] font-semibold text-amber-deep"><Tx>To caregiver</Tx></span>}
                              </div>
                              <p className="mt-0.5 text-[13px] text-ink-2">{r.auto ? (r.auto.offsetDays === -1 ? tr("Please book or contact your hospital.") : tr("Find a centre and book")) : r.body}</p>
                              <div className="mt-1 text-[12px] text-muted">
                                {formatDateTime(r.at)} · {r.auto ? tr("In-app only. No SMS or calls are sent.") : r.channel === "voice-call" ? "Voice call" : r.channel === "sms" ? "SMS" : "App"}
                              </div>
                            </div>
                            {r.acknowledged ? (
                              <span className="shrink-0 text-[12px] text-muted"><Tx>Seen</Tx></span>
                            ) : (
                              <Button size="sm" variant="secondary" loading={ack.pending} onClick={() => ack.run(r.id)}>
                                <Tx>Mark as seen</Tx>
                              </Button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                </div>
              }
              aside={
                <div className="space-y-6">
                  <Panel className="bg-danger-soft/60">
                    <h2 className="heading text-[20px]">Go to hospital or call 108 if you have</h2>
                    <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[14px] leading-snug">
                      {(d.plan?.warningSigns.length ? d.plan.warningSigns : ["Any sign your doctor told you to watch for"]).map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                    <p className="mt-3 text-[12px] text-ink-2">Approved by {d.doctor?.name}. Pahunch does not diagnose.</p>
                  </Panel>

                  <section>
                    <h2 className="heading mb-3 text-[20px]"><Tx>Important numbers</Tx></h2>
                    <ul className="divide-y divide-line border-y border-line">
                      {d.emergencyContacts.map((c) => {
                        const Icon = contactIcon[c.kind];
                        return (
                          <li key={c.phone}>
                            <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 py-3 hover:bg-panel/60">
                              <Icon className="size-5 shrink-0 text-navy" aria-hidden />
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-semibold">{c.name}</span>
                                <span className="block text-[12px] text-muted">{c.detail}</span>
                              </span>
                              <span className="text-sm font-bold tabular-nums">{c.phone}</span>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </section>

                  <Panel>
                    <h2 className="heading text-[20px]"><Tx>Caregiver</Tx></h2>
                    {d.patient.caregiver ? (
                      <div className="mt-3 text-sm">
                        <div className="font-semibold">
                          {d.patient.caregiver.name} · {d.patient.caregiver.relation}
                        </div>
                        <div className="text-ink-2">{d.patient.caregiver.phone}</div>
                        <div className="mt-2">
                          <StatusBadge tone={d.patient.caregiver.notifications ? "teal" : "neutral"} label={d.patient.caregiver.notifications ? "Gets your reminders" : "Reminders off"} />
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-ink-2">Add someone who can get reminders and book for you.</p>
                    )}
                    <Button variant="secondary" size="sm" className="mt-4" onClick={() => setCgOpen(true)}>
                      {d.patient.caregiver ? "Change" : "Add caregiver"}
                    </Button>
                  </Panel>

                  <div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3"
                      onClick={() => toast.show({ title: "Call request noted", body: "The ward desk would call you back.", demo: true })}
                    >
                      Ask the hospital to call me back
                    </Button>
                    <DemoNote className="mt-2">Reminders and call-backs are not sent from the prototype.</DemoNote>
                  </div>
                </div>
              }
            />
            <CaregiverModal open={cgOpen} onClose={() => setCgOpen(false)} current={d.patient.caregiver} />
          </>
        )}
      </QueryView>
    </div>
  );
}
