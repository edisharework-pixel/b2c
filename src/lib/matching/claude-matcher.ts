import { prisma } from "@/lib/db";
import { matchProductNames, ClaudeMatchResult } from "@/lib/claude";

const BATCH_SIZE = 15;

export interface AiMatchResult {
  salesRecordId: string;
  rawProductName: string;
  skuId: string | null;
  confidence: number;
  reason: string;
}

export async function matchWithClaude(
  unmatchedRecords: Array<{
    id: string;
    rawProductName: string;
    rawOptionName?: string | null;
  }>
): Promise<AiMatchResult[]> {
  const skuList = await prisma.sku.findMany({
    where: { isActive: true },
    select: { id: true, serialNo: true, productName: true, optionName: true },
  });

  if (skuList.length === 0) {
    return unmatchedRecords.map((r) => ({
      salesRecordId: r.id,
      rawProductName: r.rawProductName,
      skuId: null,
      confidence: 0,
      reason: "등록된 SKU가 없습니다",
    }));
  }

  const results: AiMatchResult[] = [];

  for (let i = 0; i < unmatchedRecords.length; i += BATCH_SIZE) {
    const batch = unmatchedRecords.slice(i, i + BATCH_SIZE);

    const channelProducts = batch.map((r) => ({
      name: r.rawProductName,
      option: r.rawOptionName ?? undefined,
    }));

    const claudeResults = await matchProductNames(channelProducts, skuList);

    for (let j = 0; j < batch.length; j++) {
      const record = batch[j];
      const claudeResult: ClaudeMatchResult | undefined = claudeResults[j];

      results.push({
        salesRecordId: record.id,
        rawProductName: record.rawProductName,
        skuId: claudeResult?.skuId ?? null,
        confidence: claudeResult?.confidence ?? 0,
        reason: claudeResult?.reason ?? "매칭 결과 없음",
      });
    }
  }

  return results;
}
