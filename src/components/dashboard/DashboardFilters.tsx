"use client";

import { useState } from "react";
import DateRangePicker from "@/components/ui/DateRangePicker";
import Select from "@/components/ui/Select";

interface DateRange {
  start: Date;
  end: Date;
}

export interface FilterValues {
  dateRange: DateRange;
  channel: string;
  periodUnit: "daily" | "weekly" | "monthly";
}

interface DashboardFiltersProps {
  channels: string[];
  onFilterChange: (filters: FilterValues) => void;
}

const periodOptions = [
  { value: "daily", label: "일간" },
  { value: "weekly", label: "주간" },
  { value: "monthly", label: "월간" },
];

export default function DashboardFilters({
  channels,
  onFilterChange,
}: DashboardFiltersProps) {
  const [filters, setFilters] = useState<FilterValues>({
    dateRange: { start: new Date(), end: new Date() },
    channel: "",
    periodUnit: "monthly",
  });

  const channelOptions = [
    { value: "", label: "전체 채널" },
    ...channels.map((ch) => ({ value: ch, label: ch })),
  ];

  const handleDateChange = (range: DateRange) => {
    const next = { ...filters, dateRange: range };
    setFilters(next);
    onFilterChange(next);
  };

  const handleChannelChange = (value: string) => {
    const next = { ...filters, channel: value };
    setFilters(next);
    onFilterChange(next);
  };

  const handlePeriodChange = (value: string) => {
    const next = { ...filters, periodUnit: value as FilterValues["periodUnit"] };
    setFilters(next);
    onFilterChange(next);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-4">
      <div className="flex flex-wrap items-end gap-4">
        <DateRangePicker value={filters.dateRange} onChange={handleDateChange} />
        <div className="w-40">
          <Select
            label="채널"
            options={channelOptions}
            value={filters.channel}
            onChange={(e) => handleChannelChange(e.target.value)}
          />
        </div>
        <div className="flex items-end gap-1">
          {periodOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => handlePeriodChange(opt.value)}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                filters.periodUnit === opt.value
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
