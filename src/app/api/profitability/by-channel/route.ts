import { NextRequest, NextResponse } from "next/server";
import { getChannelProfitability } from "@/lib/profitability/kpi";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    const now = new Date();
    const from = dateFrom ? new Date(dateFrom) : new Date(now.getFullYear(), now.getMonth(), 1);
    const to = dateTo ? new Date(dateTo) : now;

    const data = await getChannelProfitability(from, to);
    return NextResponse.json(data);
  } catch (error) {
    console.error("채널별 수익성 조회 실패:", error);
    return NextResponse.json({ error: "채널별 수익성 조회에 실패했습니다" }, { status: 500 });
  }
}
