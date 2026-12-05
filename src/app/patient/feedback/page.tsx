"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { AlertCircle, Ban, CircleDollarSign, FileWarning, Info, MessageSquareWarning } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { Tabs } from "@/components/shared/Controls";
import { ChoiceGroup, SelectField, TextArea } from "@/components/shared/Form";
import { DemoNote, StarInput, Stars } from "@/components/shared/Misc";
import { EmptyState, ListSkeleton, QueryView } from "@/components/shared/States";
import { PageHeader, Panel } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { patientApi } from "@/lib/api";
import type { ComplaintCategory, ComplaintStatus } from "@/types";
import { cn, formatDate, formatDateTime } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { complaintCategory, complaintStatus } from "@/lib/status";

type Tab = "report" | "rate" | "track";

const categoryIcons: Record<ComplaintCategory, React.ReactNode> = {
  "test-unavailable": <Ban className="size-5 text-danger" />,
  "incorrect-info": <Info className="size-5 text-navy" />,
  service: <MessageSquareWarning className="size-5 text-purple-deep" />,
  "report-issue": <FileWarning className="size-5 text-amber-deep" />,
  overcharging: <CircleDollarSign className="size-5 text-teal-deep" />,
};

const trackSteps: { status: ComplaintStatus[]; label: string }[] = [
  { status: ["new"], label: "Received" },
  { status: ["under-review", "awaiting-centre"], label: "Being checked" },
  { status: ["site-visit-required"], label: "Team visit" },
  { status: ["resolved", "rejected"], label: "Closed" },
];

