"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Phone, UserPlus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { FilterSelect, SearchInput, Tabs, Toolbar } from "@/components/shared/Controls";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { ProgressBar } from "@/components/shared/Misc";
import { EmptyState, ListSkeleton, QueryView } from "@/components/shared/States";
import { PageHeader } from "@/components/shared/Surfaces";
import { AddPatientModal } from "@/components/hospital/AddPatientModal";
import { useQuery } from "@/hooks/useQuery";
import { hospitalApi } from "@/lib/api";
import type { FollowUpStatus } from "@/types";
import { cn, formatDate, relativeDue } from "@/lib/format";
import { followUpStatus } from "@/lib/status";

export default function PatientsPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState(sp.get("q") ?? "");
  const [status, setStatus] = useState<FollowUpStatus | "all">("all");
  const [doctor, setDoctor] = useState("all");
  const [addOpen, setAddOpen] = useState(sp.get("add") === "1");
  const q = useQuery(() => hospitalApi.listPatients({ query, status, doctorId: doctor }), [query, status, doctor]);
  const all = useQuery(() => hospitalApi.listPatients(), []);

  // Keep in sync with the shell's top search, which pushes ?q=
  const urlQ = sp.get("q") ?? "";
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery(urlQ);
  }, [urlQ]);

  const count = (s: FollowUpStatus) => all.data?.rows.filter((r) => r.patient.followUpStatus === s).length ?? 0;

  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader
        title="Patients"
        description="Everyone discharged with a follow-up plan from this hospital."
        actions={
          <Button icon={<UserPlus className="size-4" />} onClick={() => setAddOpen(true)}>
            Add patient
          </Button>
        }
      />
      <Tabs
        value={status}
        onChange={setStatus}
        className="mb-6"
        tabs={[
          { value: "all", label: "All", count: all.data?.rows.length },
          { value: "overdue", label: "Overdue", count: count("overdue") },
          { value: "due-soon", label: "Due soon", count: count("due-soon") },
          { value: "on-track", label: "On track", count: count("on-track") },
          { value: "completed", label: "Completed", count: count("completed") },
        ]}
      />
      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder="Name, ABHA ID, phone or village" className="w-full sm:w-80" />
        <FilterSelect
          label="Doctor"
          value={doctor}
          onChange={setDoctor}
          options={[{ value: "all", label: "All doctors" }, ...(all.data?.doctors ?? []).map((d) => ({ value: d.id, label: d.name }))]}
        />
      </Toolbar>
      <QueryView query={q} loading={<ListSkeleton rows={8} />}>
        {(d) => (
          <DataTable
            rows={d.rows}
            rowKey={(r) => r.patient.id}
            onRowClick={(r) => router.push(`/hospital/patients/${r.patient.id}`)}
            minWidth={960}
            empty={
              <EmptyState
                title="No patients match"
                body={query ? `Nothing found for “${query}”.` : "Try another filter."}
                action={
                  <Button variant="secondary" onClick={() => setAddOpen(true)}>
                    Add a patient
                  </Button>
                }
              />
            }
            columns={[
              {
                key: "p",
                header: "Patient",
                render: (r) => <CellStack primary={r.patient.name} secondary={`${r.patient.age} ${r.patient.sex} · ${r.patient.abhaId ?? "No ABHA ID"}`} />,
              },
              { key: "v", header: "Village", render: (r) => <CellStack primary={r.patient.village} secondary={r.patient.block} /> },
              { key: "dc", header: "Discharged", render: (r) => <CellStack primary={formatDate(r.patient.dischargeDate)} secondary={r.doctorName} /> },
              {
                key: "t",
                header: "Tests",
                width: "150px",
                render: (r) =>
                  r.testsTotal === 0 ? (
                    <span className="text-[13px] text-amber-deep">No plan yet</span>
                  ) : (
                    <div className="w-28">
                      <div className="mb-1 text-[13px] tabular-nums">
                        <b>{r.testsDone}</b> of {r.testsTotal} done
                      </div>
                      <ProgressBar value={r.testsDone} max={r.testsTotal} tone={r.overdueTests ? "danger" : "teal"} label="Tests done" />
                    </div>
                  ),
              },
              {
                key: "n",
                header: "Next due",
                render: (r) =>
                  r.nextDue ? (
                    <CellStack
                      primary={r.nextDue.test.name}
                      secondary={<span className={cn(r.nextDue.isOverdue && "font-semibold text-danger")}>{relativeDue(r.nextDue.dueDate)}</span>}
                    />
                  ) : (
                    <span className="text-muted">—</span>
                  ),
              },
              { key: "s", header: "Status", render: (r) => <StatusBadge meta={followUpStatus[r.patient.followUpStatus]} /> },
              {
                key: "call",
                header: <span className="sr-only">Call</span>,
                render: (r) => (
                  <a
                    href={`tel:${r.patient.phone.replace(/\s/g, "")}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex size-9 items-center justify-center text-ink-2 hover:bg-panel hover:text-ink"
                    aria-label={`Call ${r.patient.name}`}
                    title={r.patient.phone}
                  >
                    <Phone className="size-4" />
                  </a>
                ),
              },
            ]}
          />
        )}
      </QueryView>
      <AddPatientModal open={addOpen} onClose={() => setAddOpen(false)} doctors={all.data?.doctors ?? []} />
    </div>
  );
}
