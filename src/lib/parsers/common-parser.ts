import type { ParsedSalesRecord } from "@/types/sales";
import type { ChannelParser, ParseError, ParseResult } from "./types";

interface CommonParserConfig {
  channelCode: string;
  filePatterns: RegExp[];
  headerKeywords: string[];
  headerMap: Record<string, keyof ParsedSalesRecord>;
}

function toNumber(value: unknown): number {
  if (value == null || value === "") return 0;
  const num = Number(String(value).replace(/[,원₩\s]/g, ""));
  return isNaN(num) ? 0 : num;
}

const STRING_FIELDS = new Set<keyof ParsedSalesRecord>([
  "productName",
  "optionName",
  "orderNumber",
  "orderDate",
]);

function createCommonParser(config: CommonParserConfig): ChannelParser {
  return {
    channelCode: config.channelCode,

    detect(headers: string[], fileName: string): boolean {
      if (config.filePatterns.some((p) => p.test(fileName))) return true;
      return headers.some((h) =>
        config.headerKeywords.some((kw) => h.includes(kw))
      );
    },

    parse(rows: Record<string, unknown>[]): ParseResult {
      const records: ParsedSalesRecord[] = [];
      const errors: ParseError[] = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowNum = i + 2;

        try {
          const mapped: Partial<ParsedSalesRecord> = {};

          for (const [korHeader, field] of Object.entries(config.headerMap)) {
            if (row[korHeader] !== undefined) {
              if (STRING_FIELDS.has(field)) {
                (mapped as Record<string, string | undefined>)[field] = row[korHeader] != null ? String(row[korHeader]) : undefined;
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
}

export const elevenstParser = createCommonParser({
  channelCode: "ELEVENST",
  filePatterns: [/11번가/i, /11st/i, /eleven/i],
  headerKeywords: ["11번가", "셀러오피스"],
  headerMap: {
    "상품명": "productName",
    "옵션": "optionName",
    "주문번호": "orderNumber",
    "결제일": "orderDate",
    "판매가": "sellingPrice",
    "수량": "quantity",
    "결제금액": "paymentAmount",
    "배송비": "shippingFee",
    "수수료": "commission",
    "정산금액": "settlementAmount",
  },
});

export const gmarketAuctionParser = createCommonParser({
  channelCode: "GMARKET_AUCTION",
  filePatterns: [/지마켓/i, /gmarket/i, /옥션/i, /auction/i],
  headerKeywords: ["G마켓", "옥션", "ESM"],
  headerMap: {
    "상품명": "productName",
    "옵션": "optionName",
    "주문번호": "orderNumber",
    "결제일": "orderDate",
    "판매단가": "sellingPrice",
    "수량": "quantity",
    "결제금액": "paymentAmount",
    "배송비": "shippingFee",
    "판매수수료": "commission",
    "정산금액": "settlementAmount",
  },
});

export const kakaoGiftParser = createCommonParser({
  channelCode: "KAKAO_GIFT",
  filePatterns: [/카카오/i, /kakao/i, /선물하기/i],
  headerKeywords: ["카카오", "선물하기", "카카오톡"],
  headerMap: {
    "상품명": "productName",
    "옵션명": "optionName",
    "주문번호": "orderNumber",
    "결제일": "orderDate",
    "판매가": "sellingPrice",
    "수량": "quantity",
    "결제금액": "paymentAmount",
    "배송비": "shippingFee",
    "수수료": "commission",
    "정산금액": "settlementAmount",
  },
});

export const ownMallParser = createCommonParser({
  channelCode: "OWN_MALL",
  filePatterns: [/자사몰/i, /자사/i, /own/i],
  headerKeywords: ["자사몰"],
  headerMap: {
    "상품명": "productName",
    "옵션": "optionName",
    "주문번호": "orderNumber",
    "주문일": "orderDate",
    "판매가": "sellingPrice",
    "수량": "quantity",
    "결제금액": "paymentAmount",
    "배송비": "shippingFee",
    "수수료": "commission",
    "정산금액": "settlementAmount",
  },
});

export const offlineParser = createCommonParser({
  channelCode: "OFFLINE",
  filePatterns: [/오프라인/i, /offline/i, /매장/i],
  headerKeywords: ["오프라인", "매장"],
  headerMap: {
    "상품명": "productName",
    "옵션": "optionName",
    "판매번호": "orderNumber",
    "판매일": "orderDate",
    "판매가": "sellingPrice",
    "수량": "quantity",
    "결제금액": "paymentAmount",
    "배송비": "shippingFee",
    "수수료": "commission",
    "정산금액": "settlementAmount",
  },
});
