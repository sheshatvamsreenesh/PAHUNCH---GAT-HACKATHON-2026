"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { BadgeCheck, Info } from "lucide-react";
import { Button, ButtonLink } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { ChoiceGroup, SelectField, TextArea } from "@/components/shared/Form";
import { DemoNote, Timeline, TrustScoreTile, type TimelineEntry } from "@/components/shared/Misc";
import { Modal } from "@/components/shared/Overlay";
import { QueryView } from "@/components/shared/States";
import { KeyValue, PageHeader, Panel, SectionHeading, SplitLayout } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { ScheduleVisitModal } from "@/components/admin/ScheduleVisitModal";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { adminApi } from "@/lib/api";
import type { ComplaintStatus } from "@/types";
import { cn, formatDate, formatDateTime } from "@/lib/format";
import { complaintCategory, complaintStatus } from "@/lib/status";

type EntryKind = "notes" | "centreResponses" | "correctiveActions";

const entryLabels: Record<EntryKind, { tab: string; placeholder: string; button: string }> = {
  notes: { tab: "Investigation note", placeholder: "What you checked, who you spoke to…", button: "Add note" },
  centreResponses: { tab: "Centre's response", placeholder: "What the centre told us, in their words", button: "Record response" },
  correctiveActions: { tab: "Corrective action", placeholder: "What the centre will change, and how we will check it", button: "Record action" },
};

