import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const unit = searchParams.get("unit") ?? "weekly"; // daily, weekly, monthly
    const channelId = searchParams.get("channelId");

    const now = new Date();
    const from = dateFrom ? new Date(dateFrom) : new Date(now.getFullYear(), now.getMonth() - 3, 1);
    const to = dateTo ? new Date(dateTo) : now;

    const where: Record<string, unknown> = {
      matchStatus: "CONFIRMED",
      orderDate: { gte: from, lte: to },
    };
    if (channelId) where.channelId = channelId;

    const records = await prisma.salesRecord.findMany({
      where,
      select: {
        orderDate: true,
        paymentAmount: true,
        netProfit: true,
      },
      orderBy: { orderDate: "asc" },
    });

    // 기간별 그룹핑
    const groups = new Map<string, { revenue: number; profit: number; count: number }>();

    for (const record of records) {
      if (!record.orderDate) continue;
      const date = new Date(record.orderDate);
      let key: string;

      if (unit === "daily") {
        key = date.toISOString().slice(0, 10);
      } else if (unit === "weekly") {
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay() + 1);
        key = weekStart.toISOString().slice(0, 10);
      } else {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      }

      const existing = groups.get(key) ?? { revenue: 0, profit: 0, count: 0 };
      existing.revenue += record.paymentAmount;
      existing.profit += record.netProfit ?? 0;
      existing.count++;
      groups.set(key, existing);
    }

    const trend = Array.from(groups.entries())
      .map(([period, data]) => ({
        period,
        revenue: data.revenue,
        profit: data.profit,
        profitRate: data.revenue > 0 ? (data.profit / data.revenue) * 100 : 0,
        orderCount: data.count,
      }))
      .sort((a, b) => a.period.localeCompare(b.period));

    return NextResponse.json(trend);
  } catch (error) {
    console.error("트렌드 조회 실패:", error);
    return NextResponse.json({ error: "트렌드 조회에 실패했습니다" }, { status: 500 });
  }
}
