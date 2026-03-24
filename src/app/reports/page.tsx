"use client";

import { useState, useEffect, useCallback } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import DateRangePicker from "@/components/ui/DateRangePicker";
import { useToast } from "@/hooks/useToast";

interface Channel {
  id: string;
  name: string;
}

export default function ReportsPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [channelId, setChannelId] = useState("");
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date }>({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    end: new Date(),
  });
  const [exporting, setExporting] = useState(false);
  const toast = useToast();

  const fetchChannels = useCallback(async () => {
    try {
      const res = await fetch("/api/channels");
      const data = await res.json();
      setChannels(data.data ?? []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchChannels();
  }, [fetchChannels]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const body: Record<string, unknown> = {
        dateFrom: dateRange.start.toISOString().split("T")[0],
        dateTo: dateRange.end.toISOString().split("T")[0],
      };
      if (channelId) body.channelId = channelId;

      const res = await fetch("/api/reports/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error ?? "보고서 생성에 실패했습니다");
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const disposition = res.headers.get("Content-Disposition");
      const filenameMatch = disposition?.match(/filename="(.+?)"/);
      a.download = filenameMatch?.[1] ?? "profitability_report.xlsx";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("보고서가 다운로드되었습니다");
    } catch {
      toast.error("보고서 다운로드 중 오류가 발생했습니다");
    } finally {
      setExporting(false);
    }
  };

  const channelOptions = [
    { value: "", label: "전체 채널" },
    ...channels.map((ch) => ({ value: ch.id, label: ch.name })),
  ];

  return (
    <div className="space-y-6">
      {/* Filter & Export */}
      <Card title="수익성 분석 보고서">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <DateRangePicker
              value={dateRange}
              onChange={setDateRange}
            />
            <div className="w-48">
              <Select
                label="채널"
                options={channelOptions}
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
              />
            </div>
            <Button onClick={handleExport} loading={exporting}>
              엑셀 다운로드
            </Button>
          </div>
        </div>
      </Card>

      {/* Report Contents Overview */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 mb-3">
              <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h4 className="font-semibold text-gray-900">채널별 수익성</h4>
            <p className="mt-1 text-sm text-gray-500">
              채널별 매출, 수수료, 원가, 광고비, 순이익을 한눈에 비교할 수 있습니다.
            </p>
          </div>
        </Card>

        <Card>
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 mb-3">
              <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <h4 className="font-semibold text-gray-900">상품별 수익성</h4>
            <p className="mt-1 text-sm text-gray-500">
              개별 SKU 단위의 매출, 마진율, 순이익을 확인할 수 있습니다.
            </p>
          </div>
        </Card>

        <Card>
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 mb-3">
              <svg className="h-6 w-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
              </svg>
            </div>
            <h4 className="font-semibold text-gray-900">기간별 추이</h4>
            <p className="mt-1 text-sm text-gray-500">
              선택한 기간 동안의 매출 및 수익성 변화 추이를 분석합니다.
            </p>
          </div>
        </Card>

        <Card>
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100 mb-3">
              <svg className="h-6 w-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h4 className="font-semibold text-gray-900">광고비 분석</h4>
            <p className="mt-1 text-sm text-gray-500">
              채널별 광고비 배분과 ROAS(광고비 대비 매출)를 확인합니다.
            </p>
          </div>
        </Card>

        <Card>
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 mb-3">
              <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <h4 className="font-semibold text-gray-900">교차 분석</h4>
            <p className="mt-1 text-sm text-gray-500">
              채널 x 상품 조합별 수익성을 교차 분석하여 최적 판매 전략을 수립합니다.
            </p>
          </div>
        </Card>

        <Card>
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 mb-3">
              <svg className="h-6 w-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h4 className="font-semibold text-gray-900">엑셀 보고서</h4>
            <p className="mt-1 text-sm text-gray-500">
              위 분석 내용을 포함한 종합 엑셀 보고서를 다운로드할 수 있습니다.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
