"use client";

import { useState, useEffect, useCallback } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Select from "@/components/ui/Select";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/hooks/useToast";

interface MatchRecord {
  id: string;
  rawProductName: string;
  rawOptionName?: string | null;
  matchStatus: string;
  matchConfidence?: number | null;
  skuId?: string | null;
  sku?: { id: string; serialNo: number; productName: string } | null;
  channel?: { code: string; name: string } | null;
  batch?: { id: string; fileName: string } | null;
}

interface SkuOption {
  id: string;
  serialNo: number;
  productName: string;
}

interface BatchOption {
  id: string;
  fileName: string;
}

export default function MatchingPage() {
  const [records, setRecords] = useState<MatchRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [batchId, setBatchId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [skuOptions, setSkuOptions] = useState<SkuOption[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [bulkConfirming, setBulkConfirming] = useState(false);
  const [skuOverrides, setSkuOverrides] = useState<Record<string, string>>({});
  const toast = useToast();
  const limit = 50;

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (batchId) params.set("batchId", batchId);
      if (statusFilter) params.set("status", statusFilter);

      const res = await fetch(`/api/matching?${params}`);
      const data = await res.json();
      setRecords(data.records ?? []);
      setTotal(data.total ?? 0);
    } catch {
      toast.error("매칭 목록 조회에 실패했습니다");
    } finally {
      setLoading(false);
    }
  }, [page, batchId, statusFilter, toast]);

  const fetchBatches = useCallback(async () => {
    try {
      const res = await fetch("/api/upload");
      if (res.ok) {
        const data = await res.json();
        setBatches(
          (data.batches ?? []).map((b: { id: string; fileName: string }) => ({
            id: b.id,
            fileName: b.fileName,
          }))
        );
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchSkus = useCallback(async () => {
    try {
      const res = await fetch("/api/sku?limit=100");
      if (res.ok) {
        const data = await res.json();
        setSkuOptions(
          (data.data ?? []).map((s: SkuOption) => ({
            id: s.id,
            serialNo: s.serialNo,
            productName: s.productName,
          }))
        );
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchBatches();
    fetchSkus();
  }, [fetchBatches, fetchSkus]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === records.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(records.map((r) => r.id)));
    }
  };

  const getSkuIdForRecord = (record: MatchRecord) => {
    return skuOverrides[record.id] ?? record.skuId ?? "";
  };

  const confirmSelected = async () => {
    const toConfirm = records
      .filter((r) => selected.has(r.id))
      .map((r) => ({
        salesRecordId: r.id,
        skuId: getSkuIdForRecord(r),
      }))
      .filter((r) => r.skuId);

    if (toConfirm.length === 0) {
      toast.warning("확정할 매칭 SKU가 없습니다. SKU를 선택해주세요.");
      return;
    }

    setConfirming(true);
    try {
      const res = await fetch("/api/matching/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ records: toConfirm }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "확정 실패");
      } else {
        toast.success(`${data.confirmed ?? 0}건 확정 완료`);
        setSelected(new Set());
        fetchRecords();
      }
    } catch {
      toast.error("확정 중 오류가 발생했습니다");
    } finally {
      setConfirming(false);
    }
  };

  const confirmSingleRow = async (record: MatchRecord) => {
    const skuId = getSkuIdForRecord(record);
    if (!skuId) {
      toast.warning("SKU를 선택해주세요.");
      return;
    }

    setConfirming(true);
    try {
      const res = await fetch("/api/matching/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          records: [{ salesRecordId: record.id, skuId }],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "확정 실패");
      } else {
        toast.success("매칭 확정 완료");
        fetchRecords();
      }
    } catch {
      toast.error("확정 중 오류가 발생했습니다");
    } finally {
      setConfirming(false);
    }
  };

  const confirmBulk = async () => {
    if (!batchId) {
      toast.warning("일괄 확정할 배치를 선택해주세요.");
      return;
    }

    setBulkConfirming(true);
    try {
      const res = await fetch("/api/matching/confirm-bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId, minConfidence: 0.85 }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "일괄 확정 실패");
      } else {
        toast.success(`${data.confirmed ?? 0}건 일괄 확정 완료`);
        fetchRecords();
      }
    } catch {
      toast.error("일괄 확정 중 오류가 발생했습니다");
    } finally {
      setBulkConfirming(false);
    }
  };

  const confidenceBadge = (confidence?: number | null) => {
    if (confidence == null) return <Badge variant="default">-</Badge>;
    const pct = Math.round(confidence * 100);
    if (confidence >= 0.85) return <Badge variant="success">{pct}%</Badge>;
    if (confidence >= 0.6) return <Badge variant="warning">{pct}%</Badge>;
    return <Badge variant="error">{pct}%</Badge>;
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case "UNMATCHED":
        return <Badge variant="default">미매칭</Badge>;
      case "AI_MATCHED":
        return <Badge variant="info">AI매칭</Badge>;
      case "CONFIRMED":
        return <Badge variant="success">확정</Badge>;
      default:
        return <Badge variant="default">{status}</Badge>;
    }
  };

  const totalPages = Math.ceil(total / limit);

  const statusOptions = [
    { value: "", label: "전체" },
    { value: "UNMATCHED", label: "미매칭" },
    { value: "AI_MATCHED", label: "AI매칭" },
    { value: "CONFIRMED", label: "확정" },
  ];

  const batchOptions = [
    { value: "", label: "전체 배치" },
    ...batches.map((b) => ({ value: b.id, label: b.fileName })),
  ];

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <Card>
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-64">
            <Select
              label="배치 선택"
              options={batchOptions}
              value={batchId}
              onChange={(e) => {
                setBatchId(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="w-48">
            <Select
              label="상태 필터"
              options={statusOptions}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="text-sm text-gray-500">
            총 {total}건
          </div>
        </div>
      </Card>

      {/* Matching Review Table */}
      <Card title="매칭 검수">
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        ) : records.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">
            매칭 대상 데이터가 없습니다.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selected.size === records.length && records.length > 0}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    원본 상품명
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    채널
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    AI 추천 SKU
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    신뢰도
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    상태
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    액션
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {records.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        checked={selected.has(record.id)}
                        onChange={() => toggleSelect(record.id)}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 max-w-xs">
                      <div className="truncate" title={record.rawProductName}>
                        {record.rawProductName}
                      </div>
                      {record.rawOptionName && (
                        <div className="text-xs text-gray-500 truncate" title={record.rawOptionName}>
                          {record.rawOptionName}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Badge variant="info">{record.channel?.name ?? "-"}</Badge>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <select
                        className="block w-full min-w-[200px] rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        value={getSkuIdForRecord(record)}
                        onChange={(e) =>
                          setSkuOverrides((prev) => ({
                            ...prev,
                            [record.id]: e.target.value,
                          }))
                        }
                      >
                        <option value="">SKU 선택...</option>
                        {record.sku && !skuOptions.find((s) => s.id === record.sku!.id) && (
                          <option value={record.sku.id}>
                            {record.sku.productName}
                          </option>
                        )}
                        {skuOptions.map((sku) => (
                          <option key={sku.id} value={sku.id}>
                            {sku.productName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {confidenceBadge(record.matchConfidence)}
                    </td>
                    <td className="px-4 py-3 text-sm">{statusLabel(record.matchStatus)}</td>
                    <td className="px-4 py-3 text-sm">
                      <Button
                        size="sm"
                        onClick={() => confirmSingleRow(record)}
                        disabled={
                          confirming ||
                          record.matchStatus === "CONFIRMED" ||
                          !getSkuIdForRecord(record)
                        }
                      >
                        확정
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              이전
            </Button>
            <span className="text-sm text-gray-600">
              {page} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              다음
            </Button>
          </div>
        )}
      </Card>

      {/* Bottom Action Bar */}
      <div className="sticky bottom-0 z-10 rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">
            {selected.size > 0 ? `${selected.size}건 선택됨` : "선택된 항목 없음"}
          </span>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={confirmBulk}
              loading={bulkConfirming}
              disabled={!batchId || bulkConfirming}
            >
              신뢰도 85%+ 일괄 확정
            </Button>
            <Button
              onClick={confirmSelected}
              loading={confirming}
              disabled={selected.size === 0 || confirming}
            >
              선택 확정 ({selected.size}건)
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
