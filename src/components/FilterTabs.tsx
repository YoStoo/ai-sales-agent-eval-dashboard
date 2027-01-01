"use client";

import { useLayoutEffect, useRef, useState } from "react";

export function FilterTabs({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ id: string; label: string }>;
  label: string;
}) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState({ x: 0, y: 0, width: 0, height: 0 });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const measure = () => {
      const active = list.querySelector<HTMLButtonElement>(`[data-filter="${value}"]`);
      if (!active) return;
      setIndicator({
        x: active.offsetLeft,
        y: active.offsetTop,
        width: active.offsetWidth,
        height: active.offsetHeight,
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [value, options]);

  return (
    <div className="filter-tabs" role="tablist" aria-label={label} ref={listRef}>
      <span
        className="filter-tabs-indicator"
        aria-hidden="true"
        style={{
          transform: `translate3d(${indicator.x}px, ${indicator.y}px, 0)`,
          width: indicator.width,
          height: indicator.height,
        }}
      />
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="tab"
          data-filter={option.id}
          aria-selected={value === option.id}
          className={value === option.id ? "is-active" : ""}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
