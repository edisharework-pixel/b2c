"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/hooks/useToast";
import { useRouter } from "next/navigation";
import { Settings } from "lucide-react";

interface UploadResult {
  fileName: string;
  success: boolean;
  channelCode?: string;
  batchId?: string;
  totalRows?: number;
  parsedRows?: number;
  errorRows?: number;
  errors?: Array<{ row: number; message: string }>;
  error?: string;
}

interface BatchInfo {
  id: string;
  fileName: string;
  status: string;
  totalRows: number;
  parsedRows: number;
  errorRows: number;
  createdAt: string;
  channel?: { code: string; name: string };
}

const ACCEPT_TYPES = ".xlsx,.xls,.csv";

export default function UploadPage() {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [expandedErrors, setExpandedErrors] = useState<Set<number>>(new Set());
  const [matchingBatchId, setMatchingBatchId] = useState<string | null>(null);
  const [batches, setBatches] = useState<BatchInfo[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const router = useRouter();

  const fetchBatches = useCallback(async () => {
    try {
      const res = await fetch("/api/upload");
      if (res.ok) {
        const data = await res.json();
        setBatches(data.batches ?? []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingBatches(false);
    }
  }, []);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  const handleUpload = async (files: FileList | File[]) => {
    if (!files.length) return;

    // 원가/SKU 파일 감지 → SKU 페이지로 안내
    const skuKeywords = ["원가", "sku", "SKU", "마스터", "매입"];
    const skuFiles = Array.from(files).filter((f) =>
      skuKeywords.some((kw) => f.name.includes(kw))
    );
    if (skuFiles.length > 0) {
      const confirmed = window.confirm(
        `"${skuFiles[0].name}" 파일은 원가/SKU 데이터로 보입니다.\n\nSKU 마스터 관리 페이지에서 업로드하시겠습니까?\n(확인: SKU 페이지로 이동 / 취소: 여기서 판매 데이터로 업로드)`
      );
      if (confirmed) {
        router.push("/settings/sku");
        return;
      }
    }

    setUploading(true);
    setResults([]);

    try {
      const formData = new FormData();
      for (const file of Array.from(files)) {
        formData.append("files", file);
      }

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? "업로드 실패");
        return;
      }

      setResults(data.results ?? []);
      const successCount = (data.results ?? []).filter((r: UploadResult) => r.success).length;
      if (successCount > 0) {
        toast.success(`${successCount}개 파일 업로드 완료`);
        fetchBatches();
      }
    } catch {
      toast.error("업로드 중 오류가 발생했습니다");
    } finally {
      setUploading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    handleUpload(files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleUpload(e.target.files);
      e.target.value = "";
    }
  };

  const toggleErrors = (index: number) => {
    setExpandedErrors((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const runMatching = async (batchId: string) => {
    setMatchingBatchId(batchId);
    try {
      const res = await fetch("/api/matching", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "AI 매칭 실행 실패");
      } else {
        toast.success(
          `AI 매칭 완료: ${data.matched ?? 0}건 매칭, ${data.unmatched ?? 0}건 미매칭`
        );
        fetchBatches();
      }
    } catch {
      toast.error("AI 매칭 실행 중 오류가 발생했습니다");
    } finally {
      setMatchingBatchId(null);
    }
  };

  const channelBadgeVariant = (code?: string): "success" | "warning" | "info" | "default" => {
    if (!code) return "default";
    if (code.includes("COUPANG")) return "success";
    if (code.includes("NAVER")) return "info";
    return "warning";
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return <Badge variant="success">완료</Badge>;
      case "PARTIAL":
        return <Badge variant="warning">부분 완료</Badge>;
      case "PARSING":
        return <Badge variant="info">파싱 중</Badge>;
      default:
        return <Badge variant="default">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* SKU 안내 배너 */}
      <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-5 py-4">
        <div className="flex items-center gap-3">
          <Settings className="h-5 w-5 text-blue-600" />
          <div>
            <p className="text-sm font-medium text-blue-900">
              원가/SKU 마스터 등록이 먼저 필요합니다
            </p>
            <p className="text-xs text-blue-700 mt-0.5">
              원가 엑셀(SKU코드, 상품명, 매입원가, 물류비)을 먼저 업로드해야 상품 매칭 및 수익성 분석이 가능합니다.
            </p>
          </div>
        </div>
        <Button
          size="sm"
          onClick={() => router.push("/settings/sku")}
        >
          SKU 마스터 관리
        </Button>
      </div>

      {/* Drop Zone */}
      <Card title="판매 데이터 업로드">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-16 cursor-pointer transition-all duration-200 ${
            isDragging
              ? "border-blue-500 bg-blue-50"
              : "border-gray-300 bg-gray-50 hover:border-blue-400 hover:bg-blue-50/50"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPT_TYPES}
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />

          {uploading ? (
            <div className="flex flex-col items-center gap-3">
              <Spinner size="lg" />
              <p className="text-sm text-gray-600">파일 업로드 및 파싱 중...</p>
            </div>
          ) : (
            <>
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                stroke="currentColor"
                fill="none"
                viewBox="0 0 48 48"
                aria-hidden="true"
              >
                <path
                  d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p className="mt-4 text-base font-medium text-gray-700">
                파일을 드래그하여 놓거나 클릭하여 선택하세요
              </p>
              <p className="mt-1 text-sm text-gray-500">
                지원 형식: Excel (.xlsx, .xls), CSV (.csv)
              </p>
              <p className="mt-1 text-xs text-gray-400">
                쿠팡, 네이버 등 채널별 정산 데이터를 자동 감지합니다
              </p>
            </>
          )}
        </div>
      </Card>

      {/* Upload Results */}
      {results.length > 0 && (
        <Card title="업로드 결과">
          <div className="space-y-4">
            {results.map((result, idx) => (
              <div
                key={idx}
                className={`rounded-lg border p-4 ${
                  result.success ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-gray-900">{result.fileName}</span>
                    {result.channelCode && (
                      <Badge variant={channelBadgeVariant(result.channelCode)}>
                        {result.channelCode}
                      </Badge>
                    )}
                    {result.success ? (
                      <Badge variant="success">성공</Badge>
                    ) : (
                      <Badge variant="error">실패</Badge>
                    )}
                  </div>
                  {result.success && result.batchId && (
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        runMatching(result.batchId!);
                      }}
                      loading={matchingBatchId === result.batchId}
                      disabled={!!matchingBatchId}
                    >
                      AI 매칭 실행
                    </Button>
                  )}
                </div>

                {result.success && (
                  <div className="mt-2 flex gap-4 text-sm text-gray-600">
                    <span>전체 행: {result.totalRows ?? 0}</span>
                    <span>파싱 성공: {result.parsedRows ?? 0}</span>
                    <span className={result.errorRows ? "text-red-600" : ""}>
                      오류: {result.errorRows ?? 0}
                    </span>
                  </div>
                )}

                {!result.success && result.error && (
                  <p className="mt-2 text-sm text-red-700">{result.error}</p>
                )}

                {result.errors && result.errors.length > 0 && (
                  <div className="mt-2">
                    <button
                      onClick={() => toggleErrors(idx)}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      {expandedErrors.has(idx)
                        ? "오류 상세 접기"
                        : `오류 상세 보기 (${result.errors.length}건)`}
                    </button>
                    {expandedErrors.has(idx) && (
                      <ul className="mt-2 max-h-48 overflow-y-auto space-y-1 rounded bg-white/80 p-3">
                        {result.errors.map((err, errIdx) => (
                          <li key={errIdx} className="text-xs text-red-600">
                            행 {err.row}: {err.message}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Upload History */}
      <Card title="업로드 이력">
        {loadingBatches ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : batches.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            아직 업로드된 파일이 없습니다.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    파일명
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    채널
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    상태
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    전체 행
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    파싱
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    오류
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    업로드일
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    액션
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {batches.map((batch) => (
                  <tr key={batch.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-gray-900">{batch.fileName}</td>
                    <td className="px-4 py-3 text-sm">
                      <Badge variant={channelBadgeVariant(batch.channel?.code)}>
                        {batch.channel?.name ?? "-"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm">{statusBadge(batch.status)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{batch.totalRows}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{batch.parsedRows}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{batch.errorRows}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(batch.createdAt).toLocaleDateString("ko-KR")}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => runMatching(batch.id)}
                        loading={matchingBatchId === batch.id}
                        disabled={!!matchingBatchId}
                      >
                        AI 매칭 실행
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
