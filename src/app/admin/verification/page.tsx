"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Paperclip, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { ChoiceGroup, FormSection, SelectField, TextArea, TextInput } from "@/components/shared/Form";
import { DemoNote } from "@/components/shared/Misc";
import { ListSkeleton, QueryView } from "@/components/shared/States";
import { PageHeader, SectionHeading } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { adminApi } from "@/lib/api";
import type { EquipmentState, VerificationRecord } from "@/types";
import { addDays, cn, formatDate, today } from "@/lib/format";

type TestCheck = "available" | "not-available" | "not-checked";

const outcomeMeta = {
  verified: { label: "Verified", tone: "teal" as const },
  "verified-with-issues": { label: "Verified with issues", tone: "amber" as const },
  failed: { label: "Failed", tone: "danger" as const },
};

export default function VerificationPage() {
  const sp = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const [centreId, setCentreId] = useState(sp.get("centre") ?? "");
  const q = useQuery(() => adminApi.getVerificationFormData(centreId || undefined), [centreId]);
  const save = useMutation(adminApi.recordVerification);

  const [visitDate, setVisitDate] = useState(today());
  const [officer, setOfficer] = useState("u-tiwari");
  const [checks, setChecks] = useState<Record<string, { state: TestCheck; note: string }>>({});
  const [equipment, setEquipment] = useState<{ name: string; state: EquipmentState }[]>([{ name: "", state: "working" }]);
  const [reagents, setReagents] = useState<VerificationRecord["reagents"] | "">("");
  const [staffState, setStaffState] = useState<VerificationRecord["staff"] | "">("");
  const [observations, setObservations] = useState("");
  const [files, setFiles] = useState<{ name: string; sizeKb: number }[]>([]);
  const [outcome, setOutcome] = useState<VerificationRecord["outcome"] | "">("");
  const [nextVisit, setNextVisit] = useState(addDays(today(), 90));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [historyFilter, setHistoryFilter] = useState("all");

  const selected = q.data?.selected;

  // Reset per-centre fields when the centre changes.
  useEffect(() => {
    if (!selected) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChecks(Object.fromEntries(selected.offerings.map((o) => [o.testCode, { state: "not-checked" as TestCheck, note: "" }])));
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (outcome) setNextVisit(addDays(visitDate, outcome === "verified" ? 90 : outcome === "verified-with-issues" ? 30 : 14));
  }, [outcome, visitDate]);

  const testName = useMemo(() => Object.fromEntries((q.data?.testTypes ?? []).map((t) => [t.code, t.name])), [q.data?.testTypes]);
  const history = (q.data?.history ?? []).filter((r) => historyFilter === "all" || r.centreId === historyFilter);

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!centreId) e.centre = "Choose the centre you visited.";
    const checked = Object.entries(checks).filter(([, v]) => v.state !== "not-checked");
    if (checked.length === 0) e.tests = "Mark at least one test you checked in person.";
    if (!reagents) e.reagents = "Choose reagent status.";
    if (!staffState) e.staff = "Choose staff status.";
    if (!outcome) e.outcome = "Choose the outcome.";
    if (observations.trim().length < 10) e.observations = "Write what you saw (at least 10 characters).";
    setErrors(e);
    if (Object.keys(e).length) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const res = await save.run({
      centreId,
      visitId: q.data?.scheduledVisit?.id,
      visitDate,
      officerId: officer,
      testsChecked: checked.map(([code, v]) => ({ testCode: code, available: v.state === "available", note: v.note || undefined })),
      equipment: equipment.filter((x) => x.name.trim()),
      reagents: reagents as VerificationRecord["reagents"],
      staff: staffState as VerificationRecord["staff"],
      observations: observations.trim(),
      attachments: files,
      outcome: outcome as VerificationRecord["outcome"],
      nextVisit,
    });
    if (res) {
      toast.show({ title: "Visit recorded", body: `${selected?.name}: availability updated from your checks. Next visit ${formatDate(nextVisit)}.`, demo: true });
      router.push(`/admin/centres/${centreId}`);
    }
  };

  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader
        title="Record a site visit"
        description="What you saw in person. Tests you mark here override the centre's own listing for patients."
      />
      <QueryView query={q} loading={<ListSkeleton rows={5} />}>
        {(d) => (
          <div className="space-y-16">
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              {Object.keys(errors).length > 0 && (
                <div role="alert" className="mb-6 border border-danger/40 bg-danger-soft/50 p-4 text-sm">
                  <b className="text-danger">A few things are missing.</b> {Object.values(errors).join(" ")}
                </div>
              )}
              <FormSection step="Step 1 of 5" title="The visit" description={d.scheduledVisit ? `Linked to the visit scheduled for ${formatDate(d.scheduledVisit.date)}.` : "No visit was scheduled. This will be logged as unscheduled."}>
                <div className="grid gap-4 sm:grid-cols-3">
                  <SelectField
                    className="sm:col-span-3"
                    label="Centre visited"
                    required
                    value={centreId}
                    onChange={(e) => setCentreId(e.target.value)}
                    placeholder="Choose a centre"
                    error={errors.centre}
                    options={d.centres.map((c) => ({ value: c.id, label: `${c.name} · ${c.code} · ${c.block}` }))}
                  />
                  <TextInput label="Date of visit" type="date" max={today()} value={visitDate} onChange={(e) => setVisitDate(e.target.value)} required />
                  <SelectField label="Visited by" value={officer} onChange={(e) => setOfficer(e.target.value)} options={d.staff.map((s) => ({ value: s.id, label: s.name }))} />
                </div>
              </FormSection>

              <FormSection step="Step 2 of 5" title="Tests checked in person" description="Only mark what you saw running, or saw not running. Leave the rest as “not checked”.">
                {!selected ? (
                  <p className="text-sm text-muted">Choose a centre to see its listed tests.</p>
                ) : (
                  <>
                    <ul className="divide-y divide-line border-y border-line">
                      {selected.offerings.map((o) => {
                        const v = checks[o.testCode] ?? { state: "not-checked", note: "" };
                        return (
                          <li key={o.testCode} className="grid gap-3 py-3.5 md:grid-cols-[1fr_auto]">
                            <div>
                              <div className="font-semibold">{testName[o.testCode]}</div>
                              <div className="text-[12px] text-muted">Listed as {o.availability.replace("-", " ")}</div>
                              {v.state === "not-available" && (
                                <input
                                  value={v.note}
                                  onChange={(e) => setChecks({ ...checks, [o.testCode]: { ...v, note: e.target.value } })}
                                  placeholder="Why? e.g. machine down since 28 Nov"
                                  className="mt-2 h-10 w-full border border-line-strong bg-paper px-3 text-sm focus:border-ink focus:outline-none"
                                />
                              )}
                            </div>
                            <div className="flex gap-1" role="radiogroup" aria-label={testName[o.testCode]}>
                              {(
                                [
                                  ["available", "Running"],
                                  ["not-available", "Not running"],
                                  ["not-checked", "Not checked"],
                                ] as [TestCheck, string][]
                              ).map(([val, label]) => (
                                <button
                                  key={val}
                                  type="button"
                                  role="radio"
                                  aria-checked={v.state === val}
                                  onClick={() => setChecks({ ...checks, [o.testCode]: { ...v, state: val } })}
                                  className={cn(
                                    "h-10 border px-3 text-[13px] font-semibold",
                                    v.state === val
                                      ? val === "available"
                                        ? "border-teal bg-teal text-ink-static"
                                        : val === "not-available"
                                          ? "border-danger-fill bg-danger-fill text-white"
                                          : "border-ink bg-ink text-on-ink"
                                      : "border-line-strong bg-paper hover:border-ink",
                                  )}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                    {errors.tests && <p className="mt-2 text-[12px] font-medium text-danger">{errors.tests}</p>}
                  </>
                )}
              </FormSection>

              <FormSection step="Step 3 of 5" title="Equipment, reagents and staff">
                <div className="space-y-6">
                  <div>
                    <div className="mb-2 text-[13px] font-semibold">Equipment</div>
                    <div className="space-y-2">
                      {equipment.map((eq, i) => (
                        <div key={i} className="flex flex-wrap gap-2">
                          <input
                            value={eq.name}
                            onChange={(e) => setEquipment(equipment.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                            placeholder="e.g. X-ray unit"
                            aria-label="Equipment name"
                            className="h-11 min-w-0 flex-1 border border-line-strong bg-paper px-3 text-sm focus:border-ink focus:outline-none"
                          />
                          <select
                            value={eq.state}
                            onChange={(e) => setEquipment(equipment.map((x, j) => (j === i ? { ...x, state: e.target.value as EquipmentState } : x)))}
                            aria-label="Equipment state"
                            className="h-11 border border-line-strong bg-paper px-3 text-sm"
                          >
                            <option value="working">Working</option>
                            <option value="intermittent">Works sometimes</option>
                            <option value="not-working">Not working</option>
                          </select>
                          <button type="button" aria-label="Remove" onClick={() => setEquipment(equipment.filter((_, j) => j !== i))} className="inline-flex size-11 items-center justify-center text-muted hover:text-danger">
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <Button variant="ghost" size="sm" className="mt-2 -ml-3" icon={<Plus className="size-4" />} onClick={() => setEquipment([...equipment, { name: "", state: "working" }])}>
                      Add equipment
                    </Button>
                  </div>
                  <ChoiceGroup
                    legend="Reagents for listed tests"
                    columns={3}
                    value={reagents}
                    onChange={setReagents}
                    options={[
                      { value: "adequate", label: "Enough", description: "Stock for 2+ weeks" },
                      { value: "low", label: "Running low", description: "Less than a week" },
                      { value: "out", label: "Out of stock", description: "For at least one test" },
                    ]}
                  />
                  <ChoiceGroup
                    legend="Staff present"
                    columns={3}
                    value={staffState}
                    onChange={setStaffState}
                    options={[
                      { value: "full", label: "All present" },
                      { value: "partial", label: "Some missing" },
                      { value: "absent", label: "Technician absent" },
                    ]}
                  />
                </div>
              </FormSection>

              <FormSection step="Step 4 of 5" title="Observations and evidence">
                <div className="space-y-5">
                  <TextArea label="What you saw" required value={observations} onChange={(e) => setObservations(e.target.value)} error={errors.observations} rows={4} hint="Facts only. Rate card, registers checked, what staff said." />
                  <div>
                    <label className="flex cursor-pointer items-center gap-3 border-2 border-dashed border-line-strong bg-paper px-5 py-5 hover:border-ink">
                      <Upload className="size-5 text-muted" aria-hidden />
                      <span className="text-sm">
                        <span className="font-semibold">Attach photos or documents</span>
                        <span className="block text-[12px] text-muted">Rate card, equipment, registers</span>
                      </span>
                      <input
                        type="file"
                        multiple
                        className="sr-only"
                        onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? []).map((f) => ({ name: f.name, sizeKb: Math.round(f.size / 1024) }))])}
                      />
                    </label>
                    {files.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {files.map((f, i) => (
                          <li key={i} className="flex items-center gap-2 text-[13px]">
                            <Paperclip className="size-3.5 text-muted" /> {f.name} <span className="text-muted">{f.sizeKb} KB</span>
                            <button type="button" className="ml-auto text-muted hover:text-danger" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}>
                              <Trash2 className="size-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <DemoNote className="mt-2">Only file names are kept. Nothing is uploaded.</DemoNote>
                  </div>
                </div>
              </FormSection>

              <FormSection step="Step 5 of 5" title="Outcome">
                <div className="space-y-5">
                  <ChoiceGroup
                    legend="Verification outcome"
                    columns={3}
                    value={outcome}
                    onChange={setOutcome}
                    options={[
                      { value: "verified", label: "Verified", description: "Listing matches what we saw" },
                      { value: "verified-with-issues", label: "Verified with issues", description: "Mostly right; fixes needed" },
                      { value: "failed", label: "Failed", description: "Listing is wrong. Centre gets flagged" },
                    ]}
                  />
                  {errors.outcome && <p className="text-[12px] font-medium text-danger">{errors.outcome}</p>}
                  <TextInput className="max-w-xs" label="Next verification date" type="date" min={today()} value={nextVisit} onChange={(e) => setNextVisit(e.target.value)} hint="Suggested from the outcome: 90, 30 or 14 days." />
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <Button type="submit" size="lg" loading={save.pending}>
                      Save visit record
                    </Button>
                    <DemoNote>Saved to the database. Patients see the updated availability.</DemoNote>
                  </div>
                </div>
              </FormSection>
            </form>

            <section>
              <SectionHeading
                title="Verification history"
                action={
                  <select value={historyFilter} onChange={(e) => setHistoryFilter(e.target.value)} aria-label="Filter by centre" className="h-10 border border-ink bg-paper px-3 text-sm">
                    <option value="all">All centres</option>
                    {d.centres.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                }
              />
              <DataTable
                rows={history}
                rowKey={(r) => r.id}
                minWidth={760}
                columns={[
                  { key: "d", header: "Date", render: (r) => formatDate(r.visitDate, "day-month-year") },
                  { key: "c", header: "Centre", render: (r) => <Link className="font-semibold hover:underline" href={`/admin/centres/${r.centreId}`}>{r.centre.name}</Link> },
                  { key: "o", header: "By", render: (r) => r.officer?.name },
                  { key: "t", header: "Tests checked", render: (r) => <CellStack primary={`${r.testsChecked.length} tests`} secondary={`${r.testsChecked.filter((t) => !t.available).length} not running`} /> },
                  { key: "x", header: "Outcome", render: (r) => <StatusBadge tone={outcomeMeta[r.outcome].tone} label={outcomeMeta[r.outcome].label} /> },
                  { key: "n", header: "Next due", render: (r) => formatDate(r.nextVisit) },
                ]}
              />
            </section>
          </div>
        )}
      </QueryView>
    </div>
  );
}
