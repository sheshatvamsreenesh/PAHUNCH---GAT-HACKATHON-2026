"use client";

import Link from "next/link";
import { useState } from "react";
import { MessageSquare, Phone, PhoneCall, Video, User } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { Tabs } from "@/components/shared/Controls";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { DemoNote } from "@/components/shared/Misc";
import { EmptyState, QueryView } from "@/components/shared/States";
import { PageHeader, SectionHeading, SplitLayout } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { hospitalApi, type FollowUpView } from "@/lib/api";
import { cn, daysFromToday, formatDate, formatDateTime, formatTime, plural, relativeDue, today } from "@/lib/format";
import { reportStatus } from "@/lib/status";

type View = "upcoming" | "past" | "overdue" | "log";

const modeIcon = { "in-person": User, video: Video, phone: Phone };
const modeLabel = { "in-person": "In person", video: "Video", phone: "Phone" };
const fuStatus = {
  scheduled: { tone: "navy" as const, label: "Scheduled" },
  completed: { tone: "teal" as const, label: "Completed" },
  missed: { tone: "danger" as const, label: "Missed" },
  cancelled: { tone: "neutral" as const, label: "Cancelled" },
};
const channelIcon = { sms: MessageSquare, app: MessageSquare, "voice-call": PhoneCall };

