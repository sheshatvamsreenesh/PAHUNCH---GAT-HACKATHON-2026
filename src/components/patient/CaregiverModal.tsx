"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/shared/Button";
import { Checkbox, SelectField, TextInput } from "@/components/shared/Form";
import { DemoNote } from "@/components/shared/Misc";
import { Modal } from "@/components/shared/Overlay";
import { useToast } from "@/components/shared/Toast";
import { useMutation } from "@/hooks/useQuery";
import { patientApi } from "@/lib/api";
import type { Caregiver } from "@/types";

export function CaregiverModal({ open, onClose, current }: { open: boolean; onClose: () => void; current?: Caregiver }) {
  const toast = useToast();
  const [form, setForm] = useState<Caregiver>({ name: "", relation: "Son", phone: "", notifications: true });
  const [errors, setErrors] = useState<Partial<Record<keyof Caregiver, string>>>({});
  const save = useMutation(patientApi.updateCaregiver);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) setForm(current ?? { name: "", relation: "Son", phone: "", notifications: true });
    setErrors({});
  }, [open, current]);

  const submit = async () => {
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = "Enter their name.";
    if (!/^\+?[\d\s]{10,15}$/.test(form.phone.trim())) e.phone = "Enter a 10-digit mobile number.";
    setErrors(e);
    if (Object.keys(e).length) return;
    const res = await save.run(form);
    if (res) {
      toast.show({ title: current ? "Caregiver updated" : "Caregiver added", body: `${form.name} will get your reminders.`, demo: true });
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={current ? "Your caregiver" : "Add a caregiver"}
      description="Someone in your family who gets the same reminders and can book tests for you."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={save.pending}>
            {current ? "Save changes" : "Send invite"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} required className="sm:col-span-2" />
        <SelectField
          label="Relation"
          value={form.relation}
          onChange={(e) => setForm({ ...form, relation: e.target.value })}
          options={["Son", "Daughter", "Wife", "Husband", "Brother", "Sister", "Neighbour", "ASHA worker"].map((r) => ({ value: r, label: r }))}
        />
        <TextInput
          label="Mobile number"
          inputMode="tel"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          error={errors.phone}
          placeholder="+91 98xxx xxxxx"
          required
        />
        <Checkbox
          className="sm:col-span-2"
          label="Send them my test and medicine reminders"
          description="By SMS in Hindi. They can stop it any time."
          checked={form.notifications}
          onChange={(v) => setForm({ ...form, notifications: v })}
        />
      </div>
      {save.error && <p className="mt-4 text-sm text-danger">{save.error.message}</p>}
      <DemoNote className="mt-5">No SMS or invite is sent. The caregiver is saved in this browser tab only.</DemoNote>
    </Modal>
  );
}
