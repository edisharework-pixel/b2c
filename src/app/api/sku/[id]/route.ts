import { prisma } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const sku = await prisma.sku.findUnique({ where: { id } });
    if (!sku) return Response.json({ error: "SKU를 찾을 수 없습니다" }, { status: 404 });
    return Response.json({ data: sku });
  } catch (error) {
    console.error("SKU get error:", error);
    return Response.json({ error: "조회 실패" }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await request.json();
    const data: Record<string, unknown> = {};

    if (body.productName !== undefined) data.productName = body.productName;
    if (body.optionName !== undefined) data.optionName = body.optionName || null;
    if (body.baseDate !== undefined) data.baseDate = body.baseDate ? new Date(body.baseDate) : null;
    if (body.costPrice !== undefined) data.costPrice = Number(body.costPrice) || 0;

    const sku = await prisma.sku.update({ where: { id }, data });
    return Response.json({ data: sku });
  } catch (error) {
    console.error("SKU update error:", error);
    return Response.json({ error: "수정 실패" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await prisma.sku.delete({ where: { id } });
    return Response.json({ success: true });
  } catch (error) {
    console.error("SKU delete error:", error);
    return Response.json({ error: "삭제 실패" }, { status: 500 });
  }
}
