import { prisma } from "@/lib/db";
import { findLearnedMatch } from "./learned-table";
import { matchWithClaude } from "./claude-matcher";

const AUTO_CONFIRM_THRESHOLD = 0.85;

export interface MatchEngineResult {
  totalRecords: number;
  learnedMatched: number;
  aiMatched: number;
  autoConfirmed: number;
  needsReview: number;
  unmatched: number;
}

export async function runMatchingEngine(batchId: string): Promise<MatchEngineResult> {
  const batch = await prisma.uploadBatch.findUnique({
    where: { id: batchId },
    include: { channel: true },
  });

  if (!batch) throw new Error("배치를 찾을 수 없습니다");

  const records = await prisma.salesRecord.findMany({
    where: { batchId, matchStatus: "UNMATCHED" },
  });

  let learnedMatched = 0;
  let aiMatched = 0;
  let autoConfirmed = 0;
  let needsReview = 0;
  let unmatched = 0;

  const needsAiMatching: typeof records = [];

  // Stage 1: 학습 테이블 매칭
  for (const record of records) {
    const learned = await findLearnedMatch(
      record.rawProductName,
      record.rawOptionName,
      batch.channel.code
    );

    if (learned) {
      await prisma.salesRecord.update({
        where: { id: record.id },
        data: {
          skuId: learned.skuId,
          matchStatus: "AUTO_MATCHED",
          matchConfidence: 1.0,
        },
      });
      learnedMatched++;
    } else {
      needsAiMatching.push(record);
    }
  }

  // Stage 2: Claude API 시맨틱 매칭
  if (needsAiMatching.length > 0) {
    const aiResults = await matchWithClaude(
      needsAiMatching.map((r) => ({
        id: r.id,
        rawProductName: r.rawProductName,
        rawOptionName: r.rawOptionName,
      }))
    );

    for (const result of aiResults) {
      if (result.skuId && result.confidence >= AUTO_CONFIRM_THRESHOLD) {
        await prisma.salesRecord.update({
          where: { id: result.salesRecordId },
          data: {
            skuId: result.skuId,
            matchStatus: "AI_MATCHED",
            matchConfidence: result.confidence,
          },
        });
        aiMatched++;
        autoConfirmed++;
      } else if (result.skuId && result.confidence > 0) {
        await prisma.salesRecord.update({
          where: { id: result.salesRecordId },
          data: {
            skuId: result.skuId,
            matchStatus: "AI_MATCHED",
            matchConfidence: result.confidence,
          },
        });
        aiMatched++;
        needsReview++;
      } else {
        await prisma.salesRecord.update({
          where: { id: result.salesRecordId },
          data: { matchStatus: "UNMATCHED", matchConfidence: 0 },
        });
        unmatched++;
      }
    }
  }

  // 배치 상태 업데이트
  await prisma.uploadBatch.update({
    where: { id: batchId },
    data: { status: "MATCHED" },
  });

  return {
    totalRecords: records.length,
    learnedMatched,
    aiMatched,
    autoConfirmed,
    needsReview,
    unmatched,
  };
}
