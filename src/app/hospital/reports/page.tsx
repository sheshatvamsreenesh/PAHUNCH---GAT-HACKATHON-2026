"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Flag, Hourglass } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { SearchInput, Tabs, Toolbar } from "@/components/shared/Controls";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { ChoiceGroup, TextArea } from "@/components/shared/Form";
import { DemoNote, Timeline } from "@/components/shared/Misc";
import { Drawer, Modal } from "@/components/shared/Overlay";
import { ReportDocument } from "@/components/shared/ReportDocument";
import { EmptyState, ListSkeleton, QueryView } from "@/components/shared/States";
import { PageHeader } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { hospitalApi, type ReportView } from "@/lib/api";
import type { ReportStatus } from "@/types";
import { cn, formatDate, relativePast } from "@/lib/format";
import { reportStatus } from "@/lib/status";

type View = "to-review" | ReportStatus | "all";

const FLAG_REASONS = [
  { value: "Values do not match the patient's condition", label: "Values look wrong", description: "Do not match the patient's condition" },
  { value: "Report belongs to a different patient", label: "Wrong patient", description: "Name, age or ID does not match" },
  { value: "Wrong test reported", label: "Wrong test", description: "Not the test that was prescribed" },
  { value: "File is unreadable or incomplete", label: "Unreadable", description: "Blurry, cut off or missing pages" },
];

