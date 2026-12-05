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
      <h2 className="heading text-[20px]">Developer settings</h2>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">
        For reviewing loading and error screens in this browser. Resetting restores the synthetic seed data for everyone
        and needs a signed-in Pahunch admin.
      </p>
      <div className="mt-5 space-y-4">
        <Checkbox
          label="Simulate a slow network"
          description="Adds about 2 seconds before each request."
          checked={slow}
          onChange={(v) => {
            setSlow(v);
            setDemoSettings({ latencyMs: v ? 2200 : 0 });
          }}
        />
        <Checkbox
          label="Simulate network errors"
          description="Requests fail before reaching the server, so you can see error states."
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
        onClick={async () => {
          try {
            await resetDemo();
            toast.show({ title: "Demo data reset", body: "All portals are back to the starting data." });
          } catch (e) {
            toast.show({ title: "Could not reset", body: (e as Error).message, tone: "error" });
          }
        }}
      >
        Reset demo data
      </Button>
    </div>
  );
}
