export interface SkuRecord {
  id: string;
  serialNo: number;
  productName: string;
  optionName?: string | null;
  baseDate?: string | null;
  costPrice: number;
  isActive: boolean;
  matchedChannels?: Array<{ code: string; name: string }>;
}
