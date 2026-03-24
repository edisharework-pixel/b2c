"use client";

import { useState, useEffect, useCallback } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/hooks/useToast";

interface Channel {
  id: string;
  code: string;
  name: string;
  commissionRate: number;
  isActive: boolean;
}

export default function ChannelsPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRate, setEditRate] = useState("");
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const fetchChannels = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/channels");
      const data = await res.json();
      setChannels(data.data ?? []);
    } catch {
      toast.error("채널 목록 조회에 실패했습니다");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchChannels();
  }, [fetchChannels]);

  const startEditing = (channel: Channel) => {
    setEditingId(channel.id);
    setEditRate(String(channel.commissionRate));
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditRate("");
  };

  const saveRate = async (id: string) => {
    const commissionRate = Number(editRate);
    if (isNaN(commissionRate) || commissionRate < 0 || commissionRate > 100) {
      toast.warning("수수료율은 0에서 100 사이의 숫자여야 합니다");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/channels/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commissionRate }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error ?? "수정 실패");
      } else {
        toast.success("수수료율이 수정되었습니다");
        setEditingId(null);
        fetchChannels();
      }
    } catch {
      toast.error("수정 중 오류가 발생했습니다");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card title="채널 수수료 설정">
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        ) : channels.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">
            등록된 채널이 없습니다. 데이터를 업로드하면 채널이 자동으로 생성됩니다.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    채널명
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    채널 코드
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    수수료율 (%)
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
                {channels.map((channel) => (
                  <tr key={channel.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {channel.name}
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-gray-600">
                      {channel.code}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {editingId === channel.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            className="w-24 rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                            value={editRate}
                            onChange={(e) => setEditRate(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveRate(channel.id);
                              if (e.key === "Escape") cancelEditing();
                            }}
                          />
                          <span className="text-gray-500">%</span>
                        </div>
                      ) : (
                        <span className="font-medium text-gray-900">
                          {channel.commissionRate}%
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {channel.isActive ? (
                        <Badge variant="success">활성</Badge>
                      ) : (
                        <Badge variant="default">비활성</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {editingId === channel.id ? (
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            onClick={() => saveRate(channel.id)}
                            loading={saving}
                          >
                            저장
                          </Button>
                          <Button size="sm" variant="ghost" onClick={cancelEditing}>
                            취소
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => startEditing(channel)}
                        >
                          수정
                        </Button>
                      )}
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
