import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export interface ClaudeMatchResult {
  channelProductName: string;
  skuId: string | null;
  confidence: number;
  reason: string;
}

export async function matchProductNames(
  channelProducts: Array<{ name: string; option?: string }>,
  skuList: Array<{ id: string; serialNo: number; productName: string; optionName?: string | null }>
): Promise<ClaudeMatchResult[]> {
  if (channelProducts.length === 0 || skuList.length === 0) {
    return channelProducts.map((p) => ({
      channelProductName: p.name,
      skuId: null,
      confidence: 0,
      reason: "SKU 목록이 비어있습니다",
    }));
  }

  const skuListText = skuList
    .map((s) => `- ID: ${s.id} | No: ${s.serialNo} | 상품명: ${s.productName}${s.optionName ? ` | 옵션: ${s.optionName}` : ""}`)
    .join("\n");

  const productListText = channelProducts
    .map((p, i) => `${i + 1}. 상품명: "${p.name}"${p.option ? ` | 옵션: "${p.option}"` : ""}`)
    .join("\n");

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    system: `너는 이커머스 상품 데이터 매칭 전문가이다.
주어진 SKU 마스터 리스트와 채널별 상품명을 비교하여 가장 적합한 SKU를 매칭해라.

규칙:
1. 브랜드명, 제품 유형, 옵션 등을 종합적으로 고려
2. 매칭 불가 시 skuId를 null로 반환
3. confidence는 0.0~1.0 사이 값 (1.0 = 완벽 매칭)
4. 반드시 JSON 배열로만 응답. 설명이나 마크다운 없이 순수 JSON만 반환

응답 형식:
[{"channelProductName": "원본 상품명", "skuId": "매칭된 SKU ID 또는 null", "confidence": 0.92, "reason": "매칭 근거 설명"}]`,
    messages: [
      {
        role: "user",
        content: `다음 채널 상품명들을 아래 SKU 목록에서 매칭해줘.

[채널 상품명]
${productListText}

[SKU 마스터 목록]
${skuListText}

JSON 배열로만 응답해줘.`,
      },
    ],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";

  try {
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error("JSON 배열을 찾을 수 없습니다");
    const results: ClaudeMatchResult[] = JSON.parse(jsonMatch[0]);
    return results;
  } catch {
    console.error("Claude API 응답 파싱 실패:", text);
    return channelProducts.map((p) => ({
      channelProductName: p.name,
      skuId: null,
      confidence: 0,
      reason: "AI 응답 파싱 실패",
    }));
  }
}
