import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    const now = new Date();
    const from = dateFrom ? new Date(dateFrom) : new Date(now.getFullYear(), now.getMonth(), 1);
    const to = dateTo ? new Date(dateTo) : now;

    const records = await prisma.salesRecord.findMany({
      where: {
        matchStatus: "CONFIRMED",
        orderDate: { gte: from, lte: to },
        skuId: { not: null },
      },
      include: { sku: true, channel: true },
    });

    // 채널 × 상품 교차 집계
    const crossMap = new Map<string, {
      channelId: string;
      channelName: string;
      skuId: string;
      skuName: string;
      revenue: number;
      profit: number;
      quantity: number;
    }>();

    for (const r of records) {
      if (!r.sku) continue;
      const key = `${r.channelId}:${r.skuId}`;
      const existing = crossMap.get(key);
      if (existing) {
        existing.revenue += r.paymentAmount;
        existing.profit += r.netProfit ?? 0;
        existing.quantity += r.quantity;
      } else {
        crossMap.set(key, {
          channelId: r.channelId,
          channelName: r.channel.name,
          skuId: r.skuId!,
          skuName: r.sku.productName,
          revenue: r.paymentAmount,
          profit: r.netProfit ?? 0,
          quantity: r.quantity,
        });
      }
    }

    const data = Array.from(crossMap.values()).map((item) => ({
      ...item,
      profitRate: item.revenue > 0 ? (item.profit / item.revenue) * 100 : 0,
    }));

    return NextResponse.json(data);
  } catch (error) {
    console.error("교차 분석 조회 실패:", error);
    return NextResponse.json({ error: "교차 분석 조회에 실패했습니다" }, { status: 500 });
  }
}
