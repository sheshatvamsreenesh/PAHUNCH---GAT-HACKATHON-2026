"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/shared/Button";
import { Checkbox } from "@/components/shared/Form";
import { Paper } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { hospitalApi } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useT } from "@/lib/i18n";

const TIMINGS = [
  { days: 7, label: "7 days before the due date" },
  { days: 3, label: "3 days before the due date" },
  { days: 1, label: "1 day before the due date" },
  { days: 0, label: "On the due date" },
];

/** Clinician approval of the hospital's test-reminder schedule. Reminders are in-app only. */
export function ReminderRulePanel() {
  const { tr } = useT();
  const toast = useToast();
  const q = useQuery(() => hospitalApi.getReminderRule(), []);
  const approve = useMutation(hospitalApi.approveReminderRule);
  const run = useMutation(hospitalApi.runReminderJob);
  const [offsets, setOffsets] = useState<number[]>([3, 1, 0]);
  const [overdue, setOverdue] = useState(true);

  useEffect(() => {
    if (!q.data) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOffsets(q.data.rule.offsets);
    setOverdue(q.data.rule.includeOverdue);
  }, [q.data]);

  const rule = q.data?.rule;
  return (
    <Paper className="mb-8" as="section">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="heading text-[20px]">{tr("Reminder rules")}</h2>
          <p className="mt-1 max-w-[60ch] text-[13px] text-muted">
            In-app reminders to patients (and to caregivers the patient has turned on) for tests that are not yet done. A clinician must approve the
            schedule before any reminder is created. No SMS, WhatsApp or calls are sent.
          </p>
        </div>
        <div className="text-right text-[13px]" data-testid="rule-approval">
          {rule?.approvedAt ? (
            <span className="font-semibold text-teal-deep">
              {tr("Approved")} · {rule.approvedByName} · {formatDateTime(rule.approvedAt)}
            </span>
          ) : (
            <span className="font-semibold text-amber-deep">{tr("Not approved yet")}</span>
          )}
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {TIMINGS.map((t) => (
          <Checkbox
            key={t.days}
            label={t.label}
            checked={offsets.includes(t.days)}
            onChange={(v) => setOffsets((o) => (v ? [...o, t.days] : o.filter((x) => x !== t.days)))}
          />
        ))}
        <Checkbox label="After the due date, if not done" checked={overdue} onChange={setOverdue} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          loading={approve.pending}
          data-testid="approve-rule"
          onClick={async () => {
            const r = await approve.run({ offsets, includeOverdue: overdue });
            if (r) {
              toast.show({ title: tr("Approved"), body: `${r.run.created} new reminder(s) created.` });
              q.refetch();
            }
          }}
        >
          {tr("Approve")}
        </Button>
        <Button
          variant="secondary"
          loading={run.pending}
          disabled={!rule?.approvedAt}
          onClick={async () => {
            const r = await run.run();
            if (r) toast.show({ title: tr("Generate reminders now"), body: `${r.created} new, ${r.cancelled} stopped.` });
          }}
        >
          {tr("Generate reminders now")}
        </Button>
      </div>
      {q.data && q.data.audit.length > 0 && (
        <details className="mt-4 text-[12px] text-muted">
          <summary className="cursor-pointer">Approval history ({q.data.audit.length})</summary>
          <ul className="mt-2 space-y-1">
            {q.data.audit.map((a, i) => (
              <li key={i}>
                {formatDateTime(a.at)} · {a.actorName} · {a.action} · {a.detail}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Paper>
  );
}
