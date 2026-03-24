import { prisma } from "@/lib/db";

export interface AdAllocation {
  salesRecordId: string;
  adCostAlloc: number;
}

export async function allocateAdCosts(
  channelId: string,
  dateFrom: Date,
  dateTo: Date
): Promise<AdAllocation[]> {
  // 해당 기간의 광고비 합계
  const adSpends = await prisma.adSpend.findMany({
    where: {
      channelId,
      periodStart: { lte: dateTo },
      periodEnd: { gte: dateFrom },
    },
  });

  const totalAdSpend = adSpends.reduce((sum, as) => sum + as.amount, 0);

  if (totalAdSpend === 0) return [];

  // 해당 채널의 매출 데이터
  const salesRecords = await prisma.salesRecord.findMany({
    where: {
      channelId,
      matchStatus: "CONFIRMED",
      orderDate: { gte: dateFrom, lte: dateTo },
    },
    select: { id: true, paymentAmount: true },
  });

  const totalRevenue = salesRecords.reduce((sum, r) => sum + r.paymentAmount, 0);

  if (totalRevenue === 0) return [];

  // 매출 비례 배분
  return salesRecords.map((r) => ({
    salesRecordId: r.id,
    adCostAlloc: totalAdSpend * (r.paymentAmount / totalRevenue),
  }));
}
