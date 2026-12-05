"use client";

import { CalendarDays, FileText, Hash, MapPin, Info } from "lucide-react";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { Tabs } from "@/components/shared/Controls";
import { TestArt } from "@/components/shared/Illustrations";
import { DemoNote } from "@/components/shared/Misc";
import { EmptyState, ListSkeleton, QueryView } from "@/components/shared/States";
import { PageHeader } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { TestProgress } from "@/components/patient/TestProgress";
import { testName, testSentence } from "@/components/patient/copy";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { patientApi } from "@/lib/api";
import type { MyTest } from "@/lib/api";
import { cn, formatDate, formatTime } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { reportStatus, trackingStatusMeta } from "@/lib/status";
import { Tx } from "@/components/shared/Tx";
import { Deadline } from "@/components/shared/Deadline";

type Filter = "all" | "todo" | "booked" | "done";

const isDone = (t: MyTest) => t.status === "report-uploaded" || t.status === "completed";
const isBooked = (t: MyTest) => ["booking-requested", "confirmed", "sample-collected"].includes(t.status);
const isTodo = (t: MyTest) => t.status === "not-booked" || t.status === "pending";

function TestCard({ t, doctor }: { t: MyTest; doctor: string }) {
  const { lang } = useT();
  const toast = useToast();
  const confirm = useMutation(patientApi.demoCentreConfirmsBooking);
  const cancel = useMutation(patientApi.cancelBooking);
  const meta = trackingStatusMeta[t.tracking];

  return (
    <article className={cn("border bg-paper", t.isOverdue ? "border-danger/50" : "border-line")}>
      <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[120px_minmax(0,1fr)]">
        <div className={cn("hidden items-center justify-center md:flex", t.status === "not-booked" ? "bg-amber text-ink-static" : isDone(t) ? "bg-teal-soft text-ink" : "bg-panel text-ink")}>
          <TestArt code={t.testCode} category={t.test.category} className="h-[84px] w-auto" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="heading text-[24px]">{testName(t, lang)}</h2>
              {lang === "en" && <div className="mt-0.5 text-[13px] text-muted" lang="hi">{t.test.nameHi}</div>}
            </div>
            <StatusBadge meta={{ ...meta, label: lang === "hi" ? meta.labelHi ?? meta.label : meta.label }} size="md" />
          </div>

          <p className={cn("mt-3 text-[15px]", t.isOverdue ? "font-semibold text-danger" : "text-ink-2")}>{testSentence(t, lang, doctor)}</p>

          <div className="mt-5">
            <TestProgress status={t.status} lang={lang} />
          </div>

          <dl className="mt-5 grid gap-x-6 gap-y-3 text-[13px] sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex gap-2">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
              <div>
                <dt className="text-muted"><Tx>Due by</Tx></dt>
                <dd className="font-semibold">
                  {formatDate(t.dueDate, "medium")} <Deadline t={t} className="font-normal" />
                </dd>
              </div>
            </div>
            <div className="flex gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
              <div>
                <dt className="text-muted"><Tx>Centre</Tx></dt>
                <dd className="font-semibold">{t.centre ? t.centre.name : "Not chosen yet"}</dd>
              </div>
            </div>
            <div className="flex gap-2">
              <Hash className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
              <div>
                <dt className="text-muted"><Tx>Booking</Tx></dt>
                <dd className="font-semibold">
                  {t.booking ? (
                    <>
                      {t.booking.ref}
                      <span className="block font-normal text-muted">
                        {formatDate(t.booking.date, "medium")}, {formatTime(t.booking.time)}
                      </span>
                    </>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
            </div>
            <div className="flex gap-2">
              <FileText className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
              <div>
                <dt className="text-muted"><Tx>Report</Tx></dt>
                <dd className="font-semibold">
                  {t.report ? reportStatus[t.report.status].label : isDone(t) ? "Waiting" : "After the test"}
                </dd>
              </div>
            </div>
          </dl>

          {(t.instructions || t.test.preparation) && !isDone(t) && (
            <div className="mt-5 flex gap-2.5 bg-panel px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
              <Info className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden />
              <div>
                {t.instructions && <p>{t.instructions}</p>}
                {t.test.preparation && <p className={cn(t.instructions && "mt-1")}>{t.test.preparation}</p>}
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {t.status === "not-booked" && (
              <ButtonLink href={`/patient/centres?test=${t.testCode}&for=${t.id}`} arrow>
                {lang === "hi" ? "सेंटर खोजें और बुक करें" : "Find a centre and book"}
              </ButtonLink>
            )}
            {t.status === "pending" && (
              <ButtonLink href={`/patient/centres?test=${t.testCode}`} variant="secondary">
                See centres for later
              </ButtonLink>
            )}
            {t.report && t.report.status !== "pending" && (
              <ButtonLink href={`/patient/reports?open=${t.report.id}`} variant="secondary">
                <Tx>View report</Tx>
              </ButtonLink>
            )}
            {t.centre && !isDone(t) && (
              <a href={`tel:${t.centre.phone.replace(/\s/g, "")}`} className="text-sm font-semibold underline underline-offset-4">
                Call {t.centre.name}
              </a>
            )}
            {t.booking && (t.status === "booking-requested" || t.status === "confirmed") && (
              <Button
                variant="ghost"
                size="sm"
                loading={cancel.pending}
                onClick={async () => {
                  if (await cancel.run(t.booking!.id)) toast.show({ title: "Booking cancelled", body: "You can choose another centre.", demo: true });
                }}
              >
                Cancel booking
              </Button>
            )}
          </div>

          {t.status === "booking-requested" && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border border-dashed border-amber-deep/50 bg-amber-soft/40 px-3.5 py-3">
              <DemoNote>In the real app the centre accepts this on its own dashboard.</DemoNote>
              <Button
                size="sm"
                variant="secondary"
                loading={confirm.pending}
                onClick={async () => {
                  if (await confirm.run(t.booking!.id)) toast.show({ title: "Centre confirmed your booking", body: `${t.test.name} at ${t.centre?.name}`, demo: true });
                }}
              >
                Simulate centre confirming
              </Button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default function MyTestsPage() {
  const q = useQuery(() => patientApi.listMyTests(), []);
  const [filter, setFilter] = useState<Filter>("all");
  const { lang } = useT();

  return (
    <div className="pt-2 lg:pt-4">
      <QueryView query={q} loading={<ListSkeleton rows={4} />}>
        {(d) => {
          const counts = {
            all: d.tests.length,
            todo: d.tests.filter(isTodo).length,
            booked: d.tests.filter(isBooked).length,
            done: d.tests.filter(isDone).length,
          };
          const shown = d.tests.filter((t) =>
            filter === "all" ? true : filter === "todo" ? isTodo(t) : filter === "booked" ? isBooked(t) : isDone(t),
          );
          return (
            <>
              <PageHeader
                kicker={`Prescribed by ${d.doctor.name} · ${d.hospital.name}`}
                title={lang === "hi" ? "आपकी जाँचें" : "Your tests"}
                description={
                  lang === "hi"
                    ? "अस्पताल ने जो जाँचें लिखी हैं, वे सब यहाँ हैं। हर जाँच की स्थिति अपने-आप बदलती है।"
                    : "Every test the hospital prescribed at discharge. Each one updates as you book it, take it and get the report."
                }
              />
              <Tabs
                value={filter}
                onChange={setFilter}
                className="mb-6"
                tabs={[
                  { value: "all", label: lang === "hi" ? "सभी" : "All", count: counts.all },
                  { value: "todo", label: lang === "hi" ? "बुक करना है" : "To book", count: counts.todo },
                  { value: "booked", label: lang === "hi" ? "बुक हो गई" : "Booked", count: counts.booked },
                  { value: "done", label: lang === "hi" ? "पूरी" : "Done", count: counts.done },
                ]}
              />
              {shown.length === 0 ? (
                <EmptyState
                  title={filter === "todo" ? "Nothing left to book" : "No tests here"}
                  body={filter === "todo" ? "All your prescribed tests are booked or done." : "Tests will appear here when your doctor prescribes them."}
                />
              ) : (
                <div className="space-y-4">
                  {shown.map((t) => (
                    <TestCard key={t.id} t={t} doctor={d.doctor.name.replace("Dr. A.", "Dr.")} />
                  ))}
                </div>
              )}
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
