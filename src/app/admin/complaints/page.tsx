"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { StatusBadge } from "@/components/shared/Badge";
import { FilterSelect, SearchInput, Tabs, Toolbar } from "@/components/shared/Controls";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { EmptyState, ListSkeleton, QueryView } from "@/components/shared/States";
import { PageHeader } from "@/components/shared/Surfaces";
import { useQuery } from "@/hooks/useQuery";
import { adminApi } from "@/lib/api";
import type { ComplaintCategory, ComplaintStatus } from "@/types";
import { cn, formatDate } from "@/lib/format";
import { complaintCategory, complaintStatus } from "@/lib/status";

type StatusFilter = "open" | "all" | ComplaintStatus;

export default function ComplaintsPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<StatusFilter>((sp.get("status") as StatusFilter) ?? "open");
  const [category, setCategory] = useState<"all" | ComplaintCategory>("all");
  const [query, setQuery] = useState("");
  const q = useQuery(() => adminApi.listComplaints({ status, category, query }), [status, category, query]);

  const counts = q.data?.counts ?? {};
  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader
        title="Complaints"
        description="Every complaint is checked before anything changes. A complaint on its own never lowers a centre's score."
      />
      <Tabs
        value={status}
        onChange={setStatus}
        className="mb-6"
        tabs={[
          { value: "open", label: "Open", count: q.data?.open },
          ...(Object.keys(complaintStatus) as ComplaintStatus[]).map((s) => ({ value: s, label: complaintStatus[s].label, count: counts[s] ?? 0 })),
          { value: "all", label: "All", count: q.data?.total },
        ]}
      />
      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder="ID, centre or text" className="w-full sm:w-72" />
        <FilterSelect
          label="Category"
          value={category}
          onChange={setCategory}
          options={[{ value: "all", label: "All categories" }, ...(Object.keys(complaintCategory) as ComplaintCategory[]).map((c) => ({ value: c, label: complaintCategory[c].label }))]}
        />
      </Toolbar>
      <QueryView query={q} loading={<ListSkeleton rows={6} />}>
        {(d) => (
          <DataTable
            rows={d.rows}
            rowKey={(c) => c.id}
            onRowClick={(c) => router.push(`/admin/complaints/${c.id}`)}
            minWidth={1040}
            empty={<EmptyState title="No complaints here" body="Nothing matches this view." />}
            columns={[
              { key: "id", header: "ID", render: (c) => <span className="font-semibold tabular-nums">{c.code}</span>, width: "100px" },
              { key: "centre", header: "Centre", render: (c) => <CellStack primary={c.centre.name} secondary={c.centre.block} /> },
              { key: "cat", header: "Category", render: (c) => <CellStack primary={complaintCategory[c.category].label} secondary={c.test?.name} /> },
              {
                key: "desc",
                header: "Patient's description",
                width: "300px",
                render: (c) => (
                  <div className="text-[13px] text-ink-2">
                    <p className="line-clamp-2">“{c.description}”</p>
                    <span className="mt-1 inline-flex items-center gap-1 text-[12px] text-muted">
                      {c.submittedBy}
                      {c.verifiedVisit && (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-teal-deep">
                          <BadgeCheck className="size-3" /> visit confirmed
                        </span>
                      )}
                    </span>
                  </div>
                ),
              },
              {
                key: "date",
                header: "Received",
                render: (c) => <CellStack primary={formatDate(c.receivedAt)} secondary={c.ageDays === 0 ? "today" : `${c.ageDays} days ago`} />,
              },
              { key: "status", header: "Status", render: (c) => <StatusBadge meta={complaintStatus[c.status]} /> },
              {
                key: "who",
                header: "Assigned",
                render: (c) => <span className={cn(!c.assignee && "font-semibold text-amber-deep")}>{c.assignee?.name ?? "Unassigned"}</span>,
              },
            ]}
          />
        )}
      </QueryView>
    </div>
  );
}
