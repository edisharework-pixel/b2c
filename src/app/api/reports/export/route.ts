import { NextRequest, NextResponse } from "next/server";
import { generateProfitabilityReport } from "@/lib/export/excel-generator";

export async function POST(request: NextRequest) {
  try {
    const { dateFrom, dateTo, channelId } = await request.json();

    if (!dateFrom || !dateTo) {
      return NextResponse.json({ error: "dateFrom, dateTo가 필요합니다" }, { status: 400 });
    }

    const buffer = await generateProfitabilityReport(
      new Date(dateFrom),
      new Date(dateTo),
      channelId
    );

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="profitability_report_${dateFrom}_${dateTo}.xlsx"`,
      },
    });
  } catch (error) {
    console.error("보고서 생성 실패:", error);
    return NextResponse.json({ error: "보고서 생성에 실패했습니다" }, { status: 500 });
  }
}
