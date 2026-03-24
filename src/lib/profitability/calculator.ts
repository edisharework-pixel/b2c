import { prisma } from "@/lib/db";
import { allocateAdCosts } from "./ad-allocator";

/**
 * 순수익 = 정산금액 - 매입원가 - 물류비 - 플랫폼수수료 - 광고비배분액
 * 플랫폼 수수료 = 판매가 × 채널 수수료율
 * 광고비 배분 = 채널월광고비 × (상품매출 / 채널총매출)
 */
export async function recalculateProfitability(
  dateFrom: Date,
  dateTo: Date,
  channelId?: string
): Promise<{ updated: number }> {
  const whereClause = {
    matchStatus: "CONFIRMED",
    orderDate: { gte: dateFrom, lte: dateTo },
    skuId: { not: null },
    ...(channelId ? { channelId } : {}),
  };

  const records = await prisma.salesRecord.findMany({
    where: whereClause,
    include: { sku: true, channel: true },
  });

  if (records.length === 0) return { updated: 0 };

  // 채널별 광고비 배분 계산
  const channelIds = [...new Set(records.map((r) => r.channelId))];
  const adAllocMap = new Map<string, number>();

  for (const chId of channelIds) {
    const allocations = await allocateAdCosts(chId, dateFrom, dateTo);
    for (const alloc of allocations) {
      adAllocMap.set(alloc.salesRecordId, alloc.adCostAlloc);
    }
  }

  // 수익성 계산 및 업데이트
  let updated = 0;
  for (const record of records) {
    if (!record.sku) continue;

    const costPrice = record.sku.costPrice * record.quantity;
    const logisticsCost = 0; // 물류비는 별도 관리 (향후 확장)
    const platformFee = record.sellingPrice * record.quantity * record.channel.commissionRate;
    const adCostAlloc = adAllocMap.get(record.id) ?? 0;
    const netProfit = record.settlementAmount - costPrice - logisticsCost - platformFee - adCostAlloc;

    await prisma.salesRecord.update({
      where: { id: record.id },
      data: {
        costPrice,
        logisticsCost,
        platformFee,
        adCostAlloc,
        netProfit,
      },
    });
    updated++;
  }

  return { updated };
}
