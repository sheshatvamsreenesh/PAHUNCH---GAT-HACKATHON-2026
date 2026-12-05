"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { EyeOff, Eye, Paperclip } from "lucide-react";
import { Button, ButtonLink } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { DataTable } from "@/components/shared/DataTable";
import { TextArea } from "@/components/shared/Form";
import { DemoNote, ProgressBar, Stars, TrustScoreTile } from "@/components/shared/Misc";
import { Modal } from "@/components/shared/Overlay";
import { QueryView } from "@/components/shared/States";
import { PageHeader, SectionHeading, SplitLayout } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { ScheduleVisitModal } from "@/components/admin/ScheduleVisitModal";
import { ScoreHistoryChart } from "@/components/admin/ScoreHistoryChart";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { adminApi } from "@/lib/api";
import { cn, formatDate, formatMoney, relativePast } from "@/lib/format";
import { availabilityStatus, complaintCategory, complaintStatus, verificationStatus, visitReason } from "@/lib/status";

const outcomeMeta = {
  verified: { label: "Verified", tone: "teal" as const },
  "verified-with-issues": { label: "Verified with issues", tone: "amber" as const },
  failed: { label: "Failed", tone: "danger" as const },
};

export default function AdminCentreDetail() {
  const { id } = useParams<{ id: string }>();
  const q = useQuery(() => adminApi.getCentreAdmin(id), [id]);
  const [schedule, setSchedule] = useState(false);
  const [hideOpen, setHideOpen] = useState(false);
  const [reason, setReason] = useState("");
  const vis = useMutation(adminApi.setAvailableTodayVisibility);
  const toast = useToast();

  return (
    <div className="pt-2 lg:pt-4">
      <QueryView query={q}>
        {(d) => {
          const c = d.centre;
          return (
            <>
              <PageHeader
                back={{ href: "/admin/centres", label: "All centres" }}
                kicker={`${c.code} · ${c.kind} · ${c.ownership === "government" ? "Government" : "Private"}`}
                title={c.name}
                description={`${c.address}, ${c.block} · ${c.phone} · ${c.hours}`}
                actions={
                  <>
                    <ButtonLink href={`/admin/verification?centre=${c.id}`} arrow>
                      Record a visit
                    </ButtonLink>
                    <Button variant="secondary" onClick={() => setSchedule(true)}>
                      Schedule visit
                    </Button>
                  </>
                }
              />

              <div
                className={cn(
                  "mb-8 flex flex-wrap items-center justify-between gap-4 border p-4",
                  c.hiddenFromAvailableToday ? "border-danger/40 bg-danger-soft/50" : "border-line bg-paper",
                )}
              >
                <div className="flex items-start gap-3 text-sm">
                  {c.hiddenFromAvailableToday ? <EyeOff className="mt-0.5 size-4 text-danger" /> : <Eye className="mt-0.5 size-4 text-teal-deep" />}
                  <div>
                    <div className="font-semibold">{c.hiddenFromAvailableToday ? "Hidden from patients' “Available today”" : "Shown to patients as listed"}</div>
                    <div className="text-[13px] text-ink-2">
                      {c.hiddenFromAvailableToday ? c.hiddenReason : "Hiding does not change the trust score. Use it while a report is being checked."}
                    </div>
                  </div>
                </div>
                {c.hiddenFromAvailableToday ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={vis.pending}
                    onClick={async () => {
                      if (await vis.run(c.id, false)) toast.show({ title: "Restored to “Available today”", demo: true });
                    }}
                  >
                    Show again
                  </Button>
                ) : (
                  <Button size="sm" variant="danger" onClick={() => setHideOpen(true)}>
                    Hide from “Available today”
                  </Button>
                )}
              </div>

              <SplitLayout
                main={
                  <div className="space-y-14">
                    <section>
                      <SectionHeading title="Score history" kicker="Monthly trust score" />
                      <ScoreHistoryChart data={c.scoreHistory} thresholds={d.model.thresholds} />
                    </section>

                    <section>
                      <SectionHeading title="Tests listed" kicker="Who last updated each line matters: team checks outrank centre updates." />
                      <DataTable
                        minWidth={620}
                        rows={d.offerings}
                        rowKey={(o) => o.testCode}
                        columns={[
                          { key: "t", header: "Test", render: (o) => <span className="font-semibold">{o.test.name}</span> },
                          { key: "p", header: "Price", render: (o) => formatMoney(o.price) },
                          { key: "a", header: "Shown to patients", render: (o) => <StatusBadge meta={availabilityStatus[o.availability]} /> },
                          {
                            key: "u",
                            header: "Updated",
                            render: (o) => (
                              <span className="text-[13px]">
                                {relativePast(o.updatedAt)}
                                <span className="block text-[12px] text-muted">{o.updatedBy.replace("-", " ")}</span>
                              </span>
                            ),
                          },
                        ]}
                      />
                    </section>

                    <section>
                      <SectionHeading title="Verification history" action={<Link href={`/admin/verification?centre=${c.id}`} className="text-sm text-ink-2 hover:text-ink">Record a visit</Link>} />
                      {d.records.length === 0 ? (
                        <p className="text-sm text-muted">No visits recorded yet.</p>
                      ) : (
                        <ol className="space-y-3">
                          {d.records.map((r) => (
                            <li key={r.id} className="border border-line bg-paper p-5">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="heading text-[19px]">{formatDate(r.visitDate, "long")}</div>
                                  <div className="text-[13px] text-muted">by {r.officer?.name}</div>
                                </div>
                                <StatusBadge tone={outcomeMeta[r.outcome].tone} label={outcomeMeta[r.outcome].label} size="md" />
                              </div>
                              <p className="mt-3 text-[14px] text-ink-2">{r.observations}</p>
                              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[12px] text-muted">
                                <span>Tests checked: {r.testsChecked.map((t) => `${t.testCode}${t.available ? "" : " ✕"}`).join(", ")}</span>
                                <span>Reagents: {r.reagents}</span>
                                <span>Staff: {r.staff}</span>
                                {r.attachments.length > 0 && (
                                  <span className="inline-flex items-center gap-1">
                                    <Paperclip className="size-3" /> {r.attachments.length} files
                                  </span>
                                )}
                              </div>
                            </li>
                          ))}
                        </ol>
                      )}
                    </section>
                  </div>
                }
                aside={
                  <div className="space-y-10">
                    <section>
                      <div className="flex items-start gap-4">
                        <TrustScoreTile score={c.trustScore} size="lg" />
                        <div className="space-y-2 pt-1 text-[13px]">
                          <StatusBadge meta={verificationStatus[c.verificationStatus]} />
                          <p className="text-ink-2">Last check {c.lastVisit ? formatDate(c.lastVisit, "day-month-year") : "never"}</p>
                          <p className="text-ink-2">Next {formatDate(c.nextVisit, "day-month-year")}</p>
                        </div>
                      </div>
                      <div className="mt-6 space-y-3.5">
                        {d.model.components.map((comp) => {
                          const s = c.componentScores[comp.key];
                          return (
                            <div key={comp.key}>
                              <div className="mb-1.5 flex justify-between gap-3 text-[13px]">
                                <span className="text-ink-2">{comp.label}</span>
                                <span className="tabular-nums">
                                  <b>{s}</b>
                                  <span className="text-muted"> · {((s * comp.weight) / 100).toFixed(1)}/{comp.weight} pts</span>
                                </span>
                              </div>
                              <ProgressBar value={s} tone={s >= 80 ? "teal" : s >= 65 ? "amber" : "danger"} label={comp.label} />
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-5 flex items-center gap-2 text-[13px] text-ink-2">
                        <Stars value={c.rating} /> {c.rating.toFixed(1)} · {c.verifiedReviews} verified reviews
                      </div>
                    </section>

                    <section>
                      <SectionHeading as="h3" title="Complaints" />
                      {d.complaints.length === 0 ? (
                        <p className="text-sm text-muted">None received.</p>
                      ) : (
                        <ul className="divide-y divide-line border-y border-line">
                          {d.complaints.map((x) => (
                            <li key={x.id}>
                              <Link href={`/admin/complaints/${x.id}`} className="block py-3 hover:bg-panel/50">
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-[13px] font-semibold">
                                    {x.code}
                                    <span className="block font-normal text-muted">{complaintCategory[x.category].label}</span>
                                  </span>
                                  <StatusBadge meta={complaintStatus[x.status]} />
                                </div>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>

                    {d.visits.length > 0 && (
                      <section>
                        <SectionHeading as="h3" title="Scheduled" />
                        {d.visits.map((v) => (
                          <div key={v.id} className="bg-panel p-4 text-[13px]">
                            <div className="font-semibold">{formatDate(v.date, "medium")} · {visitReason[v.reason]}</div>
                            <div className="text-ink-2">{v.assignee?.name}</div>
                            {v.notes && <div className="mt-1 text-muted">{v.notes}</div>}
                          </div>
                        ))}
                      </section>
                    )}
                  </div>
                }
              />

              <ScheduleVisitModal open={schedule} onClose={() => setSchedule(false)} centreId={c.id} />
              <Modal
                open={hideOpen}
                onClose={() => setHideOpen(false)}
                title="Hide from “Available today”?"
                description="Patients will still see the centre, with your reason. The trust score does not change."
                footer={
                  <>
                    <Button variant="ghost" onClick={() => setHideOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      variant="danger"
                      disabled={reason.trim().length < 10}
                      loading={vis.pending}
                      onClick={async () => {
                        if (!(await vis.run(c.id, true, reason.trim()))) return;
                        toast.show({ title: `${c.name} hidden from “Available today”`, demo: true });
                        setHideOpen(false);
                        setReason("");
                      }}
                    >
                      Hide
                    </Button>
                  </>
                }
              >
                <TextArea label="Reason shown to patients" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="e.g. X-ray reported not running by 2 patients. Our team is checking." hint="At least 10 characters. Write it in plain words." />
                <DemoNote className="mt-4">Saved to the database. Patients see the change.</DemoNote>
              </Modal>
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
