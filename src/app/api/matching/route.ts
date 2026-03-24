import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { runMatchingEngine } from "@/lib/matching/engine";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const batchId = searchParams.get("batchId");
    const status = searchParams.get("status");
    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = parseInt(searchParams.get("limit") ?? "50");

    const where: Record<string, unknown> = {};
    if (batchId) where.batchId = batchId;
    if (status) where.matchStatus = status;
    else where.matchStatus = { in: ["AI_MATCHED", "UNMATCHED"] };

    const [records, total] = await Promise.all([
      prisma.salesRecord.findMany({
        where,
        include: { sku: true, channel: true, batch: true },
        orderBy: { matchConfidence: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.salesRecord.count({ where }),
    ]);

    return NextResponse.json({ records, total, page, limit });
  } catch (error) {
    console.error("매칭 목록 조회 실패:", error);
    return NextResponse.json({ error: "매칭 목록 조회에 실패했습니다" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { batchId } = await request.json();

    if (!batchId) {
      return NextResponse.json({ error: "batchId가 필요합니다" }, { status: 400 });
    }

    const result = await runMatchingEngine(batchId);
    return NextResponse.json(result);
  } catch (error) {
    console.error("AI 매칭 실행 실패:", error);
    return NextResponse.json({ error: "AI 매칭 실행에 실패했습니다" }, { status: 500 });
  }
}
