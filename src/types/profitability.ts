export interface ProfitabilityRecord {
  skuId: string;
  skuName: string;
  channelId: string;
  channelName: string;
  totalRevenue: number;
  totalCost: number;
  totalShipping: number;
  totalCommission: number;
  totalAdCost: number;
  netProfit: number;
  profitRate: number;
  quantity: number;
  orderCount: number;
}

export interface KpiSummary {
  totalRevenue: number;
  totalNetProfit: number;
  avgProfitRate: number;
  totalOrders: number;
  roas: number;
  revenueChange?: number;
  profitChange?: number;
}
