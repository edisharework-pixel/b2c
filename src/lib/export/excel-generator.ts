import * as XLSX from "xlsx";
import { prisma } from "@/lib/db";

export async function generateProfitabilityReport(
  dateFrom: Date,
  dateTo: Date,
  channelId?: string
): Promise<Buffer> {
  const where: Record<string, unknown> = {
    matchStatus: "CONFIRMED",
    orderDate: { gte: dateFrom, lte: dateTo },
  };
  if (channelId) where.channelId = channelId;

  const records = await prisma.salesRecord.findMany({
    where,
    include: { sku: true, channel: true },
    orderBy: { orderDate: "asc" },
  });

  const data = records.map((r) => ({
    "주문일자": r.orderDate ? new Date(r.orderDate).toLocaleDateString("ko-KR") : "",
    "채널": r.channel.name,
    "상품명": r.sku?.productName ?? r.rawProductName,
    "No": r.sku?.serialNo ?? "-",
    "옵션": r.rawOptionName ?? "",
    "판매가": r.sellingPrice,
    "수량": r.quantity,
    "결제금액": r.paymentAmount,
    "정산금액": r.settlementAmount,
    "매입원가": r.costPrice ?? 0,
    "물류비": r.logisticsCost ?? 0,
    "수수료": r.platformFee ?? 0,
    "광고비": r.adCostAlloc ?? 0,
    "순수익": r.netProfit ?? 0,
    "수익률(%)": r.paymentAmount > 0 ? Number(((r.netProfit ?? 0) / r.paymentAmount * 100).toFixed(1)) : 0,
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);

  // 컬럼 너비 설정
  ws["!cols"] = [
    { wch: 12 }, { wch: 15 }, { wch: 30 }, { wch: 15 }, { wch: 20 },
    { wch: 12 }, { wch: 8 }, { wch: 14 }, { wch: 14 },
    { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 10 },
    { wch: 12 }, { wch: 10 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, "수익성 보고서");

  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}
