const CHANNEL_PATTERNS: Record<string, { filePatterns: RegExp[]; headerKeywords: string[] }> = {
  COUPANG: {
    filePatterns: [/쿠팡/i, /coupang/i],
    headerKeywords: ["노출상품명", "쿠팡 상품번호", "로켓배송"],
  },
  NAVER: {
    filePatterns: [/네이버/i, /스마트스토어/i, /naver/i, /smartstore/i],
    headerKeywords: ["스마트스토어", "네이버페이", "상품주문번호"],
  },
  ELEVENST: {
    filePatterns: [/11번가/i, /11st/i, /eleven/i],
    headerKeywords: ["11번가", "셀러오피스"],
  },
  GMARKET_AUCTION: {
    filePatterns: [/지마켓/i, /gmarket/i, /옥션/i, /auction/i],
    headerKeywords: ["G마켓", "옥션", "ESM"],
  },
  KAKAO_GIFT: {
    filePatterns: [/카카오/i, /kakao/i, /선물하기/i],
    headerKeywords: ["카카오", "선물하기", "카카오톡"],
  },
  OWN_MALL: {
    filePatterns: [/자사몰/i, /자사/i, /own/i],
    headerKeywords: ["자사몰"],
  },
  OFFLINE: {
    filePatterns: [/오프라인/i, /offline/i, /매장/i],
    headerKeywords: ["오프라인", "매장"],
  },
};

export function detectChannelFromFileName(fileName: string): string | null {
  for (const [code, { filePatterns }] of Object.entries(CHANNEL_PATTERNS)) {
    if (filePatterns.some((p) => p.test(fileName))) {
      return code;
    }
  }
  return null;
}

export function detectChannelFromHeaders(headers: string[]): string | null {
  const headerStr = headers.join(" ");
  for (const [code, { headerKeywords }] of Object.entries(CHANNEL_PATTERNS)) {
    if (headerKeywords.some((kw) => headerStr.includes(kw))) {
      return code;
    }
  }
  return null;
}

export function detectChannel(fileName: string, headers: string[]): string | null {
  return detectChannelFromFileName(fileName) ?? detectChannelFromHeaders(headers);
}
