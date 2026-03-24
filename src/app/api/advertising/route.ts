import { prisma } from "@/lib/db";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const channelId = searchParams.get("channelId");
    const periodType = searchParams.get("periodType");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const where: Record<string, unknown> = {};

    if (channelId) {
      where.channelId = channelId;
    }

    if (periodType) {
      where.periodType = periodType;
    }

    if (startDate || endDate) {
      const periodFilter: Record<string, unknown> = {};
      if (startDate) {
        periodFilter.gte = new Date(startDate);
      }
      if (endDate) {
        periodFilter.lte = new Date(endDate);
      }
      where.periodStart = periodFilter;
    }

    const adSpends = await prisma.adSpend.findMany({
      where,
      include: {
        channel: true,
      },
      orderBy: { periodStart: "desc" },
    });

    return Response.json({ data: adSpends });
  } catch (error) {
    console.error("Ad spend list error:", error);
    return Response.json(
      { error: "광고비 목록 조회 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { channelId, periodType, periodStart, periodEnd, amount, memo } = body;

    if (!channelId || !periodType || !periodStart || !periodEnd) {
      return Response.json(
        { error: "채널, 기간유형, 시작일, 종료일은 필수입니다" },
        { status: 400 }
      );
    }

    if (typeof amount !== "number" || amount < 0) {
      return Response.json(
        { error: "광고비는 0 이상의 숫자여야 합니다" },
        { status: 400 }
      );
    }

    const channel = await prisma.channel.findUnique({
      where: { id: channelId },
    });

    if (!channel) {
      return Response.json(
        { error: "채널을 찾을 수 없습니다" },
        { status: 404 }
      );
    }

    const adSpend = await prisma.adSpend.upsert({
      where: {
        channelId_periodType_periodStart: {
          channelId,
          periodType,
          periodStart: new Date(periodStart),
        },
      },
      update: {
        periodEnd: new Date(periodEnd),
        amount,
        memo: memo ?? null,
      },
      create: {
        channelId,
        periodType,
        periodStart: new Date(periodStart),
        periodEnd: new Date(periodEnd),
        amount,
        memo: memo ?? null,
      },
    });

    return Response.json({ data: adSpend }, { status: 201 });
  } catch (error) {
    console.error("Ad spend create error:", error);
    return Response.json(
      { error: "광고비 등록 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
