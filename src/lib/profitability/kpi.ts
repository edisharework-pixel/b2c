import { prisma } from "@/lib/db";

export interface KpiData {
  totalRevenue: number;
  totalNetProfit: number;
  avgProfitRate: number;
  totalOrders: number;
  roas: number;
}

export async function calculateKpi(
  dateFrom: Date,
  dateTo: Date,
  channelId?: string
): Promise<KpiData> {
  const where = {
    matchStatus: "CONFIRMED",
    orderDate: { gte: dateFrom, lte: dateTo },
    ...(channelId ? { channelId } : {}),
  };

  const records = await prisma.salesRecord.findMany({
    where,
    select: {
      paymentAmount: true,
      netProfit: true,
      adCostAlloc: true,
      quantity: true,
    },
  });

  const totalRevenue = records.reduce((sum, r) => sum + r.paymentAmount, 0);
  const totalNetProfit = records.reduce((sum, r) => sum + (r.netProfit ?? 0), 0);
  const totalAdCost = records.reduce((sum, r) => sum + (r.adCostAlloc ?? 0), 0);
  const totalOrders = records.length;
  const avgProfitRate = totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0;
  const roas = totalAdCost > 0 ? (totalRevenue / totalAdCost) * 100 : 0;

  return { totalRevenue, totalNetProfit, avgProfitRate, totalOrders, roas };
}

export async function getChannelProfitability(dateFrom: Date, dateTo: Date) {
  const channels = await prisma.channel.findMany({ where: { isActive: true } });
  const result = [];

  for (const channel of channels) {
    const records = await prisma.salesRecord.findMany({
      where: {
        channelId: channel.id,
        matchStatus: "CONFIRMED",
        orderDate: { gte: dateFrom, lte: dateTo },
      },
      select: {
        paymentAmount: true,
        netProfit: true,
        costPrice: true,
        logisticsCost: true,
        platformFee: true,
        adCostAlloc: true,
      },
    });

    const totalRevenue = records.reduce((sum, r) => sum + r.paymentAmount, 0);
    const totalNetProfit = records.reduce((sum, r) => sum + (r.netProfit ?? 0), 0);
    const totalCost = records.reduce((sum, r) => sum + (r.costPrice ?? 0), 0);
    const totalShipping = records.reduce((sum, r) => sum + (r.logisticsCost ?? 0), 0);
    const totalCommission = records.reduce((sum, r) => sum + (r.platformFee ?? 0), 0);
    const totalAdCost = records.reduce((sum, r) => sum + (r.adCostAlloc ?? 0), 0);

    result.push({
      channelId: channel.id,
      channelName: channel.name,
      channelCode: channel.code,
      totalRevenue,
      totalNetProfit,
      totalCost,
      totalShipping,
      totalCommission,
      totalAdCost,
      profitRate: totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0,
      orderCount: records.length,
    });
  }

  return result;
}

export async function getProductProfitability(
  dateFrom: Date,
  dateTo: Date,
  limit = 10,
  order: "best" | "worst" = "best"
) {
  const records = await prisma.salesRecord.findMany({
    where: {
      matchStatus: "CONFIRMED",
      orderDate: { gte: dateFrom, lte: dateTo },
      skuId: { not: null },
    },
    include: { sku: true },
  });

  // SKU별 집계
  const skuMap = new Map<string, {
    skuId: string;
    skuName: string;
    serialNo: number;
    totalRevenue: number;
    totalNetProfit: number;
    orderCount: number;
    quantity: number;
  }>();

  for (const r of records) {
    if (!r.sku) continue;
    const existing = skuMap.get(r.skuId!);
    if (existing) {
      existing.totalRevenue += r.paymentAmount;
      existing.totalNetProfit += r.netProfit ?? 0;
      existing.orderCount++;
      existing.quantity += r.quantity;
    } else {
      skuMap.set(r.skuId!, {
        skuId: r.skuId!,
        skuName: r.sku.productName,
        serialNo: r.sku.serialNo,
        totalRevenue: r.paymentAmount,
        totalNetProfit: r.netProfit ?? 0,
        orderCount: 1,
        quantity: r.quantity,
      });
    }
  }

  const products = Array.from(skuMap.values()).map((p) => ({
    ...p,
    profitRate: p.totalRevenue > 0 ? (p.totalNetProfit / p.totalRevenue) * 100 : 0,
  }));

  products.sort((a, b) =>
    order === "best" ? b.profitRate - a.profitRate : a.profitRate - b.profitRate
  );

  return products.slice(0, limit);
}
