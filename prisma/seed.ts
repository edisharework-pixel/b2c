import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "path";

const dbPath = path.resolve(__dirname, "..", "dev.db");
const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` });
const prisma = new PrismaClient({ adapter });

const channels = [
  { code: "COUPANG", name: "쿠팡", commissionRate: 0.108 },
  { code: "NAVER", name: "네이버 스마트스토어", commissionRate: 0.055 },
  { code: "ELEVENST", name: "11번가", commissionRate: 0.13 },
  { code: "GMARKET_AUCTION", name: "G마켓/옥션", commissionRate: 0.12 },
  { code: "KAKAO_GIFT", name: "카카오선물하기", commissionRate: 0.15 },
  { code: "OWN_MALL", name: "자사몰", commissionRate: 0.035 },
  { code: "OFFLINE", name: "오프라인", commissionRate: 0 },
];

async function main() {
  for (const ch of channels) {
    await prisma.channel.upsert({
      where: { code: ch.code },
      update: { name: ch.name, commissionRate: ch.commissionRate },
      create: ch,
    });
  }
  console.log(`Seeded ${channels.length} channels`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
