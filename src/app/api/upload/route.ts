import { prisma } from "@/lib/db";
import { detectAndParse } from "@/lib/parsers";
import * as XLSX from "xlsx";

export async function GET() {
  try {
    const batches = await prisma.uploadBatch.findMany({
      include: { channel: { select: { code: true, name: true } } },
      orderBy: { uploadedAt: "desc" },
      take: 50,
    });

    return Response.json({ batches });
  } catch (error) {
    console.error("Batch list error:", error);
    return Response.json(
      { error: "업로드 이력 조회 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];

    if (!files.length) {
      return Response.json(
        { error: "파일이 첨부되지 않았습니다" },
        { status: 400 }
      );
    }

    const results = [];

    for (const file of files) {
      const fileName = file.name;
      const buffer = Buffer.from(await file.arrayBuffer());
      const workbook = XLSX.read(buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];

      if (!sheetName) {
        results.push({
          fileName,
          success: false,
          error: "워크시트를 찾을 수 없습니다",
        });
        continue;
      }

      const worksheet = workbook.Sheets[sheetName];
      const worksheetData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);

      const { channelCode, result } = detectAndParse(fileName, worksheetData);

      if (channelCode === "UNKNOWN") {
        results.push({
          fileName,
          success: false,
          channelCode,
          error: "채널을 감지할 수 없습니다",
          errors: result.errors,
        });
        continue;
      }

      // Find or create channel
      let channel = await prisma.channel.findUnique({
        where: { code: channelCode },
      });

      if (!channel) {
        channel = await prisma.channel.create({
          data: {
            code: channelCode,
            name: channelCode,
            commissionRate: 0,
          },
        });
      }

      // Create upload batch
      const batch = await prisma.uploadBatch.create({
        data: {
          fileName,
          channelId: channel.id,
          status: "PARSING",
          totalRows: worksheetData.length,
          parsedRows: result.records.length,
          errorRows: result.errors.length,
          errorDetails: result.errors.length > 0
            ? JSON.stringify(result.errors)
            : null,
        },
      });

      // Create sales records
      if (result.records.length > 0) {
        await prisma.salesRecord.createMany({
          data: result.records.map((record) => ({
            batchId: batch.id,
            channelId: channel.id,
            orderNumber: record.orderNumber ?? null,
            orderDate: record.orderDate ? new Date(record.orderDate) : null,
            rawProductName: record.productName,
            rawOptionName: record.optionName ?? null,
            sellingPrice: record.sellingPrice,
            quantity: record.quantity,
            paymentAmount: record.paymentAmount,
            shippingFee: record.shippingFee,
            commission: record.commission,
            settlementAmount: record.settlementAmount,
            matchStatus: "UNMATCHED",
          })),
        });
      }

      // Update batch status
      await prisma.uploadBatch.update({
        where: { id: batch.id },
        data: {
          status: result.errors.length > 0 ? "PARTIAL" : "COMPLETED",
        },
      });

      results.push({
        fileName,
        success: true,
        channelCode,
        batchId: batch.id,
        totalRows: worksheetData.length,
        parsedRows: result.records.length,
        errorRows: result.errors.length,
        errors: result.errors,
      });
    }

    return Response.json({ results });
  } catch (error) {
    console.error("Upload error:", error);
    return Response.json(
      { error: "파일 업로드 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
