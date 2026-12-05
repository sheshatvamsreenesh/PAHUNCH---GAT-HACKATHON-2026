"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Pencil, Plus, Smartphone, Trash2, X } from "lucide-react";
import { Button, ButtonLink, IconButton } from "@/components/shared/Button";
import { Checkbox, FormSection, SelectField, TextArea, TextInput } from "@/components/shared/Form";
import { DemoNote } from "@/components/shared/Misc";
import { QueryView } from "@/components/shared/States";
import { KeyValue, PageHeader, Panel } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { hospitalApi } from "@/lib/api";
import { DEMO_SESSION } from "@/lib/session";
import type { AppointmentMode, DischargePlanInput, Medication } from "@/types";
import { addDays, cn, formatDate, formatTime, plural, today } from "@/lib/format";

type MedDraft = Omit<Medication, "id">;
type TestDraft = DischargePlanInput["tests"][number];
type FollowDraft = DischargePlanInput["followUps"][number];

const COMMON_TESTS = ["CBC", "FBS", "HBA1C", "LFT", "KFT", "CXR", "ECG", "URINE"];
const COMMON_SIGNS = [
  "Fever above 101°F for more than 2 days",
  "Breathlessness, even at rest",
  "Chest pain or tightness",
  "Coughing up blood",
  "Swelling in the feet or face",
  "Very high or very low sugar readings",
  "Confusion, fainting or severe weakness",
  "Vomiting that does not stop",
];

const newMed = (): MedDraft => ({ name: "", dose: "1 tablet", frequency: "Once a day", timing: ["morning"], withFood: "after", durationDays: 7 });

