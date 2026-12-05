"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/shared/Button";
import { ChoiceGroup, SelectField, TextInput } from "@/components/shared/Form";
import { DemoNote } from "@/components/shared/Misc";
import { Modal } from "@/components/shared/Overlay";
import { useToast } from "@/components/shared/Toast";
import { useMutation } from "@/hooks/useQuery";
import { hospitalApi, type NewPatientInput } from "@/lib/api";
import type { Doctor } from "@/types";
import { addDays, today } from "@/lib/format";

const blocks = ["Muzaffarpur town", "Aurai", "Bochaha", "Gaighat", "Kanti", "Kurhani", "Marwan", "Minapur", "Motipur", "Mushahari", "Paroo", "Sakra", "Saraiya"];

const empty = (): NewPatientInput => ({
  name: "",
  age: 0,
  sex: "M",
  phone: "",
  abhaId: "",
  village: "",
  block: "",
  assignedDoctorId: "",
  admittedOn: addDays(today(), -5),
  diagnosis: "",
  caregiverName: "",
  caregiverRelation: "",
  caregiverPhone: "",
});

export function AddPatientModal({ open, onClose, doctors }: { open: boolean; onClose: () => void; doctors: Doctor[] }) {
  const [form, setForm] = useState<NewPatientInput>(empty);
  const [tried, setTried] = useState(false);
  const add = useMutation(hospitalApi.addPatient);
  const toast = useToast();
  const router = useRouter();
  const set = <K extends keyof NewPatientInput>(k: K, v: NewPatientInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  const errors: Partial<Record<keyof NewPatientInput, string>> = {};
  if (form.name.trim().length < 3) errors.name = "Enter the patient's full name.";
  if (!form.age || form.age < 1 || form.age > 120) errors.age = "Enter an age between 1 and 120.";
  if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, "").slice(-10))) errors.phone = "Enter a 10-digit mobile number.";
  if (form.abhaId && !/^\d{2}-\d{4}-\d{4}-\d{4}$/.test(form.abhaId)) errors.abhaId = "Format: 12-3456-7890-1234";
  if (!form.village.trim()) errors.village = "Enter the village or ward.";
  if (!form.block) errors.block = "Choose a block.";
  if (!form.assignedDoctorId) errors.assignedDoctorId = "Choose the treating doctor.";
  const valid = Object.keys(errors).length === 0;
  const e = (k: keyof NewPatientInput) => (tried ? errors[k] : undefined);

  const close = () => {
    setForm(empty());
    setTried(false);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      size="lg"
      title="Add a patient"
      description="Register the patient now; you can create their discharge plan next."
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button
            loading={add.pending}
            onClick={async () => {
              setTried(true);
              if (!valid) return;
              const p = await add.run({ ...form, phone: `+91 ${form.phone.replace(/\D/g, "").slice(-10)}` });
              if (p) {
                toast.show({ title: `${p.name} added`, body: "Next: create their discharge plan.", demo: true });
                close();
                router.push(`/hospital/discharge/new?patient=${p.id}`);
              }
            }}
          >
            Add and create plan
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {tried && !valid && (
          <p role="alert" className="bg-danger-soft px-4 py-3 text-[13px] text-danger">
            Check the highlighted fields.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-[1fr_110px]">
          <TextInput label="Full name" required value={form.name} onChange={(ev) => set("name", ev.target.value)} error={e("name")} autoComplete="off" />
          <TextInput label="Age" required type="number" min={1} max={120} value={form.age || ""} onChange={(ev) => set("age", Number(ev.target.value))} error={e("age")} />
        </div>
        <ChoiceGroup
          legend="Sex"
          value={form.sex}
          onChange={(v) => set("sex", v)}
          options={[
            { value: "M", label: "Male" },
            { value: "F", label: "Female" },
          ]}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Mobile number" required inputMode="tel" placeholder="98765 43210" value={form.phone} onChange={(ev) => set("phone", ev.target.value)} error={e("phone")} />
          <TextInput label="ABHA ID" hint="Optional" placeholder="12-3456-7890-1234" value={form.abhaId} onChange={(ev) => set("abhaId", ev.target.value)} error={e("abhaId")} />
          <TextInput label="Village or ward" required value={form.village} onChange={(ev) => set("village", ev.target.value)} error={e("village")} />
          <SelectField label="Block" required value={form.block} placeholder="Choose block" onChange={(ev) => set("block", ev.target.value)} error={e("block")} options={blocks.map((b) => ({ value: b, label: b }))} />
          <SelectField
            label="Treating doctor"
            required
            value={form.assignedDoctorId}
            placeholder="Choose doctor"
            onChange={(ev) => set("assignedDoctorId", ev.target.value)}
            error={e("assignedDoctorId")}
            options={doctors.map((d) => ({ value: d.id, label: `${d.name} · ${d.specialty}` }))}
          />
          <TextInput label="Admitted on" type="date" max={today()} value={form.admittedOn} onChange={(ev) => set("admittedOn", ev.target.value)} />
        </div>
        <TextInput label="Diagnosis" hint="Optional now; required in the discharge plan." value={form.diagnosis} onChange={(ev) => set("diagnosis", ev.target.value)} />
        <fieldset className="border-t border-line pt-5">
          <legend className="pr-3 text-[13px] font-semibold">Caregiver (optional)</legend>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <TextInput label="Name" value={form.caregiverName} onChange={(ev) => set("caregiverName", ev.target.value)} />
            <TextInput label="Relation" placeholder="Son, daughter…" value={form.caregiverRelation} onChange={(ev) => set("caregiverRelation", ev.target.value)} />
            <TextInput label="Mobile" inputMode="tel" value={form.caregiverPhone} onChange={(ev) => set("caregiverPhone", ev.target.value)} />
          </div>
        </fieldset>
        <DemoNote>The patient is saved to your hospital. No SMS or ABHA lookup happens yet.</DemoNote>
      </div>
    </Modal>
  );
}
