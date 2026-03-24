"use client";

import { useState } from "react";
import { formatCurrency, formatPercent } from "@/lib/utils/format";

interface ProductData {
  rank?: number;
  productName: string;
  sku: string;
  revenue: number;
  profit: number;
  profitRate: number;
}

interface ProductRankingTableProps {
  topProducts: ProductData[];
  worstProducts: ProductData[];
}

type TabKey = "top" | "worst";

export default function ProductRankingTable({
  topProducts,
  worstProducts,
}: ProductRankingTableProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("top");

  const tabs: { key: TabKey; label: string }[] = [
    { key: "top", label: "TOP 10 수익 상품" },
    { key: "worst", label: "WORST 10 적자 상품" },
  ];

  const products = activeTab === "top" ? topProducts : worstProducts;

  if (!topProducts?.length && !worstProducts?.length) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-center h-60 text-gray-400">
          상품별 데이터가 없습니다.
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex gap-2 mb-4">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              activeTab === tab.key
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 px-2 font-medium text-gray-500 w-16">순위</th>
              <th className="text-left py-3 px-2 font-medium text-gray-500">상품명</th>
              <th className="text-left py-3 px-2 font-medium text-gray-500 w-28">SKU</th>
              <th className="text-right py-3 px-2 font-medium text-gray-500 w-32">매출</th>
              <th className="text-right py-3 px-2 font-medium text-gray-500 w-32">순이익</th>
              <th className="text-right py-3 px-2 font-medium text-gray-500 w-24">수익률</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product, idx) => {
              const isPositive = product.profitRate >= 0;
              return (
                <tr
                  key={`${product.sku}-${idx}`}
                  className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                >
                  <td className="py-3 px-2 font-semibold text-gray-700">
                    {product.rank ?? idx + 1}
                  </td>
                  <td className="py-3 px-2 text-gray-900">{product.productName}</td>
                  <td className="py-3 px-2 text-gray-500 font-mono text-xs">{product.sku}</td>
                  <td className="py-3 px-2 text-right text-gray-900">
                    {formatCurrency(product.revenue)}
                  </td>
                  <td
                    className={`py-3 px-2 text-right font-medium ${
                      isPositive ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {formatCurrency(product.profit)}
                  </td>
                  <td
                    className={`py-3 px-2 text-right font-medium ${
                      isPositive ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {formatPercent(product.profitRate)}
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-400">
                  데이터가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
