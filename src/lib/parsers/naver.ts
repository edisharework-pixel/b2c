import type { ParsedSalesRecord } from "@/types/sales";
import type { ChannelParser, ParseError, ParseResult } from "./types";

const HEADER_MAP: Record<string, keyof ParsedSalesRecord> = {
  "상품명": "productName",
  "옵션정보": "optionName",
  "상품주문번호": "orderNumber",
  "결제일": "orderDate",
  "상품가격": "sellingPrice",
  "수량": "quantity",
  "총 결제금액": "paymentAmount",
  "총결제금액": "paymentAmount",
  "배송비": "shippingFee",
  "매출연동 수수료": "commission",
  "매출연동수수료": "commission",
  "정산금액": "settlementAmount",
};

function toNumber(value: unknown): number {
  if (value == null || value === "") return 0;
  const num = Number(String(value).replace(/[,원₩\s]/g, ""));
  return isNaN(num) ? 0 : num;
}

export const naverParser: ChannelParser = {
  channelCode: "NAVER",

  detect(headers: string[], fileName: string): boolean {
    if (/네이버|스마트스토어|naver/i.test(fileName)) return true;
    return headers.some((h) => h.includes("상품주문번호"));
  },

  parse(rows: Record<string, unknown>[]): ParseResult {
    const records: ParsedSalesRecord[] = [];
    const errors: ParseError[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;

      try {
        const mapped: Partial<ParsedSalesRecord> = {};

        for (const [korHeader, field] of Object.entries(HEADER_MAP)) {
          if (row[korHeader] !== undefined) {
            if (field === "productName" || field === "optionName" || field === "orderNumber" || field === "orderDate") {
              mapped[field] = row[korHeader] != null ? String(row[korHeader]) : undefined;
            } else {
              (mapped as Record<string, number>)[field] = toNumber(row[korHeader]);
            }
          }
        }

        if (!mapped.productName) {
          errors.push({ row: rowNum, field: "productName", message: "상품명이 비어있습니다" });
          continue;
        }

        records.push({
          productName: mapped.productName,
          optionName: mapped.optionName,
          orderNumber: mapped.orderNumber,
          orderDate: mapped.orderDate,
          sellingPrice: mapped.sellingPrice ?? 0,
          quantity: mapped.quantity ?? 1,
          paymentAmount: mapped.paymentAmount ?? 0,
          shippingFee: mapped.shippingFee ?? 0,
          commission: mapped.commission ?? 0,
          settlementAmount: mapped.settlementAmount ?? 0,
        });
      } catch (err) {
        errors.push({
          row: rowNum,
          field: "unknown",
          message: `파싱 오류: ${err instanceof Error ? err.message : String(err)}`,
        });
      }
    }

    return { records, errors };
  },
};
