"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { StatusBadge } from "@/components/shared/Badge";
import { FilterSelect, SearchInput, Toolbar } from "@/components/shared/Controls";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { ScoreBar } from "@/components/shared/Misc";
import { EmptyState, ListSkeleton, QueryView } from "@/components/shared/States";
import { PageHeader } from "@/components/shared/Surfaces";
import { useQuery } from "@/hooks/useQuery";
import { adminApi } from "@/lib/api";
import type { VerificationStatus } from "@/types";
import { cn, formatDate } from "@/lib/format";
import { verificationStatus } from "@/lib/status";

export default function CentresDirectory() {
  const sp = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState(sp.get("q") ?? "");
  const [ownership, setOwnership] = useState<"all" | "government" | "private">("all");
  const [status, setStatus] = useState<"all" | VerificationStatus>((sp.get("status") as VerificationStatus) ?? "all");
  const [test, setTest] = useState("all");
  const q = useQuery(() => adminApi.listCentresAdmin({ query, ownership, status, testCode: test }), [query, ownership, status, test]);

  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader
        title="Diagnostic centres"
        description="Every partner centre in the district, with what it lists, when we last checked it, and what patients report."
      />
      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder="Name, ID or block" className="w-full sm:w-72" />
        <FilterSelect
          label="Type"
          value={ownership}
          onChange={setOwnership}
          options={[
            { value: "all", label: "All types" },
            { value: "government", label: "Government" },
            { value: "private", label: "Private" },
          ]}
        />
        <FilterSelect
          label="Status"
          value={status}
          onChange={setStatus}
          options={[{ value: "all", label: "Any status" }, ...(Object.keys(verificationStatus) as VerificationStatus[]).map((k) => ({ value: k, label: verificationStatus[k].label }))]}
        />
        <FilterSelect
          label="Offers"
          value={test}
          onChange={setTest}
          options={[{ value: "all", label: "Any test" }, ...(q.data?.testTypes ?? []).map((t) => ({ value: t.code, label: t.name }))]}
        />
        {q.refreshing && <span className="text-[12px] text-muted">Updating…</span>}
      </Toolbar>
      <QueryView query={q} loading={<ListSkeleton rows={6} />}>
        {(d) => (
          <DataTable
            rows={d.rows}
            rowKey={(c) => c.id}
            onRowClick={(c) => router.push(`/admin/centres/${c.id}`)}
            rowClassName={(c) => cn(c.verificationStatus === "flagged" && "bg-purple-soft/60")}
            minWidth={1000}
            caption="Diagnostic centres"
            empty={<EmptyState title="No centres match" body="Clear a filter or try another name." />}
            columns={[
              { key: "name", header: "Centre", render: (c) => <CellStack primary={c.name} secondary={c.code} /> },
              { key: "loc", header: "Location", render: (c) => <CellStack primary={c.block} secondary={c.address} />, width: "220px" },
              { key: "type", header: "Type", render: (c) => <CellStack primary={c.ownership === "government" ? "Government" : "Private"} secondary={c.kind} /> },
              {
                key: "tests",
                header: "Tests offered",
                render: (c) => (
                  <span className="text-[13px]">
                    {c.offerings.length}
                    <span className="block text-[12px] text-muted">
                      {c.offerings.filter((o) => o.availability === "confirmed").length} confirmed today
                    </span>
                  </span>
                ),
              },
              { key: "status", header: "Verification", render: (c) => <StatusBadge meta={verificationStatus[c.verificationStatus]} /> },
              { key: "last", header: "Last physical check", render: (c) => (c.lastVisit ? formatDate(c.lastVisit, "day-month-year") : <span className="text-muted">Never</span>) },
              { key: "score", header: "Trust score", render: (c) => <ScoreBar score={c.trustScore} width="w-16" /> },
              {
                key: "complaints",
                header: "Open complaints",
                align: "right",
                render: (c) => <span className={cn("tabular-nums", c.openComplaints >= 2 && "font-bold text-danger")}>{c.openComplaints}</span>,
              },
            ]}
          />
        )}
      </QueryView>
    </div>
  );
}
