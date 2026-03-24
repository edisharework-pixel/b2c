import type { ParsedSalesRecord } from "@/types/sales";

export interface ParseError {
  row: number;
  field: string;
  message: string;
}

export interface ParseResult {
  records: ParsedSalesRecord[];
  errors: ParseError[];
}

export interface ChannelParser {
  channelCode: string;
  detect(headers: string[], fileName: string): boolean;
  parse(rows: Record<string, unknown>[]): ParseResult;
}
