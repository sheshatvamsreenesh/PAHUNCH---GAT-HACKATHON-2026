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
            <CartesianGrid stroke="#e3dccb" strokeDasharray="0" vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={{ stroke: "#cfc6b1" }} tick={{ fill: "#6f695e", fontSize: 12 }} />
            <YAxis domain={[40, 100]} ticks={[40, 60, 80, 100]} tickLine={false} axisLine={false} tick={{ fill: "#6f695e", fontSize: 12 }} />
            <ReferenceLine y={thresholds.good} stroke="#0b7f7b" strokeDasharray="3 3" label={{ value: `Good ${thresholds.good}`, position: "right", fill: "#3d3a34", fontSize: 11 }} />
            <ReferenceLine y={thresholds.fair} stroke="#b07a00" strokeDasharray="3 3" label={{ value: `Fair ${thresholds.fair}`, position: "right", fill: "#3d3a34", fontSize: 11 }} />
            <Tooltip
              cursor={{ stroke: "#171717", strokeWidth: 1 }}
              contentStyle={{ background: "#171717", border: "none", borderRadius: 0, color: "#fff", fontSize: 12, padding: "6px 10px" }}
              labelStyle={{ color: "rgba(255,255,255,0.7)" }}
              itemStyle={{ color: "#fff" }}
              formatter={(v) => [v, "Trust score"]}
            />
            <Line type="monotone" dataKey="score" stroke="#171717" strokeWidth={2} dot={{ r: 4, fill: "#171717", stroke: "#faf7ef", strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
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