export default function FeedbackPage() {
  const sp = useSearchParams();
  const initialTab = (sp.get("tab") as Tab) ?? "report";
  const [tab, setTab] = useState<Tab>(["report", "rate", "track"].includes(initialTab) ? initialTab : "report");
  const q = useQuery(() => patientApi.getMyFeedback(), []);
  const toast = useToast();
  const { lang } = useT();

  // Complaint form
  const [centreId, setCentreId] = useState(sp.get("centre") ?? "");
  const [category, setCategory] = useState<ComplaintCategory | "">("");
  const [testCode, setTestCode] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = useMutation(patientApi.submitComplaint);

  // Review form
  const [rCentre, setRCentre] = useState(sp.get("centre") ?? "");
  const [rating, setRating] = useState(0);
  const [rText, setRText] = useState("");
  const review = useMutation(patientApi.submitReview);

  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader
        title={lang === "hi" ? "राय दें या शिकायत करें" : "Tell us how it went"}
        description="Your feedback keeps centre information honest for everyone in your area. Our team checks every complaint before anything changes."
      />
      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-8"
        tabs={[
          { value: "report", label: lang === "hi" ? "समस्या बताएँ" : "Report a problem" },
          { value: "rate", label: lang === "hi" ? "रेटिंग दें" : "Rate a centre" },
          { value: "track", label: lang === "hi" ? "मेरी शिकायतें" : "My complaints", count: q.data?.complaints.length },
        ]}
      />
      <QueryView query={q} loading={<ListSkeleton rows={3} />}>
        {(d) => {
          const centreOptions = d.centres.map((c) => ({
            value: c.id,
            label: `${c.name}${c.visited ? " · you visited" : ""} (${c.distanceKm} km)`,
          }));
          const centre = d.centres.find((c) => c.id === centreId);

          if (tab === "report")
            return (
              <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px]">
                <form
                  className="max-w-2xl space-y-7"
                  noValidate
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const errs: Record<string, string> = {};
                    if (!centreId) errs.centre = "Choose the centre.";
                    if (!category) errs.category = "Choose what happened.";
                    if (description.trim().length < 15) errs.description = "Tell us a little more (at least 15 letters).";
                    setErrors(errs);
                    if (Object.keys(errs).length) return;
                    const c = await submit.run({ centreId, category: category as ComplaintCategory, testCode: testCode || undefined, description: description.trim() });
                    if (c) {
                      toast.show({ title: `Complaint ${c.code} sent`, body: "Our team will look at it within 2 working days.", demo: true });
                      setCategory("");
                      setDescription("");
                      setTestCode("");
                      setTab("track");
                    }
                  }}
                >
                  <SelectField
                    label="Which centre?"
                    required
                    value={centreId}
                    onChange={(e) => setCentreId(e.target.value)}
                    placeholder="Choose a centre"
                    options={centreOptions}
                    error={errors.centre}
                  />
                  <div>
                    <ChoiceGroup
                      legend="What happened?"
                      value={category}
                      onChange={setCategory}
                      options={(Object.keys(complaintCategory) as ComplaintCategory[]).map((k) => ({
                        value: k,
                        label: lang === "hi" ? complaintCategory[k].labelHi : complaintCategory[k].label,
                        icon: categoryIcons[k],
                      }))}
                    />
                    {errors.category && <p className="mt-1.5 text-[12px] font-medium text-danger">{errors.category}</p>}
                  </div>
                  {(category === "test-unavailable" || category === "overcharging" || category === "report-issue") && (
                    <SelectField
                      label="Which test?"
                      value={testCode}
                      onChange={(e) => setTestCode(e.target.value)}
                      placeholder="Choose a test (optional)"
                      options={(centre?.offerings ?? []).map((o) => ({
                        value: o.testCode,
                        label: d.testTypes.find((t) => t.code === o.testCode)?.name ?? o.testCode,
                      }))}
                    />
                  )}
                  <TextArea
                    label="Tell us what happened"
                    hint="When did you go? What did the staff say? You can write in Hindi."
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    error={errors.description}
                    rows={5}
                  />
                  <div className="flex flex-wrap items-center gap-4">
                    <Button type="submit" size="lg" loading={submit.pending}>
                      Send complaint
                    </Button>
                    <DemoNote>Saved in this tab. It also appears in the Pahunch team portal.</DemoNote>
                  </div>
                </form>
                <aside className="space-y-4">
                  <Panel>
                    <h2 className="heading text-[20px]">What happens next</h2>
                    <ol className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-ink-2">
                      <li>1. Our team reads it and may call you.</li>
                      <li>2. We ask the centre for their side.</li>
                      <li>3. If needed, someone visits the centre.</li>
                      <li>4. We tell you what we found.</li>
                    </ol>
                  </Panel>
                  <p className="flex gap-2 text-[13px] leading-relaxed text-ink-2">
                    <AlertCircle className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden />A complaint alone does not lower a centre&apos;s score. The score changes only after our team checks.
                  </p>
                </aside>
              </div>
            );

          if (tab === "rate")
            return (
              <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px]">
                <form
                  className="max-w-2xl space-y-7"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!rCentre || !rating) return;
                    const r = await review.run({ centreId: rCentre, rating, text: rText.trim() });
                    if (r) {
                      toast.show({
                        title: "Thank you for rating",
                        body: r.verifiedVisit ? "Counted in the trust score: your visit is confirmed." : "Shown, but not counted: we could not confirm your visit.",
                        demo: true,
                      });
                      setRating(0);
                      setRText("");
                    }
                  }}
                >
                  <SelectField label="Which centre?" value={rCentre} onChange={(e) => setRCentre(e.target.value)} placeholder="Choose a centre" options={centreOptions} required />
                  <div>
                    <div className="mb-2 text-[13px] font-semibold">How was it?</div>
                    <StarInput value={rating} onChange={setRating} labels={lang === "hi" ? ["बहुत खराब", "खराब", "ठीक", "अच्छा", "बहुत अच्छा"] : undefined} />
                  </div>
                  <TextArea label="Anything others should know? (optional)" value={rText} onChange={(e) => setRText(e.target.value)} rows={3} />
                  <Button type="submit" size="lg" disabled={!rCentre || !rating} loading={review.pending}>
                    Send rating
                  </Button>
                </form>
                <aside>
                  <Panel>
                    <h2 className="heading text-[20px]">Your recent ratings</h2>
                    {d.reviews.length === 0 ? (
                      <p className="mt-3 text-sm text-muted">None yet.</p>
                    ) : (
                      <ul className="mt-3 space-y-3">
                        {d.reviews.map((r) => (
                          <li key={r.id} className="text-[13px]">
                            <div className="flex items-center gap-2">
                              <Stars value={r.rating} />
                              <span className="text-muted">{formatDate(r.date)}</span>
                            </div>
                            <div className="mt-0.5 font-semibold">{d.centres.find((c) => c.id === r.centreId)?.name}</div>
                            {r.text && <p className="text-ink-2">{r.text}</p>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Panel>
                </aside>
              </div>
            );

          return d.complaints.length === 0 ? (
            <EmptyState title="You have not sent any complaints" body="If a centre lets you down, tell us. It helps the next patient." action={<Button onClick={() => setTab("report")}>Report a problem</Button>} />
          ) : (
            <ul className="space-y-4">
              {d.complaints.map((c) => {
                const at = trackSteps.findIndex((s) => s.status.includes(c.status));
                return (
                  <li key={c.id} className="border border-line bg-paper p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-[13px] text-muted">
                          {c.code} · sent {formatDateTime(c.receivedAt)}
                        </div>
                        <h2 className="heading mt-1 text-[22px]">
                          {complaintCategory[c.category].label} · {c.centre.name}
                        </h2>
                      </div>
                      <StatusBadge meta={complaintStatus[c.status]} size="md" />
                    </div>
                    <p className="mt-3 max-w-[70ch] text-[15px] text-ink-2">“{c.description}”</p>
                    <ol className="mt-5 grid grid-cols-4 gap-1" aria-label="Progress">
                      {trackSteps.map((s, i) => (
                        <li key={s.label}>
                          <div className={cn("h-[5px]", i <= at ? "bg-ink" : "bg-stone")} />
                          <div className={cn("mt-2 text-[12px]", i === at ? "font-bold" : i < at ? "text-ink-2" : "text-muted")}>{s.label}</div>
                        </li>
                      ))}
                    </ol>
                    {c.closingNote && (
                      <p className="mt-4 bg-panel p-3 text-[13px]">
                        <span className="font-semibold">Outcome: </span>
                        {c.closingNote}
                      </p>
                    )}
                    {c.status === "site-visit-required" && (
                      <p className="mt-4 text-[13px] text-ink-2">
                        Our team will visit {c.centre.name}.
                        {c.relatedComplaintIds.length > 0 &&
                          ` ${c.relatedComplaintIds.length} other ${c.relatedComplaintIds.length === 1 ? "patient" : "patients"} reported the same problem.`}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          );
        }}
      </QueryView>
    </div>
  );
}
