import { prisma } from "@/lib/db";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const search = sp.get("search") ?? "";
    const page = Math.max(1, Number(sp.get("page") ?? "1"));
    const limit = Math.min(100, Math.max(1, Number(sp.get("limit") ?? "20")));

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { productName: { contains: search } },
        { optionName: { contains: search } },
        { serialNo: isNaN(Number(search)) ? undefined : Number(search) },
      ].filter(Boolean);
    }

    const [skus, total] = await Promise.all([
      prisma.sku.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { serialNo: "asc" },
      }),
      prisma.sku.count({ where }),
    ]);

    // 각 SKU에 매칭된 채널 정보 추가
    const skuIds = skus.map((s) => s.id);
    const matchedChannels = await prisma.salesRecord.findMany({
      where: {
        skuId: { in: skuIds },
        matchStatus: { in: ["CONFIRMED", "AI_MATCHED", "AUTO_MATCHED"] },
      },
      select: { skuId: true, channel: { select: { code: true, name: true } } },
      distinct: ["skuId", "channelId"],
    });

    const channelMap = new Map<string, Array<{ code: string; name: string }>>();
    for (const m of matchedChannels) {
      if (!m.skuId) continue;
      const existing = channelMap.get(m.skuId) ?? [];
      if (!existing.some((c) => c.code === m.channel.code)) {
        existing.push({ code: m.channel.code, name: m.channel.name });
      }
      channelMap.set(m.skuId, existing);
    }

    const data = skus.map((s) => ({
      ...s,
      matchedChannels: channelMap.get(s.id) ?? [],
    }));

    return Response.json({
      data,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("SKU list error:", error);
    return Response.json({ error: "SKU 목록 조회 실패" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { productName, optionName, baseDate, costPrice } = body;

    if (!productName) {
      return Response.json({ error: "상품명은 필수입니다" }, { status: 400 });
    }

    // 일련번호 자동 생성
    const maxSerial = await prisma.sku.findFirst({ orderBy: { serialNo: "desc" }, select: { serialNo: true } });
    const nextSerial = (maxSerial?.serialNo ?? 0) + 1;

    const sku = await prisma.sku.create({
      data: {
        serialNo: nextSerial,
        productName,
        optionName: optionName ?? null,
        baseDate: baseDate ? new Date(baseDate) : null,
        costPrice: Number(costPrice) || 0,
      },
    });

    return Response.json({ data: sku }, { status: 201 });
  } catch (error) {
    console.error("SKU create error:", error);
    return Response.json({ error: "SKU 생성 실패" }, { status: 500 });
  }
}
