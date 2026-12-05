"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { SearchInput, ToggleChip, FilterSelect } from "@/components/shared/Controls";
import { LeafletMap } from "@/components/shared/LeafletMap";
import { findCity, type City } from "@/data/cities";
import { EmptyState, ErrorState, ListSkeleton, Skeleton } from "@/components/shared/States";
import { CentreCard } from "@/components/patient/CentreCard";
import { useQuery } from "@/hooks/useQuery";
import { patientApi } from "@/lib/api";
import { formatDate, plural } from "@/lib/format";
import type { ExternalFacility } from "@/types";
import { Tx } from "@/components/shared/Tx";

interface NearbyResponse {
  center: { lat: number; lng: number };
  areaLabel: string;
  listings: ExternalFacility[];
}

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
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number }>();
  const [external, setExternal] = useState<NearbyResponse>();
  const [areaSearch, setAreaSearch] = useState("");
  // Major-city search: centres the map and heading even when OpenStreetMap discovery fails.
  const [city, setCity] = useState<City>();
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState("");

  const tests = useQuery(() => patientApi.listMyTests(), []);
  const q = useQuery(
    () =>
      patientApi.searchCentres({
        testCode: testCode || undefined,
        query,
        availableTodayOnly: today,
        maxDistanceKm: near ? 15 : undefined,
        ownership: free ? "government" : "all",
        userLat: userCoords?.lat,
        userLng: userCoords?.lng,
      }),
    [testCode, query, today, near, free, userCoords?.lat, userCoords?.lng],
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

  const area = city?.name ?? external?.areaLabel ?? q.data?.patientArea ?? "you";
  // With a searched city, only Pahunch centres actually near it are shown (no Muzaffarpur cards for Mumbai).
  const results = useMemo(() => (q.data?.results ?? []).filter((c) => !city || c.distanceKm <= 50), [q.data, city]);
  const hiddenNear = useMemo(() => (q.data?.hidden ?? []).filter((c) => !city || c.distanceKm <= 50), [q.data, city]);
  const verifiedCount = results.filter((r) => r.verificationStatus !== "pending").length;
  const bookHref = (centreId: string) =>
    `/patient/centres/${centreId}/book${myTest ? `?for=${myTest.id}` : testCode ? `?test=${testCode}` : ""}`;

  const discover = async (payload: { lat: number; lng: number } | { area: string }) => {
    setNearbyLoading(true);
    setNearbyError("");
    try {
      const response = await fetch("/api/nearby-centres", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ ...payload, radiusKm: 15 }),
      });
      const body = (await response.json()) as NearbyResponse | { error?: string };
      if (!response.ok || !("listings" in body)) throw new Error("error" in body ? body.error : "Nearby search failed.");
      setExternal(body);
      if (!("area" in payload) || !findCity(payload.area)) setUserCoords(body.center);
    } catch (error) {
      setNearbyError(error instanceof Error ? error.message : "Live discovery is temporarily unavailable.");
    } finally {
      setNearbyLoading(false);
    }
  };

  const searchArea = () => {
    const text = areaSearch.trim();
    if (!text) return;
    const match = findCity(text);
    setExternal(undefined);
    setCity(match);
    if (match) setUserCoords({ lat: match.lat, lng: match.lng });
    void discover({ area: text });
  };

  const findNearby = () => {
    setNearbyError("");
    if (!navigator.geolocation) {
      setNearbyError("This browser does not provide location. Search by area below.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Centre on the real GPS position first, even if external discovery then fails.
        setCity(undefined);
        setExternal(undefined);
        setUserCoords({ lat: coords.latitude, lng: coords.longitude });
        void discover({ lat: coords.latitude, lng: coords.longitude });
      },
      (error) => setNearbyError(error.code === error.PERMISSION_DENIED ? "Location permission was denied. Search by area instead." : "Could not read your location. Search by area instead."),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  };

  const mapPins = useMemo(() => [
    ...results.filter((c) => typeof c.lat === "number" && typeof c.lng === "number").map((c) => ({ id: c.id, label: c.name, lat: c.lat!, lng: c.lng!, kind: "verified" as const, selected: selected === c.id })),
    ...hiddenNear.filter((c) => typeof c.lat === "number" && typeof c.lng === "number").map((c) => ({ id: c.id, label: c.name, lat: c.lat!, lng: c.lng!, kind: "verified" as const, selected: selected === c.id })),
    ...(external?.listings ?? []).map((c) => ({ id: c.id, label: c.name, lat: c.lat, lng: c.lng, kind: "external" as const, selected: selected === c.id })),
    ...(city ? [{ id: `demo-${city.name}`, label: `[DEMO] Sample Diagnostic Centre — ${city.name} (illustrative city-centre point, not a real address)`, lat: city.lat, lng: city.lng, kind: "demo" as const, selected: selected === `demo-${city.name}` }] : []),
    ...(userCoords && !city ? [{ id: "user-location", label: "Your selected location", ...userCoords, kind: "you" as const }] : []),
  ], [results, hiddenNear, external, selected, userCoords, city]);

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
              <Tx>Available today</Tx>
            </ToggleChip>
            <ToggleChip active={near} onClick={() => setNear(!near)}>
              <Tx>Within 15 km</Tx>
            </ToggleChip>
            <ToggleChip active={free} onClick={() => setFree(!free)}>
              <Tx>Free (govt.)</Tx>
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
        <div className="mt-4 border-t border-line pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={findNearby} disabled={nearbyLoading} className="h-10 border border-ink px-4 text-sm font-semibold disabled:opacity-60">
              {nearbyLoading ? "Searching…" : "Find external places near me"}
            </button>
            <form className="flex min-w-[min(100%,360px)] flex-1 gap-2" onSubmit={(event) => { event.preventDefault(); searchArea(); }}>
              <input value={areaSearch} onChange={(event) => setAreaSearch(event.target.value)} placeholder="Search an area or town" aria-label="Search an area or town" className="h-10 min-w-0 flex-1 border border-line-strong bg-paper px-3 text-sm text-ink placeholder:text-muted" />
              <button type="submit" disabled={nearbyLoading || areaSearch.trim().length < 2} className="h-10 border border-ink px-4 text-sm font-semibold disabled:opacity-50"><Tx>Search area</Tx></button>
            </form>
          </div>
          <p className="mt-2 text-xs text-muted">Your location is requested only after you choose nearby search. Area and location search sends only the location needed for this lookup.</p>
          {nearbyError && <p role="alert" className="mt-2 text-sm text-danger">{nearbyError}</p>}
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
              {city && results.length === 0 && (
                <p className="border border-line bg-panel p-4 text-sm font-semibold" data-testid="no-verified-in-city">
                  No Pahunch-verified centres listed in this city yet.
                </p>
              )}
              {city && (
                <article className="border-2 border-dashed border-purple bg-paper p-4" data-testid="demo-listing" aria-label="Demo data, not a real centre">
                  <div className="inline-block bg-purple px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-paper">DEMO DATA — NOT A REAL OR VERIFIED CENTRE</div>
                  <h3 className="heading mt-2 text-[20px]">[DEMO] Sample Diagnostic Centre — {city.name}</h3>
                  <p className="mt-1 text-[13px] text-ink-2">
                    Shown only to demonstrate map coverage in {city.name}. The map marker is an illustrative city-centre point, not a facility address.
                    There is no phone number, address, trust score, availability, price or booking for this listing.
                  </p>
                  <p className="mt-2 text-[12px] text-muted">Booking is not available for demo listings.</p>
                </article>
              )}
              {!city && results.length === 0 && (
                <EmptyState
                  title="No centre matches all your filters"
                  body={near ? "Try turning off “Within 15 km”, or search another area." : "Try another test or turn off a filter."}
                />
              )}
              {results.map((c) => (
                <CentreCard key={c.id} c={c} testCode={testCode || undefined} selected={selected === c.id} onSelect={() => setSelected(c.id)} bookHref={bookHref(c.id)} />
              ))}
              {hiddenNear.length > 0 && (
                <div className="pt-4">
                  <div className="mb-3 text-[13px] text-muted">
                    Not shown as available today ({hiddenNear.length}). We show why, so you don&apos;t travel for nothing.
                  </div>
                  <div className="space-y-3">
                    {hiddenNear.map((c) => (
                      <CentreCard key={c.id} c={c} testCode={testCode || undefined} hiddenReason={c.reason} selected={selected === c.id} onSelect={() => setSelected(c.id)} />
                    ))}
                  </div>
                </div>
              )}
              {external && (
                <section className="mt-8 border-t border-line pt-6" aria-labelledby="external-listings-title">
                  <h2 id="external-listings-title" className="heading text-2xl"><Tx>Nearby places from OpenStreetMap</Tx></h2>
                  <p className="mt-1 text-sm text-muted">Not yet verified by Pahunch. Details come from OpenStreetMap and may be incomplete. Pahunch booking and availability do not apply.</p>
                  {external.listings.length === 0 ? <p className="mt-4 bg-panel p-4 text-sm text-muted">No named healthcare facilities were found in this area.</p> : (
                    <div className="mt-4 space-y-3">
                      {external.listings.map((place) => (
                        <article key={place.id} id={`centre-${place.id}`} onClick={() => setSelected(place.id)} className={`border bg-panel p-4 ${selected === place.id ? "border-ink" : "border-line"}`}>
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="heading text-xl">{place.name}</h3>
                              <p className="mt-1 text-sm text-ink-2">{place.category} · {place.distanceKm} km away</p>
                              {place.address && <p className="mt-1 text-sm text-muted">{place.address}</p>}
                              <p className="mt-2 inline-block border border-amber-700 px-2 py-1 text-xs font-semibold text-amber-800"><Tx>Not yet verified by Pahunch</Tx></p>
                            </div>
                            <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${place.lat},${place.lng}`)}`} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()} className="text-sm font-semibold underline underline-offset-4"><Tx>Directions</Tx></a>
                          </div>
                          <a href={place.osmUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs text-muted underline underline-offset-4" onClick={(event) => event.stopPropagation()}><Tx>OpenStreetMap listing</Tx></a>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </div>

        <aside className="space-y-4 xl:border-l xl:border-line xl:pl-8 xl:pt-8">
          {q.data && (
            <LeafletMap
              center={userCoords ?? q.data.patientCoords}
              pins={mapPins}
              onSelect={(id) => {
                setSelected(id);
                document.getElementById(`centre-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
            />
          )}
          {external && <div className="flex gap-4 text-xs text-muted"><span><i className="mr-1 inline-block size-2.5 rounded-full bg-teal-700" /><Tx>Pahunch records</Tx></span><span><i className="mr-1 inline-block size-2.5 rounded-full bg-amber-700" /><Tx>Not yet verified</Tx></span></div>}
          <div className="bg-amber p-5 text-ink-static">
            <h2 className="heading text-[22px] leading-[1.05]"><Tx>What the trust score means</Tx></h2>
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
