"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, BellRing, Phone, Pill } from "lucide-react";
import { Button, ButtonLink } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { DemoNote } from "@/components/shared/Misc";
import { EmptyState, QueryView } from "@/components/shared/States";
import { KeyValue, PageHeader, Panel, SectionHeading, SplitLayout } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { hospitalApi } from "@/lib/api";
import { cn, formatDate, formatDateTime, formatTime, plural, relativeDue } from "@/lib/format";
import { followUpStatus, reportStatus, testStatus } from "@/lib/status";

const timingLabel = { morning: "Morning", afternoon: "Afternoon", night: "Night" };
const foodLabel = { before: "before food", after: "after food", any: "with or without food" };

export default function HospitalPatientDetail() {
  const { id } = useParams<{ id: string }>();
  const q = useQuery(() => hospitalApi.getPatientDetail(id), [id]);
  const remind = useMutation(hospitalApi.sendReminders);
  const toast = useToast();

  return (
    <div className="pt-2 lg:pt-4">
      <QueryView query={q} notFound={<EmptyState title="Patient not found" body="They may have been added in another tab. Demo data resets on reload." action={<ButtonLink href="/hospital/patients">All patients</ButtonLink>} />}>
        {(d) => {
          const p = d.patient;
          const open = d.tests.filter((t) => !["completed", "report-uploaded"].includes(t.status));
          const overdue = open.filter((t) => t.isOverdue);
          return (
            <>
              <PageHeader
                back={{ href: "/hospital/patients", label: "All patients" }}
                kicker={`${p.age} ${p.sex === "M" ? "male" : "female"} · ${p.abhaId ? `ABHA ${p.abhaId}` : "No ABHA ID"} · ${p.village}, ${p.block}`}
                title={p.name}
                description={p.diagnosis || "Diagnosis not entered yet."}
                actions={
                  <>
                    {open.length > 0 && (
                      <Button
                        variant="secondary"
                        icon={<BellRing className="size-4" />}
                        loading={remind.pending}
                        onClick={async () => {
                          const res = await remind.run((overdue.length ? overdue : open).map((t) => t.id));
                          if (res) toast.show({ title: `${plural(res.count, "reminder")} queued for ${p.name}`, demo: true });
                        }}
                      >
                        {overdue.length ? `Remind about ${plural(overdue.length, "overdue test")}` : "Send reminder"}
                      </Button>
                    )}
                    <ButtonLink href={`/hospital/discharge/new?patient=${p.id}`} arrow>
                      {d.plan ? "New plan" : "Create discharge plan"}
                    </ButtonLink>
                  </>
                }
              />
              <SplitLayout
                main={
                  <div className="space-y-14">
                    <section>
                      <SectionHeading title="Prescribed tests" kicker={d.plan ? `From the plan published ${formatDateTime(d.plan.publishedAt)}` : undefined} />
                      <DataTable
                        minWidth={720}
                        rows={d.tests}
                        rowKey={(t) => t.id}
                        rowClassName={(t) => cn(t.isOverdue && "bg-danger-soft/40")}
                        empty={
                          <EmptyState
                            title="No tests prescribed"
                            body="Create a discharge plan to send tests to the patient's phone."
                            action={<ButtonLink href={`/hospital/discharge/new?patient=${p.id}`}>Create discharge plan</ButtonLink>}
                          />
                        }
                        columns={[
                          { key: "t", header: "Test", render: (t) => <CellStack primary={t.test.name} secondary={t.instructions} /> },
                          {
                            key: "d",
                            header: "Due",
                            render: (t) => (
                              <CellStack
                                primary={formatDate(t.dueDate)}
                                secondary={t.completedOn ? `Done ${formatDate(t.completedOn)}` : <span className={cn(t.isOverdue && "font-semibold text-danger")}>{relativeDue(t.dueDate)}</span>}
                              />
                            ),
                          },
                          { key: "s", header: "Status", render: (t) => <StatusBadge meta={testStatus[t.status]} /> },
                          { key: "c", header: "Centre", render: (t) => (t.centre ? <CellStack primary={t.centre.name} secondary={t.booking ? `${formatDate(t.booking.date)} · ${t.booking.ref}` : undefined} /> : <span className="text-muted">Not chosen</span>) },
                          {
                            key: "r",
                            header: "Report",
                            render: (t) =>
                              t.report ? (
                                <Link href={`/hospital/reports?open=${t.report.id}`} onClick={(e) => e.stopPropagation()}>
                                  <StatusBadge meta={reportStatus[t.report.status]} />
                                </Link>
                              ) : (
                                <span className="text-muted">—</span>
                              ),
                          },
                        ]}
                      />
                    </section>

                    {d.plan && (
                      <section>
                        <SectionHeading title="Discharge plan" />
                        {d.plan.summary && <p className="mb-6 max-w-[70ch] text-[15px] leading-relaxed text-ink-2">{d.plan.summary}</p>}
                        <div className="grid gap-8 md:grid-cols-2">
                          <div>
                            <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold">
                              <Pill className="size-4 text-teal-deep" aria-hidden /> Medicines
                            </div>
                            {d.plan.medications.length === 0 ? (
                              <p className="text-sm text-muted">None listed.</p>
                            ) : (
                              <ul className="divide-y divide-line border-y border-line">
                                {d.plan.medications.map((m) => (
                                  <li key={m.id} className="py-3 text-[13px]">
                                    <div className="font-semibold">
                                      {m.name} <span className="font-normal text-ink-2">{m.dose}</span>
                                    </div>
                                    <div className="text-muted">
                                      {m.timing.map((x) => timingLabel[x]).join(", ")} · {foodLabel[m.withFood]} · {m.durationDays} days
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                          <div>
                            <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold">
                              <AlertTriangle className="size-4 text-danger" aria-hidden /> Warning signs given to patient
                            </div>
                            {d.plan.warningSigns.length === 0 ? (
                              <p className="text-sm text-muted">None listed.</p>
                            ) : (
                              <ul className="list-disc space-y-1.5 pl-5 text-[13px] text-ink-2">
                                {d.plan.warningSigns.map((w) => (
                                  <li key={w}>{w}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      </section>
                    )}

                    <section>
                      <SectionHeading as="h3" title="Reminders sent" />
                      {d.reminders.length === 0 ? (
                        <p className="text-sm text-muted">None yet.</p>
                      ) : (
                        <ul className="divide-y divide-line border-y border-line">
                          {d.reminders.slice(0, 8).map((r) => (
                            <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-[13px]">
                              <span>
                                <span className="font-semibold">{r.title}</span>
                                <span className="block text-muted">{r.body}</span>
                              </span>
                              <span className="text-right text-[12px] text-muted">
                                {formatDateTime(r.at)}
                                <span className="block">
                                  {r.channel.toUpperCase().replace("-", " ")} to {r.recipient} · {r.acknowledged ? "seen" : "not seen"}
                                </span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <DemoNote className="mt-3">Reminders are recorded here; no SMS or call is placed from the prototype.</DemoNote>
                    </section>
                  </div>
                }
                aside={
                  <div className="space-y-10">
                    <section>
                      <StatusBadge meta={followUpStatus[p.followUpStatus]} size="md" />
                      <KeyValue
                        className="mt-4"
                        items={[
                          { label: "Phone", value: <a className="underline" href={`tel:${p.phone.replace(/\s/g, "")}`}>{p.phone}</a> },
                          { label: "Doctor", value: d.doctor.name },
                          { label: "Admitted", value: formatDate(p.admittedOn, "medium") },
                          { label: "Discharged", value: formatDate(p.dischargeDate, "medium") },
                          { label: "Language", value: p.preferredLanguage === "hi" ? "Hindi" : "English" },
                        ]}
                      />
                    </section>

                    <section>
                      <div className="mb-3 text-[13px] font-semibold">Caregiver</div>
                      {p.caregiver ? (
                        <Panel className="text-[13px]">
                          <div className="heading text-[18px]">{p.caregiver.name}</div>
                          <div className="text-ink-2">{p.caregiver.relation}</div>
                          <a href={`tel:${p.caregiver.phone.replace(/\s/g, "")}`} className="mt-2 inline-flex items-center gap-1.5 font-semibold">
                            <Phone className="size-3.5" /> {p.caregiver.phone}
                          </a>
                          <div className="mt-2 text-muted">{p.caregiver.notifications ? "Gets copies of reminders" : "Reminders off"}</div>
                        </Panel>
                      ) : (
                        <p className="text-sm text-muted">No caregiver added. The patient can add one from their app.</p>
                      )}
                    </section>

                    <section>
                      <div className="mb-3 text-[13px] font-semibold">Follow-up consultations</div>
                      {d.followUps.length === 0 ? (
                        <p className="text-sm text-muted">None scheduled.</p>
                      ) : (
                        <ul className="space-y-2">
                          {d.followUps.map((f) => (
                            <li key={f.id} className="bg-panel p-3 text-[13px]">
                              <div className="font-semibold">
                                {formatDate(f.date, "medium")} · {formatTime(f.time)}
                              </div>
                              <div className="text-ink-2">
                                {f.purpose} · {f.doctor.name}
                              </div>
                              <div className="mt-1 text-[12px] capitalize text-muted">
                                {f.mode.replace("-", " ")} · {f.status}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </div>
                }
              />
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
