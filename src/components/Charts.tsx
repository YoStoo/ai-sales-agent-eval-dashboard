"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { prefersReducedMotion } from "@/lib/motion";
import { CATEGORY_LABELS, ROOT_CAUSE_LABELS, type Category, type FailureRootCause } from "@/lib/types";

function useChartMotion() {
  const [motion, setMotion] = useState({ ready: false, animate: false });
  useEffect(() => {
    setMotion({ ready: true, animate: !prefersReducedMotion() });
  }, []);
  return motion;
}

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  "Coverage and policy rules": "Coverage",
  "Customer objections": "Objections",
  "Edge cases": "Edge cases",
  "Escalation handoffs": "Escalation",
  "Pricing and discounts": "Pricing",
};

function useCompactChart() {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 720px)");
    const update = () => setCompact(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return compact;
}

interface CategoryScoreRow {
  category: string;
  prompt_code: string;
  avg_score: number;
}

interface FailureRow {
  prompt_code: string;
  root_cause: string;
  failure_count: number;
}

const tooltipStyle = {
  background: "#11151b",
  border: "1px solid #2a323d",
  borderRadius: 8,
  color: "#e7edf3",
};

function wrapLabel(value: string, max = 12): string[] {
  const words = value.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > max && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function CategoryTick({
  x = 0,
  y = 0,
  payload,
  compact = false,
}: {
  x?: number;
  y?: number;
  payload?: { value: string };
  compact?: boolean;
}) {
  const lines = wrapLabel(payload?.value ?? "", compact ? 10 : 12);
  const size = compact ? 10 : 11;
  return (
    <g transform={`translate(${x},${y})`}>
      {lines.map((line, index) => (
        <text key={line} x={0} y={0} dy={12 + index * 12} textAnchor="middle" fill="#93a0ae" fontSize={size}>
          {line}
        </text>
      ))}
    </g>
  );
}

export function CategoryChart({ rows, motionKey }: { rows: CategoryScoreRow[]; motionKey: string }) {
  const motion = useChartMotion();
  const compact = useCompactChart();
  const categories = [...new Set(rows.map((row) => row.category))];
  const data = categories.map((category) => ({
    category: compact
      ? SHORT_CATEGORY_LABELS[CATEGORY_LABELS[category as Category] ?? category] ?? CATEGORY_LABELS[category as Category] ?? category
      : CATEGORY_LABELS[category as Category] ?? category,
    "Prompt A": Number(rows.find((row) => row.category === category && row.prompt_code === "A")?.avg_score ?? 0),
    "Prompt B": Number(rows.find((row) => row.category === category && row.prompt_code === "B")?.avg_score ?? 0),
  }));

  return (
    <div className="chart-wrap" role="img" aria-label="Average overall score by scenario category for Prompt A and Prompt B">
      <div className="chart-scroll">
      <ResponsiveContainer>
        <BarChart key={`${motionKey}-${motion.ready}-${motion.animate}`} data={data} margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
          <CartesianGrid stroke="#2a323d" vertical={false} />
          <XAxis dataKey="category" tick={<CategoryTick compact={compact} />} interval={0} height={compact ? 44 : 52} />
          <YAxis domain={[0, 5]} tick={{ fill: "#93a0ae", fontSize: 11 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend verticalAlign="bottom" height={28} />
          <Bar dataKey="Prompt A" fill="#9aa8b6" radius={[4, 4, 0, 0]} isAnimationActive={motion.animate} animationDuration={700} />
          <Bar dataKey="Prompt B" fill="#3dbea0" radius={[4, 4, 0, 0]} isAnimationActive={motion.animate} animationDuration={820} />
        </BarChart>
      </ResponsiveContainer>
      </div>
    </div>
  );
}

export function FailureChart({ rows, motionKey }: { rows: FailureRow[]; motionKey: string }) {
  const motion = useChartMotion();
  const causes = [...new Set(rows.map((row) => row.root_cause))];
  const data = causes.map((cause) => ({
    cause: ROOT_CAUSE_LABELS[cause as FailureRootCause] ?? cause,
    "Prompt A": Number(rows.find((row) => row.root_cause === cause && row.prompt_code === "A")?.failure_count ?? 0),
    "Prompt B": Number(rows.find((row) => row.root_cause === cause && row.prompt_code === "B")?.failure_count ?? 0),
  }));

  return (
    <div className="chart-wrap" role="img" aria-label="Failure root-cause counts for Prompt A and Prompt B">
      <div className="chart-scroll">
      <ResponsiveContainer>
        <BarChart key={`${motionKey}-${motion.ready}-${motion.animate}`} data={data} layout="vertical" margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
          <CartesianGrid stroke="#2a323d" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fill: "#93a0ae", fontSize: 11 }} />
          <YAxis type="category" dataKey="cause" width={128} tick={{ fill: "#93a0ae", fontSize: 11 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend verticalAlign="bottom" height={28} />
          <Bar dataKey="Prompt A" fill="#9aa8b6" radius={[0, 4, 4, 0]} isAnimationActive={motion.animate} animationDuration={700} />
          <Bar dataKey="Prompt B" fill="#3dbea0" radius={[0, 4, 4, 0]} isAnimationActive={motion.animate} animationDuration={820} />
        </BarChart>
      </ResponsiveContainer>
      </div>
    </div>
  );
}
