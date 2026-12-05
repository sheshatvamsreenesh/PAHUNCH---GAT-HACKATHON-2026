"use client";

import { useEffect, useState } from "react";
import { getDemoSettings, resetDemo, setDemoSettings } from "@/lib/api";
import { Button } from "./Button";
import { Checkbox } from "./Form";
import { useToast } from "./Toast";

/** Prototype-only controls for showing loading and error states. */
export function DemoSettingsPanel() {
  const toast = useToast();
  const [errors, setErrors] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const s = getDemoSettings();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setErrors(s.simulateErrors);
    setSlow(s.latencyMs > 1000);
  }, []);

  return (
    <div className="bg-panel p-5">
      <h2 className="heading text-[20px]">Prototype settings</h2>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">
        For reviewing loading and error screens. Data access lives in <code className="text-ink">src/lib/api</code> and
        returns mock data until the backend is connected.
      </p>
      <div className="mt-5 space-y-4">
        <Checkbox
          label="Simulate a slow network"
          description="Every request waits about 2 seconds."
          checked={slow}
          onChange={(v) => {
            setSlow(v);
            setDemoSettings({ latencyMs: v ? 2200 : 320 });
          }}
        />
        <Checkbox
          label="Simulate network errors"
          description="Every request fails, so you can see error states."
          checked={errors}
          onChange={(v) => {
            setErrors(v);
            setDemoSettings({ simulateErrors: v });
          }}
        />
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="mt-6"
        onClick={() => {
          resetDemo();
          toast.show({ title: "Demo data reset", body: "All portals are back to the starting data." });
        }}
      >
        Reset demo data
      </Button>
    </div>
  );
}
