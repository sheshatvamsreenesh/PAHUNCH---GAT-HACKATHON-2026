"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button, ButtonLink, IconButton } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { Tabs } from "@/components/shared/Controls";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { SelectField, TextInput } from "@/components/shared/Form";
import { DemoNote } from "@/components/shared/Misc";
import { Drawer } from "@/components/shared/Overlay";
import { EmptyState, QueryView } from "@/components/shared/States";
import { KeyValue, PageHeader } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { ScheduleVisitModal } from "@/components/admin/ScheduleVisitModal";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { adminApi, type VisitView } from "@/lib/api";
import { addDays, cn, formatDate, relativeDue, today } from "@/lib/format";
import { visitReason } from "@/lib/status";

type View = "upcoming" | "overdue" | "calendar" | "completed";

function visitBadge(v: VisitView) {
  if (v.status === "completed") return <StatusBadge tone="teal" label="Completed" />;
  if (v.status === "cancelled") return <StatusBadge tone="neutral" label="Cancelled" />;
  if (v.isOverdue) return <StatusBadge tone="danger" label="Overdue" />;
  return <StatusBadge tone="navy" label="Scheduled" />;
}

export default function VisitsPage() {
  const q = useQuery(() => adminApi.listVisits(), []);
  const [view, setView] = useState<View>("upcoming");
  const [openId, setOpenId] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const all = useMemo(() => (q.data ? [...q.data.scheduled, ...q.data.completed] : []), [q.data]);
  const open = all.find((v) => v.id === openId);
  const overdue = q.data?.scheduled.filter((v) => v.isOverdue) ?? [];
  const upcoming = q.data?.scheduled.filter((v) => !v.isOverdue) ?? [];

  const columns = [
    { key: "d", header: "Date", render: (v: VisitView) => <CellStack primary={formatDate(v.date, "weekday")} secondary={v.status === "scheduled" ? relativeDue(v.date) : undefined} /> },
    { key: "c", header: "Centre", render: (v: VisitView) => <CellStack primary={v.centre.name} secondary={v.centre.block} /> },
    {
      key: "r",
      header: "Reason",
      render: (v: VisitView) => <CellStack primary={visitReason[v.reason]} secondary={v.complaint ? `Complaint ${v.complaint.code}` : undefined} />,
    },
    { key: "a", header: "Assigned", render: (v: VisitView) => v.assignee?.name ?? <span className="font-semibold text-amber-deep">Unassigned</span> },
    { key: "s", header: "Status", render: (v: VisitView) => visitBadge(v) },
  ];

  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader
        title="Visit schedule"
        description="Every centre is checked in person at least every 90 days, sooner after a complaint that needs a site visit."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setScheduleOpen(true)}>
            Schedule a visit
          </Button>
        }
      />
      <Tabs
        value={view}
        onChange={setView}
        className="mb-6"
        tabs={[
          { value: "upcoming", label: "Upcoming", count: upcoming.length },
          { value: "overdue", label: "Overdue", count: overdue.length },
          { value: "calendar", label: "Calendar" },
          { value: "completed", label: "Completed", count: q.data?.completed.length },
        ]}
      />
      <QueryView query={q}>
        {(d) =>
          view === "calendar" ? (
            <MonthCalendar visits={d.scheduled.concat(d.completed)} onOpen={setOpenId} />
          ) : (
            <DataTable
              minWidth={820}
              rows={view === "upcoming" ? upcoming : view === "overdue" ? overdue : d.completed}
              rowKey={(v) => v.id}
              onRowClick={(v) => setOpenId(v.id)}
              rowClassName={(v) => (v.isOverdue ? "bg-danger-soft/40" : undefined)}
              empty={
                <EmptyState
                  title={view === "overdue" ? "Nothing overdue" : view === "completed" ? "No visits recorded yet" : "No visits scheduled"}
                  body={view === "overdue" ? "Every scheduled visit is on time." : "Schedule one to keep centres checked."}
                />
              }
              columns={columns}
            />
          )
        }
      </QueryView>

      {open && <VisitDrawer visit={open} staff={q.data?.staff ?? []} onClose={() => setOpenId(null)} />}
      <ScheduleVisitModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} />
    </div>
  );
}

