import type { ReportView } from "@/lib/api";
import { cn, formatDate, formatDateTime } from "@/lib/format";

/**
 * Mock rendering of a lab report. In production this is the uploaded
 * PDF/image served from storage; the layout here stands in for it.
 */
export function ReportDocument({ r }: { r: ReportView }) {
  return (
    <div className="border border-line bg-paper shadow-[0_1px_0_var(--color-line)]">
      <div className="flex items-start justify-between gap-4 border-b-2 border-ink px-5 pb-3 pt-5">
        <div>
          <div className="heading text-[18px]">{r.centre.name}</div>
          <div className="text-[11px] text-muted">
            {r.centre.address} · {r.centre.phone}
          </div>
        </div>
        <div className="text-right text-[11px] text-muted">
          <div>Ref {r.bookingRef ?? "—"}</div>
          <div>{r.fileName}</div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 px-5 py-3 text-[12px] sm:grid-cols-4">
        <div>
          <div className="text-muted">Patient</div>
          <div className="font-semibold">{r.patient.name}</div>
        </div>
        <div>
          <div className="text-muted">Age / Sex</div>
          <div className="font-semibold">
            {r.patient.age} / {r.patient.sex}
          </div>
        </div>
        <div>
          <div className="text-muted">Sample date</div>
          <div className="font-semibold">{formatDate(r.testDate, "day-month-year")}</div>
        </div>
        <div>
          <div className="text-muted">Reported</div>
          <div className="font-semibold">{r.uploadedAt ? formatDateTime(r.uploadedAt) : "—"}</div>
        </div>
      </div>
      <div className="px-5 pb-5">
        <div className="mb-2 mt-2 text-[13px] font-bold uppercase tracking-wide">{r.test.name}</div>
        {r.values.length > 0 ? (
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-ink text-left text-muted">
                <th className="py-1.5 font-semibold">Parameter</th>
                <th className="py-1.5 font-semibold">Result</th>
                <th className="py-1.5 font-semibold">Reference range</th>
              </tr>
            </thead>
            <tbody>
              {r.values.map((v) => (
                <tr key={v.label} className="border-b border-line">
                  <td className="py-2">{v.label}</td>
                  <td className={cn("py-2 font-semibold", v.flag && "text-danger")}>
                    {v.value}
                    {v.flag && <span className="ml-1.5 text-[10px] font-bold">{v.flag === "high" ? "H" : "L"}</span>}
                  </td>
                  <td className="py-2 text-muted">{v.range}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="flex h-36 items-center justify-center bg-[#2a2a2a] text-[12px] text-white/70">Image report · preview not available in demo</div>
        )}
        {r.impression && (
          <p className="mt-3 text-[12px]">
            <span className="font-semibold">Impression: </span>
            {r.impression}
          </p>
        )}
        <p className="mt-5 border-t border-dashed border-line pt-2 text-[10px] text-muted">
          Sample document generated for the prototype. Not a medical record.
        </p>
      </div>
    </div>
  );
}
