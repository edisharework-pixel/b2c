"use client";

import { useMemo } from "react";
import { formatPercent } from "@/lib/utils/format";

interface CrossAnalysisData {
  channelName: string;
  skuName: string;
  revenue: number;
  profitRate: number;
}

interface CrossAnalysisHeatmapProps {
  data: CrossAnalysisData[];
}

function getProfitColor(rate: number): string {
  if (rate >= 20) return "bg-green-600 text-white";
  if (rate >= 10) return "bg-green-400 text-white";
  if (rate >= 5) return "bg-green-200 text-green-900";
  if (rate > 0) return "bg-green-100 text-green-800";
  if (rate === 0) return "bg-gray-100 text-gray-600";
  if (rate > -5) return "bg-red-100 text-red-800";
  if (rate > -10) return "bg-red-200 text-red-900";
  if (rate > -20) return "bg-red-400 text-white";
  return "bg-red-600 text-white";
}

export default function CrossAnalysisHeatmap({ data }: CrossAnalysisHeatmapProps) {
  const { channels, products, gridMap } = useMemo(() => {
    if (!data || data.length === 0) {
      return { channels: [] as string[], products: [] as string[], gridMap: new Map<string, number>() };
    }

    const channelSet = new Set<string>();
    const productSet = new Set<string>();
    const map = new Map<string, number>();

    data.forEach((d) => {
      channelSet.add(d.channelName);
      productSet.add(d.skuName);
      map.set(`${d.skuName}__${d.channelName}`, d.profitRate);
    });

    return {
      channels: Array.from(channelSet),
      products: Array.from(productSet).slice(0, 10),
      gridMap: map,
    };
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-center h-60 text-gray-400">
          교차 분석 데이터가 없습니다.
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">채널-상품 교차 수익률 분석</h3>

      <div className="flex items-center gap-4 mb-4 text-xs text-gray-500">
        <span>수익률 색상:</span>
        <div className="flex items-center gap-1">
          <span className="w-5 h-4 rounded bg-red-600 inline-block" />
          <span>-20%</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-5 h-4 rounded bg-red-200 inline-block" />
          <span>-5%</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-5 h-4 rounded bg-gray-100 inline-block border border-gray-200" />
          <span>0%</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-5 h-4 rounded bg-green-200 inline-block" />
          <span>+5%</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-5 h-4 rounded bg-green-600 inline-block" />
          <span>+20%</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              <th className="text-left py-2 px-3 font-medium text-gray-500 bg-gray-50 rounded-tl-lg min-w-[140px]">
                상품 / 채널
              </th>
              {channels.map((ch) => (
                <th
                  key={ch}
                  className="text-center py-2 px-3 font-medium text-gray-500 bg-gray-50 min-w-[80px]"
                >
                  {ch}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product} className="border-b border-gray-100">
                <td className="py-2 px-3 text-gray-900 font-medium truncate max-w-[200px]">
                  {product}
                </td>
                {channels.map((ch) => {
                  const key = `${product}__${ch}`;
                  const rate = gridMap.get(key);
                  if (rate === undefined) {
                    return (
                      <td key={ch} className="py-2 px-3 text-center text-gray-300">
                        -
                      </td>
                    );
                  }
                  return (
                    <td key={ch} className="py-1 px-1">
                      <div
                        className={`rounded px-2 py-1.5 text-center text-xs font-medium ${getProfitColor(rate)}`}
                      >
                        {formatPercent(rate)}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