export default function NewDischargePlan() {
  const sp = useSearchParams();
  const q = useQuery(() => hospitalApi.getDischargeFormData(), []);
  const publish = useMutation(hospitalApi.publishDischargePlan);
  const toast = useToast();

  const [patientId, setPatientId] = useState(sp.get("patient") ?? "");
  const [doctorId, setDoctorId] = useState(DEMO_SESSION.hospitalUserId === "u-sinha" ? "d-sinha" : "");
  const [dischargeDate, setDischargeDate] = useState(today());
  const [diagnosis, setDiagnosis] = useState("");
  const [summary, setSummary] = useState("");
  const [tests, setTests] = useState<TestDraft[]>([]);
  const [meds, setMeds] = useState<MedDraft[]>([]);
  const [follows, setFollows] = useState<FollowDraft[]>([]);
  const [signs, setSigns] = useState<string[]>([]);
  const [customSign, setCustomSign] = useState("");
  const [remindCaregiver, setRemindCaregiver] = useState(true);
  const [mode, setMode] = useState<"edit" | "review" | "done">("edit");
  const [tried, setTried] = useState(false);

  const patient = q.data?.patients.find((p) => p.id === patientId);
  const testName = (code: string) => q.data?.testTypes.find((t) => t.code === code)?.name ?? code;

  // Prefill diagnosis and doctor from the patient record.
  useEffect(() => {
    if (!patient) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setDiagnosis((d) => d || patient.diagnosis);
    setDoctorId(patient.assignedDoctorId);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [patient]);

  const errors = useMemo(() => {
    const e: string[] = [];
    if (!patientId) e.push("Choose a patient.");
    if (!doctorId) e.push("Choose the treating doctor.");
    if (diagnosis.trim().length < 3) e.push("Enter the diagnosis.");
    if (tests.length === 0) e.push("Add at least one test.");
    if (tests.some((t) => !t.dueDate || t.dueDate < dischargeDate)) e.push("Each test needs a due date on or after discharge.");
    if (meds.some((m) => !m.name.trim() || m.timing.length === 0)) e.push("Each medicine needs a name and a time of day.");
    if (follows.some((f) => !f.date || !f.time || !f.purpose.trim())) e.push("Each follow-up needs a date, time and purpose.");
    return e;
  }, [patientId, doctorId, diagnosis, tests, dischargeDate, meds, follows]);

  const input: DischargePlanInput = {
    patientId,
    doctorId,
    dischargeDate,
    diagnosis: diagnosis.trim(),
    summary: summary.trim(),
    tests,
    medications: meds,
    followUps: follows,
    warningSigns: signs,
    remindCaregiver,
  };

  const toggleTest = (code: string) =>
    setTests((ts) => (ts.some((t) => t.testCode === code) ? ts.filter((t) => t.testCode !== code) : [...ts, { testCode: code, dueDate: addDays(dischargeDate, 7) }]));

  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader
        back={{ href: "/hospital/patients", label: "Patients" }}
        title={mode === "done" ? "Plan published" : "New discharge plan"}
        description={mode === "done" ? undefined : "Each test you add becomes a task in the patient's phone, with a due date and nearby centres."}
      />
      <QueryView query={q}>
        {(d) => {
          if (mode === "done" && patient) {
            return (
              <div className="max-w-3xl">
                <Panel className="flex gap-4 p-6">
                  <CheckCircle2 className="size-7 shrink-0 text-teal-deep" aria-hidden />
                  <div>
                    <h2 className="heading text-[26px]">{patient.name} has {plural(tests.length, "new test")}.</h2>
                    <p className="mt-2 text-[15px] text-ink-2">
                      In the demo, the tests now appear in the patient portal and in your tracking list. {remindCaregiver && patient.caregiver ? `${patient.caregiver.name} gets copies of reminders.` : ""}
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <ButtonLink href={`/hospital/patients/${patient.id}`} arrow>
                        Open patient
                      </ButtonLink>
                      {patient.id === DEMO_SESSION.patientId && (
                        <ButtonLink href="/patient/tests" variant="secondary" icon={<Smartphone className="size-4" />}>
                          See it as the patient
                        </ButtonLink>
                      )}
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setPatientId("");
                          setTests([]);
                          setMeds([]);
                          setFollows([]);
                          setSigns([]);
                          setDiagnosis("");
                          setSummary("");
                          setTried(false);
                          setMode("edit");
                        }}
                      >
                        Create another
                      </Button>
                    </div>
                    <DemoNote className="mt-5">No SMS was sent. The plan lives in this tab until you reload.</DemoNote>
                  </div>
                </Panel>
              </div>
            );
          }

          if (mode === "review" && patient) {
            return (
              <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_360px]">
                <div className="space-y-10">
                  <section>
                    <h2 className="heading mb-4 text-[24px]">Review before publishing</h2>
                    <KeyValue
                      items={[
                        { label: "Patient", value: `${patient.name}, ${patient.age} · ${patient.village}` },
                        { label: "Doctor", value: d.doctors.find((x) => x.id === doctorId)?.name },
                        { label: "Discharged", value: formatDate(dischargeDate, "long") },
                        { label: "Diagnosis", value: diagnosis },
                      ]}
                    />
                    {summary && <p className="mt-4 text-[14px] text-ink-2">{summary}</p>}
                  </section>
                  <ReviewList title={plural(tests.length, "test")} items={tests.map((t) => `${testName(t.testCode)} · due ${formatDate(t.dueDate, "medium")}${t.instructions ? ` · ${t.instructions}` : ""}`)} />
                  <ReviewList title={plural(meds.length, "medicine")} items={meds.map((m) => `${m.name} · ${m.dose}, ${m.frequency} · ${m.durationDays} days`)} />
                  <ReviewList title={plural(follows.length, "follow-up")} items={follows.map((f) => `${formatDate(f.date, "medium")} ${formatTime(f.time)} · ${f.mode.replace("-", " ")} · ${f.purpose}`)} />
                  <ReviewList title={plural(signs.length, "warning sign")} items={signs} />
                  <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
                    <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setMode("edit")}>
                      Edit
                    </Button>
                    <Button
                      size="lg"
                      loading={publish.pending}
                      onClick={async () => {
                        const plan = await publish.run(input);
                        if (plan) {
                          toast.show({ title: "Discharge plan published", body: `${plural(tests.length, "task")} added for ${patient.name}.`, demo: true });
                          setMode("done");
                        }
                      }}
                    >
                      Publish plan
                    </Button>
                    <DemoNote>Publishing changes data in this tab only.</DemoNote>
                  </div>
                </div>
                <PhonePreview name={patient.name.split(" ")[0]} tests={tests.map((t) => ({ name: testName(t.testCode), due: t.dueDate }))} signs={signs} />
              </div>
            );
          }

          return (
            <form
              className="max-w-5xl"
              onSubmit={(e) => {
                e.preventDefault();
                setTried(true);
                if (errors.length === 0) {
                  setMode("review");
                  window.scrollTo({ top: 0 });
                }
              }}
            >
              {tried && errors.length > 0 && (
                <div role="alert" className="mb-8 border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger">
                  <b>Before review:</b> {errors.join(" ")}
                </div>
              )}

              <FormSection step="1 of 6" title="Patient" description="Only patients registered at this hospital.">
                <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                  <SelectField
                    label="Patient"
                    required
                    value={patientId}
                    placeholder="Choose a patient"
                    onChange={(e) => setPatientId(e.target.value)}
                    options={d.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.age} · ${p.village}${p.hasPlan ? " · has a plan" : ""}` }))}
                  />
                  <ButtonLink href="/hospital/patients?add=1" variant="ghost" icon={<Plus className="size-4" />}>
                    New patient
                  </ButtonLink>
                </div>
                {patient?.hasPlan && <p className="mt-3 text-[13px] text-amber-deep">This patient already has a published plan. New tests are added alongside it.</p>}
              </FormSection>

              <FormSection step="2 of 6" title="Discharge details">
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField label="Treating doctor" required value={doctorId} placeholder="Choose" onChange={(e) => setDoctorId(e.target.value)} options={d.doctors.map((x) => ({ value: x.id, label: `${x.name} · ${x.specialty}` }))} />
                  <TextInput label="Discharge date" type="date" required value={dischargeDate} max={addDays(today(), 7)} onChange={(e) => setDischargeDate(e.target.value)} />
                </div>
                <TextInput className="mt-4" label="Diagnosis" required value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="e.g. Community-acquired pneumonia; type 2 diabetes" />
                <TextArea className="mt-4" label="Summary for the patient" hint="Plain words. Shown in the patient's app." rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} />
              </FormSection>

              <FormSection step="3 of 6" title="Tests" description="Due more than 14 days out shows as “not yet due”; sooner shows as “book now”.">
                <div className="mb-4 flex flex-wrap gap-2">
                  {COMMON_TESTS.map((code) => {
                    const on = tests.some((t) => t.testCode === code);
                    return (
                      <button
                        key={code}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleTest(code)}
                        className={cn("inline-flex h-9 items-center gap-1.5 border px-3 text-[13px] font-semibold", on ? "border-ink bg-ink text-white" : "border-line-strong bg-paper hover:border-ink")}
                      >
                        {on ? <X className="size-3.5" /> : <Plus className="size-3.5" />} {testName(code)}
                      </button>
                    );
                  })}
                </div>
                {tests.length === 0 ? (
                  <p className="border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">Pick tests above, or add any test below.</p>
                ) : (
                  <ul className="divide-y divide-line border-y border-line">
                    {tests.map((t, i) => (
                      <li key={i} className="grid gap-3 py-3 sm:grid-cols-[1.2fr_170px_1.4fr_auto] sm:items-end">
                        <SelectField label="Test" value={t.testCode} onChange={(e) => setTests(tests.map((x, j) => (j === i ? { ...x, testCode: e.target.value } : x)))} options={d.testTypes.map((tt) => ({ value: tt.code, label: tt.name }))} />
                        <TextInput label="Due by" type="date" min={dischargeDate} value={t.dueDate} onChange={(e) => setTests(tests.map((x, j) => (j === i ? { ...x, dueDate: e.target.value } : x)))} />
                        <TextInput label="Instructions" placeholder={d.testTypes.find((tt) => tt.code === t.testCode)?.preparation ?? "Optional"} value={t.instructions ?? ""} onChange={(e) => setTests(tests.map((x, j) => (j === i ? { ...x, instructions: e.target.value } : x)))} />
                        <IconButton label="Remove test" onClick={() => setTests(tests.filter((_, j) => j !== i))} className="mb-1">
                          <Trash2 className="size-4" />
                        </IconButton>
                      </li>
                    ))}
                  </ul>
                )}
                <Button variant="ghost" size="sm" className="-ml-3 mt-2" icon={<Plus className="size-4" />} onClick={() => setTests([...tests, { testCode: "TSH", dueDate: addDays(dischargeDate, 14) }])}>
                  Add another test
                </Button>
              </FormSection>

              <FormSection step="4 of 6" title="Medicines" description="Shown as a daily schedule in the patient's app.">
                <ul className="space-y-3">
                  {meds.map((m, i) => {
                    const set = (patch: Partial<MedDraft>) => setMeds(meds.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                    return (
                      <li key={i} className="border border-line bg-paper p-4">
                        <div className="grid gap-3 sm:grid-cols-[1.6fr_1fr_1fr_100px_auto] sm:items-end">
                          <TextInput label="Medicine and strength" value={m.name} onChange={(e) => set({ name: e.target.value })} placeholder="Metformin 500 mg" />
                          <TextInput label="Dose" value={m.dose} onChange={(e) => set({ dose: e.target.value })} />
                          <TextInput label="How often" value={m.frequency} onChange={(e) => set({ frequency: e.target.value })} />
                          <TextInput label="Days" type="number" min={1} value={m.durationDays} onChange={(e) => set({ durationDays: Number(e.target.value) })} />
                          <IconButton label="Remove medicine" onClick={() => setMeds(meds.filter((_, j) => j !== i))} className="mb-1">
                            <Trash2 className="size-4" />
                          </IconButton>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
                          {(["morning", "afternoon", "night"] as const).map((tm) => (
                            <Checkbox key={tm} label={tm[0].toUpperCase() + tm.slice(1)} checked={m.timing.includes(tm)} onChange={(v) => set({ timing: v ? [...m.timing, tm] : m.timing.filter((x) => x !== tm) })} />
                          ))}
                          <select aria-label="With food" value={m.withFood} onChange={(e) => set({ withFood: e.target.value as MedDraft["withFood"] })} className="h-9 border border-line-strong bg-paper px-2 text-[13px]">
                            <option value="after">After food</option>
                            <option value="before">Before food</option>
                            <option value="any">With or without food</option>
                          </select>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <Button variant="ghost" size="sm" className="-ml-3 mt-2" icon={<Plus className="size-4" />} onClick={() => setMeds([...meds, newMed()])}>
                  Add medicine
                </Button>
              </FormSection>

              <FormSection step="5 of 6" title="Follow-up consultations">
                <ul className="space-y-3">
                  {follows.map((f, i) => {
                    const set = (patch: Partial<FollowDraft>) => setFollows(follows.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                    return (
                      <li key={i} className="grid gap-3 border border-line bg-paper p-4 sm:grid-cols-[160px_120px_150px_1fr_auto] sm:items-end">
                        <TextInput label="Date" type="date" min={dischargeDate} value={f.date} onChange={(e) => set({ date: e.target.value })} />
                        <TextInput label="Time" type="time" value={f.time} onChange={(e) => set({ time: e.target.value })} />
                        <SelectField
                          label="Mode"
                          value={f.mode}
                          onChange={(e) => set({ mode: e.target.value as AppointmentMode })}
                          options={[
                            { value: "in-person", label: "In person" },
                            { value: "video", label: "Video" },
                            { value: "phone", label: "Phone" },
                          ]}
                        />
                        <TextInput label="Purpose" value={f.purpose} onChange={(e) => set({ purpose: e.target.value })} placeholder="Review test reports" />
                        <IconButton label="Remove follow-up" onClick={() => setFollows(follows.filter((_, j) => j !== i))} className="mb-1">
                          <Trash2 className="size-4" />
                        </IconButton>
                      </li>
                    );
                  })}
                </ul>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 mt-2"
                  icon={<Plus className="size-4" />}
                  onClick={() => setFollows([...follows, { doctorId: doctorId || d.doctors[0].id, date: addDays(dischargeDate, 14), time: "11:00", mode: "in-person", purpose: "Review test reports" }])}
                >
                  Add follow-up
                </Button>
              </FormSection>

              <FormSection step="6 of 6" title="Warning signs" description="When to come back straight away. The app shows these with emergency numbers. It does not diagnose.">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[...COMMON_SIGNS, ...signs.filter((s) => !COMMON_SIGNS.includes(s))].map((s) => (
                    <Checkbox key={s} label={s} checked={signs.includes(s)} onChange={(v) => setSigns(v ? [...signs, s] : signs.filter((x) => x !== s))} />
                  ))}
                </div>
                <div className="mt-4 flex items-end gap-3">
                  <TextInput label="Add your own" className="flex-1" value={customSign} onChange={(e) => setCustomSign(e.target.value)} />
                  <Button
                    variant="secondary"
                    disabled={customSign.trim().length < 4}
                    onClick={() => {
                      setSigns([...signs, customSign.trim()]);
                      setCustomSign("");
                    }}
                  >
                    Add
                  </Button>
                </div>
                <Checkbox
                  className="mt-6"
                  label="Send copies of reminders to the caregiver"
                  description={patient?.caregiver ? `${patient.caregiver.name} (${patient.caregiver.relation}) · ${patient.caregiver.phone}` : "No caregiver on file; the patient can add one."}
                  checked={remindCaregiver}
                  onChange={setRemindCaregiver}
                />
              </FormSection>

              <div className="flex flex-wrap items-center gap-4 border-t border-line pt-6 lg:pl-[244px]">
                <Button type="submit" size="lg" arrow>
                  Review plan
                </Button>
                <span className="text-[13px] text-muted">
                  {plural(tests.length, "test")} · {plural(meds.length, "medicine")} · {plural(follows.length, "follow-up")}
                </span>
              </div>
            </form>
          );
        }}
      </QueryView>
    </div>
  );
}

function ReviewList({ title, items }: { title: string; items: string[] }) {
  return (
    <section>
      <div className="mb-2 text-[13px] font-semibold">{title}</div>
      {items.length === 0 ? (
        <p className="text-sm text-muted">None.</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {items.map((x, i) => (
            <li key={i} className="py-2.5 text-[14px]">
              {x}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** What the patient will see, roughly. Illustrative only. */
function PhonePreview({ name, tests, signs }: { name: string; tests: { name: string; due: string }[]; signs: string[] }) {
  return (
    <aside aria-label="Patient app preview" className="xl:sticky xl:top-24 xl:self-start">
      <div className="mb-2 text-[13px] text-muted">What {name} sees</div>
      <div className="mx-auto w-[300px] border-[10px] border-ink bg-canvas">
        <div className="bg-panel p-4">
          <div className="text-[12px] text-ink-2">Namaste, {name}</div>
          <div className="display mt-1 text-[26px] leading-[1.05]">{plural(tests.length, "test")} to book</div>
        </div>
        <ul className="divide-y divide-line">
          {tests.map((t, i) => (
            <li key={i} className="flex items-center justify-between gap-2 px-4 py-3 text-[13px]">
              <span className="font-semibold">{t.name}</span>
              <span className="shrink-0 text-[12px] text-muted">by {formatDate(t.due)}</span>
            </li>
          ))}
        </ul>
        {signs.length > 0 && (
          <div className="m-3 bg-danger-soft p-3 text-[12px]">
            <div className="font-semibold text-danger">Come back if</div>
            <div className="mt-1 text-ink-2">{signs.slice(0, 2).join(" · ")}{signs.length > 2 ? ` +${signs.length - 2}` : ""}</div>
          </div>
        )}
        <div className="h-6" />
      </div>
    </aside>
  );
}
