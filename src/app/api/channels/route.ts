import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const channels = await prisma.channel.findMany({
      orderBy: { name: "asc" },
    });

    return Response.json({ data: channels });
  } catch (error) {
    console.error("Channel list error:", error);
    return Response.json(
      { error: "채널 목록 조회 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
