"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ButtonLink } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { ScoreBar } from "@/components/shared/Misc";
import { QueryView } from "@/components/shared/States";
import { MetricTile, PageHero, SectionHeading, SplitLayout, TileRow } from "@/components/shared/Surfaces";
import { OpenCasePanel } from "@/components/admin/OpenCasePanel";
import { useQuery } from "@/hooks/useQuery";
import { adminApi } from "@/lib/api";
import { cn, formatDate, formatDateTime, plural } from "@/lib/format";
import { complaintCategory, complaintStatus, visitReason } from "@/lib/status";
import { Tx } from "@/components/shared/Tx";

export default function AdminDashboard() {
  const q = useQuery(() => adminApi.getAdminDashboard(), []);
  const router = useRouter();

  return (
    <QueryView query={q}>
      {(d) => {
        const f = d.focus;
        const leadTest = f?.complaints[0]?.test;
        return (
          <>
            <PageHero
              kicker="Muzaffarpur district · verification team"
              title={f ? (f.visit ? `${f.centre.name} needs a site visit this week.` : `${f.centre.name} needs a site visit.`) : "Every centre is up to date."}
              description={
                f && f.complaints.length > 0
                  ? `${plural(f.complaints.length, "patient")} found its ${leadTest?.name ?? "listed test"} not running, though it was listed as available.`
                  : "No repeated complaints right now."
              }
              actions={
                <ButtonLink href="/admin/visits" arrow size="lg" className="h-12 px-5 text-[15px]">
                  Plan this week&apos;s visits
                </ButtonLink>
              }
              aside={
                <TileRow>
                  <MetricTile index="01" title="Partner centres" caption={`Across ${d.metrics.blocks} blocks`} value={d.metrics.totalCentres} href="/admin/centres" />
                  <MetricTile index="02" tone="amber" title="Open complaints" caption={`${d.metrics.newComplaints} new, not yet read`} value={d.metrics.openComplaints} href="/admin/complaints" />
                  <MetricTile index="03" tone="teal" title="Visits due" caption={`This week · ${d.metrics.overdueVisits} overdue`} value={d.metrics.visitsDue} href="/admin/visits" />
                </TileRow>
              }
            />

            <dl className="grid grid-cols-2 border-b border-line sm:grid-cols-4">
              {[
                { label: "Verified centres", value: d.metrics.verifiedCentres, note: `of ${d.metrics.totalCentres}`, href: "/admin/centres?status=verified" },
                { label: "Flagged for investigation", value: d.metrics.flaggedCentres, note: "centres", href: "/admin/centres?status=flagged" },
                { label: "Overdue visits", value: d.metrics.overdueVisits, note: "past their date", href: "/admin/visits" },
                { label: "New complaints", value: d.metrics.newComplaints, note: "unread", href: "/admin/complaints?status=new" },
              ].map((s) => (
                <Link key={s.label} href={s.href} className="border-line px-1 py-5 transition-colors hover:bg-panel/50 sm:border-l sm:px-5 sm:first:border-l-0 sm:first:pl-1">
                  <dt className="text-[13px] text-muted">{s.label}</dt>
                  <dd className="mt-1 flex items-baseline gap-2">
                    <span className="num text-[34px]">{s.value}</span>
                    <span className="text-[12px] text-muted">{s.note}</span>
                  </dd>
                </Link>
              ))}
            </dl>

            <SplitLayout
              main={
                <div className="space-y-14">
                  <section>
                    <SectionHeading title="Centres by trust score" action={<Link href="/admin/centres" className="text-sm text-ink-2 hover:text-ink"><Tx>All centres</Tx></Link>} />
                    <DataTable
                      rows={d.centresByScore}
                      rowKey={(c) => c.id}
                      onRowClick={(c) => router.push(`/admin/centres/${c.id}`)}
                      rowClassName={(c) => cn(c.verificationStatus === "flagged" && "bg-purple-soft/70 hover:bg-purple-soft")}
                      minWidth={640}
                      columns={[
                        {
                          key: "name",
                          header: "Centre",
                          render: (c) => (
                            <CellStack primary={c.name} secondary={`${c.ownership === "government" ? "Government" : "Private"} · ${c.offerings.length} tests listed`} />
                          ),
                        },
                        { key: "score", header: "Trust score", render: (c) => <ScoreBar score={c.trustScore} /> },
                        { key: "last", header: "Last visit", render: (c) => (c.lastVisit ? formatDate(c.lastVisit) : <span className="text-muted">Never</span>) },
                        {
                          key: "complaints",
                          header: "Open complaints",
                          render: (c) => <span className={cn(c.openComplaints >= 2 && "font-semibold text-danger")}>{c.openComplaints}</span>,
                        },
                        {
                          key: "next",
                          header: "Next visit",
                          render: (c) =>
                            c.verificationStatus === "flagged" ? (
                              <StatusBadge tone="purple" label="Visit flagged" />
                            ) : c.verificationStatus === "overdue" ? (
                              <span className="font-semibold text-danger">{formatDate(c.nextVisit)} · overdue</span>
                            ) : (
                              formatDate(c.nextVisit)
                            ),
                        },
                      ]}
                    />
                  </section>

                  <div className="grid gap-10 lg:grid-cols-2">
                    <section>
                      <SectionHeading as="h3" title="Latest open complaints" action={<Link href="/admin/complaints" className="text-sm text-ink-2 hover:text-ink"><Tx>See all</Tx></Link>} />
                      <ul className="divide-y divide-line border-y border-line">
                        {d.openComplaints.map((c) => (
                          <li key={c.id}>
                            <Link href={`/admin/complaints/${c.id}`} className="block py-3.5 hover:bg-panel/50">
                              <div className="flex items-start justify-between gap-3">
                                <span className="text-sm font-semibold">
                                  {c.centre.name}
                                  <span className="block text-[12px] font-normal text-muted">
                                    {c.code} · {complaintCategory[c.category].label}
                                    {c.test && ` · ${c.test.shortName}`}
                                  </span>
                                </span>
                                <StatusBadge meta={complaintStatus[c.status]} />
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </section>
                    <section>
                      <SectionHeading as="h3" title="Upcoming visits" action={<Link href="/admin/visits" className="text-sm text-ink-2 hover:text-ink"><Tx>Schedule</Tx></Link>} />
                      <ul className="divide-y divide-line border-y border-line">
                        {d.upcomingVisits.map((v) => (
                          <li key={v.id} className="flex items-start justify-between gap-3 py-3.5">
                            <span className="text-sm font-semibold">
                              {v.centre.name}
                              <span className="block text-[12px] font-normal text-muted">
                                {visitReason[v.reason]} · {v.assignee?.name}
                              </span>
                            </span>
                            <span className={cn("shrink-0 text-[13px] font-semibold", v.isOverdue ? "text-danger" : "text-ink")}>
                              {formatDate(v.date, "medium")}
                              {v.isOverdue && <span className="block text-right text-[11px]">overdue</span>}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>
                </div>
              }
              aside={
                <div className="space-y-10">
                  {f && (
                    <section>
                      <SectionHeading title="Open case" />
                      <OpenCasePanel centre={f.centre} complaints={f.complaints} firstComplaintDays={f.firstComplaintDays} visit={f.visit} model={f.model} />
                    </section>
                  )}
                  <section>
                    <SectionHeading as="h3" title="Recent activity" />
                    <ol className="space-y-4">
                      {d.activity.map((a) => (
                        <li key={a.id} className="text-[13px] leading-snug">
                          <div className="text-[12px] text-muted">
                            {formatDateTime(a.at)} · {a.actor}
                          </div>
                          {a.href ? (
                            <Link href={a.href} className="text-ink hover:underline">
                              {a.text}
                            </Link>
                          ) : (
                            <span>{a.text}</span>
                          )}
                        </li>
                      ))}
                    </ol>
                  </section>
                </div>
              }
            />
          </>
        );
      }}
    </QueryView>
  );
}
