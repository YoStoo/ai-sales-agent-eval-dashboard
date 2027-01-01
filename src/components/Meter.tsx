"use client";

import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";

export function Meter({
  value,
  max = 100,
  tone = "b",
}: {
  value: number;
  max?: number;
  tone?: "a" | "b";
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setReady(true);
      return;
    }
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const ratio = Math.max(0, Math.min(1, max === 0 ? 0 : value / max));
  return (
    <div className={`meter meter-${tone}`} aria-hidden="true">
      <span style={{ transform: `scaleX(${ready ? ratio : 0})` }} />
    </div>
  );
}
