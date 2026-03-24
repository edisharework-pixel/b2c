import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { saveLearnedMatch } from "@/lib/matching/learned-table";

export async function POST(request: NextRequest) {
  try {
    const { records } = await request.json();

    if (!Array.isArray(records) || records.length === 0) {
      return NextResponse.json({ error: "확정할 레코드가 필요합니다" }, { status: 400 });
    }

    let confirmed = 0;

    for (const { salesRecordId, skuId } of records) {
      const salesRecord = await prisma.salesRecord.findUnique({
        where: { id: salesRecordId },
        include: { channel: true },
      });

      if (!salesRecord) continue;

      await prisma.salesRecord.update({
        where: { id: salesRecordId },
        data: {
          skuId,
          matchStatus: "CONFIRMED",
          matchConfidence: 1.0,
        },
      });

      // 학습 테이블에 저장
      await saveLearnedMatch(
        salesRecord.rawProductName,
        salesRecord.rawOptionName,
        salesRecord.channel.code,
        skuId
      );

      confirmed++;
    }

    return NextResponse.json({ confirmed });
  } catch (error) {
    console.error("매칭 확정 실패:", error);
    return NextResponse.json({ error: "매칭 확정에 실패했습니다" }, { status: 500 });
  }
}
