import { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Flame, Trophy } from 'lucide-react';

const API_BASE = 'http://localhost:5000';
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDateLabel(dateStr) {
  const d = new Date(`${dateStr}T12:00:00+05:30`);
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

export default function GitHubActivityHeatmap() {
  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const [year, setYear] = useState(currentYear);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => {
    setLoading(true);
    const token = localStorage.getItem('cp_auth_token');
    fetch(`${API_BASE}/api/student/activity-heatmap?year=${year}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((json) => {
        if (json?.success) setData(json.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [year]);

  const { weeks, monthLabels } = useMemo(() => {
    const daysMap = data?.days || {};
    const jan1 = new Date(Date.UTC(year, 0, 1));
    const dec31 = new Date(Date.UTC(year, 11, 31));
    const startPad = jan1.getUTCDay();
    const weekCols = [];
    const months = [];
    let currentWeek = new Array(startPad).fill(null);
    let lastMonth = -1;

    for (let dt = new Date(jan1); dt <= dec31; dt.setUTCDate(dt.getUTCDate() + 1)) {
      const m = dt.getUTCMonth();
      const d = dt.getUTCDate();
      const dateStr = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (m !== lastMonth) {
        months.push({ colIndex: weekCols.length, label: MONTH_NAMES[m] });
        lastMonth = m;
      }
      const entry = daysMap[dateStr] || null;
      const total = entry?.total || 0;
      const level = total === 0 ? 0 : total === 1 ? 1 : total <= 3 ? 2 : total <= 5 ? 3 : 4;
      currentWeek.push({ dateStr, total, level, entry });
      if (currentWeek.length === 7) {
        weekCols.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null);
      weekCols.push(currentWeek);
    }
    return { weeks: weekCols, monthLabels: months };
  }, [year, data]);

  const cellColors = ['#f1f2f5', '#fef08a', '#f2b705', '#4b5563', '#0d0f12'];

  return (
    <section className="rounded-2xl border border-[#d8dbe2] bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[#c99400]" />
          <div>
            <h2 className="font-['Space_Grotesk'] text-sm font-bold" style={{ color: '#0d0f12' }}>
              Learning Contribution Heatmap (IST)
            </h2>
            <p className="text-[11px] text-[#6b7280]">
              {data?.totalActivities ?? 0} qualifying activities across {data?.totalActiveDays ?? 0} active days in {year}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-[#e4e6eb] bg-[#fafbfc] px-3 py-1 text-xs">
            <Flame className="h-3.5 w-3.5 text-[#f2b705]" />
            <span className="font-mono font-bold text-[#0d0f12]">{data?.currentStreak ?? 0}-Day Streak</span>
            <span className="text-[#8a909c]">|</span>
            <Trophy className="h-3.5 w-3.5 text-[#0d0f12]" />
            <span className="font-mono text-[#52524c]">Best {data?.longestStreak ?? 0}d</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setYear((y) => y - 1)}
              className="rounded-md border border-[#d8dbe2] p-1 hover:border-[#0d0f12]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[40px] text-center font-mono text-xs font-bold">{year}</span>
            <button
              type="button"
              disabled={year >= currentYear}
              onClick={() => setYear((y) => Math.min(currentYear, y + 1))}
              className="rounded-md border border-[#d8dbe2] p-1 hover:border-[#0d0f12] disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-28 animate-pulse rounded-xl bg-[#f1f2f5]" />
      ) : (
        <div className="overflow-x-auto pb-2">
          <div className="inline-block min-w-max">
            <div className="relative ml-7 mb-1 h-4">
              {monthLabels.map((m) => (
                <span
                  key={`${m.label}-${m.colIndex}`}
                  className="absolute font-mono text-[10px] font-semibold text-[#6b7280]"
                  style={{ left: `${m.colIndex * 14}px` }}
                >
                  {m.label}
                </span>
              ))}
            </div>
            <div className="flex gap-1.5">
              <div className="grid grid-rows-7 gap-[3px] pr-1 font-mono text-[9px] leading-[11px] text-[#8a909c]">
                <span />
                <span>Mon</span>
                <span />
                <span>Wed</span>
                <span />
                <span>Fri</span>
                <span />
              </div>
              <div className="flex gap-[3px]">
                {weeks.map((week, wi) => (
                  <div key={wi} className="grid grid-rows-7 gap-[3px]">
                    {week.map((cell, di) =>
                      cell ? (
                        <button
                          key={cell.dateStr}
                          type="button"
                          onClick={() => setSelectedDay(cell)}
                          title={`${formatDateLabel(cell.dateStr)}: ${cell.total} learning activities`}
                          className="h-[11px] w-[11px] rounded-[2px] border border-black/[0.04] transition-transform hover:scale-125"
                          style={{ backgroundColor: cellColors[cell.level] }}
                        />
                      ) : (
                        <div key={`p-${wi}-${di}`} className="h-[11px] w-[11px]" />
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Legend & Selected Day Details */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6b7280]">
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {cellColors.map((c, i) => (
            <span key={i} className="inline-block h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: c }} />
          ))}
          <span>More</span>
        </div>
        {selectedDay && (
          <div className="rounded-lg border border-[#d8dbe2] bg-[#fafbfc] px-3 py-1 text-xs text-[#0d0f12]">
            <strong>{formatDateLabel(selectedDay.dateStr)}</strong> — {selectedDay.total} activities
            {selectedDay.entry ? ` (${selectedDay.entry.lessons} lessons · ${selectedDay.entry.labs} labs · ${selectedDay.entry.projects} projects)` : ''}
          </div>
        )}
      </div>
    </section>
  );
}
