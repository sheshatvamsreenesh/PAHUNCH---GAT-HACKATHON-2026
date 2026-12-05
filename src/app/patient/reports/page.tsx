"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Download, Eye, Upload, FileText } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { SelectField } from "@/components/shared/Form";
import { TestGlyph } from "@/components/shared/Illustrations";
import { DemoNote } from "@/components/shared/Misc";
import { Drawer, Modal } from "@/components/shared/Overlay";
import { ReportDocument } from "@/components/shared/ReportDocument";
import { EmptyState, ListSkeleton, QueryView } from "@/components/shared/States";
import { PageHeader, SectionHeading } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { useQuery } from "@/hooks/useQuery";
import { downloadReportFile, patientApi, uploadReport, type ReportView } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { reportStatus } from "@/lib/status";
import type { Language } from "@/types";
import { Tx } from "@/components/shared/Tx";

function patientReportNote(r: ReportView, lang: Language) {
  const hi = lang === "hi";
  switch (r.status) {
    case "verified":
      return hi ? `${r.reviewedBy} ने रिपोर्ट देख ली है।` : `${r.reviewedBy} has seen this report.`;
    case "under-review":
      return hi ? "डॉक्टर रिपोर्ट देख रहे हैं।" : "Your doctor is looking at this report.";
    case "uploaded":
      return hi ? "रिपोर्ट डॉक्टर को भेज दी गई है।" : "Sent to your doctor. Not seen yet.";
    case "flagged":
      return hi ? "रिपोर्ट में गलती की जाँच हो रही है। नई रिपोर्ट आएगी।" : "We are checking a mistake in this report. A corrected one will follow.";
    default:
      return hi ? "सेंटर रिपोर्ट बना रहा है।" : "The centre is preparing the report.";
  }
}