export default function HospitalReports() {
  const sp = useSearchParams();
  const [view, setView] = useState<View>("to-review");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(sp.get("open"));
  const q = useQuery(() => hospitalApi.listReports(), []);

  const match = (r: ReportView, v: View) => (v === "all" ? true : v === "to-review" ? r.status === "uploaded" || r.status === "under-review" : r.status === v);
  const rows = useMemo(() => {
    const s = query.trim().toLowerCase();
    return (q.data ?? []).filter((r) => match(r, view)).filter((r) => !s || `${r.patient.name} ${r.test.name} ${r.centre.name} ${r.bookingRef ?? ""}`.toLowerCase().includes(s));
  }, [q.data, view, query]);
  const count = (v: View) => q.data?.filter((r) => match(r, v)).length;
  const open = q.data?.find((r) => r.id === openId);

  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader title="Reports" description="Reports uploaded by centres or patients. Review each one; flag anything that looks wrong and the Pahunch team investigates the centre." />
      <Tabs
        value={view}
        onChange={setView}
        className="mb-6"
        tabs={[
          { value: "to-review", label: "To review", count: count("to-review") },
          { value: "pending", label: "Pending upload", count: count("pending") },
          { value: "verified", label: "Verified", count: count("verified") },
          { value: "flagged", label: "Flagged", count: count("flagged") },
          { value: "all", label: "All", count: count("all") },
        ]}
      />
      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder="Patient, test, centre or reference" className="w-full sm:w-80" />
      </Toolbar>
      <QueryView query={q} loading={<ListSkeleton rows={6} />}>
        {() => (
          <DataTable
            rows={rows}
            rowKey={(r) => r.id}
            onRowClick={(r) => setOpenId(r.id)}
            minWidth={900}
            rowClassName={(r) => cn(r.status === "flagged" && "bg-danger-soft/40")}
            empty={<EmptyState title={view === "to-review" ? "All caught up" : "No reports here"} body={view === "to-review" ? "Nothing is waiting for your review." : undefined} />}
            columns={[
              { key: "p", header: "Patient", render: (r) => <CellStack primary={r.patient.name} secondary={`${r.patient.age} ${r.patient.sex}`} /> },
              { key: "t", header: "Test", render: (r) => <CellStack primary={r.test.name} secondary={r.bookingRef} /> },
              { key: "c", header: "Centre", render: (r) => <CellStack primary={r.centre.name} secondary={`Tested ${formatDate(r.testDate)}`} /> },
              {
                key: "u",
                header: "Uploaded",
                render: (r) => (r.uploadedAt ? <CellStack primary={relativePast(r.uploadedAt)} secondary={`by ${r.uploadedBy}`} /> : <span className="text-muted">Not yet</span>),
              },
              {
                key: "f",
                header: "Values",
                render: (r) => {
                  const out = r.values.filter((v) => v.flag).length;
                  return r.values.length === 0 ? <span className="text-muted">—</span> : <span className={cn("text-[13px]", out && "font-semibold text-amber-deep")}>{out ? `${out} out of range` : "All in range"}</span>;
                },
              },
              { key: "s", header: "Status", render: (r) => <StatusBadge meta={reportStatus[r.status]} /> },
            ]}
          />
        )}
      </QueryView>
      {open && <ReportDrawer report={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function ReportDrawer({ report: r, onClose }: { report: ReportView; onClose: () => void }) {
  const toast = useToast();
  const review = useMutation(hospitalApi.markReportReviewed);
  const start = useMutation(hospitalApi.startReportReview);
  const flag = useMutation(hospitalApi.flagReport);
  const [note, setNote] = useState("");
  const [flagOpen, setFlagOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const canAct = r.status === "uploaded" || r.status === "under-review";

  return (
    <>
      <Drawer
        open
        onClose={onClose}
        width="max-w-2xl"
        kicker={`${r.patient.name} · ${r.centre.name}`}
        title={r.test.name}
        footer={
          canAct ? (
            <>
              <Button variant="danger" icon={<Flag className="size-4" />} onClick={() => setFlagOpen(true)}>
                Flag as incorrect
              </Button>
              {r.status === "uploaded" && (
                <Button
                  variant="secondary"
                  loading={start.pending}
                  onClick={async () => {
                    if (await start.run(r.id)) toast.show({ title: "Marked as under review", demo: true });
                  }}
                >
                  Start review
                </Button>
              )}
              <Button
                loading={review.pending}
                onClick={async () => {
                  if (await review.run(r.id, note.trim())) {
                    toast.show({ title: "Report marked as reviewed", body: `${r.patient.name} sees “Doctor has seen this”.`, demo: true });
                    setNote("");
                  }
                }}
              >
                Mark reviewed
              </Button>
            </>
          ) : undefined
        }
      >
        <div className="space-y-8">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge meta={reportStatus[r.status]} size="md" />
            {r.reviewedBy && <span className="text-[13px] text-muted">Reviewed by {r.reviewedBy}</span>}
          </div>
          {r.status === "pending" ? (
            <div className="flex gap-3 bg-panel p-5 text-sm text-ink-2">
              <Hourglass className="size-5 shrink-0 text-muted" aria-hidden />
              Waiting for {r.centre.name} to upload. Tested {formatDate(r.testDate, "medium")}; usual turnaround {r.test.turnaroundHours} hours.
            </div>
          ) : (
            <ReportDocument r={r} />
          )}
          {canAct && <TextArea label="Note for the record" hint="Optional. Visible to doctors at this hospital." rows={2} value={note} onChange={(e) => setNote(e.target.value)} />}
          <section>
            <div className="mb-3 text-[13px] font-semibold">History and corrections</div>
            <Timeline entries={[...r.history].reverse().map((h) => ({ at: h.at, title: h.action, body: h.note, actor: h.actor, tone: h.action.startsWith("Flag") ? ("danger" as const) : h.action.startsWith("Marked") ? ("teal" as const) : ("navy" as const) }))} />
          </section>
          {canAct && <DemoNote>Review actions are saved and the patient sees the new status.</DemoNote>}
        </div>
      </Drawer>
      <Modal
        open={flagOpen}
        onClose={() => setFlagOpen(false)}
        title="Flag this report"
        description={`The report is held from ${r.patient.name.split(" ")[0]}'s “verified” list and the Pahunch team checks ${r.centre.name}. Flagging alone does not lower the centre's score.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setFlagOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={!reason}
              loading={flag.pending}
              onClick={async () => {
                const res = await flag.run(r.id, detail.trim() ? `${reason}. ${detail.trim()}` : reason);
                if (res) {
                  toast.show({ title: "Report flagged", body: "Sent to the Pahunch verification team.", demo: true });
                  setFlagOpen(false);
                  setReason("");
                  setDetail("");
                }
              }}
            >
              Flag report
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <ChoiceGroup legend="What is wrong?" value={reason} onChange={setReason} options={FLAG_REASONS} />
          <TextArea label="Details" hint="Optional" rows={2} value={detail} onChange={(e) => setDetail(e.target.value)} />
          <DemoNote>Nothing is sent to the centre or the Pahunch team from the prototype.</DemoNote>
        </div>
      </Modal>
    </>
  );
}
