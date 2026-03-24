import { prisma } from "@/lib/db";

export async function PUT(request: Request) {
  try {
    const { rows, fieldMapping } = await request.json();

    if (!Array.isArray(rows) || !rows.length) {
      return Response.json({ error: "저장할 데이터가 없습니다" }, { status: 400 });
    }
    if (!fieldMapping?.productName || !fieldMapping?.costPrice) {
      return Response.json({ error: "상품명, 원가 매핑 필수" }, { status: 400 });
    }

    // 현재 최대 serialNo
    const last = await prisma.sku.findFirst({ orderBy: { serialNo: "desc" }, select: { serialNo: true } });
    let seq = (last?.serialNo ?? 0) + 1;

    let created = 0;
    const errors: Array<{ row: number; message: string }> = [];

    for (const row of rows) {
      const rowNum = row.__row ?? 0;
      try {
        const productName = String(row[fieldMapping.productName] ?? "").trim();
        if (!productName) { errors.push({ row: rowNum, message: "상품명 없음" }); continue; }

        const rawCost = row[fieldMapping.costPrice];
        const costPrice = Number(String(rawCost ?? "0").replace(/[,원₩\s]/g, "")) || 0;

        const optionName = fieldMapping.optionName ? String(row[fieldMapping.optionName] ?? "").trim() || null : null;

        let baseDate: Date | null = null;
        if (fieldMapping.baseDate) {
          const raw = String(row[fieldMapping.baseDate] ?? "").trim();
          if (raw) {
            // 20250922 형식 처리
            if (/^\d{8}$/.test(raw)) {
              baseDate = new Date(`${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`);
            } else {
              const d = new Date(raw);
              if (!isNaN(d.getTime())) baseDate = d;
            }
          }
        }

        await prisma.sku.create({
          data: {
            serialNo: seq++,
            productName,
            optionName,
            baseDate,
            costPrice,
          },
        });
        created++;
      } catch (err) {
        console.error(`Row ${rowNum} error:`, err);
        errors.push({ row: rowNum, message: String(err instanceof Error ? err.message : err) });
      }
    }

    return Response.json({ totalRows: rows.length, created, errorCount: errors.length, errors: errors.slice(0, 20) });
  } catch (error) {
    console.error("SKU save error:", error);
    return Response.json({ error: "저장 실패: " + (error instanceof Error ? error.message : String(error)) }, { status: 500 });
  }
}