function MonthCalendar({ visits, onOpen }: { visits: VisitView[]; onOpen: (id: string) => void }) {
  const [month, setMonth] = useState(today().slice(0, 7));
  const first = new Date(`${month}-01T00:00:00`);
  const startOffset = (first.getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((startOffset + daysInMonth) / 7) * 7 }, (_, i) => {
    const day = i - startOffset + 1;
    return day >= 1 && day <= daysInMonth ? `${month}-${String(day).padStart(2, "0")}` : null;
  });
  const shift = (n: number) => {
    const d = new Date(first.getFullYear(), first.getMonth() + n, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="heading text-[24px]">{first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h2>
        <div className="flex gap-1">
          <IconButton label="Previous month" onClick={() => shift(-1)}>
            <ChevronLeft className="size-5" />
          </IconButton>
          <IconButton label="Next month" onClick={() => shift(1)}>
            <ChevronRight className="size-5" />
          </IconButton>
        </div>
      </div>
      <div className="scrollbar-thin overflow-x-auto">
        <div className="grid min-w-[760px] grid-cols-7 border-l border-t border-line">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="border-b border-r border-line bg-rail px-2 py-2 text-[12px] font-semibold text-muted">
              {d}
            </div>
          ))}
          {cells.map((date, i) => {
            const items = date ? visits.filter((v) => v.date === date) : [];
            const isToday = date === today();
            return (
              <div key={i} className={cn("min-h-[108px] border-b border-r border-line p-1.5", date ? "bg-paper" : "bg-canvas")}>
                {date && (
                  <div className={cn("mb-1 inline-flex size-6 items-center justify-center text-[12px] tabular-nums", isToday && "bg-ink font-semibold text-on-ink")}>
                    {Number(date.slice(8))}
                  </div>
                )}
                <div className="space-y-1">
                  {items.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onOpen(v.id)}
                      className={cn(
                        "block w-full truncate border-l-2 px-1.5 py-1 text-left text-[11px] leading-tight hover:bg-panel",
                        v.status === "completed" ? "border-teal bg-teal-soft/50" : v.isOverdue ? "border-danger bg-danger-soft/60" : "border-navy-deep bg-panel/60",
                      )}
                    >
                      <span className="font-semibold">{v.centre.name}</span>
                      <span className="block text-muted">{v.assignee?.name.split(" ")[0] ?? "Unassigned"}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="mt-3 flex flex-wrap gap-4 text-[12px] text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-1 bg-navy-deep" /> Scheduled</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-1 bg-danger" /> Overdue</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-1 bg-teal" /> Completed</span>
      </p>
    </section>
  );
}

function VisitDrawer({ visit: v, staff, onClose }: { visit: VisitView; staff: { id: string; name: string; title: string }[]; onClose: () => void }) {
  const update = useMutation(adminApi.updateVisit);
  const toast = useToast();
  const [date, setDate] = useState(v.date);
  const scheduled = v.status === "scheduled";

  return (
    <Drawer
      open
      onClose={onClose}
      kicker={`${visitReason[v.reason]} visit · ${v.id}`}
      title={v.centre.name}
      footer={
        scheduled ? (
          <>
            <Button
              variant="ghost"
              loading={update.pending}
              onClick={async () => {
                if (await update.run(v.id, { status: "cancelled" })) {
                  toast.show({ title: "Visit cancelled", demo: true });
                  onClose();
                }
              }}
            >
              Cancel visit
            </Button>
            <ButtonLink href={`/admin/verification?centre=${v.centreId}`} arrow>
              Record result
            </ButtonLink>
          </>
        ) : undefined
      }
    >
      <div className="space-y-8">
        <div className="flex items-center gap-3">{visitBadge(v)}</div>
        <KeyValue
          items={[
            { label: "Date", value: formatDate(v.date, "long") },
            { label: "Centre", value: <Link className="underline" href={`/admin/centres/${v.centreId}`}>{v.centre.name}, {v.centre.block}</Link> },
            { label: "Trust score", value: v.centre.trustScore },
            { label: "Last check", value: v.centre.lastVisit ? formatDate(v.centre.lastVisit, "medium") : "Never" },
            ...(v.complaint ? [{ label: "Complaint", value: <Link className="underline" href={`/admin/complaints/${v.complaint.id}`}>{v.complaint.code}</Link> }] : []),
            ...(v.notes ? [{ label: "Notes", value: v.notes }] : []),
          ]}
        />

        {scheduled && (
          <section className="space-y-4">
            <SelectField
              label="Assigned to"
              value={v.assignedTo}
              onChange={async (e) => {
                if (await update.run(v.id, { assignedTo: e.target.value })) toast.show({ title: "Visit reassigned", demo: true });
              }}
              options={staff.map((s) => ({ value: s.id, label: `${s.name} · ${s.title}` }))}
            />
            <div className="flex items-end gap-3">
              <TextInput label="Reschedule" type="date" min={today()} max={addDays(today(), 120)} value={date} onChange={(e) => setDate(e.target.value)} className="flex-1" />
              <Button
                variant="secondary"
                disabled={date === v.date || !date}
                onClick={async () => {
                  if (await update.run(v.id, { date })) toast.show({ title: `Moved to ${formatDate(date, "medium")}`, demo: true });
                }}
              >
                Move
              </Button>
            </div>
            <DemoNote>Officers are not notified from the prototype.</DemoNote>
          </section>
        )}

        {v.record && (
          <section>
            <div className="mb-2 text-[13px] font-semibold">What was found</div>
            <p className="text-[14px] text-ink-2">{v.record.observations}</p>
            <p className="mt-2 text-[12px] text-muted">
              Tests checked: {v.record.testsChecked.map((t) => `${t.testCode}${t.available ? "" : " ✕"}`).join(", ")}
            </p>
          </section>
        )}
      </div>
    </Drawer>
  );
}
