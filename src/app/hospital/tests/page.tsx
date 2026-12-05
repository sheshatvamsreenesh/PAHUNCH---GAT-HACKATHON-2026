"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { BellRing } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { FilterSelect, SearchInput, Tabs, Toolbar } from "@/components/shared/Controls";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { DemoNote } from "@/components/shared/Misc";
import { EmptyState, ListSkeleton, QueryView } from "@/components/shared/States";
import { PageHeader } from "@/components/shared/Surfaces";
import { ReminderRulePanel } from "@/components/hospital/ReminderRulePanel";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { hospitalApi, type PrescribedTestView } from "@/lib/api";
import { cn, formatDate, plural, relativeDue } from "@/lib/format";
import { reportStatus, trackingStatusMeta } from "@/lib/status";

type View = "all" | "overdue" | "due-soon" | "booked" | "done";

const isDone = (t: PrescribedTestView) => t.status === "completed" || t.status === "report-uploaded";
const isBooked = (t: PrescribedTestView) => ["booking-requested", "confirmed", "sample-collected"].includes(t.status);
const matches: Record<View, (t: PrescribedTestView) => boolean> = {
  all: () => true,
  overdue: (t) => t.isOverdue && !isDone(t),
  "due-soon": (t) => !t.isOverdue && !isDone(t) && !isBooked(t) && t.daysUntilDue <= 14,
  booked: isBooked,
  done: isDone,
};

export default function TestTracking() {
  const sp = useSearchParams();
  const router = useRouter();
  const [view, setView] = useState<View>((sp.get("view") as View) ?? "all");
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const q = useQuery(() => hospitalApi.listTrackedTests(), []);
  const send = useMutation(hospitalApi.sendReminders);
  const toast = useToast();

  const rows = useMemo(() => {
    const s = query.trim().toLowerCase();
    return (q.data?.tests ?? [])
      .filter(matches[view])
      .filter((t) => code === "all" || t.testCode === code)
      .filter((t) => !s || `${t.patient.name} ${t.patient.village} ${t.test.name}`.toLowerCase().includes(s));
  }, [q.data, view, code, query]);

  const remindable = rows.filter((t) => !isDone(t));
  const allChecked = remindable.length > 0 && remindable.every((t) => selected.includes(t.id));
  const count = (v: View) => q.data?.tests.filter(matches[v]).length;

  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader title="Test tracking" description="Every test prescribed at discharge, from booking to report." />
      <ReminderRulePanel />
      <Tabs
        value={view}
        onChange={(v) => {
          setView(v);
          setSelected([]);
        }}
        className="mb-6"
        tabs={[
          { value: "all", label: "All", count: count("all") },
          { value: "overdue", label: "Overdue", count: count("overdue") },
          { value: "due-soon", label: "Due soon, not booked", count: count("due-soon") },
          { value: "booked", label: "Booked", count: count("booked") },
          { value: "done", label: "Done", count: count("done") },
        ]}
      />
      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder="Patient, village or test" className="w-full sm:w-72" />
        <FilterSelect label="Test" value={code} onChange={setCode} options={[{ value: "all", label: "All tests" }, ...(q.data?.testTypes ?? []).map((t) => ({ value: t.code, label: t.name }))]} />
        <div className="flex items-center gap-3 sm:ml-auto">
          {selected.length > 0 && <span className="text-[13px] text-ink-2">{selected.length} selected</span>}
          <Button
            icon={<BellRing className="size-4" />}
            disabled={selected.length === 0}
            loading={send.pending}
            onClick={async () => {
              const res = await send.run(selected);
              if (res) {
                toast.show({ title: `${plural(res.count, "reminder")} queued`, body: "Added to each patient's reminders.", demo: true });
                setSelected([]);
              }
            }}
          >
            Send reminder
          </Button>
        </div>
      </Toolbar>
      <QueryView query={q} loading={<ListSkeleton rows={8} />}>
        {() => (
          <DataTable
            rows={rows}
            rowKey={(t) => t.id}
            minWidth={1000}
            onRowClick={(t) => router.push(`/hospital/patients/${t.patientId}`)}
            rowClassName={(t) => cn(t.isOverdue && !isDone(t) && "bg-danger-soft/40 hover:bg-danger-soft/60")}
            empty={<EmptyState title="Nothing here" body={view === "overdue" ? "No overdue tests. Good work." : "No tests match this view."} />}
            columns={[
              {
                key: "sel",
                width: "44px",
                header: (
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    className="size-4 accent-ink"
                    checked={allChecked}
                    disabled={remindable.length === 0}
                    onChange={(e) => setSelected(e.target.checked ? remindable.map((t) => t.id) : [])}
                  />
                ),
                render: (t) =>
                  isDone(t) ? null : (
                    <input
                      type="checkbox"
                      aria-label={`Select ${t.patient.name} ${t.test.name}`}
                      className="size-4 accent-ink"
                      checked={selected.includes(t.id)}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setSelected(e.target.checked ? [...selected, t.id] : selected.filter((x) => x !== t.id))}
                    />
                  ),
              },
              { key: "p", header: "Patient", render: (t) => <CellStack primary={t.patient.name} secondary={`${t.patient.village}, ${t.patient.block}`} /> },
              { key: "t", header: "Test", render: (t) => <span className="font-semibold">{t.test.name}</span> },
              {
                key: "d",
                header: "Due",
                render: (t) => (
                  <CellStack
                    primary={formatDate(t.dueDate)}
                    secondary={isDone(t) ? (t.completedOn ? `Done ${formatDate(t.completedOn)}` : "Done") : <span className={cn(t.isOverdue && "font-semibold text-danger")}>{relativeDue(t.dueDate)}</span>}
                  />
                ),
              },
              { key: "s", header: "Status", render: (t) => <StatusBadge meta={trackingStatusMeta[t.tracking]} /> },
              { key: "c", header: "Centre", render: (t) => (t.centre ? <CellStack primary={t.centre.name} secondary={t.booking ? `${formatDate(t.booking.date)} · ${t.booking.ref}` : undefined} /> : <span className="text-muted">—</span>) },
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
        )}
      </QueryView>
      <DemoNote className="mt-4">Reminders are recorded in the demo; no SMS or call is placed.</DemoNote>
    </div>
  );
}
