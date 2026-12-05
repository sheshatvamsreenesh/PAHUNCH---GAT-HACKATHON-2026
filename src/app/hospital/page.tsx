"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, FilePlus2, FileText, FlaskConical, UserPlus } from "lucide-react";
import { ButtonLink } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { EmptyState, QueryView } from "@/components/shared/States";
import { MetricTile, PageHero, SectionHeading, SplitLayout, TileRow } from "@/components/shared/Surfaces";
import { useQuery } from "@/hooks/useQuery";
import { hospitalApi } from "@/lib/api";
import { cn, formatDate, formatDateTime, formatTime, plural, relativeDue } from "@/lib/format";
import { reportStatus, trackingStatusMeta } from "@/lib/status";
import { Tx } from "@/components/shared/Tx";

export default function HospitalDashboard() {
  const q = useQuery(() => hospitalApi.getHospitalDashboard(), []);
  const router = useRouter();

  return (
    <QueryView query={q}>
      {(d) => {
        const m = d.metrics;
        return (
          <>
            <PageHero
              kicker={`${d.hospital.name} · ${d.user.name}`}
              title={m.overduePatients > 0 ? `${plural(m.overduePatients, "patient is", "patients are")} overdue on their follow-up tests.` : "Every patient is on track."}
              description={`${plural(m.pendingTests, "test")} still to be done across ${plural(m.registered, "discharge plan")}. Pahunch reminds patients and their caregivers; you see who needs a call.`}
              actions={
                <>
                  <ButtonLink href="/hospital/discharge/new" arrow size="lg" className="h-12 px-5 text-[15px]">
                    New discharge plan
                  </ButtonLink>
                  <ButtonLink href="/hospital/tests?view=overdue" variant="secondary" size="lg" className="h-12 px-5 text-[15px]">
                    See overdue tests
                  </ButtonLink>
                </>
              }
              aside={
                <TileRow>
                  <MetricTile index="01" title="Active plans" caption={`${m.recentlyDischarged} discharged in 14 days`} value={m.registered} href="/hospital/patients" />
                  <MetricTile index="02" tone="amber" title="Overdue tests" caption={`${plural(m.overduePatients, "patient")} to call`} value={m.overdueTests} href="/hospital/tests?view=overdue" />
                  <MetricTile index="03" tone="teal" title="Tests done" caption={`of ${m.completedTests + m.pendingTests} prescribed`} value={m.completedTests} href="/hospital/tests?view=done" />
                </TileRow>
              }
            />

            <dl className="grid grid-cols-2 border-b border-line sm:grid-cols-4">
              {[
                { label: "Recently discharged", value: m.recentlyDischarged, note: "last 14 days", href: "/hospital/patients" },
                { label: "Pending tests", value: m.pendingTests, note: "not yet done", href: "/hospital/tests" },
                { label: "Reports to review", value: m.reportsAwaiting, note: "uploaded", href: "/hospital/reports" },
                { label: "Follow-ups", value: m.upcomingFollowUps, note: "next 7 days", href: "/hospital/follow-ups" },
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
                    <SectionHeading title="Patients needing attention" kicker="Overdue, or due within 10 days and not booked" action={<Link href="/hospital/tests" className="text-sm text-ink-2 hover:text-ink"><Tx>All tests</Tx></Link>} />
                    <DataTable
                      rows={d.attention}
                      rowKey={(t) => t.id}
                      onRowClick={(t) => router.push(`/hospital/patients/${t.patientId}`)}
                      rowClassName={(t) => cn(t.isOverdue && "bg-danger-soft/40 hover:bg-danger-soft/60")}
                      minWidth={680}
                      empty={<EmptyState title="Nobody needs a call" body="All tests are booked or comfortably ahead of their due date." />}
                      columns={[
                        { key: "p", header: "Patient", render: (t) => <CellStack primary={t.patient.name} secondary={`${t.patient.age} · ${t.patient.village}, ${t.patient.block}`} /> },
                        { key: "t", header: "Test", render: (t) => <span className="font-semibold">{t.test.name}</span> },
                        {
                          key: "d",
                          header: "Due",
                          render: (t) => (
                            <CellStack
                              primary={<span className={cn(t.isOverdue && "font-semibold text-danger")}>{relativeDue(t.dueDate)}</span>}
                              secondary={formatDate(t.dueDate)}
                            />
                          ),
                        },
                        { key: "s", header: "Status", render: (t) => <StatusBadge meta={trackingStatusMeta[t.tracking]} /> },
                        { key: "c", header: "Caregiver", render: (t) => (t.patient.caregiver ? <CellStack primary={t.patient.caregiver.name} secondary={t.patient.caregiver.phone} /> : <span className="text-muted">None</span>) },
                      ]}
                    />
                  </section>

                  <section>
                    <SectionHeading as="h3" title="Recently discharged" action={<Link href="/hospital/patients" className="text-sm text-ink-2 hover:text-ink"><Tx>All patients</Tx></Link>} />
                    <ul className="divide-y divide-line border-y border-line">
                      {d.recentlyDischarged.map((r) => (
                        <li key={r.patient.id}>
                          <Link href={`/hospital/patients/${r.patient.id}`} className="grid grid-cols-[1fr_auto] items-center gap-4 py-3.5 hover:bg-panel/50 sm:grid-cols-[1.3fr_1fr_auto]">
                            <span className="text-sm font-semibold">
                              {r.patient.name}
                              <span className="block text-[12px] font-normal text-muted">
                                Discharged {formatDate(r.patient.dischargeDate)} · {r.doctorName}
                              </span>
                            </span>
                            <span className="hidden text-[13px] text-ink-2 sm:block">{r.patient.diagnosis || "Diagnosis not entered"}</span>
                            <span className="text-right text-[13px] tabular-nums">
                              <b>{r.testsDone}</b>/{r.testsTotal} tests
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              }
              aside={
                <div className="space-y-12">
                  <section>
                    <SectionHeading as="h3" title="Quick actions" />
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { href: "/hospital/discharge/new", label: "Discharge plan", icon: FilePlus2 },
                        { href: "/hospital/patients?add=1", label: "Add patient", icon: UserPlus },
                        { href: "/hospital/reports", label: "Review reports", icon: FileText },
                        { href: "/hospital/tests?view=overdue", label: "Chase overdue", icon: FlaskConical },
                      ].map((a) => (
                        <Link key={a.href} href={a.href} className="group flex h-24 flex-col justify-between border border-line bg-paper p-3 text-[13px] font-semibold hover:border-ink">
                          <span className="flex justify-between">
                            <a.icon className="size-5 text-teal-deep" aria-hidden />
                            <ArrowUpRight className="size-4 text-muted group-hover:text-ink" aria-hidden />
                          </span>
                          {a.label}
                        </Link>
                      ))}
                    </div>
                  </section>

                  <section>
                    <SectionHeading as="h3" title="Reports to review" action={<Link href="/hospital/reports" className="text-sm text-ink-2 hover:text-ink">All</Link>} />
                    {d.pendingReviews.length === 0 ? (
                      <p className="text-sm text-muted">Nothing waiting.</p>
                    ) : (
                      <ul className="divide-y divide-line border-y border-line">
                        {d.pendingReviews.map((r) => (
                          <li key={r.id}>
                            <Link href={`/hospital/reports?open=${r.id}`} className="flex items-start justify-between gap-3 py-3 hover:bg-panel/50">
                              <span className="text-[13px] font-semibold">
                                {r.patient.name}
                                <span className="block font-normal text-muted">
                                  {r.test.name} · {r.centre.name}
                                </span>
                              </span>
                              <StatusBadge meta={reportStatus[r.status]} />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section>
                    <SectionHeading as="h3" title="Upcoming follow-ups" action={<Link href="/hospital/follow-ups" className="text-sm text-ink-2 hover:text-ink">All</Link>} />
                    <ul className="space-y-2">
                      {d.followUps.map((f) => (
                        <li key={f.id} className="flex gap-4 bg-panel p-3">
                          <div className="w-12 shrink-0 text-center">
                            <div className="num text-[22px] leading-none">{f.date.slice(8)}</div>
                            <div className="text-[11px] text-muted">{formatDate(f.date, "short").split(" ")[1]}</div>
                          </div>
                          <div className="text-[13px]">
                            <div className="font-semibold">{f.patient.name}</div>
                            <div className="text-ink-2">
                              {formatTime(f.time)} · {f.mode === "in-person" ? "In person" : f.mode === "video" ? "Video" : "Phone"} · {f.doctor.name}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section>
                    <SectionHeading as="h3" title="Recent activity" />
                    <ol className="space-y-4">
                      {d.activity.map((a) => (
                        <li key={a.id} className="text-[13px]">
                          <div className="text-[12px] text-muted">
                            {formatDateTime(a.at)} · {a.actor}
                          </div>
                          {a.href ? (
                            <Link href={a.href} className="hover:underline">
                              {a.text}
                            </Link>
                          ) : (
                            a.text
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
