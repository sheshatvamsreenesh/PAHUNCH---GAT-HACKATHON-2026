"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/shared/Button";
import type { CentreSummary, ComplaintView, VisitView } from "@/lib/api";
import type { TrustScoreModel } from "@/types";
import { formatDate } from "@/lib/format";
import { ScheduleVisitModal } from "./ScheduleVisitModal";

/** Lavender "open case" panel from the admin reference. */
export function OpenCasePanel({
  centre,
  complaints,
  firstComplaintDays,
  visit,
  model,
}: {
  centre: CentreSummary;
  complaints: ComplaintView[];
  firstComplaintDays: number;
  visit?: VisitView;
  model: TrustScoreModel;
}) {
  const [open, setOpen] = useState(false);
  const test = complaints[0]?.test;
  const lead = complaints[0];
  return (
    <div className="bg-purple-soft p-5">
      <div className="text-[12px] font-semibold text-purple-deep">
        {complaints.length > 1 ? "Repeated complaint" : complaints.length === 1 ? "Open complaint" : "Lowest score"}
        {complaints.length > 0 && ` · ${firstComplaintDays} days`}
      </div>
      <h3 className="heading mt-1.5 text-[22px]">
        {centre.name}
        {test && ` · ${test.name}`}
      </h3>
      <dl className="mt-4 divide-y divide-purple/20 border-y border-purple/20">
        {model.components.map((c) => (
          <div key={c.key} className="flex justify-between gap-4 py-2 text-[13px]">
            <dt>{c.label.replace(" and operational status", " result").replace("Test availability accuracy", "Listing accuracy").replace("Information accuracy and updates", "Info kept current")}</dt>
            <dd className="font-bold tabular-nums">{centre.componentScores[c.key]}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 space-y-2 bg-paper p-3.5 text-[13px] leading-snug">
        <p>
          <span className="font-bold">Automatic: </span>
          {centre.hiddenFromAvailableToday ? "hidden from “Available today”" : "no automatic action"}
        </p>
        <p>
          <span className="font-bold">Centre: </span>
          {lead && lead.centreResponses.length > 0 ? "replied" : "asked to update · no reply yet"}
        </p>
        <p>
          <span className="font-bold">Our team: </span>
          {visit ? `site visit ${formatDate(visit.date)} (${visit.assignee?.name.split(" ")[0]})` : "site visit needed to confirm"}
        </p>
      </div>
      <div className="mt-4 space-y-2">
        {visit ? (
          <ButtonLink href={`/admin/verification?centre=${centre.id}`} block arrow>
            Record visit result
          </ButtonLink>
        ) : (
          <Button block arrow onClick={() => setOpen(true)}>
            Schedule site visit
          </Button>
        )}
        {lead && (
          <ButtonLink href={`/admin/complaints/${lead.id}#actions`} variant="secondary" block className="border-purple-deep/60 bg-paper/40">
            Record corrective action
          </ButtonLink>
        )}
      </div>
      <ScheduleVisitModal open={open} onClose={() => setOpen(false)} centreId={centre.id} complaintId={lead?.id} />
    </div>
  );
}
