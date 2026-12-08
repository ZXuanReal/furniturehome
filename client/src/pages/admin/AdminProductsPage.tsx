import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Plus, Search, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi, customerOrdersApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import type { ProductDTO } from '@/lib/api/types';
import { Button } from '@/components/common/Button';
import { Input, Select } from '@/components/common/FormFields';
import { ConfirmDialog, Modal } from '@/components/common/Modal';
import { ErrorState, Pagination, StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { formatVND, resolveImageUrl } from '@/lib/utils';

interface VariantDraft {
  id?: string;
  sku: string;
  color: string;
  colorHex: string;
  material: string;
  widthCm: string;
  depthCm: string;
  heightCm: string;
  price: string;
  originalPrice: string;
  stockQuantity: string;
  minStockLevel: string;
}

const emptyVariant = (): VariantDraft => ({
  sku: '',
  color: 'Kem Be',
  colorHex: '#E6DEC8',
  material: 'Gỗ sồi & Vải',
  widthCm: '200',
  depthCm: '90',
  heightCm: '80',
  price: '10000000',
  originalPrice: '',
  stockQuantity: '10',
  minStockLevel: '3',
});

export const AdminProductsPage: React.FC = () => {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductDTO | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [description, setDescription] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState('24');
  const [isFeatured, setIsFeatured] = useState(false);
  const [status, setStatus] = useState('ACTIVE');
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [imageUrlsText, setImageUrlsText] = useState('');
  const [variants, setVariants] = useState<VariantDraft[]>([emptyVariant()]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-products', search, statusFilter, page],
    queryFn: () =>
      adminApi.listProducts({
        search: search || undefined,
        status: statusFilter,
        page,
        limit: 12,
      }),
  });

  const { data: catData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: adminApi.listCategories,
  });
  const { data: brands } = useQuery({
    queryKey: ['admin-brands'],
    queryFn: adminApi.listBrands,
  });
  const { data: styles } = useQuery({
    queryKey: ['admin-styles'],
    queryFn: adminApi.listStyles,
  });

  const openCreate = () => {
    setEditingProduct(null);
    setName('');
    setCategoryId(catData?.flat[0]?.id ?? '');
    setBrandId(brands?.[0]?.id ?? '');
    setDescription('');
    setWarrantyMonths('24');
    setIsFeatured(false);
    setStatus('ACTIVE');
    setSelectedStyles([]);
    setImageUrlsText(
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80'
    );
    setVariants([emptyVariant()]);
    setFormOpen(true);
  };

  const openEdit = (p: ProductDTO) => {
    setEditingProduct(p);
    setName(p.name);
    setCategoryId(p.categoryId ?? '');
    setBrandId(p.brandId ?? '');
    setDescription(p.description ?? '');
    setWarrantyMonths(String(p.warrantyMonths));
    setIsFeatured(p.isFeatured);
    setStatus(p.status);
    setSelectedStyles(p.styles?.map((s) => s.id) ?? []);
    setImageUrlsText((p.images ?? []).map((i) => i.imageUrl).join('\n'));
    setVariants(
      (p.variants ?? []).map((v) => ({
        id: v.id,
        sku: v.sku,
        color: v.color ?? '',
        colorHex: v.colorHex ?? '#D6CFC2',
        material: v.material ?? '',
        widthCm: v.widthCm ? String(v.widthCm) : '',
        depthCm: v.depthCm ? String(v.depthCm) : '',
        heightCm: v.heightCm ? String(v.heightCm) : '',
        price: String(v.price),
        originalPrice: v.originalPrice ? String(v.originalPrice) : '',
        stockQuantity: String(v.stockQuantity),
        minStockLevel: String(v.minStockLevel),
      }))
    );
    setFormOpen(true);
  };

  const saveMut = useMutation({
    mutationFn: () => {
      const images = imageUrlsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((url, idx) => ({ imageUrl: url, isPrimary: idx === 0, sortOrder: idx }));

      const payload = {
        categoryId,
        brandId: brandId || null,
        name,
        description,
        warrantyMonths: Number(warrantyMonths),
        status,
        isFeatured,
        styleIds: selectedStyles,
        images,
        variants: variants.map((v) => ({
          ...(v.id ? { id: v.id } : {}),
          sku: v.sku,
          color: v.color || null,
          colorHex: v.colorHex || null,
          material: v.material || null,
          widthCm: v.widthCm ? Number(v.widthCm) : null,
          depthCm: v.depthCm ? Number(v.depthCm) : null,
          heightCm: v.heightCm ? Number(v.heightCm) : null,
          price: Number(v.price),
          originalPrice: v.originalPrice ? Number(v.originalPrice) : null,
          stockQuantity: Number(v.stockQuantity),
          minStockLevel: Number(v.minStockLevel),
          isActive: true,
        })),
      };

      return editingProduct
        ? adminApi.updateProduct(editingProduct.id, payload)
        : adminApi.createProduct(payload);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-products'] });
      setFormOpen(false);
      toast.success(editingProduct ? 'Đã cập nhật sản phẩm' : 'Đã thêm sản phẩm mới');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => adminApi.deleteProduct(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-products'] });
      setDeleteTarget(null);
      toast.success('Đã ẩn/xóa sản phẩm');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await customerOrdersApi.uploadImage(file);
      setImageUrlsText((prev) => (prev ? `${prev}\n${res.imageUrl}` : res.imageUrl));
      toast.success('Đã tải ảnh lên server');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Lỗi upload ảnh'));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink">Quản lý Sản phẩm & Biến thể</h2>
          <p className="text-xs text-muted">
            Mỗi sản phẩm quản lý nhiều biến thể màu sắc, chất liệu, kích thước, SKU và tồn kho riêng.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Thêm sản phẩm
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
        <div className="relative w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm tên sản phẩm, SKU..."
            className="w-full rounded-xl border border-stone-200 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <div className="flex gap-2">
          {['ALL', 'ACTIVE', 'INACTIVE'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                statusFilter === st
                  ? 'bg-olive text-white'
                  : 'border border-stone-200 text-stone-600 hover:bg-stone-50'
              }`}
            >
              {st === 'ALL' ? 'Tất cả' : st}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : isError || !data ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-left text-xs uppercase text-muted">
                <th className="py-3 pr-4">Sản phẩm</th>
                <th className="py-3 pr-4">Danh mục</th>
                <th className="py-3 pr-4">Biến thể / Màu</th>
                <th className="py-3 pr-4">Giá từ</th>
                <th className="py-3 pr-4">Tồn kho</th>
                <th className="py-3 pr-4">Trạng thái</th>
                <th className="py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((p) => (
                <tr key={p.id} className="border-b border-stone-100 last:border-0">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveImageUrl(p.images?.[0]?.imageUrl)}
                        alt={p.name}
                        className="h-12 w-12 rounded-xl object-cover border border-stone-200"
                      />
                      <div>
                        <p className="font-semibold text-ink">{p.name}</p>
                        <p className="text-xs text-muted">{p.brand?.name || 'FurniHome'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-xs">{p.category?.name}</td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-1.5">
                      {(p.variants ?? []).map((v) => (
                        <span
                          key={v.id}
                          title={`${v.sku} (${v.color})`}
                          className="h-4 w-4 rounded-full border border-stone-300"
                          style={{ backgroundColor: v.colorHex || '#D6CFC2' }}
                        />
                      ))}
                      <span className="text-xs text-muted ml-1">
                        ({p.variants?.length ?? 0})
                      </span>
                    </div>
                  </td>
                  <td className="py-3 pr-4 font-semibold tabular-nums">
                    {formatVND(p.minPrice)}
                  </td>
                  <td className="py-3 pr-4 tabular-nums font-medium">{p.totalStock}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={p.status} type="generic" />
                  </td>
                  <td className="py-3 text-right space-x-2">
                    <button
                      onClick={() => openEdit(p)}
                      className="rounded-lg border border-stone-200 p-1.5 text-slate-600 hover:bg-stone-100"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(p)}
                      className="rounded-lg border border-[#E6C5BC] p-1.5 text-[#943B2E] hover:bg-[#FBF1EE]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingProduct ? `Cập nhật: ${editingProduct.name}` : 'Thêm sản phẩm nội thất mới'}
        size="xl"
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Tên sản phẩm"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Select
              label="Danh mục"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              options={(catData?.flat ?? []).map((c) => ({ value: c.id, label: c.name }))}
            />
            <Select
              label="Thương hiệu"
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              options={[
                { value: '', label: '— Không chọn —' },
                ...(brands ?? []).map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Bảo hành (tháng)"
                type="number"
                value={warrantyMonths}
                onChange={(e) => setWarrantyMonths(e.target.value)}
              />
              <Select
                label="Trạng thái"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                options={[
                  { value: 'ACTIVE', label: 'Đang bán (ACTIVE)' },
                  { value: 'INACTIVE', label: 'Ẩn (INACTIVE)' },
                ]}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-brown mb-1">
              Phong cách nội thất
            </label>
            <div className="flex flex-wrap gap-2">
              {(styles ?? []).map((s) => {
                const checked = selectedStyles.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setSelectedStyles((prev) =>
                        checked ? prev.filter((x) => x !== s.id) : [...prev, s.id]
                      )
                    }
                    className={`rounded-full px-3 py-1 text-xs border ${
                      checked
                        ? 'bg-olive text-white border-olive'
                        : 'bg-white text-ink border-stone-300'
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-brown mb-1">
              Mô tả sản phẩm
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-stone-300 p-3 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium uppercase tracking-wider text-brown">
                Hình ảnh sản phẩm (Mỗi dòng 1 URL)
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-medium text-olive hover:underline">
                <Upload className="h-3.5 w-3.5" /> Tải ảnh từ máy
                <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
              </label>
            </div>
            <textarea
              rows={2}
              value={imageUrlsText}
              onChange={(e) => setImageUrlsText(e.target.value)}
              className="w-full rounded-xl border border-stone-300 p-2.5 text-xs font-mono"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
            />
            Hiển thị tại mục Sản phẩm Nổi bật trang chủ
          </label>

          {/* Variants Editor */}
          <div className="space-y-3 border-t border-stone-200 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-ink">Danh sách biến thể ({variants.length})</h4>
              <Button
                size="sm"
                variant="outline"
                type="button"
                onClick={() => setVariants((prev) => [...prev, emptyVariant()])}
              >
                <Plus className="h-3.5 w-3.5" /> Thêm biến thể
              </Button>
            </div>
            {variants.map((v, idx) => (
              <div key={idx} className="rounded-2xl border border-stone-200 bg-stone-50 p-3 space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <Input
                    label="SKU"
                    value={v.sku}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x))
                      )
                    }
                  />
                  <Input
                    label="Màu sắc"
                    value={v.color}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, color: e.target.value } : x))
                      )
                    }
                  />
                  <Input
                    label="Mã màu Hex"
                    value={v.colorHex}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, colorHex: e.target.value } : x))
                      )
                    }
                  />
                  <Input
                    label="Chất liệu"
                    value={v.material}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, material: e.target.value } : x))
                      )
                    }
                  />
                  <Input
                    label="Rộng (cm)"
                    type="number"
                    value={v.widthCm}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, widthCm: e.target.value } : x))
                      )
                    }
                  />
                  <Input
                    label="Sâu (cm)"
                    type="number"
                    value={v.depthCm}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, depthCm: e.target.value } : x))
                      )
                    }
                  />
                  <Input
                    label="Cao (cm)"
                    type="number"
                    value={v.heightCm}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, heightCm: e.target.value } : x))
                      )
                    }
                  />
                  <Input
                    label="Giá bán (VNĐ)"
                    type="number"
                    value={v.price}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, price: e.target.value } : x))
                      )
                    }
                  />
                  <Input
                    label="Giá gốc (VNĐ)"
                    type="number"
                    value={v.originalPrice}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, originalPrice: e.target.value } : x))
                      )
                    }
                  />
                  <Input
                    label="Tồn kho"
                    type="number"
                    value={v.stockQuantity}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, stockQuantity: e.target.value } : x))
                      )
                    }
                  />
                  <Input
                    label="Ngưỡng cảnh báo"
                    type="number"
                    value={v.minStockLevel}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, minStockLevel: e.target.value } : x))
                      )
                    }
                  />
                  {variants.length > 1 && (
                    <div className="flex items-end">
                      <Button
                        size="sm"
                        variant="danger"
                        type="button"
                        onClick={() =>
                          setVariants((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        Xóa dòng
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button loading={saveMut.isPending} onClick={() => saveMut.mutate()}>
              {editingProduct ? 'Cập nhật sản phẩm' : 'Tạo sản phẩm'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Xóa / Ẩn sản phẩm"
        description={`Nếu sản phẩm "${deleteTarget?.name}" đã phát sinh đơn hàng, hệ thống sẽ chuyển sang trạng thái INACTIVE để bảo toàn lịch sử đơn.`}
      />
    </div>
  );
};