export default function ComplaintDetail() {
  const { id } = useParams<{ id: string }>();
  const q = useQuery(() => adminApi.getComplaint(id), [id]);
  const [kind, setKind] = useState<EntryKind>("notes");
  const [text, setText] = useState("");
  const [visitOpen, setVisitOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [closeOutcome, setCloseOutcome] = useState<"resolved" | "rejected" | "">("");
  const [closeNote, setCloseNote] = useState("");
  const addEntry = useMutation(adminApi.addComplaintEntry);
  const update = useMutation(adminApi.updateComplaint);
  const close = useMutation(adminApi.closeComplaint);
  const toast = useToast();

  return (
    <div className="pt-2 lg:pt-4">
      <QueryView query={q}>
        {(d) => {
          const c = d.complaint;
          const closed = c.status === "resolved" || c.status === "rejected";
          const timeline: TimelineEntry[] = [
            { at: c.receivedAt, title: "Complaint received", actor: c.submittedBy, tone: "amber" as const },
            ...c.notes.map((n) => ({ at: n.at, title: "Investigation note", body: n.text, actor: n.author, tone: "purple" as const })),
            ...c.centreResponses.map((n) => ({ at: n.at, title: "Centre responded", body: n.text, actor: n.author, tone: "navy" as const })),
            ...c.correctiveActions.map((n) => ({ at: n.at, title: "Corrective action recorded", body: n.text, actor: n.author, tone: "teal" as const })),
          ].sort((a, b) => a.at.localeCompare(b.at));

          return (
            <>
              <PageHeader
                back={{ href: "/admin/complaints", label: "All complaints" }}
                kicker={`${c.code} · received ${formatDateTime(c.receivedAt)}`}
                title={`${complaintCategory[c.category].label} at ${c.centre.name}`}
                actions={<StatusBadge meta={complaintStatus[c.status]} size="md" />}
              />
              <SplitLayout
                main={
                  <div className="space-y-12">
                    <section>
                      <blockquote className="border-l-4 border-amber bg-paper p-5">
                        <p className="text-[17px] leading-relaxed">“{c.description}”</p>
                        <footer className="mt-3 flex flex-wrap items-center gap-3 text-[13px] text-muted">
                          <span>{c.submittedBy}</span>
                          {c.test && <span>· {c.test.name}</span>}
                          {c.verifiedVisit ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-teal-deep">
                              <BadgeCheck className="size-3.5" /> Booking at this centre confirmed
                            </span>
                          ) : (
                            <span>· Visit not confirmed by a booking</span>
                          )}
                        </footer>
                      </blockquote>
                      <p className="mt-3 flex gap-2 text-[13px] text-ink-2">
                        <Info className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden />
                        The centre&apos;s score does not change because of this complaint. It changes only if a site visit or the centre&apos;s own records confirm it.
                      </p>
                    </section>

                    {d.related.length > 0 && (
                      <section>
                        <SectionHeading as="h3" title={`Same problem reported ${d.related.length} more ${d.related.length === 1 ? "time" : "times"}`} />
                        <ul className="divide-y divide-line border-y border-line">
                          {d.related.map((r) => (
                            <li key={r.id}>
                              <Link href={`/admin/complaints/${r.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-panel/50">
                                <span className="text-sm">
                                  <b>{r.code}</b> · {formatDate(r.receivedAt)} · “{r.description.slice(0, 70)}
                                  {r.description.length > 70 ? "…" : ""}”
                                </span>
                                <StatusBadge meta={complaintStatus[r.status]} />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                    <section>
                      <SectionHeading title="Investigation" />
                      <Timeline entries={timeline} />
                    </section>

                    {!closed && (
                      <section id="actions" className="scroll-mt-24">
                        <SectionHeading as="h3" title="Add to the record" />
                        <div className="flex flex-wrap gap-2" role="tablist">
                          {(Object.keys(entryLabels) as EntryKind[]).map((k) => (
                            <button
                              key={k}
                              type="button"
                              role="tab"
                              aria-selected={kind === k}
                              onClick={() => setKind(k)}
                              className={cn("h-10 border px-3.5 text-[13px] font-semibold", kind === k ? "border-ink bg-ink text-white" : "border-line-strong bg-paper hover:border-ink")}
                            >
                              {entryLabels[k].tab}
                            </button>
                          ))}
                        </div>
                        <TextArea className="mt-4" label={entryLabels[kind].tab} value={text} onChange={(e) => setText(e.target.value)} placeholder={entryLabels[kind].placeholder} rows={3} />
                        <div className="mt-3 flex flex-wrap items-center gap-4">
                          <Button
                            disabled={text.trim().length < 5}
                            loading={addEntry.pending}
                            onClick={async () => {
                              const res = await addEntry.run(c.id, kind, text.trim(), kind === "centreResponses" ? c.centre.name : undefined);
                              if (res) {
                                setText("");
                                toast.show({ title: `${entryLabels[kind].tab} added`, demo: true });
                              }
                            }}
                          >
                            {entryLabels[kind].button}
                          </Button>
                          <DemoNote>Saved to the complaint record.</DemoNote>
                        </div>
                      </section>
                    )}

                    {c.closingNote && (
                      <Panel>
                        <div className="text-[13px] font-semibold">{c.status === "resolved" ? "Resolved" : "Rejected with reason"}</div>
                        <p className="mt-1 text-[15px]">{c.closingNote}</p>
                      </Panel>
                    )}
                  </div>
                }
                aside={
                  <div className="space-y-8">
                    <section className="space-y-4">
                      <SelectField
                        label="Status"
                        value={c.status}
                        disabled={closed}
                        onChange={async (e) => {
                          const v = e.target.value as ComplaintStatus;
                          if (v === "resolved" || v === "rejected") {
                            setCloseOutcome(v);
                            setCloseOpen(true);
                            return;
                          }
                          if (await update.run(c.id, { status: v })) toast.show({ title: `Status: ${complaintStatus[v].label}`, demo: true });
                        }}
                        options={(Object.keys(complaintStatus) as ComplaintStatus[]).map((s) => ({ value: s, label: complaintStatus[s].label }))}
                      />
                      <SelectField
                        label="Assigned to"
                        value={c.assignedTo ?? ""}
                        placeholder="Unassigned"
                        disabled={closed}
                        onChange={async (e) => {
                          if (await update.run(c.id, { assignedTo: e.target.value })) toast.show({ title: "Reassigned", demo: true });
                        }}
                        options={d.staff.map((s) => ({ value: s.id, label: `${s.name} · ${s.title}` }))}
                      />
                    </section>

                    <section>
                      <div className="mb-3 text-[13px] font-semibold">Site visit</div>
                      {d.visit ? (
                        <Panel className="text-[13px]">
                          <div className="font-semibold">
                            {formatDate(d.visit.date, "medium")} · {d.visit.assignee?.name}
                          </div>
                          <div className="text-ink-2">{d.visit.status === "completed" ? "Completed" : d.visit.isOverdue ? "Overdue" : "Scheduled"}</div>
                          {d.visit.status === "scheduled" && (
                            <ButtonLink href={`/admin/verification?centre=${c.centreId}`} size="sm" variant="secondary" className="mt-3">
                              Record visit result
                            </ButtonLink>
                          )}
                        </Panel>
                      ) : (
                        <Button variant="secondary" block disabled={closed} onClick={() => setVisitOpen(true)}>
                          Schedule a site visit
                        </Button>
                      )}
                    </section>

                    <section>
                      <div className="mb-3 text-[13px] font-semibold">Centre</div>
                      <Link href={`/admin/centres/${c.centreId}`} className="flex items-start gap-4 hover:opacity-90">
                        <TrustScoreTile score={c.centre.trustScore} size="sm" />
                        <div>
                          <div className="heading text-[18px]">{c.centre.name}</div>
                          <div className="text-[12px] text-muted">
                            {c.centre.openComplaints} open complaints · {c.centre.hiddenFromAvailableToday ? "hidden from “Available today”" : "shown as listed"}
                          </div>
                        </div>
                      </Link>
                      <KeyValue
                        className="mt-4"
                        items={[
                          { label: "Phone", value: c.centre.phone },
                          { label: "Last team visit", value: formatDate(c.centre.lastVisit) },
                        ]}
                      />
                    </section>

                    {!closed && (
                      <Button variant="primary" block onClick={() => setCloseOpen(true)}>
                        Close complaint
                      </Button>
                    )}
                  </div>
                }
              />

              <ScheduleVisitModal open={visitOpen} onClose={() => setVisitOpen(false)} centreId={c.centreId} complaintId={c.id} />
              <Modal
                open={closeOpen}
                onClose={() => setCloseOpen(false)}
                title={`Close ${c.code}`}
                description="The patient sees your closing note. Write it in plain words."
                footer={
                  <>
                    <Button variant="ghost" onClick={() => setCloseOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      disabled={!closeOutcome || closeNote.trim().length < 10}
                      loading={close.pending}
                      onClick={async () => {
                        const res = await close.run(c.id, closeOutcome as "resolved" | "rejected", closeNote.trim());
                        if (res) {
                          toast.show({ title: `${c.code} closed`, demo: true });
                          setCloseOpen(false);
                        }
                      }}
                    >
                      Close complaint
                    </Button>
                  </>
                }
              >
                <div className="space-y-5">
                  <ChoiceGroup
                    legend="Outcome"
                    value={closeOutcome}
                    onChange={setCloseOutcome}
                    options={[
                      { value: "resolved", label: "Resolved", description: "Upheld, and the centre fixed it" },
                      { value: "rejected", label: "Rejected with reason", description: "Not upheld after checking" },
                    ]}
                  />
                  <TextArea
                    label={closeOutcome === "rejected" ? "Reason (required)" : "Closing note"}
                    value={closeNote}
                    onChange={(e) => setCloseNote(e.target.value)}
                    rows={3}
                    hint="At least 10 characters."
                  />
                  <DemoNote>No message is sent to the patient from the prototype.</DemoNote>
                </div>
              </Modal>
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
