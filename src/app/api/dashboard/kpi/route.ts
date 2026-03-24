import { NextRequest, NextResponse } from "next/server";
import { calculateKpi } from "@/lib/profitability/kpi";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const channelId = searchParams.get("channelId") ?? undefined;

    const now = new Date();
    const from = dateFrom ? new Date(dateFrom) : new Date(now.getFullYear(), now.getMonth(), 1);
    const to = dateTo ? new Date(dateTo) : now;

    const kpi = await calculateKpi(from, to, channelId);

    // 이전 기간 KPI (비교용)
    const periodMs = to.getTime() - from.getTime();
    const prevFrom = new Date(from.getTime() - periodMs);
    const prevTo = new Date(from.getTime() - 1);
    const prevKpi = await calculateKpi(prevFrom, prevTo, channelId);

    const revenueChange = prevKpi.totalRevenue > 0
      ? ((kpi.totalRevenue - prevKpi.totalRevenue) / prevKpi.totalRevenue) * 100
      : 0;
    const profitChange = prevKpi.totalNetProfit > 0
      ? ((kpi.totalNetProfit - prevKpi.totalNetProfit) / prevKpi.totalNetProfit) * 100
      : 0;

    return NextResponse.json({
      ...kpi,
      revenueChange,
      profitChange,
    });
  } catch (error) {
    console.error("KPI 조회 실패:", error);
    return NextResponse.json({ error: "KPI 조회에 실패했습니다" }, { status: 500 });
  }
}
