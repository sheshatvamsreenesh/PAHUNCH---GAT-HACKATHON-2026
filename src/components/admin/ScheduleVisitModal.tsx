"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/shared/Button";
import { SelectField, TextArea, TextInput } from "@/components/shared/Form";
import { DemoNote } from "@/components/shared/Misc";
import { Modal } from "@/components/shared/Overlay";
import { useToast } from "@/components/shared/Toast";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { adminApi } from "@/lib/api";
import type { VisitReason } from "@/types";
import { addDays, formatDate, today } from "@/lib/format";
import { visitReason } from "@/lib/status";

export function ScheduleVisitModal({
  open,
  onClose,
  centreId,
  complaintId,
}: {
  open: boolean;
  onClose: () => void;
  centreId?: string;
  complaintId?: string;
}) {
  const toast = useToast();
  const data = useQuery(() => adminApi.listVisits(), []);
  const [centre, setCentre] = useState(centreId ?? "");
  const [date, setDate] = useState(addDays(today(), 3));
  const [assignee, setAssignee] = useState("u-tiwari");
  const [reason, setReason] = useState<VisitReason>(complaintId ? "complaint" : "routine");
  const [notes, setNotes] = useState("");
  const save = useMutation(adminApi.scheduleVisit);

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCentre(centreId ?? "");
      setReason(complaintId ? "complaint" : "routine");
    }
  }, [open, centreId, complaintId]);

  const busy = data.data?.scheduled.filter((v) => v.date === date && v.assignedTo === assignee) ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule a site visit"
      description="Someone from the team checks the centre in person."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!centre || !date}
            loading={save.pending}
            onClick={async () => {
              const v = await save.run({ centreId: centre, date, assignedTo: assignee, reason, complaintId, notes: notes || undefined });
              if (v) {
                toast.show({ title: "Visit scheduled", body: `${formatDate(date, "medium")} · ${data.data?.staff.find((s) => s.id === assignee)?.name}`, demo: true });
                onClose();
              }
            }}
          >
            Schedule visit
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          className="sm:col-span-2"
          label="Centre"
          value={centre}
          onChange={(e) => setCentre(e.target.value)}
          placeholder="Choose a centre"
          options={(data.data?.centres ?? []).map((c) => ({ value: c.id, label: `${c.name} · ${c.block}` }))}
        />
        <TextInput label="Date" type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} />
        <SelectField
          label="Assign to"
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          options={(data.data?.staff ?? []).map((s) => ({ value: s.id, label: `${s.name} · ${s.title}` }))}
          hint={busy.length ? `Already has ${busy.length} visit${busy.length > 1 ? "s" : ""} that day` : undefined}
        />
        <SelectField
          label="Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value as VisitReason)}
          options={(Object.keys(visitReason) as VisitReason[]).map((r) => ({ value: r, label: visitReason[r] }))}
        />
        <TextArea className="sm:col-span-2" label="What to check" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Equipment, staff roster, rate card…" />
      </div>
      <DemoNote className="mt-5">No calendar invite is sent. The visit is saved in this tab only.</DemoNote>
    </Modal>
  );
}
