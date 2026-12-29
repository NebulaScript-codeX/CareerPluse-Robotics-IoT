interface Series {
  label: string;
  color: string;
  values: number[];
}

interface SparkChartProps {
  title: string;
  unit?: string;
  min: number;
  max: number;
  series: Series[];
  threshold?: { value: number; label: string; color?: string };
  height?: number;
}

export function SparkChart({
  title,
  unit = '',
  min,
  max,
  series,
  threshold,
  height = 88,
}: SparkChartProps) {
  const width = 320;
  const padX = 8;
  const padY = 10;
  const span = Math.max(max - min, 0.0001);

  const toY = (v: number) =>
    padY + (1 - Math.max(0, Math.min(1, (v - min) / span))) * (height - padY * 2);

  const toPath = (values: number[]) => {
    if (values.length === 0) return '';
    if (values.length === 1) {
      const y = toY(values[0]);
      return `M ${padX} ${y} L ${width - padX} ${y}`;
    }
    return values
      .map((v, i) => {
        const x = padX + (i / (values.length - 1)) * (width - padX * 2);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${toY(v).toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <div className="bg-white border border-[#d8dce3] rounded-[4px] px-2.5 py-2">
      <div className="flex items-center justify-between mb-1 gap-2">
        <span className="text-[10.5px] font-semibold text-[#14171d] truncate tracking-tight">
          {title}
        </span>
        <div className="flex items-center gap-2.5 shrink-0">
          {series.map((s) => {
            const latest = s.values[s.values.length - 1] ?? 0;
            return (
              <span
                key={s.label}
                className="font-mono-tech text-[9.5px] text-[#5a6270] flex items-center gap-1"
              >
                <span
                  className="w-2 h-0.5 inline-block"
                  style={{ backgroundColor: s.color }}
                />
                {s.label}:{' '}
                <strong className="text-[#14171d]">
                  {latest.toFixed(1)}
                  {unit}
                </strong>
              </span>
            );
          })}
        </div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block">
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={padX}
            y1={padY + f * (height - padY * 2)}
            x2={width - padX}
            y2={padY + f * (height - padY * 2)}
            stroke="#e8ecf1"
            strokeWidth="1"
          />
        ))}
        {threshold && (
          <>
            <line
              x1={padX}
              y1={toY(threshold.value)}
              x2={width - padX}
              y2={toY(threshold.value)}
              stroke={threshold.color ?? '#c23030'}
              strokeWidth="1"
              strokeDasharray="4 3"
            />
            <text
              x={width - padX - 2}
              y={Math.max(9, toY(threshold.value) - 3)}
              textAnchor="end"
              fontSize="8.5"
              fill={threshold.color ?? '#c23030'}
              fontFamily="JetBrains Mono, monospace"
            >
              {threshold.label}
            </text>
          </>
        )}
        {series.map((s) => (
          <path
            key={s.label}
            d={toPath(s.values)}
            fill="none"
            stroke={s.color}
            strokeWidth="1.8"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
      </svg>
    </div>
  );
}
