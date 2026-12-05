"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, Info, MapPin } from "lucide-react";
import { Button, ButtonLink } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { ChoiceGroup } from "@/components/shared/Form";
import { TestArt } from "@/components/shared/Illustrations";
import { DemoNote, TrustScoreTile } from "@/components/shared/Misc";
import { QrPlaceholder } from "@/components/shared/QrPlaceholder";
import { EmptyState, QueryView } from "@/components/shared/States";
import { KeyValue, PageHeader, Panel } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { patientApi } from "@/lib/api";
import type { Booking } from "@/types";
import { cn, formatDate, formatMoney, formatTime, relativePast } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { getAvailabilityMeta } from "@/lib/status";
import { Tx } from "@/components/shared/Tx";

export default function BookingPage() {
  const { id } = useParams<{ id: string }>();
  const { t: tr } = useT();
  const sp = useSearchParams();
  const [forId, setForId] = useState(sp.get("for") ?? undefined);
  const q = useQuery(() => patientApi.getBookingContext(id, forId, sp.get("test") ?? undefined), [id, forId]);
  const [date, setDate] = useState<string>();
  const [time, setTime] = useState<string>();
  const [done, setDone] = useState<Booking>();
  const request = useMutation(patientApi.requestBooking);
  const confirm = useMutation(patientApi.demoCentreConfirmsBooking);
  const [confirmed, setConfirmed] = useState(false);
  const toast = useToast();

  // Pick the first day with a free slot once slots load.
  useEffect(() => {
    if (!date && q.data) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDate(q.data.slots.find((d) => d.slots.some((s) => s.available))?.date);
    }
  }, [q.data, date]);

  return (
    <div className="pt-2 lg:pt-4">
      <QueryView query={q}>
        {(d) => {
          const c = d.centre;
          const t = d.prescribed;
          const day = d.slots.find((s) => s.date === date);

          if (done) {
            return (
              <div className="mx-auto max-w-3xl">
                <div className="bg-panel p-6 sm:p-10">
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-teal-deep">
                    <CheckCircle2 className="size-5" aria-hidden />
                    {confirmed ? "Centre confirmed" : "Request sent"}
                  </div>
                  <h1 className="display mt-4 text-[38px] sm:text-[50px]">
                    {confirmed ? "You're booked." : `${c.name} will confirm soon.`}
                  </h1>
                  <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-ink-2">
                    {confirmed
                      ? "Show this reference at the counter. We will remind you the day before."
                      : "We will send you an SMS when the centre confirms. Please wait for confirmation before you travel."}
                  </p>
                  <div className="mt-8 grid gap-8 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
                    <QrPlaceholder value={done.ref} />
                    <div>
                      <div className="text-[13px] text-muted"><Tx>Booking reference</Tx></div>
                      <div className="num mt-1 text-[40px] tracking-[-0.02em]">{done.ref}</div>
                      <KeyValue
                        className="mt-4"
                        items={[
                          { label: "Test", value: t?.test.name },
                          { label: "Centre", value: c.name },
                          { label: "When", value: `${formatDate(done.date, "medium")}, ${formatTime(done.time)}` },
                          { label: "Status", value: <StatusBadge tone={confirmed ? "navy" : "purple"} label={confirmed ? "Confirmed" : "Waiting for centre"} /> },
                        ]}
                      />
                    </div>
                  </div>
                  {t?.test.preparation && (
                    <div className="mt-6 flex gap-2.5 bg-paper p-3.5 text-[14px]">
                      <Info className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden />
                      {t.test.preparation}
                    </div>
                  )}
                  <div className="mt-8 flex flex-wrap gap-3">
                    <ButtonLink href="/patient/tests" arrow>
                      Go to my tests
                    </ButtonLink>
                    <ButtonLink href="/patient" variant="secondary">
                      Back to dashboard
                    </ButtonLink>
                  </div>
                </div>
                {!confirmed && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-dashed border-amber-deep/50 p-4">
                    <DemoNote>The request is saved. Centres do not have a portal yet, so confirmation is simulated.</DemoNote>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={confirm.pending}
                      onClick={async () => {
                        if (await confirm.run(done.id)) {
                          setConfirmed(true);
                          toast.show({ title: "Centre confirmed", body: done.ref, demo: true });
                        }
                      }}
                    >
                      Simulate centre confirming
                    </Button>
                  </div>
                )}
              </div>
            );
          }

          if (!t || !d.offering) {
            const notListedMeta = getAvailabilityMeta(null);
            return (
              <EmptyState
                title={t ? `${t.test.name} is not listed here` : "Nothing to book here"}
                body={
                  t
                    ? `${c.name} does not have an offering record for ${t.test.name} (${tr(notListedMeta.labelKey)}).`
                    : `${c.name} does not offer any test that is waiting to be booked in your plan.`
                }
                action={<ButtonLink href="/patient/centres"><Tx>Find another centre</Tx></ButtonLink>}
              />
            );
          }

          const availability = getAvailabilityMeta(d.offering.availability);
          const canBook = d.offering.availability === "confirmed" || d.offering.availability === "awaiting";

          return (
            <>
              <PageHeader
                back={{ href: `/patient/centres?test=${t.testCode}&for=${t.id}`, label: "Back to centres" }}
                kicker="Request a booking"
                title={`${t.test.name} at ${c.name}`}
              />
              <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_340px]">
                <div className="min-w-0 space-y-10">
                  {d.bookable.length > 1 && (
                    <ChoiceGroup
                      legend="Which test?"
                      value={t.id}
                      onChange={(v) => {
                        setForId(v);
                        setTime(undefined);
                      }}
                      options={d.bookable.map((b) => ({ value: b.id, label: b.test.name, description: `Due ${formatDate(b.dueDate)}` }))}
                    />
                  )}

                  <section aria-labelledby="day-h">
                    <h2 id="day-h" className="heading text-[22px]">
                      1. Choose a day
                    </h2>
                    <div className="scrollbar-thin mt-4 flex gap-2 overflow-x-auto pb-1">
                      {d.slots.map((s) => {
                        const free = s.slots.filter((x) => x.available).length;
                        const active = s.date === date;
                        const late = s.date > t.dueDate;
                        return (
                          <button
                            key={s.date}
                            type="button"
                            disabled={free === 0}
                            onClick={() => {
                              setDate(s.date);
                              setTime(undefined);
                            }}
                            aria-pressed={active}
                            className={cn(
                              "flex min-w-[92px] flex-col items-start border px-3 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                              active ? "border-ink bg-ink text-on-ink" : "border-line-strong bg-paper hover:border-ink",
                            )}
                          >
                            <span className="text-[12px] opacity-80">{formatDate(s.date, "weekday").slice(0, 3)}</span>
                            <span className="num text-[28px]">{formatDate(s.date).split(" ")[0]}</span>
                            <span className="mt-1 text-[11px] opacity-80">
                              {free === 0 ? "Closed" : `${free} slots`}
                              {late && free > 0 && " · after due"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section aria-labelledby="time-h">
                    <h2 id="time-h" className="heading text-[22px]">
                      2. Choose a time
                    </h2>
                    {day ? (
                      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                        {day.slots.map((s) => (
                          <button
                            key={s.time}
                            type="button"
                            disabled={!s.available}
                            onClick={() => setTime(s.time)}
                            aria-pressed={time === s.time}
                            className={cn(
                              "h-12 border text-sm font-semibold tabular-nums transition-colors disabled:cursor-not-allowed disabled:border-dashed disabled:text-muted disabled:line-through",
                              time === s.time ? "border-ink bg-ink text-on-ink" : "border-line-strong bg-paper hover:border-ink",
                            )}
                          >
                            {formatTime(s.time)}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-muted"><Tx>Choose a day first.</Tx></p>
                    )}
                    <DemoNote className="mt-4">Slots are sample data. The centre&apos;s real calendar will come from the backend.</DemoNote>
                  </section>

                  <section aria-labelledby="review-h">
                    <h2 id="review-h" className="heading text-[22px]">
                      3. Check and send
                    </h2>
                    <KeyValue
                      className="mt-3 max-w-xl"
                      items={[
                        { label: "Test", value: t.test.name },
                        { label: "When", value: date && time ? `${formatDate(date, "medium")}, ${formatTime(time)}` : "Choose a day and time" },
                        { label: "Price", value: formatMoney(d.offering.price) },
                        { label: "For", value: `${d.patient.name}, ${d.patient.age}` },
                      ]}
                    />
                    {!canBook && (
                      <p className="mt-4 text-sm font-semibold text-danger">
                        {d.offering.availability === "outdated"
                          ? "Availability needs reconfirmation before booking. Please call the centre or choose another centre."
                          : "This test is not available here right now. Please choose another centre."}
                      </p>
                    )}
                    <div className="mt-6 flex flex-wrap items-center gap-4">
                      <Button
                        size="lg"
                        disabled={!date || !time || !canBook}
                        loading={request.pending}
                        onClick={async () => {
                          const b = await request.run({ prescribedTestId: t.id, centreId: c.id, date: date!, time: time! });
                          if (b) {
                            setDone(b);
                            window.scrollTo({ top: 0 });
                          }
                        }}
                        arrow
                      >
                        Send booking request
                      </Button>
                      <span className="text-[13px] text-muted">The centre confirms. You do not pay anything now.</span>
                    </div>
                  </section>
                </div>

                <aside className="space-y-4">
                  <Panel>
                    <div className="flex items-start gap-4">
                      <TrustScoreTile score={c.trustScore} size="sm" />
                      <div className="min-w-0">
                        <Link href={`/patient/centres/${c.id}`} className="heading text-[20px] hover:underline">
                          {c.name}
                        </Link>
                        <div className="mt-1 text-[13px] text-ink-2">
                          {c.distanceKm} km · {c.ownership === "government" ? "Government" : "Private"}
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 space-y-2 text-[13px] text-ink-2">
                      <div className="flex gap-2">
                        <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /> {c.address}
                      </div>
                      <div className="flex gap-2">
                        <Clock3 className="mt-0.5 size-4 shrink-0" aria-hidden /> {c.hours}
                      </div>
                    </div>
                    <div className="mt-4">
                      <StatusBadge tone={availability.tone} label={tr(availability.labelKey)} />
                      <p className="mt-2 text-[12px] text-muted">
                        {tr(availability.explainKey)} Last update {relativePast(d.offering.updatedAt)}.
                      </p>
                    </div>
                  </Panel>
                  <div className="flex items-center gap-4 bg-amber p-4 text-ink-static">
                    <TestArt code={t.testCode} category={t.test.category} className="h-16 w-auto shrink-0" />
                    <div className="text-[13px] leading-snug">
                      <div className="font-semibold"><Tx>Before you go</Tx></div>
                      {t.test.preparation ?? "No special preparation. Carry your discharge slip."}
                    </div>
                  </div>
                </aside>
              </div>
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
