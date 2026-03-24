"use client";

import { useState, useMemo } from "react";
import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  subWeeks,
  subMonths,
  format,
} from "date-fns";

interface DateRange {
  start: Date;
  end: Date;
}

interface DateRangePickerProps {
  value?: DateRange;
  onChange: (range: DateRange) => void;
}

interface Preset {
  label: string;
  getRange: () => DateRange;
}

export default function DateRangePicker({
  value,
  onChange,
}: DateRangePickerProps) {
  const today = useMemo(() => new Date(), []);

  const [startStr, setStartStr] = useState(
    value ? format(value.start, "yyyy-MM-dd") : format(today, "yyyy-MM-dd")
  );
  const [endStr, setEndStr] = useState(
    value ? format(value.end, "yyyy-MM-dd") : format(today, "yyyy-MM-dd")
  );

  const presets: Preset[] = useMemo(
    () => [
      {
        label: "오늘",
        getRange: () => ({ start: startOfDay(today), end: endOfDay(today) }),
      },
      {
        label: "이번 주",
        getRange: () => ({
          start: startOfWeek(today, { weekStartsOn: 1 }),
          end: endOfWeek(today, { weekStartsOn: 1 }),
        }),
      },
      {
        label: "이번 달",
        getRange: () => ({
          start: startOfMonth(today),
          end: endOfMonth(today),
        }),
      },
      {
        label: "지난 주",
        getRange: () => {
          const lastWeek = subWeeks(today, 1);
          return {
            start: startOfWeek(lastWeek, { weekStartsOn: 1 }),
            end: endOfWeek(lastWeek, { weekStartsOn: 1 }),
          };
        },
      },
      {
        label: "지난 달",
        getRange: () => {
          const lastMonth = subMonths(today, 1);
          return {
            start: startOfMonth(lastMonth),
            end: endOfMonth(lastMonth),
          };
        },
      },
    ],
    [today]
  );

  const applyPreset = (preset: Preset) => {
    const range = preset.getRange();
    setStartStr(format(range.start, "yyyy-MM-dd"));
    setEndStr(format(range.end, "yyyy-MM-dd"));
    onChange(range);
  };

  const handleStartChange = (val: string) => {
    setStartStr(val);
    if (val && endStr) {
      onChange({ start: new Date(val), end: new Date(endStr) });
    }
  };

  const handleEndChange = (val: string) => {
    setEndStr(val);
    if (startStr && val) {
      onChange({ start: new Date(startStr), end: new Date(val) });
    }
  };

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex items-end gap-2">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            시작일
          </label>
          <input
            type="date"
            value={startStr}
            onChange={(e) => handleStartChange(e.target.value)}
            className="block rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <span className="pb-2 text-gray-400">~</span>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            종료일
          </label>
          <input
            type="date"
            value={endStr}
            onChange={(e) => handleEndChange(e.target.value)}
            className="block rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>
      <div className="flex gap-1.5">
        {presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => applyPreset(preset)}
            className="rounded-md border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}
