import { NextRequest, NextResponse } from "next/server";
import { getProductProfitability } from "@/lib/profitability/kpi";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const limit = parseInt(searchParams.get("limit") ?? "10");
    const order = (searchParams.get("order") ?? "best") as "best" | "worst";

    const now = new Date();
    const from = dateFrom ? new Date(dateFrom) : new Date(now.getFullYear(), now.getMonth(), 1);
    const to = dateTo ? new Date(dateTo) : now;

    const data = await getProductProfitability(from, to, limit, order);
    return NextResponse.json(data);
  } catch (error) {
    console.error("상품별 수익성 조회 실패:", error);
    return NextResponse.json({ error: "상품별 수익성 조회에 실패했습니다" }, { status: 500 });
  }
}
