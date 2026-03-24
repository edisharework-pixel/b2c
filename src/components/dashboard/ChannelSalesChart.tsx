"use client";

import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { formatCompact, formatPercent } from "@/lib/utils/format";

interface ChannelSalesData {
  channelName: string;
  revenue: number;
  cost: number;
  profit: number;
  profitRate: number;
}

interface ChannelSalesChartProps {
  data: ChannelSalesData[];
}

const CHANNEL_COLORS: Record<string, string> = {
  "쿠팡": "#3b82f6",
  "네이버": "#22c55e",
  "11번가": "#f59e0b",
  "G마켓": "#8b5cf6",
  "카카오": "#ec4899",
  "자사몰": "#6366f1",
  "오프라인": "#64748b",
};

function getBarColor(name: string): string {
  return CHANNEL_COLORS[name] || "#94a3b8";
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-900 mb-2">{label}</p>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center gap-2 py-0.5">
          <span
            className="w-3 h-3 rounded-sm inline-block"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-gray-600">{entry.name}:</span>
          <span className="font-medium text-gray-900">
            {entry.name === "수익률"
              ? formatPercent(entry.value)
              : formatCompact(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function ChannelSalesChart({ data }: ChannelSalesChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 text-gray-400">
        채널별 데이터가 없습니다.
      </div>
    );
  }

  const chartData = data.map((d) => ({
    ...d,
    fill: getBarColor(d.channelName),
  }));

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">채널별 매출 및 수익률</h3>
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="channelName" tick={{ fontSize: 13 }} />
          <YAxis
            yAxisId="left"
            tickFormatter={(v: number) => formatCompact(v)}
            tick={{ fontSize: 12 }}
            label={{ value: "금액 (원)", angle: -90, position: "insideLeft", style: { fontSize: 12 } }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tickFormatter={(v: number) => `${v}%`}
            tick={{ fontSize: 12 }}
            label={{ value: "수익률 (%)", angle: 90, position: "insideRight", style: { fontSize: 12 } }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          <Bar yAxisId="left" dataKey="revenue" name="매출" fill="#3b82f6" radius={[4, 4, 0, 0]} />
          <Bar yAxisId="left" dataKey="cost" name="비용" fill="#94a3b8" radius={[4, 4, 0, 0]} />
          <Bar yAxisId="left" dataKey="profit" name="순이익" fill="#22c55e" radius={[4, 4, 0, 0]} />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="profitRate"
            name="수익률"
            stroke="#ef4444"
            strokeWidth={2}
            dot={{ r: 4 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
