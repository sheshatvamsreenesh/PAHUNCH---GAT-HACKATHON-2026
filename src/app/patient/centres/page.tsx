"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { SearchInput, ToggleChip, FilterSelect } from "@/components/shared/Controls";
import { MapView } from "@/components/shared/MapView";
import { EmptyState, ErrorState, ListSkeleton, Skeleton } from "@/components/shared/States";
import { CentreCard } from "@/components/patient/CentreCard";
import { useQuery } from "@/hooks/useQuery";
import { patientApi } from "@/lib/api";
import { formatDate, plural } from "@/lib/format";
import { scoreTone } from "@/lib/status";

export default function FindCentrePage() {
  const params = useSearchParams();
  const router = useRouter();
  const testCode = params.get("test") ?? "";
  const forTest = params.get("for") ?? undefined;
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [today, setToday] = useState(true);
  const [near, setNear] = useState(true);
  const [free, setFree] = useState(false);
  const [selected, setSelected] = useState<string>();

  const tests = useQuery(() => patientApi.listMyTests(), []);
  const q = useQuery(
    () =>
      patientApi.searchCentres({
        testCode: testCode || undefined,
        query,
        availableTodayOnly: today,
        maxDistanceKm: near ? 15 : undefined,
        ownership: free ? "government" : "all",
      }),
    [testCode, query, today, near, free],
  );

  const myTest = tests.data?.tests.find((t) => (forTest ? t.id === forTest : t.testCode === testCode && t.status !== "report-uploaded"));
  const testType = useMemo(() => {
    const all = tests.data?.tests.map((t) => t.test) ?? [];
    return all.find((t) => t.code === testCode);
  }, [tests.data, testCode]);

  const setTest = (code: string) => {
    const sp = new URLSearchParams(params.toString());
    if (code) sp.set("test", code);
    else sp.delete("test");
    sp.delete("for");
    router.replace(`/patient/centres?${sp.toString()}`);
  };

  const area = q.data?.patientArea ?? "you";
  const results = q.data?.results ?? [];
  const verifiedCount = results.filter((r) => r.verificationStatus !== "pending").length;
  const bookHref = (centreId: string) =>
    `/patient/centres/${centreId}/book${myTest ? `?for=${myTest.id}` : testCode ? `?test=${testCode}` : ""}`;

  return (
    <div>
      <section className="animate-hero-in bg-panel p-6 sm:p-8 lg:p-[34px]">
        <div className="text-[15px] text-ink-2">
          {myTest ? (
            <>
              Prescribed by {tests.data?.doctor.name} · due {formatDate(myTest.dueDate)}
            </>
          ) : (
            "Search by test, centre name or area"
          )}
        </div>
        <div className="mt-3 grid gap-6 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
          <div>
            <h1 className="display text-balance text-[40px] sm:text-[54px]">
              {testType ? `${testType.name} near ${area}` : `Centres near ${area}`}
            </h1>
            <div className="mt-4 text-[15px] text-ink-2 sm:text-base">
              {q.loading ? (
                <Skeleton className="h-5 w-72" />
              ) : (
                <>
                  {plural(verifiedCount, "verified centre")}
                  {near ? " within 15 km" : ""}. Ask them to confirm before you travel.
                </>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filters">
            <ToggleChip active={today} onClick={() => setToday(!today)}>
              Available today
            </ToggleChip>
            <ToggleChip active={near} onClick={() => setNear(!near)}>
              Within 15 km
            </ToggleChip>
            <ToggleChip active={free} onClick={() => setFree(!free)}>
              Free (govt.)
            </ToggleChip>
          </div>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <SearchInput value={query} onChange={setQuery} placeholder="Centre name, area or block" />
          <FilterSelect
            label="Test"
            value={testCode}
            onChange={setTest}
            options={[
              { value: "", label: "Any test" },
              ...(tests.data?.tests ?? [])
                .filter((t, i, arr) => arr.findIndex((x) => x.testCode === t.testCode) === i)
                .map((t) => ({ value: t.testCode, label: t.test.name })),
            ]}
          />
        </div>
      </section>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-0">
        <div className="min-w-0 pt-8 xl:pr-8">
          {q.loading ? (
            <ListSkeleton rows={3} />
          ) : q.error && !q.data ? (
            <ErrorState error={q.error} onRetry={q.refetch} />
          ) : (
            <div className="space-y-3">
              {results.length === 0 && (
                <EmptyState
                  title="No centre matches all your filters"
                  body={near ? "Try turning off “Within 15 km”, or search another area." : "Try another test or turn off a filter."}
                />
              )}
              {results.map((c) => (
                <CentreCard key={c.id} c={c} testCode={testCode || undefined} selected={selected === c.id} onSelect={() => setSelected(c.id)} bookHref={bookHref(c.id)} />
              ))}
              {q.data && q.data.hidden.length > 0 && (
                <div className="pt-4">
                  <div className="mb-3 text-[13px] text-muted">
                    Not shown as available today ({q.data.hidden.length}). We show why, so you don&apos;t travel for nothing.
                  </div>
                  <div className="space-y-3">
                    {q.data.hidden.map((c) => (
                      <CentreCard key={c.id} c={c} testCode={testCode || undefined} hiddenReason={c.reason} selected={selected === c.id} onSelect={() => setSelected(c.id)} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <aside className="space-y-4 xl:border-l xl:border-line xl:pl-8 xl:pt-8">
          {q.data && (
            <MapView
              you={q.data.patientPos}
              youLabel={`You · ${area}`}
              radius={near ? 15 / 0.35 : undefined}
              selectedId={selected}
              onSelect={(id) => {
                setSelected(id);
                document.getElementById(`centre-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
              pins={[...results, ...q.data.hidden].map((c) => ({
                id: c.id,
                label: c.name,
                x: c.mapPos.x,
                y: c.mapPos.y,
                tone: q.data!.hidden.some((h) => h.id === c.id) ? "muted" : scoreTone(c.trustScore) === "teal" ? "teal" : scoreTone(c.trustScore) === "amber" ? "amber" : "muted",
              }))}
            />
          )}
          <div className="bg-amber p-5 text-ink-static">
            <h2 className="heading text-[22px] leading-[1.05]">What the trust score means</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[13px] leading-snug">
              <li>Was the listing right when patients arrived?</li>
              <li>When did our team last visit?</li>
              <li>Patient ratings and how fast complaints were fixed</li>
            </ul>
            <Link href="/patient/help#verification" className="mt-4 inline-block text-[13px] font-semibold underline underline-offset-4">
              How we verify centres ↗
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
