import { prisma } from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const { commissionRate } = body;

    if (typeof commissionRate !== "number" || commissionRate < 0 || commissionRate > 100) {
      return Response.json(
        { error: "수수료율은 0에서 100 사이의 숫자여야 합니다" },
        { status: 400 }
      );
    }

    const existing = await prisma.channel.findUnique({
      where: { id },
    });

    if (!existing) {
      return Response.json(
        { error: "채널을 찾을 수 없습니다" },
        { status: 404 }
      );
    }

    const channel = await prisma.channel.update({
      where: { id },
      data: { commissionRate },
    });

    return Response.json({ data: channel });
  } catch (error) {
    console.error("Channel update error:", error);
    return Response.json(
      { error: "채널 수수료 수정 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
