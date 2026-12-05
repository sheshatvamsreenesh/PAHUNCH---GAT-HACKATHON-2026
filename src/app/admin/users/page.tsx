"use client";

import { useState } from "react";
import { Button } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { Tabs } from "@/components/shared/Controls";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { EmptyState, QueryView } from "@/components/shared/States";
import { PageHeader } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { adminApi, type AccountRow } from "@/lib/api";
import { formatDate } from "@/lib/format";

type View = "all" | "pending" | "active" | "suspended";

const roleLabel: Record<AccountRow["role"], string> = { patient: "Patient", hospital: "Hospital staff", admin: "Pahunch team" };

function statusBadge(s: AccountRow["status"]) {
  if (s === "pending") return <StatusBadge tone="amber" label="Waiting for approval" />;
  if (s === "suspended") return <StatusBadge tone="danger" label="Suspended" />;
  return <StatusBadge tone="teal" label="Active" />;
}

export default function UsersPage() {
  const [view, setView] = useState<View>("pending");
  const q = useQuery(() => adminApi.listAccounts({ status: view }), [view]);
  const counts = useQuery(() => adminApi.listAccounts(), []);
  const set = useMutation(adminApi.setAccountStatus);
  const toast = useToast();

  async function change(a: AccountRow, status: "active" | "suspended") {
    const res = await set.run(a.id, status);
    if (res) toast.show({ title: status === "suspended" ? `${a.name} suspended` : a.status === "pending" ? `${a.name} approved` : `${a.name} reactivated` });
  }

  return (
    <div>
      <PageHeader
        kicker="Accounts"
        title="Users"
        description="Approve hospital staff before they can see patient data. Suspended accounts are signed out at once."
      />
      <Tabs
        value={view}
        onChange={setView}
        className="mb-6"
        tabs={[
          { value: "pending", label: "Waiting", count: counts.data?.counts.pending },
          { value: "active", label: "Active" },
          { value: "suspended", label: "Suspended" },
          { value: "all", label: "All", count: counts.data?.counts.all },
        ]}
      />
      <QueryView query={q}>
        {(d) => (
          <DataTable
            caption="User accounts"
            rows={d.accounts}
            rowKey={(a) => a.id}
            empty={<EmptyState title={view === "pending" ? "No accounts waiting" : "No accounts"} body="New hospital sign-ups appear here for approval." />}
            columns={[
              { key: "name", header: "Name", render: (a) => <CellStack primary={a.name} secondary={a.email} /> },
              { key: "role", header: "Role", render: (a) => <CellStack primary={roleLabel[a.role]} secondary={a.organisation} /> },
              { key: "status", header: "Status", render: (a) => statusBadge(a.status) },
              { key: "created", header: "Joined", render: (a) => formatDate(a.createdAt, "medium") },
              { key: "last", header: "Last sign-in", render: (a) => (a.lastLoginAt ? formatDate(a.lastLoginAt, "medium") : "Never") },
              {
                key: "act",
                header: <span className="sr-only">Actions</span>,
                align: "right",
                render: (a) =>
                  a.role === "admin" ? null : a.status === "active" ? (
                    <Button size="sm" variant="ghost" loading={set.pending} onClick={() => change(a, "suspended")}>
                      Suspend
                    </Button>
                  ) : (
                    <Button size="sm" variant={a.status === "pending" ? "primary" : "secondary"} loading={set.pending} onClick={() => change(a, "active")}>
                      {a.status === "pending" ? "Approve" : "Reactivate"}
                    </Button>
                  ),
              },
            ]}
          />
        )}
      </QueryView>
    </div>
  );
}