export default function FollowUps() {
  const q = useQuery(() => hospitalApi.getFollowUpBoard(), []);
  const [view, setView] = useState<View>("upcoming");
  const upd = useMutation(hospitalApi.updateFollowUpStatus);
  const remind = useMutation(hospitalApi.sendReminders);
  const toast = useToast();

  const upcoming = q.data?.consultations.filter((f) => f.status === "scheduled" && f.date >= today()) ?? [];
  const past = q.data?.consultations.filter((f) => !(f.status === "scheduled" && f.date >= today())).reverse() ?? [];

  const consultColumns = [
    {
      key: "d",
      header: "When",
      render: (f: FollowUpView) => <CellStack primary={`${formatDate(f.date, "medium")} · ${formatTime(f.time)}`} secondary={f.status === "scheduled" ? relativeDue(f.date, { overdueWord: "ago" }) : undefined} />,
    },
    {
      key: "p",
      header: "Patient",
      render: (f: FollowUpView) => (
        <Link href={`/hospital/patients/${f.patientId}`} className="hover:underline">
          <CellStack primary={f.patient.name} secondary={f.patient.phone} />
        </Link>
      ),
    },
    {
      key: "m",
      header: "Mode",
      render: (f: FollowUpView) => {
        const Icon = modeIcon[f.mode];
        return (
          <span className="inline-flex items-center gap-1.5 text-[13px]">
            <Icon className="size-4 text-muted" aria-hidden /> {modeLabel[f.mode]}
          </span>
        );
      },
    },
    { key: "w", header: "Purpose", render: (f: FollowUpView) => <CellStack primary={f.purpose} secondary={f.doctor.name} /> },
    { key: "s", header: "Status", render: (f: FollowUpView) => <StatusBadge {...fuStatus[f.status]} /> },
    {
      key: "a",
      header: <span className="sr-only">Actions</span>,
      render: (f: FollowUpView) =>
        f.status === "scheduled" && daysFromToday(f.date) <= 0 ? (
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                if (await upd.run(f.id, "completed")) toast.show({ title: `Consultation with ${f.patient.name} completed`, demo: true });
              }}
            >
              Done
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                if (await upd.run(f.id, "missed")) toast.show({ title: "Marked as missed", demo: true });
              }}
            >
              Missed
            </Button>
          </div>
        ) : f.status === "scheduled" ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              if (await upd.run(f.id, "cancelled")) toast.show({ title: "Consultation cancelled", demo: true });
            }}
          >
            Cancel
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader title="Follow-ups" description="Consultations after discharge, patients who have fallen behind, and every reminder sent." />
      <Tabs
        value={view}
        onChange={setView}
        className="mb-6"
        tabs={[
          { value: "upcoming", label: "Upcoming", count: upcoming.length },
          { value: "past", label: "Past", count: past.length },
          { value: "overdue", label: "Overdue patients", count: q.data?.overdue.length },
          { value: "log", label: "Reminder log" },
        ]}
      />
      <QueryView query={q}>
        {(d) => (
          <SplitLayout
            main={
              view === "upcoming" || view === "past" ? (
                <DataTable
                  rows={view === "upcoming" ? upcoming : past}
                  rowKey={(f) => f.id}
                  minWidth={860}
                  empty={<EmptyState title="No consultations" body="Add follow-ups when you create a discharge plan." />}
                  columns={consultColumns}
                />
              ) : view === "overdue" ? (
                <DataTable
                  rows={d.overdue}
                  rowKey={(r) => r.patient.id}
                  minWidth={760}
                  empty={<EmptyState title="Nobody is overdue" />}
                  columns={[
                    { key: "p", header: "Patient", render: (r) => <Link href={`/hospital/patients/${r.patient.id}`} className="hover:underline"><CellStack primary={r.patient.name} secondary={`${r.patient.village}, ${r.patient.block}`} /></Link> },
                    { key: "o", header: "Overdue", render: (r) => <span className="font-semibold text-danger">{plural(r.overdueTests, "test")}</span> },
                    { key: "n", header: "Oldest", render: (r) => (r.nextDue ? <CellStack primary={r.nextDue.test.name} secondary={relativeDue(r.nextDue.dueDate)} /> : "—") },
                    { key: "c", header: "Caregiver", render: (r) => (r.patient.caregiver ? <CellStack primary={r.patient.caregiver.name} secondary={r.patient.caregiver.phone} /> : <span className="text-muted">None</span>) },
                    {
                      key: "a",
                      header: <span className="sr-only">Remind</span>,
                      render: (r) => (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            const ids = d.overdueTests.filter((t) => t.patientId === r.patient.id).map((t) => t.id);
                            const res = await remind.run(ids);
                            if (res) toast.show({ title: `${plural(res.count, "reminder")} queued for ${r.patient.name}`, demo: true });
                          }}
                        >
                          Remind
                        </Button>
                      ),
                    },
                  ]}
                />
              ) : (
                <ul className="divide-y divide-line border-y border-line">
                  {d.reminderLog.map((r) => {
                    const Icon = channelIcon[r.channel];
                    return (
                      <li key={r.id} className="flex gap-4 py-3.5">
                        <Icon className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                        <div className="min-w-0 flex-1 text-[13px]">
                          <div className="flex flex-wrap justify-between gap-2">
                            <span className="font-semibold">
                              {r.patient.name} <span className="font-normal text-muted">· to {r.recipient}</span>
                            </span>
                            <span className="text-[12px] text-muted">{formatDateTime(r.at)}</span>
                          </div>
                          <div className="text-ink-2">{r.title}</div>
                          <div className={cn("text-[12px]", r.acknowledged ? "text-teal-deep" : "text-muted")}>{r.acknowledged ? "Seen by patient" : "Not seen yet"}</div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )
            }
            aside={
              <div className="space-y-10">
                <section>
                  <SectionHeading as="h3" title="Reports still to come" />
                  {d.pendingReports.length === 0 ? (
                    <p className="text-sm text-muted">None.</p>
                  ) : (
                    <ul className="divide-y divide-line border-y border-line">
                      {d.pendingReports.map((r) => (
                        <li key={r.id}>
                          <Link href={`/hospital/reports?open=${r.id}`} className="flex items-start justify-between gap-3 py-3 hover:bg-panel/50">
                            <span className="text-[13px] font-semibold">
                              {r.patient.name}
                              <span className="block font-normal text-muted">{r.test.name}</span>
                            </span>
                            <StatusBadge meta={reportStatus[r.status]} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <DemoNote>Consultation updates and reminders are saved. No calls or SMS are placed yet.</DemoNote>
              </div>
            }
          />
        )}
      </QueryView>
    </div>
  );
}
