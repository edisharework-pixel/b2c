import type { ChannelParser, ParseResult } from "./types";
import { coupangParser } from "./coupang";
import { naverParser } from "./naver";
import {
  elevenstParser,
  gmarketAuctionParser,
  kakaoGiftParser,
  ownMallParser,
  offlineParser,
} from "./common-parser";

const parsers: ChannelParser[] = [
  coupangParser,
  naverParser,
  elevenstParser,
  gmarketAuctionParser,
  kakaoGiftParser,
  ownMallParser,
  offlineParser,
];

export interface DetectAndParseResult {
  channelCode: string;
  result: ParseResult;
}

export function detectAndParse(
  fileName: string,
  worksheetData: Record<string, unknown>[]
): DetectAndParseResult {
  if (!worksheetData.length) {
    return {
      channelCode: "UNKNOWN",
      result: {
        records: [],
        errors: [{ row: 0, field: "file", message: "데이터가 비어있습니다" }],
      },
    };
  }

  const headers = Object.keys(worksheetData[0]);

  for (const parser of parsers) {
    if (parser.detect(headers, fileName)) {
      return {
        channelCode: parser.channelCode,
        result: parser.parse(worksheetData),
      };
    }
  }

  return {
    channelCode: "UNKNOWN",
    result: {
      records: [],
      errors: [
        {
          row: 0,
          field: "channel",
          message: "채널을 자동 감지할 수 없습니다. 파일명에 채널명을 포함해 주세요.",
        },
      ],
    },
  };
}

export type { ChannelParser, ParseResult, ParseError } from "./types";
