import React from 'react';
import { Calendar, X } from 'lucide-react';

export type DateRangePreset = 'all' | '7d' | '30d' | '90d' | 'custom';

export interface DateRangeValue {
  preset: DateRangePreset;
  startDate: string; // YYYY-MM-DD or ''
  endDate: string; // YYYY-MM-DD or ''
}

interface DateRangeFilterProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  isLight: boolean;
}

export const getLocalDateString = (date: Date = new Date()): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const computePresetDates = (
  preset: Exclude<DateRangePreset, 'custom'>
): { startDate: string; endDate: string } => {
  if (preset === 'all') {
    return { startDate: '', endDate: '' };
  }
  const end = new Date();
  const start = new Date();
  const days = preset === '7d' ? 6 : preset === '30d' ? 29 : 89;
  start.setDate(end.getDate() - days);
  return {
    startDate: getLocalDateString(start),
    endDate: getLocalDateString(end),
  };
};

export const formatDateRangeLabel = (value: DateRangeValue): string => {
  if (value.preset === 'all' && !value.startDate && !value.endDate) {
    return 'All Recorded History';
  }
  const fmt = (iso: string) => {
    if (!iso) return '';
    const d = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  if (value.startDate && value.endDate) {
    return `${fmt(value.startDate)} – ${fmt(value.endDate)}`;
  }
  if (value.startDate) {
    return `From ${fmt(value.startDate)}`;
  }
  if (value.endDate) {
    return `Up to ${fmt(value.endDate)}`;
  }
  return 'Custom Period';
};

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  value,
  onChange,
  isLight,
}) => {
  const presets: Array<{ id: Exclude<DateRangePreset, 'custom'>; label: string }> = [
    { id: 'all', label: 'All Time' },
    { id: '7d', label: 'Last 7D' },
    { id: '30d', label: 'Last 30D' },
    { id: '90d', label: 'Last 90D' },
  ];

  const handlePresetClick = (preset: Exclude<DateRangePreset, 'custom'>) => {
    const range = computePresetDates(preset);
    onChange({
      preset,
      startDate: range.startDate,
      endDate: range.endDate,
    });
  };

  const handleStartChange = (nextStart: string) => {
    const nextEnd =
      value.endDate && nextStart && nextStart > value.endDate ? nextStart : value.endDate;
    onChange({
      preset: !nextStart && !nextEnd ? 'all' : 'custom',
      startDate: nextStart,
      endDate: nextEnd,
    });
  };

  const handleEndChange = (nextEnd: string) => {
    const nextStart =
      value.startDate && nextEnd && nextEnd < value.startDate ? nextEnd : value.startDate;
    onChange({
      preset: !nextStart && !nextEnd ? 'all' : 'custom',
      startDate: nextStart,
      endDate: nextEnd,
    });
  };

  const handleClear = () => {
    onChange({ preset: 'all', startDate: '', endDate: '' });
  };

  const hasRange = Boolean(value.startDate || value.endDate);

  return (
    <div
      className={`pt-3 mt-1 border-t flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0 max-w-full ${
        isLight ? 'border-zinc-200' : 'border-zinc-800/80'
      }`}
    >
      {/* Left: Label + Quick Preset Segmented Buttons */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 min-w-0 max-w-full">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold whitespace-nowrap shrink-0">
          <Calendar className={`w-3.5 h-3.5 ${isLight ? 'text-amber-700' : 'text-amber-400'}`} />
          <span className={isLight ? 'text-zinc-800' : 'text-zinc-200'}>Study Period</span>
        </div>

        <div
          role="group"
          aria-label="Study Period Presets"
          className={`flex flex-wrap items-center gap-1 p-1 rounded-xl border max-w-full ${
            isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
          }`}
        >
          {presets.map((p) => {
            const active = value.preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetClick(p.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? isLight
                      ? 'bg-amber-600 text-[#fdfbf7] shadow-sm'
                      : 'bg-amber-500 text-zinc-950'
                    : isLight
                    ? 'text-zinc-600 hover:text-zinc-900'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <span
          className={`text-[11px] font-mono tabular-nums ${
            isLight ? 'text-zinc-500' : 'text-zinc-400'
          }`}
        >
          {formatDateRangeLabel(value)}
        </span>
      </div>

      {/* Right: Custom From / To Date Pickers */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-mono min-w-0 max-w-full">
        <label className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
          <span className={isLight ? 'text-zinc-500' : 'text-zinc-400'}>From</span>
          <input
            type="date"
            aria-label="Study Period Start Date"
            value={value.startDate}
            max={value.endDate || undefined}
            onChange={(e) => handleStartChange(e.target.value)}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-mono tabular-nums focus:outline-none focus:border-amber-500 min-w-0 max-w-full ${
              value.startDate
                ? isLight
                  ? 'bg-amber-50 border-amber-400 text-amber-900 font-semibold'
                  : 'bg-amber-500/15 border-amber-500/50 text-amber-300 font-semibold'
                : isLight
                ? 'bg-zinc-50 border-zinc-300 text-zinc-800'
                : 'bg-zinc-950 border-zinc-800 text-zinc-200'
            }`}
          />
        </label>

        <label className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
          <span className={isLight ? 'text-zinc-500' : 'text-zinc-400'}>To</span>
          <input
            type="date"
            aria-label="Study Period End Date"
            value={value.endDate}
            min={value.startDate || undefined}
            onChange={(e) => handleEndChange(e.target.value)}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-mono tabular-nums focus:outline-none focus:border-amber-500 min-w-0 max-w-full ${
              value.endDate
                ? isLight
                  ? 'bg-amber-50 border-amber-400 text-amber-900 font-semibold'
                  : 'bg-amber-500/15 border-amber-500/50 text-amber-300 font-semibold'
                : isLight
                ? 'bg-zinc-50 border-zinc-300 text-zinc-800'
                : 'bg-zinc-950 border-zinc-800 text-zinc-200'
            }`}
          />
        </label>

        {hasRange && (
          <button
            type="button"
            onClick={handleClear}
            title="Clear custom date range"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isLight
                ? 'bg-zinc-100 hover:bg-zinc-200 border-zinc-300 text-zinc-700'
                : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-zinc-300'
            }`}
          >
            <X className="w-3 h-3" />
            <span>Clear</span>
          </button>
        )}
      </div>
    </div>
  );
};