export default function ReportsPage() {
  const sp = useSearchParams();
  const q = useQuery(() => patientApi.listMyReports(), []);
  const [openId, setOpenId] = useState<string | undefined>(sp.get("open") ?? undefined);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTest, setUploadTest] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileName = file?.name ?? "";
  const toast = useToast();
  const { lang } = useT();

  useEffect(() => {
    const o = sp.get("open");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (o) setOpenId(o);
  }, [sp]);

  const open = q.data?.reports.find((r) => r.id === openId);

  async function download(r?: ReportView) {
    if (!r) return;
    try {
      await downloadReportFile(r.id);
    } catch (e) {
      toast.show({ title: "Could not download", body: (e as Error).message, tone: "error" });
    }
  }

  async function submitUpload() {
    if (!file || !uploadTest) return;
    setUploading(true);
    try {
      await uploadReport(uploadTest, file);
      toast.show({ title: "Report added", body: "Your doctor can now see it." });
      setUploadOpen(false);
      setFile(null);
      setUploadTest("");
    } catch (e) {
      toast.show({ title: "Report not added", body: (e as Error).message, tone: "error" });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader
        title={lang === "hi" ? "आपकी रिपोर्ट" : "Your reports"}
        description={
          lang === "hi"
            ? "हर रिपोर्ट अपने-आप आपके डॉक्टर को भी जाती है।"
            : "Reports from your centres. Each one is also shared with your doctor automatically."
        }
        actions={
          <Button variant="secondary" icon={<Upload className="size-4" />} onClick={() => setUploadOpen(true)}>
            <Tx>Add a report</Tx>
          </Button>
        }
      />
      <QueryView query={q} loading={<ListSkeleton rows={3} />}>
        {(d) => (
          <div className="space-y-12">
            {d.reports.filter((r) => r.status !== "pending").length === 0 ? (
              <EmptyState
                icon={<FileText className="size-6" strokeWidth={1.5} />}
                title="No reports yet"
                body="When a centre uploads your report, it will appear here and go to your doctor."
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {d.reports
                  .filter((r) => r.status !== "pending")
                  .map((r) => (
                    <article key={r.id} className="flex flex-col border border-line bg-paper p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5">
                          <span className="inline-flex size-11 shrink-0 items-center justify-center bg-panel">
                            <TestGlyph category={r.test.category} code={r.testCode} />
                          </span>
                          <div>
                            <h2 className="heading text-[21px]">{lang === "hi" ? r.test.nameHi : r.test.name}</h2>
                            <div className="mt-0.5 text-[13px] text-ink-2">{r.centre.name}</div>
                          </div>
                        </div>
                        <StatusBadge
                          meta={{ ...reportStatus[r.status], label: lang === "hi" ? reportStatus[r.status].labelHi ?? reportStatus[r.status].label : reportStatus[r.status].label }}
                        />
                      </div>
                      <dl className="mt-5 grid grid-cols-2 gap-3 text-[13px]">
                        <div>
                          <dt className="text-muted"><Tx>Test date</Tx></dt>
                          <dd className="font-semibold">{formatDate(r.testDate, "day-month-year")}</dd>
                        </div>
                        <div>
                          <dt className="text-muted"><Tx>Report uploaded</Tx></dt>
                          <dd className="font-semibold">{formatDateTime(r.uploadedAt)}</dd>
                        </div>
                      </dl>
                      <p className="mt-4 text-[13px] text-ink-2">{patientReportNote(r, lang)}</p>
                      <div className="mt-auto flex gap-2 pt-5">
                        <Button size="sm" icon={<Eye className="size-4" />} onClick={() => setOpenId(r.id)}>
                          <Tx>View</Tx>
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Download className="size-4" />}
                          onClick={() => download(r)}
                        >
                          <Tx>Download</Tx>
                        </Button>
                      </div>
                    </article>
                  ))}
              </div>
            )}

            {d.awaiting.length > 0 && (
              <section>
                <SectionHeading title="Reports still to come" />
                <ul className="divide-y divide-line border-y border-line">
                  {d.awaiting.map((t) => (
                    <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <span className="font-semibold">{lang === "hi" ? t.test.nameHi : t.test.name}</span>
                      <span className="text-[13px] text-muted">
                        {t.status === "sample-collected"
                          ? `Sample given. Usually ready in ${t.test.turnaroundHours} hours.`
                          : t.booking
                            ? `After your test on ${formatDate(t.booking.date, "medium")}`
                            : "After you book and take the test"}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </QueryView>

      <Drawer
        open={Boolean(open)}
        onClose={() => setOpenId(undefined)}
        kicker={open && `${open.centre.name} · ${formatDate(open.testDate, "day-month-year")}`}
        title={open?.test.name ?? ""}
        footer={
          <Button
            icon={<Download className="size-4" />}
            onClick={() => download(open)}
          >
            <Tx>Download</Tx>
          </Button>
        }
      >
        {open && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge meta={reportStatus[open.status]} size="md" />
              <span className="text-[13px] text-ink-2">{patientReportNote(open, lang)}</span>
            </div>
            <ReportDocument r={open} />
            <p className="text-[12px] leading-relaxed text-muted">
              Pahunch shows your report but does not explain results. Please discuss them with your doctor.
            </p>
          </div>
        )}
      </Drawer>

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Add a report"
        description="If the centre gave you a paper report, add a photo so your doctor can see it."
        footer={
          <>
            <Button variant="ghost" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!uploadTest || !file}
              loading={uploading}
              onClick={submitUpload}
            >
              Add report
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <SelectField
            label="Which test is this for?"
            value={uploadTest}
            onChange={(e) => setUploadTest(e.target.value)}
            placeholder="Choose a test"
            options={(q.data?.awaiting ?? []).map((t) => ({ value: t.id, label: t.test.name }))}
          />
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-line-strong bg-paper px-6 py-10 text-center hover:border-ink">
            <Upload className="size-6 text-muted" aria-hidden />
            <span className="text-sm font-semibold">{fileName || "Take a photo or choose a file"}</span>
            <span className="text-[12px] text-muted">PDF, JPG or PNG, up to 10 MB</span>
            <input type="file" accept="image/jpeg,image/png,application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <DemoNote>The file is stored on the Pahunch server and only you, your hospital and the Pahunch team can open it. The test must be booked first.</DemoNote>
        </div>
      </Modal>
    </div>
  );
}
