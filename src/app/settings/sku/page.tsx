"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import Select from "@/components/ui/Select";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import { ShoppingCart, Store, Package, Gift, Monitor, MapPin, Tag } from "lucide-react";

// 채널 아이콘 매핑
const CHANNEL_ICONS: Record<string, { icon: typeof ShoppingCart; color: string; label: string }> = {
  COUPANG:         { icon: ShoppingCart, color: "text-red-500",    label: "쿠팡" },
  NAVER:           { icon: Store,        color: "text-green-500",  label: "네이버" },
  ELEVENST:        { icon: Tag,          color: "text-orange-500", label: "11번가" },
  GMARKET_AUCTION: { icon: Package,      color: "text-purple-500", label: "G마켓/옥션" },
  KAKAO_GIFT:      { icon: Gift,         color: "text-yellow-500", label: "카카오" },
  OWN_MALL:        { icon: Monitor,      color: "text-blue-500",   label: "자사몰" },
  OFFLINE:         { icon: MapPin,        color: "text-gray-500",   label: "오프라인" },
};

interface Sku {
  id: string; serialNo: number; productName: string;
  optionName?: string | null; baseDate?: string | null;
  costPrice: number; isActive: boolean;
  matchedChannels: Array<{ code: string; name: string }>;
}

interface Pagination { page: number; limit: number; total: number; totalPages: number; }

const SYSTEM_FIELDS = [
  { key: "productName", label: "상품명", required: true },
  { key: "optionName", label: "옵션명", required: false },
  { key: "baseDate", label: "기준일자", required: false },
  { key: "costPrice", label: "원가", required: true },
];

