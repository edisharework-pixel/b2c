"use client";

import { usePathname } from "next/navigation";
import { Clock } from "lucide-react";

const pageTitles: Record<string, string> = {
  "/dashboard": "대시보드",
  "/upload": "데이터 업로드",
  "/matching": "AI 매칭 검수",
  "/settings/sku": "SKU 마스터 관리",
  "/settings/channels": "채널 수수료 설정",
  "/settings/advertising": "광고비 관리",
  "/reports": "보고서",
};

export default function Header() {
  const pathname = usePathname();
  const title = pageTitles[pathname] || "ProfitLens";

  return (
    <header className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4 shrink-0">
      <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Clock className="h-4 w-4" />
        <span>마지막 업데이트: -</span>
      </div>
    </header>
  );
}
