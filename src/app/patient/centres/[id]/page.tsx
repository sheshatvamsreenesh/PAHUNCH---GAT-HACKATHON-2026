"use client";

import { useParams } from "next/navigation";
import { BadgeCheck, Clock3, MapPin, Phone } from "lucide-react";
import { ButtonLink } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { DataTable } from "@/components/shared/DataTable";
import { ProgressBar, Stars, TrustScoreTile } from "@/components/shared/Misc";
import { QueryView } from "@/components/shared/States";
import { PageHeader, Panel, SectionHeading, SplitLayout } from "@/components/shared/Surfaces";
import { useQuery } from "@/hooks/useQuery";
import { patientApi } from "@/lib/api";
import { formatDate, formatMoney, relativePast } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { getAvailabilityMeta, verificationStatus } from "@/lib/status";
import { Tx } from "@/components/shared/Tx";

export default function CentreDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useT();
  const q = useQuery(() => patientApi.getCentreForPatient(id), [id]);

  return (
    <div className="pt-2 lg:pt-4">
      <QueryView query={q}>
        {(d) => {
          const c = d.centre;
          const task = d.openTasks[0];
          const prescribedSet = new Set(d.myPrescribedTestCodes ?? []);
          const offeringMap = new Map(d.offerings.map((o) => [o.testCode, o]));
          const allTestCodes = [
            ...(d.allTests ?? []).map((test) => test.code),
            ...d.offerings.filter((o) => !(d.allTests ?? []).some((test) => test.code === o.testCode)).map((o) => o.testCode),
          ];
          const tableRows = allTestCodes
            .map((code) => {
              const offering = offeringMap.get(code);
              const test = offering?.test ?? d.allTests.find((x) => x.code === code)!;
              return {
                testCode: code,
                test,
                offering,
                isPrescribed: prescribedSet.has(code),
              };
            })
            .sort((a, b) => {
              if (a.isPrescribed !== b.isPrescribed) return a.isPrescribed ? -1 : 1;
              if (Boolean(a.offering) !== Boolean(b.offering)) return a.offering ? -1 : 1;
              return 0;
            });

          return (
            <>
              <PageHeader
                back={{ href: "/patient/centres", label: "All centres" }}
                kicker={`${c.kind} · ${c.ownership === "government" ? "Government, free tests" : "Private"} · ${c.distanceKm} km from you`}
                title={c.name}
                description={c.address}
                actions={
                  <>
                    {task && (
                      <ButtonLink href={`/patient/centres/${c.id}/book?for=${task.id}`} arrow>
                        Book {task.test.name}
                      </ButtonLink>
                    )}
                    <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="inline-flex h-11 items-center gap-2 border border-ink px-4 text-sm font-semibold hover:bg-ink hover:text-on-ink">
                      <Phone className="size-4" aria-hidden /> Call {c.phone}
                    </a>
                  </>
                }
              />

              {c.hiddenFromAvailableToday && (
                <div className="mb-8 border border-danger/40 bg-danger-soft/50 p-4 text-sm text-ink">
                  <strong className="text-danger">Hidden from “Available today”.</strong> {c.hiddenReason}
                </div>
              )}

              <SplitLayout
                main={
                  <div className="space-y-12">
                    <section>
                      <SectionHeading title="Tests at this centre" kicker="Availability as last reported. Outdated listings need reconfirmation; unlisted tests are shown as not listed." />
                      <DataTable
                        minWidth={560}
                        rows={tableRows}
                        rowKey={(o) => o.testCode}
                        columns={[
                          {
                            key: "test",
                            header: "Test",
                            render: (o) => (
                              <span className="font-semibold">
                                {o.test.name}
                                {o.isPrescribed && (
                                  <span className="ml-2 inline-block bg-amber-soft px-1.5 py-0.5 text-[11px] font-semibold text-ink">
                                    Your test
                                  </span>
                                )}
                              </span>
                            ),
                          },
                          { key: "price", header: "Price", render: (o) => (o.offering ? formatMoney(o.offering.price) : <span className="text-muted">—</span>) },
                          {
                            key: "avail",
                            header: "Availability",
                            render: (o) => {
                              const meta = getAvailabilityMeta(o.offering?.availability);
                              return <StatusBadge tone={meta.tone} label={t(meta.labelKey)} />;
                            },
                          },
                          {
                            key: "upd",
                            header: "Last update",
                            render: (o) =>
                              o.offering ? (
                                <span className="text-[13px] text-ink-2">
                                  {relativePast(o.offering.updatedAt)}
                                  <span className="block text-[12px] text-muted">
                                    by {o.offering.updatedBy === "centre" ? "centre" : o.offering.updatedBy === "verification-team" ? "our team" : "patient reports"}
                                  </span>
                                </span>
                              ) : (
                                <span className="text-[12px] text-muted">No offering record</span>
                              ),
                          },
                        ]}
                      />
                    </section>

                    <section>
                      <SectionHeading
                        title="What patients say"
                        kicker={`${c.rating.toFixed(1)} from ${c.ratingCount} ratings · ${c.verifiedReviews} from confirmed visits`}
                        action={<ButtonLink href={`/patient/feedback?centre=${c.id}&tab=rate`} variant="secondary" size="sm"><Tx>Rate this centre</Tx></ButtonLink>}
                      />
                      {d.reviews.length === 0 ? (
                        <p className="text-sm text-muted">No written reviews yet.</p>
                      ) : (
                        <ul className="divide-y divide-line border-y border-line">
                          {d.reviews.map((r) => (
                            <li key={r.id} className="py-4">
                              <div className="flex flex-wrap items-center gap-3">
                                <Stars value={r.rating} />
                                <span className="text-sm font-semibold">{r.author}</span>
                                {r.verifiedVisit ? (
                                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-teal-deep">
                                    <BadgeCheck className="size-3.5" aria-hidden /> Confirmed visit
                                  </span>
                                ) : (
                                  <span className="text-[12px] text-muted">Visit not confirmed · not counted in score</span>
                                )}
                                <span className="ml-auto text-[12px] text-muted">{formatDate(r.date)}</span>
                              </div>
                              <p className="mt-2 text-[15px] text-ink-2">{r.text}</p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </div>
                }
                aside={
                  <div className="space-y-6">
                    <div className="flex items-start gap-4">
                      <TrustScoreTile score={c.trustScore} size="lg" />
                      <div className="pt-1 text-[13px] leading-relaxed text-ink-2">
                        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted"><Tx>Centre verification</Tx></div>
                        <StatusBadge meta={verificationStatus[c.verificationStatus]} />
                        <p className="mt-2">
                          {c.lastVisit ? <>Our team visited on {formatDate(c.lastVisit, "day-month-year")}.</> : "Our team has not visited yet."}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-3.5">
                      {d.trustModel.components.map((comp) => (
                        <div key={comp.key}>
                          <div className="mb-1.5 flex justify-between gap-3 text-[13px]">
                            <span className="text-ink-2">{comp.label}</span>
                            <span className="font-bold tabular-nums">{c.componentScores[comp.key]}</span>
                          </div>
                          <ProgressBar value={c.componentScores[comp.key]} tone={c.componentScores[comp.key] >= 80 ? "teal" : c.componentScores[comp.key] >= 65 ? "amber" : "danger"} label={comp.label} />
                        </div>
                      ))}
                    </div>
                    <Panel className="space-y-2.5 text-sm">
                      <div className="flex gap-2.5">
                        <Clock3 className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                        <span>
                          {c.hours}
                          {!c.openToday && <span className="block font-semibold text-danger">Closed today</span>}
                        </span>
                      </div>
                      <div className="flex gap-2.5">
                        <MapPin className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                        <span>
                          {c.address}, {c.block}
                        </span>
                      </div>
                    </Panel>
                    {d.lastRecord && (
                      <div className="text-[13px] leading-relaxed text-ink-2">
                        <div className="mb-1 font-semibold text-ink">From our last visit</div>
                        {d.lastRecord.observations}
                      </div>
                    )}
                    <ButtonLink href={`/patient/feedback?centre=${c.id}&tab=report`} variant="ghost" size="sm" className="-ml-4">
                      Report a problem with this centre
                    </ButtonLink>
                  </div>
                }
              />
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
