"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ScoreHistoryPoint } from "@/types";

/**
 * Single-series trust score over time. 2px line, recessive grid,
 * crosshair tooltip, threshold lines labelled in text (not colour alone).
 */
export function ScoreHistoryChart({
  data,
  thresholds,
  height = 220,
}: {
  data: ScoreHistoryPoint[];
  thresholds: { good: number; fair: number };
  height?: number;
}) {
  if (data.length < 2) {
    return <p className="text-sm text-muted">Not enough history yet. The score is tracked monthly after the first visit.</p>;
  }
  return (
    <figure>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 64, bottom: 0, left: -18 }}>
            <CartesianGrid stroke="var(--color-line)" strokeDasharray="0" vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={{ stroke: "var(--color-line-strong)" }} tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
            <YAxis domain={[40, 100]} ticks={[40, 60, 80, 100]} tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
            <ReferenceLine y={thresholds.good} stroke="var(--color-teal-deep)" strokeDasharray="3 3" label={{ value: `Good ${thresholds.good}`, position: "right", fill: "var(--color-ink-2)", fontSize: 11 }} />
            <ReferenceLine y={thresholds.fair} stroke="var(--color-amber-deep)" strokeDasharray="3 3" label={{ value: `Fair ${thresholds.fair}`, position: "right", fill: "var(--color-ink-2)", fontSize: 11 }} />
            <Tooltip
              cursor={{ stroke: "var(--color-ink)", strokeWidth: 1 }}
              contentStyle={{ background: "var(--color-ink)", border: "1px solid var(--color-line-strong)", borderRadius: 0, color: "var(--color-on-ink)", fontSize: 12, padding: "6px 10px" }}
              labelStyle={{ color: "var(--color-on-ink)", opacity: 0.75 }}
              itemStyle={{ color: "var(--color-on-ink)" }}
              formatter={(v) => [v, "Trust score"]}
            />
            <Line type="monotone" dataKey="score" stroke="var(--color-ink)" strokeWidth={2} dot={{ r: 4, fill: "var(--color-ink)", stroke: "var(--color-canvas)", strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-[12px] text-muted">
        <summary className="cursor-pointer">Show as table</summary>
        <table className="mt-2 w-full max-w-xs text-left">
          <tbody>
            {data.map((p) => (
              <tr key={p.month} className="border-b border-line">
                <td className="py-1">{p.month}</td>
                <td className="py-1 text-right font-semibold text-ink">{p.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
