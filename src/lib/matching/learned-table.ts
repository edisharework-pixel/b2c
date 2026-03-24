import { prisma } from "@/lib/db";

export interface LearnedMatch {
  skuId: string;
  confidence: number;
}

function normalizeProductName(name: string): string {
  return name
    .replace(/\s+/g, " ")
    .replace(/[[\](){}]/g, "")
    .trim()
    .toLowerCase();
}

export async function findLearnedMatch(
  channelProductName: string,
  channelOptionName: string | null | undefined,
  channelCode: string
): Promise<LearnedMatch | null> {
  const normalized = normalizeProductName(channelProductName);

  const match = await prisma.matchingLearned.findFirst({
    where: {
      channelProductName: normalized,
      channelCode,
      ...(channelOptionName ? { channelOptionName: channelOptionName.trim() } : {}),
    },
  });

  if (match) {
    return { skuId: match.skuId, confidence: 1.0 };
  }

  return null;
}

export async function saveLearnedMatch(
  channelProductName: string,
  channelOptionName: string | null | undefined,
  channelCode: string,
  skuId: string
): Promise<void> {
  const normalized = normalizeProductName(channelProductName);

  await prisma.matchingLearned.upsert({
    where: {
      channelProductName_channelOptionName_channelCode: {
        channelProductName: normalized,
        channelOptionName: channelOptionName?.trim() ?? "",
        channelCode,
      },
    },
    update: { skuId, confirmedAt: new Date() },
    create: {
      channelProductName: normalized,
      channelOptionName: channelOptionName?.trim() ?? "",
      channelCode,
      skuId,
    },
  });
}