export default function SkuPage() {
  const [skus, setSkus] = useState<Sku[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // 인라인 편집
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ productName: "", optionName: "", baseDate: "", costPrice: "" });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Sku | null>(null);
  const [deleting, setDeleting] = useState(false);

  // 엑셀 업로드
  const [step, setStep] = useState<"idle" | "loading" | "preview" | "saving">("idle");
  const [excelHeaders, setExcelHeaders] = useState<string[]>([]);
  const [excelData, setExcelData] = useState<Record<string, unknown>[]>([]);
  const [totalExcelRows, setTotalExcelRows] = useState(0);
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>({});
  const [editingCell, setEditingCell] = useState<{ row: number; col: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  // 자동 매핑 힌트
  const AUTO_MAP: Record<string, string> = {
    "상품명": "productName", "제품명": "productName", "품명": "productName",
    "옵션명": "optionName", "옵션": "optionName", "옵션정보": "optionName",
    "기준일자": "baseDate", "기준일": "baseDate", "날짜": "baseDate", "일자": "baseDate",
    "매입원가": "costPrice", "원가": "costPrice", "매입가": "costPrice", "입고단가": "costPrice", "단가": "costPrice",
  };

  const fetchSkus = useCallback(async (page?: number, q?: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page ?? 1), limit: "20" });
      if (q ?? search) params.set("search", q ?? search);
      const res = await fetch(`/api/sku?${params}`);
      if (res.ok) {
        const data = await res.json();
        setSkus(data.data ?? []);
        setPagination((p) => ({ ...p, ...data.pagination }));
      }
    } catch { /* */ }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { fetchSkus(); }, [fetchSkus]);

  // === 엑셀 업로드 ===
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setStep("loading");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/sku/preview", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error ?? "파일 읽기 실패"); setStep("idle"); return; }

      setExcelHeaders(json.headers);
      setExcelData(json.data);
      setTotalExcelRows(json.totalRows);

      const mapping: Record<string, string> = {};
      for (const h of json.headers as string[]) {
        const mapped = AUTO_MAP[h];
        if (mapped) mapping[mapped] = h;
      }
      setFieldMapping(mapping);
      setStep("preview");
    } catch { toast.error("파일 처리 실패"); setStep("idle"); }
  };

  const updateCell = (rowIdx: number, header: string, value: string) => {
    setExcelData((prev) => { const next = [...prev]; next[rowIdx] = { ...next[rowIdx], [header]: value }; return next; });
  };

  const handleSave = async () => {
    if (!fieldMapping.productName || !fieldMapping.costPrice) {
      toast.warning("상품명, 원가 매핑은 필수입니다"); return;
    }
    setStep("saving");
    try {
      const res = await fetch("/api/sku/upload", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: excelData, fieldMapping }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error ?? "저장 실패"); setStep("preview"); return; }
      toast.success(`저장 완료: ${data.created}건 등록${data.errorCount ? `, ${data.errorCount}건 오류` : ""}`);
      resetUpload(); fetchSkus();
    } catch { toast.error("저장 실패"); setStep("preview"); }
  };

  const resetUpload = () => { setStep("idle"); setExcelData([]); setExcelHeaders([]); setFieldMapping({}); };

  // === 인라인 편집 ===
  const startEdit = (sku: Sku) => {
    setEditingId(sku.id);
    setEditForm({
      productName: sku.productName,
      optionName: sku.optionName ?? "",
      baseDate: sku.baseDate ? new Date(sku.baseDate).toISOString().slice(0, 10) : "",
      costPrice: String(sku.costPrice),
    });
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/sku/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: editForm.productName,
          optionName: editForm.optionName || null,
          baseDate: editForm.baseDate || null,
          costPrice: Number(editForm.costPrice) || 0,
        }),
      });
      if (res.ok) { toast.success("수정 완료"); setEditingId(null); fetchSkus(); }
      else { const d = await res.json(); toast.error(d.error ?? "수정 실패"); }
    } catch { toast.error("수정 실패"); } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/sku/${deleteTarget.id}`, { method: "DELETE" });
      if (res.ok) { toast.success("삭제 완료"); setDeleteTarget(null); fetchSkus(); }
    } catch { toast.error("삭제 실패"); } finally { setDeleting(false); }
  };

  const fmt = (v: number) => new Intl.NumberFormat("ko-KR").format(v) + "원";
  const mappedOk = !!fieldMapping.productName && !!fieldMapping.costPrice;

  const ChannelIcons = ({ channels }: { channels: Array<{ code: string; name: string }> }) => {
    if (!channels.length) return <span className="text-xs text-gray-300">-</span>;
    return (
      <div className="flex gap-1">
        {channels.map((ch) => {
          const cfg = CHANNEL_ICONS[ch.code];
          if (!cfg) return null;
          const Icon = cfg.icon;
          return (
            <div key={ch.code} className="relative group">
              <Icon className={`w-4 h-4 ${cfg.color}`} />
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block bg-gray-800 text-white text-xs rounded px-2 py-1 whitespace-nowrap z-20">
                {cfg.label}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">

      {/* === 엑셀 업로드 === */}
      <Card title="원가 엑셀 업로드">
        {step === "idle" && (
          <div>
            <p className="text-sm text-gray-600 mb-4">원가 엑셀 파일을 업로드하면 데이터를 확인/수정 후 저장합니다.</p>
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleFileSelect} className="hidden" />
            <Button onClick={() => fileInputRef.current?.click()}>엑셀 파일 선택</Button>
          </div>
        )}

        {step === "loading" && (
          <div className="flex flex-col items-center py-12 gap-3"><Spinner size="lg" /><p className="text-sm text-gray-500">파일 분석 중...</p></div>
        )}

        {(step === "preview" || step === "saving") && (
          <div className="space-y-4">
            {/* 필드 매핑 */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-800 mb-3">필드 매핑</h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {SYSTEM_FIELDS.map((f) => (
                  <div key={f.key}>
                    <label className="text-xs text-gray-600 mb-1 block">
                      {f.label} {f.required && <span className="text-red-500">*</span>}
                    </label>
                    <Select value={fieldMapping[f.key] ?? ""} onChange={(e) => setFieldMapping((p) => ({ ...p, [f.key]: e.target.value }))}
                      options={[{ value: "", label: "-- 선택 --" }, ...excelHeaders.map((h) => ({ value: h, label: h }))]} />
                  </div>
                ))}
              </div>
            </div>

            {/* 엑셀 원본 테이블 */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">엑셀 데이터 ({totalExcelRows}건 중 {excelData.length}건)</span>
                <span className="text-xs text-gray-400">셀 클릭으로 수정 가능</span>
              </div>
              <div className="overflow-auto rounded-lg border border-gray-200 max-h-[450px]">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-100 sticky top-0 z-10">
                    <tr>
                      <th className="px-2 py-2 text-xs text-gray-500 w-10">#</th>
                      {excelHeaders.map((h) => {
                        const sysField = Object.entries(fieldMapping).find(([, v]) => v === h)?.[0];
                        const def = SYSTEM_FIELDS.find((f) => f.key === sysField);
                        return (
                          <th key={h} className="px-2 py-2 text-xs text-left text-gray-700 min-w-[100px]">
                            <div>{h}</div>
                            {def && <Badge variant={def.required ? "info" : "default"}>→ {def.label}</Badge>}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-50">
                    {excelData.map((row, ri) => (
                      <tr key={ri} className="hover:bg-blue-50/20">
                        <td className="px-2 py-1 text-xs text-gray-400">{row.__row as number}</td>
                        {excelHeaders.map((h) => {
                          const isEd = editingCell?.row === ri && editingCell?.col === h;
                          const sysField = Object.entries(fieldMapping).find(([, v]) => v === h)?.[0];
                          const isCost = sysField === "costPrice";
                          return (
                            <td key={h} className={`px-2 py-1 cursor-pointer ${isCost ? "bg-yellow-50/60" : ""}`}
                              onClick={() => !isEd && setEditingCell({ row: ri, col: h })}>
                              {isEd ? (
                                <input autoFocus className="w-full px-1 py-0.5 text-sm border-2 border-blue-500 rounded outline-none"
                                  defaultValue={String(row[h] ?? "")}
                                  onBlur={(e) => { updateCell(ri, h, e.target.value); setEditingCell(null); }}
                                  onKeyDown={(e) => { if (e.key === "Enter") { updateCell(ri, h, (e.target as HTMLInputElement).value); setEditingCell(null); } if (e.key === "Escape") setEditingCell(null); }} />
                              ) : (
                                <span className={`text-sm ${isCost ? "font-semibold" : "text-gray-700"}`}>{String(row[h] ?? "")}</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Button variant="ghost" onClick={resetUpload}>취소</Button>
              <Button onClick={handleSave} loading={step === "saving"} disabled={!mappedOk}>확정 저장 ({excelData.length}건)</Button>
            </div>
          </div>
        )}
      </Card>

      {/* === 검색 === */}
      <Card>
        <form onSubmit={(e) => { e.preventDefault(); fetchSkus(1, search); }} className="flex items-end gap-2">
          <div className="flex-1"><Input label="검색" placeholder="상품명 또는 옵션명으로 검색" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <Button type="submit" variant="secondary">검색</Button>
        </form>
      </Card>

      {/* === SKU 마스터 목록 === */}
      <Card title={`원가 마스터 (${pagination.total}건)`}>
        {loading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : skus.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">등록된 데이터가 없습니다. 엑셀을 업로드해주세요.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 w-16">No.</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500">상품명</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500">옵션명</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 w-28">기준일자</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 w-28">원가</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 w-28">판매채널</th>
                  <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 w-24">수정</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {skus.map((sku) => (
                  <tr key={sku.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2.5 text-sm text-gray-400">{sku.serialNo}</td>

                    {editingId === sku.id ? (
                      <>
                        <td className="px-3 py-1"><input className="w-full rounded border px-2 py-1 text-sm" value={editForm.productName} onChange={(e) => setEditForm((p) => ({ ...p, productName: e.target.value }))} /></td>
                        <td className="px-3 py-1"><input className="w-full rounded border px-2 py-1 text-sm" value={editForm.optionName} onChange={(e) => setEditForm((p) => ({ ...p, optionName: e.target.value }))} /></td>
                        <td className="px-3 py-1"><input type="date" className="w-full rounded border px-2 py-1 text-sm" value={editForm.baseDate} onChange={(e) => setEditForm((p) => ({ ...p, baseDate: e.target.value }))} /></td>
                        <td className="px-3 py-1"><input type="number" min="0" className="w-full rounded border px-2 py-1 text-sm text-right" value={editForm.costPrice} onChange={(e) => setEditForm((p) => ({ ...p, costPrice: e.target.value }))} /></td>
                        <td className="px-3 py-2.5"><ChannelIcons channels={sku.matchedChannels} /></td>
                        <td className="px-3 py-1 text-right">
                          <div className="flex gap-1 justify-end">
                            <Button size="sm" onClick={saveEdit} loading={saving}>저장</Button>
                            <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>취소</Button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-3 py-2.5 text-sm text-gray-900">{sku.productName}</td>
                        <td className="px-3 py-2.5 text-sm text-gray-600">{sku.optionName || "-"}</td>
                        <td className="px-3 py-2.5 text-sm text-gray-500">{sku.baseDate ? new Date(sku.baseDate).toLocaleDateString("ko-KR") : "-"}</td>
                        <td className="px-3 py-2.5 text-sm font-medium text-gray-900">{fmt(sku.costPrice)}</td>
                        <td className="px-3 py-2.5"><ChannelIcons channels={sku.matchedChannels} /></td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="flex gap-1 justify-end">
                            <Button size="sm" variant="secondary" onClick={() => startEdit(sku)}>수정</Button>
                            <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(sku)} className="text-red-600 hover:bg-red-50">삭제</Button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-center gap-2">
            <Button size="sm" variant="secondary" disabled={pagination.page <= 1} onClick={() => fetchSkus(pagination.page - 1)}>이전</Button>
            <span className="text-sm text-gray-600">{pagination.page} / {pagination.totalPages}</span>
            <Button size="sm" variant="secondary" disabled={pagination.page >= pagination.totalPages} onClick={() => fetchSkus(pagination.page + 1)}>다음</Button>
          </div>
        )}
      </Card>

      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="삭제 확인">
        <p className="text-sm">{deleteTarget?.productName} {deleteTarget?.optionName ? `(${deleteTarget.optionName})` : ""} 을(를) 삭제하시겠습니까?</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>취소</Button>
          <Button onClick={handleDelete} loading={deleting} className="bg-red-600 hover:bg-red-700">삭제</Button>
        </div>
      </Modal>
    </div>
  );
}
