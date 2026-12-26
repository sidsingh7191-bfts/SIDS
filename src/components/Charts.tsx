import React, { useState } from 'react';

export interface BarDatum {
  label: string;
  value: number;
  hint?: string;
}

interface BarChartProps {
  data: BarDatum[];
  height?: number;
  unit?: string;
  accentColor?: string;
}

export const SimpleBarChart: React.FC<BarChartProps> = ({
  data,
  height = 180,
  unit = '',
  accentColor = '#00C853',
}) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="w-full">
      <div className="flex items-end gap-2 sm:gap-3 w-full" style={{ height }}>
        {data.map((d, i) => {
          const pct = Math.max(d.value > 0 ? 8 : 2, (d.value / maxVal) * 100);
          const isHovered = hovered === i;
          return (
            <button
              key={d.label + i}
              type="button"
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
              className="flex-1 h-full flex flex-col justify-end items-center gap-2 group focus:outline-none focus-visible:ring-1 focus-visible:ring-[#00C853] rounded-lg"
              aria-label={`${d.label}: ${d.value}${unit}`}
            >
              <span
                className={`text-[11px] font-mono tabular-nums transition-opacity duration-150 ${
                  isHovered || d.value > 0 ? 'text-white opacity-100' : 'text-[#737373] opacity-60'
                }`}
              >
                {d.value}
                {unit}
              </span>
              <div className="w-full flex-1 flex items-end rounded-lg overflow-hidden bg-white/[0.04]">
                <div
                  className="w-full rounded-t-lg transition-all duration-300"
                  style={{
                    height: `${pct}%`,
                    backgroundColor: d.value === 0 ? 'rgba(255,255,255,0.08)' : isHovered ? '#00E676' : accentColor,
                    opacity: d.value === 0 ? 0.45 : isHovered ? 1 : 0.88,
                  }}
                />
              </div>
              <span className="text-[11px] text-[#A3A3A3] truncate w-full text-center font-medium">
                {d.label}
              </span>
            </button>
          );
        })}
      </div>
      {hovered !== null && data[hovered]?.hint && (
        <p className="mt-3 text-xs text-[#A3A3A3] text-center font-mono tabular-nums">
          {data[hovered].hint}
        </p>
      )}
    </div>
  );
};

interface BreakdownItem {
  label: string;
  count: number;
  completed: number;
}

export const HorizontalBreakdown: React.FC<{ items: BreakdownItem[] }> = ({ items }) => {
  const maxTotal = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="space-y-4">
      {items.map((item) => {
        const pct = item.count === 0 ? 0 : Math.round((item.completed / item.count) * 100);
        const widthPct = Math.max(6, (item.count / maxTotal) * 100);
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-white font-medium">{item.label}</span>
              <span className="text-xs text-[#A3A3A3] font-mono tabular-nums">
                {item.completed}/{item.count} done · {pct}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
              <div className="h-full rounded-full bg-white/15 relative" style={{ width: `${widthPct}%` }}>
                <div
                  className="h-full rounded-full bg-[#00C853] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
