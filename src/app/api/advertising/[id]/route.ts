import { prisma } from "@/lib/db";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await prisma.adSpend.findUnique({
      where: { id },
    });

    if (!existing) {
      return Response.json(
        { error: "광고비 항목을 찾을 수 없습니다" },
        { status: 404 }
      );
    }

    await prisma.adSpend.delete({
      where: { id },
    });

    return Response.json({ success: true, message: "광고비가 삭제되었습니다" });
  } catch (error) {
    console.error("Ad spend delete error:", error);
    return Response.json(
      { error: "광고비 삭제 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
