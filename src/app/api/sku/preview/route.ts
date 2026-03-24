import * as XLSX from "xlsx";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return Response.json({ error: "파일이 첨부되지 않았습니다" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];

    if (!sheetName) {
      return Response.json({ error: "워크시트를 찾을 수 없습니다" }, { status: 400 });
    }

    const worksheet = workbook.Sheets[sheetName];

    // 먼저 raw 데이터로 읽어서 실제 헤더 행을 찾기
    const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as unknown[][];

    if (!rawRows.length) {
      return Response.json({ error: "데이터가 비어있습니다" }, { status: 400 });
    }

    // 헤더 행 자동 감지: 값이 3개 이상 있고, 대부분 문자열인 첫 행
    let headerRowIdx = 0;
    for (let i = 0; i < Math.min(rawRows.length, 20); i++) {
      const row = rawRows[i] as unknown[];
      if (!row || row.length < 3) continue;

      const nonEmpty = row.filter((v) => v != null && String(v).trim() !== "");
      if (nonEmpty.length < 3) continue;

      // 문자열 비율이 높으면 헤더 행으로 판단
      const strCount = nonEmpty.filter((v) => typeof v === "string" && isNaN(Number(v))).length;
      if (strCount >= nonEmpty.length * 0.5) {
        headerRowIdx = i;
        break;
      }
    }

    // 헤더 추출
    const headerRow = rawRows[headerRowIdx] as unknown[];
    const headers: string[] = headerRow.map((v, idx) => {
      const s = v != null ? String(v).trim() : "";
      return s || `컬럼${idx + 1}`;
    }).filter((h) => h !== "");

    // 데이터 행 추출 (헤더 다음부터)
    const dataRows = rawRows.slice(headerRowIdx + 1);
    const data: Record<string, unknown>[] = [];

    for (let i = 0; i < Math.min(dataRows.length, 500); i++) {
      const row = dataRows[i] as unknown[];
      if (!row || row.length === 0) continue;

      // 완전히 빈 행 건너뛰기
      const hasData = row.some((v) => v != null && String(v).trim() !== "");
      if (!hasData) continue;

      const obj: Record<string, unknown> = { __row: headerRowIdx + i + 2 };
      for (let j = 0; j < headers.length; j++) {
        obj[headers[j]] = row[j] ?? "";
      }
      data.push(obj);
    }

    if (!data.length) {
      return Response.json({ error: "유효한 데이터가 없습니다" }, { status: 400 });
    }

    return Response.json({
      totalRows: data.length,
      headers,
      headerRowIdx: headerRowIdx + 1, // 1-based
      data,
    });
  } catch (error) {
    console.error("SKU preview error:", error);
    return Response.json({ error: "파일 읽기에 실패했습니다" }, { status: 500 });
  }
}
