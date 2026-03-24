"use client";

import { useState, useEffect, useCallback } from "react";
import { DollarSign, TrendingUp, Percent, Target } from "lucide-react";
import Spinner from "@/components/ui/Spinner";
import KpiCard from "@/components/dashboard/KpiCard";
import DashboardFilters, {
  type FilterValues,
} from "@/components/dashboard/DashboardFilters";
import ChannelSalesChart from "@/components/dashboard/ChannelSalesChart";
import ProductRankingTable from "@/components/dashboard/ProductRankingTable";
import TrendChart from "@/components/dashboard/TrendChart";
import CrossAnalysisHeatmap from "@/components/dashboard/CrossAnalysisHeatmap";
import { formatCurrency, formatPercent, formatCompact } from "@/lib/utils/format";

type TabKey = "channel" | "product" | "trend" | "cross";

interface KpiData {
  totalRevenue: number;
  totalProfit: number;
  avgProfitRate: number;
  roas: number;
  revenueChange: number;
  profitChange: number;
  profitRateChange: number;
  roasChange: number;
}

const TABS: { key: TabKey; label: string }[] = [
  { key: "channel", label: "채널별 분석" },
  { key: "product", label: "상품별 수익률" },
  { key: "trend", label: "기간별 트렌드" },
  { key: "cross", label: "교차 분석" },
];

const DEFAULT_CHANNELS = [
  "쿠팡",
  "네이버",
  "11번가",
  "G마켓",
  "카카오",
  "자사몰",
  "오프라인",
];

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("channel");
  const [loading, setLoading] = useState(true);

  const [kpi, setKpi] = useState<KpiData | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [channelData, setChannelData] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [topProducts, setTopProducts] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [worstProducts, setWorstProducts] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [trendData, setTrendData] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [crossData, setCrossData] = useState<any[]>([]);

  const loadData = useCallback(async (filters?: FilterValues) => {
    setLoading(true);

    const params = new URLSearchParams();
    if (filters) {
      params.set("startDate", filters.dateRange.start.toISOString().split("T")[0]);
      params.set("endDate", filters.dateRange.end.toISOString().split("T")[0]);
      if (filters.channel) params.set("channel", filters.channel);
      params.set("periodUnit", filters.periodUnit);
    }

    const qs = params.toString() ? `?${params.toString()}` : "";

    const [kpiRes, channelRes, productRes, trendRes, crossRes] = await Promise.all([
      fetchJson<KpiData>(`/api/dashboard/kpi${qs}`),
      fetchJson<{ data: unknown[] }>(`/api/profitability/by-channel${qs}`),
      fetchJson<{ topProducts: unknown[]; worstProducts: unknown[] }>(`/api/profitability/by-product${qs}`),
      fetchJson<{ data: unknown[] }>(`/api/profitability/trend${qs}`),
      fetchJson<{ data: unknown[] }>(`/api/profitability/cross-analysis${qs}`),
    ]);

    if (kpiRes) setKpi(kpiRes);
    if (channelRes) setChannelData(channelRes.data ?? []);
    if (productRes) {
      setTopProducts(productRes.topProducts ?? []);
      setWorstProducts(productRes.worstProducts ?? []);
    }
    if (trendRes) setTrendData(trendRes.data ?? []);
    if (crossRes) setCrossData(crossRes.data ?? []);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFilterChange = (filters: FilterValues) => {
    loadData(filters);
  };

  const hasData = kpi !== null;

  return (
    <div className="space-y-6">
      <DashboardFilters
        channels={DEFAULT_CHANNELS}
        onFilterChange={handleFilterChange}
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Spinner size="lg" />
          <p className="mt-4 text-sm">데이터를 불러오는 중...</p>
        </div>
      ) : !hasData ? (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <p className="text-lg font-medium">대시보드</p>
            <p className="mt-1 text-sm">
              데이터를 업로드하면 수익성 분석 결과가 표시됩니다.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="총매출"
              value={formatCompact(kpi.totalRevenue)}
              change={kpi.revenueChange}
              icon={DollarSign}
            />
            <KpiCard
              title="총순이익"
              value={formatCompact(kpi.totalProfit)}
              change={kpi.profitChange}
              icon={TrendingUp}
            />
            <KpiCard
              title="평균수익률"
              value={formatPercent(kpi.avgProfitRate)}
              change={kpi.profitRateChange}
              icon={Percent}
            />
            <KpiCard
              title="ROAS"
              value={formatPercent(kpi.roas)}
              change={kpi.roasChange}
              icon={Target}
            />
          </div>

          {/* Tab Navigation */}
          <div className="flex gap-2 border-b border-gray-200 pb-0">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
                  activeTab === tab.key
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div>
            {activeTab === "channel" && (
              <ChannelSalesChart data={channelData} />
            )}
            {activeTab === "product" && (
              <ProductRankingTable
                topProducts={topProducts}
                worstProducts={worstProducts}
              />
            )}
            {activeTab === "trend" && <TrendChart data={trendData} />}
            {activeTab === "cross" && (
              <CrossAnalysisHeatmap data={crossData} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
