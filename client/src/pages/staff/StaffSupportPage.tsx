import React, { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { toast } from 'sonner';
import { staffApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { EmptyState, StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { cn, formatDate } from '@/lib/utils';

export const StaffSupportPage: React.FC = () => {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string>('');
  const [replyText, setReplyText] = useState('');
  const [nextStatus, setNextStatus] = useState('RESOLVED');

  const { data: tickets, isLoading } = useQuery({
    queryKey: ['staff-tickets'],
    queryFn: staffApi.listTickets,
  });

  useEffect(() => {
    if (tickets?.length && !selectedId) {
      setSelectedId(tickets[0].id);
    }
  }, [tickets, selectedId]);

  const activeTicket = tickets?.find((t) => t.id === selectedId) ?? tickets?.[0];

  const updateMut = useMutation({
    mutationFn: () =>
      staffApi.updateTicket(activeTicket!.id, {
        status: nextStatus,
        staffReply: replyText || activeTicket?.staffReply || undefined,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['staff-tickets'] });
      void qc.invalidateQueries({ queryKey: ['staff-dashboard'] });
      setReplyText('');
      toast.success('Đã phản hồi và cập nhật ticket');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <TableSkeleton rows={6} />;
  if (!tickets || tickets.length === 0) {
    return <EmptyState title="Chưa có yêu cầu hỗ trợ nào" />;
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Trung tâm Hỗ trợ Khách hàng</h2>
        <p className="text-xs text-slate-500">
          Tiếp nhận câu hỏi tư vấn kích thước, đơn hàng và giải quyết khiếu nại.
        </p>
      </div>

      {/* 3-Pane Ticket Workspace (inspired by Screenshot 103708) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-slate-200 bg-white overflow-hidden min-h-[540px]">
        {/* Left: Ticket List */}
        <div className="lg:col-span-4 border-r border-slate-200 divide-y divide-slate-100 overflow-y-auto max-h-[600px]">
          {tickets.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedId(t.id)}
              className={cn(
                'w-full text-left p-4 hover:bg-slate-50 transition',
                activeTicket?.id === t.id && 'bg-slate-100/80'
              )}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-semibold text-slate-800 truncate">
                  {t.customer?.fullName || 'Khách hàng'}
                </span>
                <StatusBadge status={t.status} type="generic" />
              </div>
              <p className="text-sm font-medium text-slate-900 line-clamp-1">{t.subject}</p>
              <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{t.message}</p>
            </button>
          ))}
        </div>

        {/* Center: Conversation */}
        {activeTicket && (
          <div className="lg:col-span-5 flex flex-col justify-between p-5 border-r border-slate-200">
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-brown">
                  {activeTicket.category}
                </span>
                <h3 className="text-base font-bold text-slate-900">{activeTicket.subject}</h3>
              </div>

              <div className="rounded-2xl bg-slate-100 p-4 text-sm text-slate-800">
                <p className="text-xs font-semibold text-slate-500 mb-1">
                  {activeTicket.customer?.fullName} · {formatDate(activeTicket.createdAt, true)}
                </p>
                <p>{activeTicket.message}</p>
              </div>

              {activeTicket.staffReply && (
                <div className="rounded-2xl bg-olive/10 border border-olive/20 p-4 text-sm text-ink">
                  <p className="text-xs font-semibold text-olive mb-1">Phản hồi đã gửi</p>
                  <p>{activeTicket.staffReply}</p>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Nhập nội dung tư vấn / phản hồi cho khách hàng..."
                className="w-full rounded-xl border border-slate-200 p-3 text-sm"
              />
              <div className="flex items-center justify-between gap-2">
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
                >
                  <option value="IN_PROGRESS">Đang xử lý</option>
                  <option value="RESOLVED">Đã giải quyết</option>
                  <option value="CLOSED">Đóng ticket</option>
                </select>
                <Button size="sm" loading={updateMut.isPending} onClick={() => updateMut.mutate()}>
                  <Send className="h-3.5 w-3.5" /> Gửi phản hồi
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Right: Ticket Metadata */}
        {activeTicket && (
          <div className="lg:col-span-3 p-5 bg-slate-50/50 space-y-4 text-xs">
            <h4 className="font-semibold uppercase tracking-wider text-slate-500">
              Thông tin liên quan
            </h4>
            <div>
              <p className="text-slate-400">Khách hàng</p>
              <p className="font-semibold text-slate-800">{activeTicket.customer?.fullName}</p>
              <p className="text-slate-600">{activeTicket.customer?.email}</p>
              <p className="text-slate-600">{activeTicket.customer?.phone}</p>
            </div>
            {activeTicket.order && (
              <div>
                <p className="text-slate-400">Đơn hàng đính kèm</p>
                <p className="font-semibold text-olive">{activeTicket.order.orderCode}</p>
              </div>
            )}
            <div>
              <p className="text-slate-400">Trạng thái hiện tại</p>
              <div className="mt-1">
                <StatusBadge status={activeTicket.status} type="generic" />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
