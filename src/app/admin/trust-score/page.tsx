"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Info, RotateCcw } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/Badge";
import { CellStack, DataTable } from "@/components/shared/DataTable";
import { DemoNote, ProgressBar, TrustScoreTile } from "@/components/shared/Misc";
import { QueryView } from "@/components/shared/States";
import { PageHeader, Panel, SectionHeading, SplitLayout } from "@/components/shared/Surfaces";
import { useToast } from "@/components/shared/Toast";
import { ScoreHistoryChart } from "@/components/admin/ScoreHistoryChart";
import { useMutation, useQuery } from "@/hooks/useQuery";
import { adminApi } from "@/lib/api";
import type { TrustComponentScores } from "@/types";
import { cn, formatDate } from "@/lib/format";
import { scoreTone, verificationStatus } from "@/lib/status";

type Weights = Record<keyof TrustComponentScores, number>;

const sourceLabel = {
  automated: "Calculated from listings",
  "centre-entered": "Entered by centre",
  "team-verified": "Checked by our team",
  patients: "From patients",
};

export default function TrustScorePage() {
  const q = useQuery(() => adminApi.getTrustOverview(), []);
  const [weights, setWeights] = useState<Weights | null>(null);
  const [selected, setSelected] = useState<string>("");
  const save = useMutation(adminApi.saveTrustWeights);
  const toast = useToast();

  const saved = useMemo(() => {
    if (!q.data) return null;
    return Object.fromEntries(q.data.model.components.map((c) => [c.key, c.weight])) as Weights;
  }, [q.data]);

  useEffect(() => {
    // Initialise the editable copy once the model arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved && !weights) setWeights(saved);
  }, [saved, weights]);

  return (
    <div className="pt-2 lg:pt-4">
      <PageHeader
        title="How the trust score works"
        description="One number from 0 to 100 for each centre, built from five parts. The weights below are illustrative and can be tuned. Patients see the same explanation in plain words."
      />
      <QueryView query={q}>
        {(d) => {
          const w = weights ?? saved!;
          const sum = Object.values(w).reduce((s, x) => s + x, 0);
          const dirty = saved && Object.keys(w).some((k) => w[k as keyof Weights] !== saved[k as keyof Weights]);
          const centre = d.centres.find((c) => c.id === selected) ?? d.centres[0];

          return (
            <SplitLayout
              main={
                <div className="space-y-14">
                  <section>
                    <SectionHeading title="Weights" kicker={`Model ${d.model.version} · updated ${formatDate(d.model.updatedAt, "medium")}`} />
                    <ol className="divide-y divide-line border-y border-line">
                      {d.model.components.map((comp, i) => (
                        <li key={comp.key} className="grid gap-4 py-5 sm:grid-cols-[1fr_220px] sm:items-center">
                          <div className="flex gap-4">
                            <span className="num pt-0.5 text-[13px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                            <div>
                              <div className="heading text-[19px]">{comp.label}</div>
                              <p className="mt-1 text-[13px] text-ink-2">{comp.description}</p>
                              <span className="mt-1.5 inline-block text-[12px] text-muted">{sourceLabel[comp.source]}</span>
                            </div>
                          </div>
                          <label className="flex items-center gap-3">
                            <span className="sr-only">Weight for {comp.label}</span>
                            <input
                              type="range"
                              min={0}
                              max={50}
                              step={5}
                              value={w[comp.key]}
                              onChange={(e) => setWeights({ ...w, [comp.key]: Number(e.target.value) })}
                              className="h-2 flex-1 accent-ink"
                            />
                            <span className="num w-14 text-right text-[26px]">{w[comp.key]}</span>
                          </label>
                        </li>
                      ))}
                    </ol>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                      <div className={cn("text-sm", sum === 100 ? "text-ink-2" : "font-semibold text-danger")}>
                        Total {sum} / 100{sum !== 100 && " · weights must add up to 100 before saving"}
                      </div>
                      <div className="flex gap-3">
                        <Button variant="ghost" icon={<RotateCcw className="size-4" />} disabled={!dirty} onClick={() => setWeights(saved)}>
                          Undo changes
                        </Button>
                        <Button
                          disabled={!dirty || sum !== 100}
                          loading={save.pending}
                          onClick={async () => {
                            if (await save.run(w)) toast.show({ title: "Weights saved for this tab", body: "Every centre's score was recalculated.", demo: true });
                          }}
                        >
                          Save weights
                        </Button>
                      </div>
                    </div>
                    <DemoNote className="mt-3">Changing weights here only recalculates scores in this browser tab.</DemoNote>
                  </section>

                  <section>
                    <SectionHeading title="Every centre" kicker={dirty ? "Preview column shows scores with your unsaved weights" : "Select a row to see its history"} />
                    <DataTable
                      minWidth={800}
                      rows={d.centres}
                      rowKey={(c) => c.id}
                      onRowClick={(c) => setSelected(c.id)}
                      rowClassName={(c) => (c.id === centre?.id ? "bg-panel/70" : undefined)}
                      columns={[
                        { key: "n", header: "Centre", render: (c) => <CellStack primary={c.name} secondary={c.block} /> },
                        {
                          key: "s",
                          header: "Score",
                          render: (c) => {
                            const preview = adminApi.previewScore(c.componentScores, w);
                            return (
                              <span className="num text-[20px]">
                                {c.trustScore}
                                {dirty && preview !== c.trustScore && (
                                  <span className={cn("ml-2 text-[13px]", preview > c.trustScore ? "text-teal-deep" : "text-danger")}>→ {preview}</span>
                                )}
                              </span>
                            );
                          },
                        },
                        { key: "v", header: "Verification", render: (c) => <StatusBadge meta={verificationStatus[c.verificationStatus]} /> },
                        { key: "l", header: "Last check", render: (c) => (c.lastVisit ? formatDate(c.lastVisit) : "Never") },
                        { key: "r", header: "Verified reviews", render: (c) => <span className="tabular-nums">{c.verifiedReviews}</span> },
                        {
                          key: "u",
                          header: "Open complaints",
                          render: (c) => <span className={cn("tabular-nums", c.unresolved > 0 && "font-semibold text-amber-deep")}>{c.unresolved}</span>,
                        },
                      ]}
                    />
                  </section>
                </div>
              }
              aside={
                centre && (
                  <div className="space-y-8 lg:sticky lg:top-24">
                    <div className="flex items-start gap-4">
                      <TrustScoreTile score={dirty ? adminApi.previewScore(centre.componentScores, w) : centre.trustScore} size="lg" />
                      <div className="pt-1">
                        <Link href={`/admin/centres/${centre.id}`} className="heading text-[21px] hover:underline">
                          {centre.name}
                        </Link>
                        <div className="text-[13px] text-muted">{centre.block}</div>
                        {dirty && <div className="mt-1 text-[12px] font-semibold text-amber-deep">Preview with unsaved weights</div>}
                      </div>
                    </div>
                    <div className="space-y-3.5">
                      {d.model.components.map((comp) => {
                        const s = centre.componentScores[comp.key];
                        return (
                          <div key={comp.key}>
                            <div className="mb-1.5 flex justify-between gap-3 text-[13px]">
                              <span className="text-ink-2">{comp.label}</span>
                              <span className="tabular-nums">
                                <b>{s}</b>
                                <span className="text-muted"> · {((s * w[comp.key]) / 100).toFixed(1)} pts</span>
                              </span>
                            </div>
                            <ProgressBar value={s} tone={scoreTone(s)} label={comp.label} />
                          </div>
                        );
                      })}
                    </div>
                    <div>
                      <div className="mb-2 text-[13px] font-semibold">Score history</div>
                      <ScoreHistoryChart data={centre.scoreHistory} thresholds={d.model.thresholds} height={180} />
                    </div>
                    <Panel className="flex gap-3 text-[13px] text-ink-2">
                      <Info className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden />
                      <span>
                        Complaints count only once they are resolved and upheld. An open complaint never lowers a score by itself.
                        Thresholds: good from {d.model.thresholds.good}, fair from {d.model.thresholds.fair}.
                      </span>
                    </Panel>
                  </div>
                )
              }
            />
          );
        }}
      </QueryView>
    </div>
  );
}
