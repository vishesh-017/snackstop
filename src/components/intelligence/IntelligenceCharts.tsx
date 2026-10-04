import type {
  CategoryDemandMetric,
  LocationDemandMetric,
  TimePeriodId,
} from '../../utils/demandIntelligence';

const PIE_COLORS = [
  '#FC8019',
  '#242424',
  '#6B21A8',
  '#0F8A45',
  '#F59E0B',
  '#64748B',
];

export function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-300 bg-[#F5F5F5]/60 p-6 text-center text-xs text-neutral-500">
      {message}
    </div>
  );
}

export function HorizontalBarList({
  items,
  emptyMessage = 'No data available for the selected filters.',
}: {
  items: { label: string; subLabel?: string; value: number; displayValue: string }[];
  emptyMessage?: string;
}) {
  if (items.length === 0) {
    return <EmptyChartState message={emptyMessage} />;
  }

  const maxVal = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.round((item.value / maxVal) * 100);
        return (
          <div key={item.label} className="space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="font-bold text-[#242424] truncate block">
                  {item.label}
                </span>
                {item.subLabel && (
                  <span className="text-[11px] text-neutral-500">
                    {item.subLabel}
                  </span>
                )}
              </div>
              <span className="font-bold text-[#242424] shrink-0 tabular-nums">
                {item.displayValue}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#F5F5F5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FC8019] transition-all duration-300"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function OrderTrendLineChart({
  points,
}: {
  points: { label: string; count: number; value: number }[];
}) {
  if (points.length === 0) {
    return (
      <EmptyChartState message="No daily order trend data available yet." />
    );
  }

  const width = 520;
  const height = 180;
  const padX = 28;
  const padY = 22;
  const maxY = Math.max(1, ...points.map((p) => p.count));

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y =
      height - padY - (p.count / maxY) * (height - padY * 2);
    return { ...p, x, y };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');

  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 overflow-visible"
        role="img"
        aria-label="Daily order volume trend line chart"
      >
        {/* Horizontal reference lines */}
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="#E5E7EB"
          strokeWidth="1"
        />
        <line
          x1={padX}
          y1={padY}
          x2={width - padX}
          y2={padY}
          stroke="#F3F4F6"
          strokeDasharray="4 4"
          strokeWidth="1"
        />

        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke="#FC8019"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
        )}

        {coords.map((c) => (
          <g key={c.label}>
            <circle
              cx={c.x}
              cy={c.y}
              r="5"
              fill="#FFFFFF"
              stroke="#FC8019"
              strokeWidth="2.5"
            />
            <text
              x={c.x}
              y={c.y - 10}
              textAnchor="middle"
              className="fill-[#242424] text-[10px] font-bold"
            >
              {c.count}
            </text>
            <text
              x={c.x}
              y={height - 4}
              textAnchor="middle"
              className="fill-neutral-500 text-[10px]"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function CategoryPieChart({
  categories,
}: {
  categories: CategoryDemandMetric[];
}) {
  if (categories.length === 0) {
    return (
      <EmptyChartState message="No category distribution data available yet." />
    );
  }

  const total = Math.max(
    1,
    categories.reduce((s, c) => s + c.unitsSold, 0)
  );
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  const segments = categories.reduce<
    Array<
      CategoryDemandMetric & {
        color: string;
        strokeDasharray: string;
        strokeDashoffset: number;
        endFraction: number;
      }
    >
  >((acc, cat, idx) => {
    const startFraction = idx === 0 ? 0 : acc[idx - 1].endFraction;
    const fraction = cat.unitsSold / total;
    acc.push({
      ...cat,
      color: PIE_COLORS[idx % PIE_COLORS.length],
      strokeDasharray: `${fraction * circumference} ${circumference}`,
      strokeDashoffset: -startFraction * circumference,
      endFraction: startFraction + fraction,
    });
    return acc;
  }, []);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <svg
        width="148"
        height="148"
        viewBox="0 0 148 148"
        className="shrink-0"
        role="img"
        aria-label="Category demand pie chart"
      >
        <g transform="rotate(-90 74 74)">
          {segments.map((seg) => (
            <circle
              key={seg.category}
              cx="74"
              cy="74"
              r={radius}
              fill="transparent"
              stroke={seg.color}
              strokeWidth="26"
              strokeDasharray={seg.strokeDasharray}
              strokeDashoffset={seg.strokeDashoffset}
            />
          ))}
        </g>
        <text
          x="74"
          y="71"
          textAnchor="middle"
          className="fill-[#242424] text-base font-extrabold"
        >
          {total}
        </text>
        <text
          x="74"
          y="86"
          textAnchor="middle"
          className="fill-neutral-500 text-[10px] font-semibold"
        >
          units
        </text>
      </svg>

      <div className="flex-1 w-full space-y-2 text-xs">
        {segments.map((seg) => (
          <div
            key={seg.category}
            className="flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-3 h-3 rounded-sm shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="font-semibold text-[#242424] truncate">
                {seg.category}
              </span>
            </div>
            <span className="font-bold text-neutral-600 tabular-nums shrink-0">
              {seg.sharePercent}% ({seg.unitsSold})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const HEATMAP_PERIODS: { id: TimePeriodId; label: string }[] = [
  { id: 'early-morning', label: '7–9 AM' },
  { id: 'breakfast', label: '9–11 AM' },
  { id: 'lunch', label: '11 AM–2 PM' },
  { id: 'afternoon', label: '2–5 PM' },
  { id: 'evening', label: '5–8 PM' },
];

export function LocationTimeHeatmap({
  locations,
}: {
  locations: LocationDemandMetric[];
}) {
  if (locations.length === 0) {
    return (
      <EmptyChartState message="No location demand records available yet." />
    );
  }

  const maxCell = Math.max(
    1,
    ...locations.flatMap((l) =>
      HEATMAP_PERIODS.map((p) => l.periodCounts[p.id] ?? 0)
    )
  );

  const cellStyle = (count: number) => {
    if (count === 0) return 'bg-[#F5F5F5] text-neutral-400';
    const ratio = count / maxCell;
    if (ratio >= 0.75) return 'bg-[#FC8019] text-white font-extrabold';
    if (ratio >= 0.4) return 'bg-[#FC8019]/50 text-[#242424] font-bold';
    return 'bg-[#FFF8F2] border border-[#FC8019]/30 text-[#242424] font-semibold';
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 border-b border-neutral-200">
            <th className="py-2.5 pr-3">Campus Location</th>
            {HEATMAP_PERIODS.map((p) => (
              <th key={p.id} className="py-2.5 px-2 text-center">
                {p.label}
              </th>
            ))}
            <th className="py-2.5 pl-3 text-right">Call Reqs</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {locations.map((loc) => (
            <tr key={loc.locationName}>
              <td className="py-2.5 pr-3 font-bold text-[#242424]">
                {loc.locationName}
              </td>
              {HEATMAP_PERIODS.map((p) => {
                const count = loc.periodCounts[p.id] ?? 0;
                return (
                  <td key={p.id} className="py-2 px-1.5 text-center">
                    <span
                      className={`inline-flex items-center justify-center min-w-[36px] h-7 px-2 rounded-lg tabular-nums ${cellStyle(
                        count
                      )}`}
                    >
                      {count}
                    </span>
                  </td>
                );
              })}
              <td className="py-2.5 pl-3 text-right font-bold text-[#6B21A8] tabular-nums">
                {loc.callRequestCount}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
