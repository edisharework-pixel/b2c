"use client";

import { useState, useEffect, useCallback } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Spinner from "@/components/ui/Spinner";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";

interface Channel {
  id: string;
  code: string;
  name: string;
}

interface AdSpend {
  id: string;
  channelId: string;
  periodType: string;
  periodStart: string;
  periodEnd: string;
  amount: number;
  memo?: string | null;
  channel?: { name: string; code: string };
}

export default function AdvertisingPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [adSpends, setAdSpends] = useState<AdSpend[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdSpend | null>(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

  // Form state
  const [channelId, setChannelId] = useState("");
  const [periodType, setPeriodType] = useState("MONTHLY");
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");

  const fetchChannels = useCallback(async () => {
    try {
      const res = await fetch("/api/channels");
      const data = await res.json();
      setChannels(data.data ?? []);
    } catch {
      // ignore
    }
  }, []);

  const fetchAdSpends = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/advertising");
      const data = await res.json();
      setAdSpends(data.data ?? []);
    } catch {
      toast.error("광고비 목록 조회에 실패했습니다");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchChannels();
    fetchAdSpends();
  }, [fetchChannels, fetchAdSpends]);

  const resetForm = () => {
    setChannelId("");
    setPeriodType("MONTHLY");
    setPeriodStart("");
    setPeriodEnd("");
    setAmount("");
    setMemo("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!channelId) {
      toast.warning("채널을 선택해주세요");
      return;
    }
    if (!periodStart || !periodEnd) {
      toast.warning("기간을 입력해주세요");
      return;
    }
    const amountNum = Number(amount);
    if (isNaN(amountNum) || amountNum < 0) {
      toast.warning("광고비는 0 이상의 숫자여야 합니다");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/advertising", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channelId,
          periodType,
          periodStart,
          periodEnd,
          amount: amountNum,
          memo: memo || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "등록 실패");
      } else {
        toast.success("광고비가 등록되었습니다");
        resetForm();
        fetchAdSpends();
      }
    } catch {
      toast.error("등록 중 오류가 발생했습니다");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/advertising/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error ?? "삭제 실패");
      } else {
        toast.success("광고비가 삭제되었습니다");
        setDeleteTarget(null);
        fetchAdSpends();
      }
    } catch {
      toast.error("삭제 중 오류가 발생했습니다");
    } finally {
      setDeleting(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("ko-KR").format(value) + "원";
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("ko-KR");
  };

  const periodTypeOptions = [
    { value: "MONTHLY", label: "월간" },
    { value: "WEEKLY", label: "주간" },
  ];

  const channelOptions = channels.map((ch) => ({
    value: ch.id,
    label: ch.name,
  }));

  return (
    <div className="space-y-6">
      {/* Form */}
      <Card title="광고비 등록">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Select
              label="채널"
              options={channelOptions}
              placeholder="채널 선택"
              value={channelId}
              onChange={(e) => setChannelId(e.target.value)}
            />
            <Select
              label="기간 유형"
              options={periodTypeOptions}
              value={periodType}
              onChange={(e) => setPeriodType(e.target.value)}
            />
            <Input
              label="광고비 (원)"
              type="number"
              min="0"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                시작일
              </label>
              <input
                type="date"
                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                종료일
              </label>
              <input
                type="date"
                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
              />
            </div>
            <Input
              label="메모"
              placeholder="메모 (선택)"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={submitting}>
              광고비 등록
            </Button>
          </div>
        </form>
      </Card>

      {/* Ad Spend List */}
      <Card title="광고비 목록">
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        ) : adSpends.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">
            등록된 광고비가 없습니다.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    채널
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    기간 유형
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    기간
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    광고비
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    메모
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    액션
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {adSpends.map((ad) => (
                  <tr key={ad.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {ad.channel?.name ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {ad.periodType === "MONTHLY" ? "월간" : "주간"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {formatDate(ad.periodStart)} ~ {formatDate(ad.periodEnd)}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {formatCurrency(ad.amount)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 max-w-xs truncate">
                      {ad.memo ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(ad)}
                        className="text-red-600 hover:bg-red-50"
                      >
                        삭제
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="광고비 삭제 확인"
      >
        <p className="text-sm text-gray-600">
          {deleteTarget?.channel?.name} 채널의{" "}
          {deleteTarget ? formatDate(deleteTarget.periodStart) : ""} ~{" "}
          {deleteTarget ? formatDate(deleteTarget.periodEnd) : ""} 기간 광고비(
          {deleteTarget ? formatCurrency(deleteTarget.amount) : ""})를
          삭제하시겠습니까?
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            취소
          </Button>
          <Button
            onClick={handleDelete}
            loading={deleting}
            className="bg-red-600 hover:bg-red-700"
          >
            삭제
          </Button>
        </div>
      </Modal>
    </div>
  );
}
