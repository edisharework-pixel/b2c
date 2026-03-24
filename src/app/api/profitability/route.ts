import { NextRequest, NextResponse } from "next/server";
import { recalculateProfitability } from "@/lib/profitability/calculator";
import { getChannelProfitability } from "@/lib/profitability/kpi";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    const now = new Date();
    const from = dateFrom ? new Date(dateFrom) : new Date(now.getFullYear(), now.getMonth(), 1);
    const to = dateTo ? new Date(dateTo) : now;

    const channelData = await getChannelProfitability(from, to);

    return NextResponse.json({ channels: channelData, dateFrom: from, dateTo: to });
  } catch (error) {
    console.error("수익성 조회 실패:", error);
    return NextResponse.json({ error: "수익성 조회에 실패했습니다" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { dateFrom, dateTo, channelId } = await request.json();

    if (!dateFrom || !dateTo) {
      return NextResponse.json({ error: "dateFrom, dateTo가 필요합니다" }, { status: 400 });
    }

    const result = await recalculateProfitability(
      new Date(dateFrom),
      new Date(dateTo),
      channelId
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("수익성 재계산 실패:", error);
    return NextResponse.json({ error: "수익성 재계산에 실패했습니다" }, { status: 500 });
  }
}
