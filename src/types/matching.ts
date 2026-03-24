export interface MatchingResult {
  salesRecordId: string;
  rawProductName: string;
  rawOptionName?: string | null;
  channelCode: string;
  suggestedSkuId?: string | null;
  suggestedSkuName?: string | null;
  confidence?: number | null;
  reason?: string | null;
  matchStatus: string;
}

export interface MatchConfirmRequest {
  records: Array<{
    salesRecordId: string;
    skuId: string;
  }>;
}
