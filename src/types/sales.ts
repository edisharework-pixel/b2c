export interface SalesRecordData {
  id: string;
  batchId: string;
  channelId: string;
  orderNumber?: string | null;
  orderDate?: Date | null;
  rawProductName: string;
  rawOptionName?: string | null;
  sellingPrice: number;
  quantity: number;
  paymentAmount: number;
  shippingFee: number;
  commission: number;
  settlementAmount: number;
  skuId?: string | null;
  matchStatus: string;
  matchConfidence?: number | null;
  costPrice?: number | null;
  logisticsCost?: number | null;
  platformFee?: number | null;
  adCostAlloc?: number | null;
  netProfit?: number | null;
}

export interface ParsedSalesRecord {
  orderNumber?: string;
  orderDate?: string;
  productName: string;
  optionName?: string;
  sellingPrice: number;
  quantity: number;
  paymentAmount: number;
  shippingFee: number;
  commission: number;
  settlementAmount: number;
}
