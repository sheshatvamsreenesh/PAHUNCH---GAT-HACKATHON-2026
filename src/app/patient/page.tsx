"use client";

import Link from "next/link";
import { Check, Phone } from "lucide-react";
import { ButtonLink } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { StethoscopeArt, TestArt, TestGlyph } from "@/components/shared/Illustrations";
import { ProgressBar } from "@/components/shared/Misc";
import { QueryView } from "@/components/shared/States";
import { MetricTile, PageHero, SectionHeading, SplitLayout, TileRow } from "@/components/shared/Surfaces";
import { testName, testSentence } from "@/components/patient/copy";
import { useQuery } from "@/hooks/useQuery";
import { patientApi } from "@/lib/api";
import type { AgendaItem } from "@/lib/api";
import { cn, daysFromToday, formatDate, formatTime } from "@/lib/format";
import { useT } from "@/lib/i18n";

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function agendaGroupLabel(date: string) {
  const d = daysFromToday(date);
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d > 1 && d < 7) return formatDate(date, "weekday");
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(new Date(`${date}T00:00:00+05:30`));
}

export default function PatientDashboard() {
  const q = useQuery(() => patientApi.getPatientDashboard(), []);
  const { t, lang } = useT();

  return (
    <QueryView query={q}>
      {(d) => {
        const firstToBook = d.toBook[0];
        const remainingToBook = d.toBook.length;
        const headline =
          d.doneCount === d.totalCount
            ? t("hero.allDone")
            : `${t("hero.done", { done: d.doneCount, total: d.totalCount })} ${
                remainingToBook === 0
                  ? t("hero.allBooked")
                  : remainingToBook === 1
                    ? t("hero.toBook.one")
                    : t("hero.toBook.many", { n: remainingToBook })
              }`;

        // Hero tiles: next booking, next thing to book, next doctor review.
        const priority: Record<AgendaItem["kind"], number> = { booking: 0, todo: 1, "follow-up": 2 };
        const picks = [...d.agenda].sort((a, b) => priority[a.kind] - priority[b.kind] || a.date.localeCompare(b.date));
        const first = [
          picks.find((a) => a.kind === "booking"),
          picks.find((a) => a.kind === "todo"),
          picks.find((a) => a.kind === "follow-up"),
        ].filter(Boolean) as AgendaItem[];
        const tiles = [...first, ...picks.filter((a) => !first.includes(a))]
          .slice(0, 3)
          .sort((a, b) => priority[a.kind] - priority[b.kind] || a.date.localeCompare(b.date));
        const testFor = (a: AgendaItem) => d.tests.find((x) => x.booking?.id === a.id || x.id === a.id);

        const groups = d.agenda.reduce<Record<string, AgendaItem[]>>((acc, a) => {
          const k = agendaGroupLabel(a.date);
          (acc[k] ??= []).push(a);
          return acc;
        }, {});

        return (
          <div className="space-y-0">
            <PageHero
              kicker={
                <span className="text-ink">
                  <span lang="hi">नमस्ते</span>, {lang === "hi" ? d.patient.nameHi ?? d.patient.name.split(" ")[0] : d.patient.name.split(" ")[0]}!
                </span>
              }
              title={headline}
              actions={
                firstToBook ? (
                  <ButtonLink href={`/patient/centres?test=${firstToBook.testCode}&for=${firstToBook.id}`} arrow size="lg" className="h-12 px-5 text-[15px]">
                    {t("cta.book", { test: lang === "hi" ? firstToBook.test.nameHi : lowerFirst(firstToBook.test.name) })}
                  </ButtonLink>
                ) : (
                  <ButtonLink href="/patient/tests" variant="secondary" arrow>
                    {lang === "hi" ? "सभी जाँचें देखें" : "See all tests"}
                  </ButtonLink>
                )
              }
              aside={
                <TileRow>
                  {tiles.map((a, i) => {
                    const test = testFor(a);
                    const idx = String(i + 1).padStart(2, "0");
                    if (a.kind === "follow-up")
                      return (
                        <MetricTile
                          key={a.id}
                          index={idx}
                          tone="teal"
                          href={a.href}
                          title={lang === "hi" ? "डॉक्टर से बात" : "Doctor review"}
                          caption={`${formatDate(a.date)} · ${a.detail} with ${d.doctor.name.replace("Dr. A.", "Dr.")}`}
                          illustration={<StethoscopeArt className="h-[100px] w-auto" />}
                        />
                      );
                    return (
                      <MetricTile
                        key={a.id}
                        index={idx}
                        tone={a.kind === "todo" ? "amber" : "paper"}
                        href={a.href}
                        title={test ? testName(test, lang) : a.title}
                        caption={
                          a.kind === "todo"
                            ? `${lang === "hi" ? "बुक नहीं" : "Not booked"} · due ${formatDate(a.date)}`
                            : `${formatDate(a.date, "weekday").slice(0, 3)} ${formatTime(a.time)} · ${a.detail}${a.status === "requested" ? " (requested)" : ""}`
                        }
                        illustration={<TestArt code={test?.testCode} category={test?.test.category} className="h-[100px] w-auto" />}
                      />
                    );
                  })}
                </TileRow>
              }
            />

            <SplitLayout
              main={
                <section aria-labelledby="tests-heading">
                  <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
                    <div>
                      <div className="text-[13px] text-muted">
                        Discharge plan · {d.hospital.name}
                      </div>
                      <h2 id="tests-heading" className="heading mt-1 text-[26px] sm:text-[28px]">
                        {t("section.followUp")}
                      </h2>
                    </div>
                    <div className="flex w-full items-center gap-3 sm:w-auto">
                      <ProgressBar value={d.doneCount} max={d.totalCount} className="sm:w-44" label="Tests done" />
                      <span className="text-sm font-bold tabular-nums">{Math.round((d.doneCount / Math.max(1, d.totalCount)) * 100)}%</span>
                    </div>
                  </div>
                  <ul className="space-y-2">
                    {d.tests.map((test) => {
                      const done = test.status === "report-uploaded" || test.status === "completed";
                      const toBook = test.status === "not-booked";
                      return (
                        <li key={test.id}>
                          <Link
                            href={toBook ? `/patient/centres?test=${test.testCode}&for=${test.id}` : "/patient/tests"}
                            className="grid grid-cols-[44px_minmax(0,1fr)] items-center gap-x-5 gap-y-1 py-3 transition-colors hover:bg-panel/50 sm:grid-cols-[44px_minmax(0,1fr)_minmax(0,1.15fr)] sm:px-0"
                          >
                            <span
                              className={cn(
                                "relative inline-flex size-[42px] items-center justify-center border-[1.5px] border-ink",
                                toBook ? "bg-ink" : "bg-paper",
                              )}
                            >
                              <TestGlyph category={test.test.category} code={test.testCode} filled={toBook} />
                              {done && (
                                <span className="absolute -bottom-2 -left-2 inline-flex size-[18px] items-center justify-center rounded-full border-[1.5px] border-ink bg-teal">
                                  <Check className="size-2.5 text-ink-static" strokeWidth={4} />
                                </span>
                              )}
                            </span>
                            <span className="text-[16px] font-semibold text-ink">{testName(test, lang)}</span>
                            <span
                              className={cn(
                                "col-start-2 text-[13px] leading-snug sm:col-start-3",
                                test.isOverdue ? "font-semibold text-danger" : "text-ink-2",
                              )}
                            >
                              {testSentence(test, lang)}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              }
              aside={
                <section aria-labelledby="coming-heading">
                  <SectionHeading
                    title={<span id="coming-heading">{t("section.comingUp")}</span>}
                    action={
                      <Link href="/patient/reminders" className="text-sm text-ink-2 hover:text-ink">
                        See all
                      </Link>
                    }
                  />
                  <div className="space-y-6">
                    {Object.entries(groups).map(([label, items]) => (
                      <div key={label}>
                        <div className="mb-2.5 text-[13px] text-muted">{label}</div>
                        <div className="space-y-2.5">
                          {items.map((a) => (
                            <Link key={a.id} href={a.href} className="block bg-panel p-4 transition-colors hover:bg-stone">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="text-[16px] font-semibold text-ink">{a.title}</div>
                                  <div className="mt-1 text-[13px] text-ink-2">
                                    {a.time ? `${formatTime(a.time)} · ` : ""}
                                    {a.detail}
                                  </div>
                                </div>
                                {a.kind !== "booking" && (
                                  <StatusBadge
                                    tone={a.kind === "todo" ? "amber" : "navy"}
                                    label={a.kind === "todo" ? "To do" : "Follow-up"}
                                  />
                                )}
                              </div>
                              {(a.note || a.kind === "booking") && (
                                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[12px] text-ink-2">{a.note}</span>
                                  <StatusBadge tone={a.status === "confirmed" ? "teal" : "purple"} label={a.status === "confirmed" ? "Confirmed" : "Requested"} />
                                </div>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                    {d.agenda.length === 0 && <p className="text-sm text-muted">Nothing coming up. Your doctor will add anything new here.</p>}
                  </div>
                  <a
                    href="tel:108"
                    className="mt-8 flex items-center gap-3 border border-danger/40 px-4 py-3 text-sm font-semibold text-danger hover:bg-danger-soft/50"
                  >
                    <Phone className="size-4" aria-hidden />
                    {t("emergency")}
                  </a>
                </section>
              }
            />
          </div>
        );
      }}
    </QueryView>
  );
}
