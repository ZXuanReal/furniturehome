import React, { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Eye, EyeOff, Lock, MessageSquare, Plus, Star, Trash2, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi, productsApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/FormFields';
import { Modal } from '@/components/common/Modal';
import { StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { formatDate, formatVND } from '@/lib/utils';

// 1. Reviews & Comments Moderation
export const AdminReviewsPage: React.FC = () => {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<'reviews' | 'comments'>('reviews');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'VISIBLE' | 'HIDDEN' | 'FLAGGED'>('ALL');
  const [replyingReview, setReplyingReview] = useState<{ id: string; text: string } | null>(null);
  const [replyingComment, setReplyingComment] = useState<{
    id: string;
    productId: string;
    text: string;
  } | null>(null);

  const { data: reviews, isLoading } = useQuery({
    queryKey: ['admin-reviews', statusFilter],
    queryFn: () => adminApi.listReviews(statusFilter),
  });

  const { data: comments, isLoading: loadingComments } = useQuery({
    queryKey: ['admin-comments', statusFilter],
    queryFn: () => adminApi.listAdminComments(statusFilter),
  });

  const modMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'VISIBLE' | 'HIDDEN' | 'FLAGGED' }) =>
      adminApi.moderateReview(id, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-reviews'] });
      toast.success('Đã cập nhật trạng thái đánh giá');
    },
  });

  const replyMut = useMutation({
    mutationFn: ({ id, reply }: { id: string; reply: string }) =>
      adminApi.replyReview(id, reply),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-reviews'] });
      setReplyingReview(null);
      toast.success('Đã gửi phản hồi của Shop');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const modCommentMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'VISIBLE' | 'HIDDEN' | 'FLAGGED' }) =>
      adminApi.moderateComment(id, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-comments'] });
      toast.success('Đã cập nhật trạng thái bình luận');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const replyCommentMut = useMutation({
    mutationFn: ({
      productId,
      parentId,
      content,
    }: {
      productId: string;
      parentId: string;
      content: string;
    }) => productsApi.postComment(productId, { content, parentId }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-comments'] });
      setReplyingComment(null);
      toast.success('Đã trả lời bình luận');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteCommentMut = useMutation({
    mutationFn: (id: string) => productsApi.deleteComment(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-comments'] });
      toast.success('Đã xóa bình luận');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-ink">Kiểm duyệt Đánh giá & Bình luận</h2>
          <p className="text-xs text-muted">
            Quản lý đánh giá xác thực (sao) và bình luận / hỏi đáp công khai trên trang sản phẩm.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'VISIBLE', 'FLAGGED', 'HIDDEN'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium border transition ${
                statusFilter === st
                  ? 'bg-olive text-white border-olive'
                  : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
              }`}
            >
              {st === 'ALL'
                ? 'Tất cả'
                : st === 'VISIBLE'
                ? 'Hiển thị'
                : st === 'FLAGGED'
                ? 'Gắn cờ'
                : 'Đã ẩn'}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs: Reviews vs Comments */}
      <div className="flex gap-2 border-b border-stone-200">
        <button
          type="button"
          onClick={() => setActiveTab('reviews')}
          className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium transition ${
            activeTab === 'reviews'
              ? 'border-olive text-olive'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <Star className="h-4 w-4" /> Đánh giá sao ({reviews?.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('comments')}
          className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-medium transition ${
            activeTab === 'comments'
              ? 'border-olive text-olive'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <MessageSquare className="h-4 w-4" /> Bình luận & Hỏi đáp ({comments?.length ?? 0})
        </button>
      </div>

      {activeTab === 'reviews' ? (
        isLoading ? (
          <TableSkeleton rows={5} />
        ) : !reviews?.length ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-muted">
            Chưa có đánh giá nào khớp bộ lọc.
          </div>
        ) : (
          <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="space-y-2 border-b border-stone-100 pb-3 last:border-0">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-ink">{r.user?.fullName}</span>
                      <span className="text-muted">· {r.product?.name}</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500 font-semibold">
                        {r.rating} <Star className="h-3 w-3 fill-current" />
                      </span>
                      <StatusBadge status={r.status} type="generic" />
                    </div>
                    <p className="text-sm text-ink">{r.comment || 'Không có nhận xét'}</p>
                    {r.staffReply && (
                      <p className="rounded-lg bg-stone-50 px-3 py-1.5 text-xs text-stone-700">
                        <span className="font-semibold text-olive">Phản hồi Shop: </span>
                        {r.staffReply}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setReplyingReview({ id: r.id, text: r.staffReply || '' })
                      }
                    >
                      {r.staffReply ? 'Sửa phản hồi' : 'Phản hồi'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        modMut.mutate({
                          id: r.id,
                          status: r.status === 'VISIBLE' ? 'HIDDEN' : 'VISIBLE',
                        })
                      }
                    >
                      {r.status === 'VISIBLE' ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Ẩn đánh giá
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Hiện lại
                        </>
                      )}
                    </Button>
                  </div>
                </div>
                {replyingReview?.id === r.id && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={replyingReview.text}
                      onChange={(e) =>
                        setReplyingReview({ id: r.id, text: e.target.value })
                      }
                      placeholder="Nhập nội dung phản hồi của FurniHome..."
                      className="flex-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
                    />
                    <Button
                      size="sm"
                      loading={replyMut.isPending}
                      disabled={!replyingReview.text.trim()}
                      onClick={() =>
                        replyMut.mutate({ id: r.id, reply: replyingReview.text.trim() })
                      }
                    >
                      Lưu
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setReplyingReview(null)}
                    >
                      Hủy
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : loadingComments ? (
        <TableSkeleton rows={5} />
      ) : !comments?.length ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-muted">
          Chưa có bình luận nào khớp bộ lọc.
        </div>
      ) : (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
          {comments.map((c) => (
            <div key={c.id} className="space-y-2 border-b border-stone-100 pb-3 last:border-0">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-ink">{c.userName}</span>
                    {(c.userRole === 'ADMIN' || c.userRole === 'STAFF') && (
                      <span className="rounded-full bg-olive/10 px-2 py-0.5 text-[10px] font-semibold text-olive">
                        FurniHome
                      </span>
                    )}
                    <span className="text-muted">· {c.productName}</span>
                    <span className="text-muted">{formatDate(c.createdAt, true)}</span>
                    <StatusBadge status={c.status} type="generic" />
                  </div>
                  {c.parentContent && (
                    <p className="text-[11px] italic text-stone-500">
                      Trả lời bình luận: “{c.parentContent}”
                    </p>
                  )}
                  <p className="text-sm text-ink">{c.content}</p>
                </div>
                <div className="flex gap-2">
                  {!c.parentId && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setReplyingComment({ id: c.id, productId: c.productId, text: '' })
                      }
                    >
                      Trả lời
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      modCommentMut.mutate({
                        id: c.id,
                        status: c.status === 'VISIBLE' ? 'HIDDEN' : 'VISIBLE',
                      })
                    }
                  >
                    {c.status === 'VISIBLE' ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Ẩn
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Hiện lại
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => deleteCommentMut.mutate(c.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  </Button>
                </div>
              </div>
              {replyingComment?.id === c.id && (
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={replyingComment.text}
                    onChange={(e) =>
                      setReplyingComment({
                        id: c.id,
                        productId: c.productId,
                        text: e.target.value,
                      })
                    }
                    placeholder={`Trả lời ${c.userName}...`}
                    className="flex-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
                  />
                  <Button
                    size="sm"
                    loading={replyCommentMut.isPending}
                    disabled={replyingComment.text.trim().length < 2}
                    onClick={() =>
                      replyCommentMut.mutate({
                        productId: c.productId,
                        parentId: c.id,
                        content: replyingComment.text.trim(),
                      })
                    }
                  >
                    Gửi
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setReplyingComment(null)}
                  >
                    Hủy
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// 2. Returns & Warranties Approval
export const AdminReturnsWarrantiesPage: React.FC = () => {
  const qc = useQueryClient();
  const { data: returns, isLoading: loadingRet } = useQuery({
    queryKey: ['admin-returns'],
    queryFn: adminApi.listReturns,
  });
  const { data: warranties, isLoading: loadingWar } = useQuery({
    queryKey: ['admin-warranties'],
    queryFn: adminApi.listWarranties,
  });

  const retMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      adminApi.updateReturn(id, status, `Admin chuyển sang ${status}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-returns'] });
      toast.success('Đã cập nhật yêu cầu đổi trả');
    },
  });

  const warMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      adminApi.updateWarranty(id, status, `Admin cập nhật ${status}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-warranties'] });
      toast.success('Đã cập nhật yêu cầu bảo hành');
    },
  });

  if (loadingRet || loadingWar) return <TableSkeleton rows={6} />;

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
        <h2 className="text-xl font-bold text-ink">Phê duyệt Yêu cầu Đổi trả</h2>
        {!returns?.length ? (
          <p className="text-sm text-muted">Chưa có yêu cầu đổi trả nào.</p>
        ) : (
          <div className="space-y-3">
            {returns.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <div>
                  <p className="font-semibold text-sm">
                    Đơn {r.order?.orderCode} — {r.customer?.fullName}
                  </p>
                  <p className="text-xs text-muted">{r.reason}</p>
                  {r.resolutionNote && (
                    <p className="text-xs text-brown mt-0.5">Ghi chú: {r.resolutionNote}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} type="generic" />
                  <select
                    value={r.status}
                    onChange={(e) => retMut.mutate({ id: r.id, status: e.target.value })}
                    className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
                  >
                    <option value="REVIEWING">REVIEWING</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
        <h2 className="text-xl font-bold text-ink">Quản lý Yêu cầu Bảo hành</h2>
        {!warranties?.length ? (
          <p className="text-sm text-muted">Chưa có yêu cầu bảo hành nào.</p>
        ) : (
          <div className="space-y-3">
            {warranties.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <div>
                  <p className="font-semibold text-sm">
                    {w.orderItem?.productName} (Đơn {w.orderItem?.order?.orderCode})
                  </p>
                  <p className="text-xs text-muted">{w.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={w.status} type="generic" />
                  <select
                    value={w.status}
                    onChange={(e) => warMut.mutate({ id: w.id, status: e.target.value })}
                    className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
                  >
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// 3. Users Management
export const AdminUsersPage: React.FC = () => {
  const qc = useQueryClient();
  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: adminApi.listUsers,
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'LOCKED' }) =>
      adminApi.toggleUserStatus(id, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Đã cập nhật trạng thái tài khoản');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold text-ink">Quản lý Tài khoản Người dùng</h2>
      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-left text-xs uppercase text-muted">
                <th className="py-3 pr-4">Họ tên</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Vai trò</th>
                <th className="py-3 pr-4">Số đơn</th>
                <th className="py-3 pr-4">Trạng thái</th>
                <th className="py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {(users ?? []).map((u) => (
                <tr key={u.id} className="border-b border-stone-100 last:border-0">
                  <td className="py-3 pr-4 font-medium">{u.fullName}</td>
                  <td className="py-3 pr-4 text-xs">{u.email}</td>
                  <td className="py-3 pr-4 text-xs font-semibold">{u.role}</td>
                  <td className="py-3 pr-4">{u.orderCount}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={u.status} type="generic" />
                  </td>
                  <td className="py-3 text-right">
                    {u.role !== 'ADMIN' && (
                      <Button
                        size="sm"
                        variant={u.status === 'ACTIVE' ? 'outline' : 'secondary'}
                        onClick={() =>
                          toggleMut.mutate({
                            id: u.id,
                            status: u.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE',
                          })
                        }
                      >
                        {u.status === 'ACTIVE' ? (
                          <>
                            <Lock className="h-3.5 w-3.5" /> Khóa
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5" /> Mở khóa
                          </>
                        )}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// 4. Employees Management
export const AdminEmployeesPage: React.FC = () => {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: 'Password123!',
    phone: '',
    employeeCode: '',
    position: 'Chuyên viên Đơn hàng & CSKH',
  });

  const { data: employees, isLoading } = useQuery({
    queryKey: ['admin-employees'],
    queryFn: adminApi.listEmployees,
  });

  const createMut = useMutation({
    mutationFn: () => adminApi.createEmployee(form),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-employees'] });
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
      setModalOpen(false);
      toast.success('Đã tạo tài khoản nhân viên mới');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-ink">Quản lý Nhân viên (Staff)</h2>
          <p className="text-xs text-muted">Cấp tài khoản và theo dõi hồ sơ nhân viên vận hành.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" /> Thêm nhân viên
        </Button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-left text-xs uppercase text-muted">
                <th className="py-3 pr-4">Mã NV</th>
                <th className="py-3 pr-4">Họ tên</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Chức vụ</th>
                <th className="py-3 pr-4">Ngày vào làm</th>
                <th className="py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {(employees ?? []).map((e) => (
                <tr key={e.id} className="border-b border-stone-100 last:border-0">
                  <td className="py-3 pr-4 font-mono font-semibold">{e.employeeCode}</td>
                  <td className="py-3 pr-4 font-medium">{e.user.fullName}</td>
                  <td className="py-3 pr-4 text-xs">{e.user.email}</td>
                  <td className="py-3 pr-4 text-xs">{e.position}</td>
                  <td className="py-3 pr-4 text-xs">{formatDate(e.hireDate)}</td>
                  <td className="py-3">
                    <StatusBadge status={e.status} type="generic" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tạo tài khoản nhân viên">
        <div className="space-y-3">
          <Input
            label="Mã nhân viên (VD: NV002)"
            value={form.employeeCode}
            onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
          />
          <Input
            label="Họ tên"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
          <Input
            label="Email đăng nhập"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            label="Mật khẩu khởi tạo"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <Input
            label="Chức vụ"
            value={form.position}
            onChange={(e) => setForm({ ...form, position: e.target.value })}
          />
          <Button className="w-full" loading={createMut.isPending} onClick={() => createMut.mutate()}>
            Tạo tài khoản Staff
          </Button>
        </div>
      </Modal>
    </div>
  );
};

// 5. Reports Page
export const AdminReportsPage: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: adminApi.getReports,
  });

  if (isLoading || !data) return <TableSkeleton rows={6} />;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-ink">Báo cáo Doanh thu & Khách hàng</h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs text-muted">Tổng đơn phát sinh</p>
          <p className="text-3xl font-bold mt-1">{data.summary.totalOrders}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
          <p className="text-xs text-emerald-700">Đơn hoàn thành</p>
          <p className="text-3xl font-bold text-emerald-800 mt-1">{data.summary.completedOrders}</p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5">
          <p className="text-xs text-rose-700">Đơn đã hủy</p>
          <p className="text-3xl font-bold text-rose-800 mt-1">{data.summary.cancelledOrders}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6">
        <h3 className="text-base font-semibold text-ink mb-4">Doanh thu theo Danh mục</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.revenueByCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="category" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `${Math.round(Number(v) / 1000000)}tr`} />
              <Tooltip formatter={(val) => formatVND(Number(val))} />
              <Bar dataKey="revenue" name="Doanh thu" fill="#333A32" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6">
        <h3 className="text-base font-semibold text-ink mb-4">Top Khách hàng chi tiêu</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-100 text-left text-xs uppercase text-muted">
              <th className="py-2 pr-4">Khách hàng</th>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Số đơn hoàn thành</th>
              <th className="py-2 text-right">Tổng chi tiêu</th>
            </tr>
          </thead>
          <tbody>
            {data.topCustomers.map((c) => (
              <tr key={c.id} className="border-b border-stone-100 last:border-0">
                <td className="py-2.5 pr-4 font-medium">{c.fullName}</td>
                <td className="py-2.5 pr-4 text-xs text-muted">{c.email}</td>
                <td className="py-2.5 pr-4">{c.orderCount}</td>
                <td className="py-2.5 text-right font-semibold tabular-nums">
                  {formatVND(c.totalSpent)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// 6. Store Settings
export const AdminSettingsPage: React.FC = () => {
  const qc = useQueryClient();
  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: adminApi.getSettings,
  });

  const [form, setForm] = useState({
    storeName: '',
    tagline: '',
    contactEmail: '',
    contactPhone: '',
    storeAddress: '',
    heroTitle: '',
    heroSubtitle: '',
    heroImageUrl: '',
    shippingPolicy: '',
    returnPolicy: '',
    warrantyPolicy: '',
  });

  useEffect(() => {
    if (settings) {
      setForm({
        storeName: settings.storeName ?? '',
        tagline: settings.tagline ?? '',
        contactEmail: settings.contactEmail ?? '',
        contactPhone: settings.contactPhone ?? '',
        storeAddress: settings.storeAddress ?? '',
        heroTitle: settings.heroTitle ?? '',
        heroSubtitle: settings.heroSubtitle ?? '',
        heroImageUrl: settings.heroImageUrl ?? '',
        shippingPolicy: settings.shippingPolicy ?? '',
        returnPolicy: settings.returnPolicy ?? '',
        warrantyPolicy: settings.warrantyPolicy ?? '',
      });
    }
  }, [settings]);

  const saveMut = useMutation({
    mutationFn: () => adminApi.updateSettings(form),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-settings'] });
      void qc.invalidateQueries({ queryKey: ['public-settings'] });
      toast.success('Đã lưu cấu hình cửa hàng');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <TableSkeleton rows={6} />;

  return (
    <div className="max-w-3xl rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-ink">Cấu hình Cửa hàng & Banner Trang chủ</h2>
        <p className="text-xs text-muted">Cập nhật thông tin hiển thị trực tiếp trên website khách hàng.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Tên thương hiệu"
          value={form.storeName}
          onChange={(e) => setForm({ ...form, storeName: e.target.value })}
        />
        <Input
          label="Slogan"
          value={form.tagline}
          onChange={(e) => setForm({ ...form, tagline: e.target.value })}
        />
        <Input
          label="Email liên hệ"
          value={form.contactEmail}
          onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
        />
        <Input
          label="Hotline"
          value={form.contactPhone}
          onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
        />
      </div>

      <Input
        label="Địa chỉ showroom"
        value={form.storeAddress}
        onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
      />
      <Input
        label="Tiêu đề Hero Banner"
        value={form.heroTitle}
        onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
      />
      <Input
        label="Mô tả Hero Banner"
        value={form.heroSubtitle}
        onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
      />
      <Input
        label="URL Ảnh Hero Banner"
        value={form.heroImageUrl}
        onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
      />
      <Input
        label="Chính sách vận chuyển"
        value={form.shippingPolicy}
        onChange={(e) => setForm({ ...form, shippingPolicy: e.target.value })}
      />
      <Input
        label="Chính sách đổi trả"
        value={form.returnPolicy}
        onChange={(e) => setForm({ ...form, returnPolicy: e.target.value })}
      />
      <Input
        label="Chính sách bảo hành"
        value={form.warrantyPolicy}
        onChange={(e) => setForm({ ...form, warrantyPolicy: e.target.value })}
      />

      <Button loading={saveMut.isPending} onClick={() => saveMut.mutate()}>
        Lưu cấu hình website
      </Button>
    </div>
  );
};

// 7. Activity Logs
export const AdminActivityLogsPage: React.FC = () => {
  const { data: logs, isLoading } = useQuery({
    queryKey: ['admin-logs'],
    queryFn: adminApi.listActivityLogs,
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-ink">Nhật ký hoạt động hệ thống (Audit Logs)</h2>
        <p className="text-xs text-muted">
          Ghi nhận tự động các thao tác quản trị, xử lý đơn hàng và điều chỉnh kho.
        </p>
      </div>
      {isLoading ? (
        <TableSkeleton rows={8} />
      ) : (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-stone-100 text-left uppercase text-muted">
                <th className="py-3 pr-4">Thời gian</th>
                <th className="py-3 pr-4">Người thực hiện</th>
                <th className="py-3 pr-4">Hành động</th>
                <th className="py-3 pr-4">Đối tượng</th>
                <th className="py-3">Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {(logs ?? []).map((l) => (
                <tr key={l.id} className="border-b border-stone-100 last:border-0">
                  <td className="py-2.5 pr-4 text-muted">{formatDate(l.createdAt, true)}</td>
                  <td className="py-2.5 pr-4 font-medium">{l.user?.fullName || l.userId}</td>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-olive">{l.action}</td>
                  <td className="py-2.5 pr-4">
                    {l.entityType} #{l.entityId}
                  </td>
                  <td className="py-2.5 font-mono text-[11px] text-muted max-w-md truncate">
                    {l.newData ? JSON.stringify(l.newData) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
