import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { saveLearnedMatch } from "@/lib/matching/learned-table";

export async function POST(request: NextRequest) {
  try {
    const { batchId, minConfidence = 0.85 } = await request.json();

    if (!batchId) {
      return NextResponse.json({ error: "batchId가 필요합니다" }, { status: 400 });
    }

    const records = await prisma.salesRecord.findMany({
      where: {
        batchId,
        matchStatus: "AI_MATCHED",
        matchConfidence: { gte: minConfidence },
        skuId: { not: null },
      },
      include: { channel: true },
    });

    let confirmed = 0;

    for (const record of records) {
      await prisma.salesRecord.update({
        where: { id: record.id },
        data: { matchStatus: "CONFIRMED", matchConfidence: 1.0 },
      });

      await saveLearnedMatch(
        record.rawProductName,
        record.rawOptionName,
        record.channel.code,
        record.skuId!
      );

      confirmed++;
    }

    return NextResponse.json({ confirmed, total: records.length });
  } catch (error) {
    console.error("일괄 확정 실패:", error);
    return NextResponse.json({ error: "일괄 확정에 실패했습니다" }, { status: 500 });
  }
}
