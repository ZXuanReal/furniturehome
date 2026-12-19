import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CornerDownRight, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { Input, Select } from '@/components/common/FormFields';
import { Modal } from '@/components/common/Modal';
import { StatusBadge, TableSkeleton } from '@/components/common/Feedback';

export const AdminCategoriesPage: React.FC = () => {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [description, setDescription] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: adminApi.listCategories,
  });

  const createMut = useMutation({
    mutationFn: () =>
      adminApi.createCategory({
        name,
        parentId: parentId || null,
        description: description || null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-categories'] });
      setModalOpen(false);
      setName('');
      setDescription('');
      toast.success('Đã tạo danh mục');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => adminApi.deleteCategory(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-categories'] });
      toast.success('Đã cập nhật/xóa danh mục');
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-ink">Danh mục sản phẩm (Phân cấp)</h2>
          <p className="text-xs text-muted">Tổ chức danh mục cha (Không gian) và danh mục con (Loại sản phẩm).</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" /> Thêm danh mục
        </Button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-left text-xs uppercase text-muted">
                <th className="py-3 pr-4">Tên danh mục</th>
                <th className="py-3 pr-4">Slug</th>
                <th className="py-3 pr-4">Số sản phẩm</th>
                <th className="py-3 pr-4">Trạng thái</th>
                <th className="py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {(data?.tree ?? []).map((cat) => (
                <React.Fragment key={cat.id}>
                  <tr className="border-b border-stone-100 bg-stone-50/40 font-semibold">
                    <td className="py-3 pr-4">{cat.name}</td>
                    <td className="py-3 pr-4 text-xs font-mono text-muted">{cat.slug}</td>
                    <td className="py-3 pr-4">{cat._count?.products ?? 0}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={cat.isActive ? 'ACTIVE' : 'INACTIVE'} type="generic" />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => deleteMut.mutate(cat.id)}
                        className="text-[#9E4435] hover:underline text-xs"
                      >
                        <Trash2 className="h-4 w-4 inline" />
                      </button>
                    </td>
                  </tr>
                  {(cat.children ?? []).map((sub) => (
                    <tr key={sub.id} className="border-b border-stone-100">
                      <td className="py-2.5 pr-4 pl-6 flex items-center gap-2 text-stone-700">
                        <CornerDownRight className="h-3.5 w-3.5 text-stone-400" />
                        {sub.name}
                      </td>
                      <td className="py-2.5 pr-4 text-xs font-mono text-muted">{sub.slug}</td>
                      <td className="py-2.5 pr-4">{sub._count?.products ?? 0}</td>
                      <td className="py-2.5 pr-4">
                        <StatusBadge status={sub.isActive ? 'ACTIVE' : 'INACTIVE'} type="generic" />
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => deleteMut.mutate(sub.id)}
                          className="text-[#9E4435] hover:underline text-xs"
                        >
                          <Trash2 className="h-4 w-4 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Thêm danh mục mới">
        <div className="space-y-4">
          <Input label="Tên danh mục" value={name} onChange={(e) => setName(e.target.value)} />
          <Select
            label="Danh mục cha (nếu là danh mục con)"
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            options={[
              { value: '', label: '— Danh mục gốc —' },
              ...(data?.tree ?? []).map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
          <Input label="Mô tả" value={description} onChange={(e) => setDescription(e.target.value)} />
          <Button className="w-full" loading={createMut.isPending} onClick={() => createMut.mutate()}>
            Lưu danh mục
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export const AdminBrandsStylesPage: React.FC = () => {
  const qc = useQueryClient();
  const [brandName, setBrandName] = useState('');
  const [styleName, setStyleName] = useState('');
  const [styleDesc, setStyleDesc] = useState('');

  const { data: brands } = useQuery({ queryKey: ['admin-brands'], queryFn: adminApi.listBrands });
  const { data: styles } = useQuery({ queryKey: ['admin-styles'], queryFn: adminApi.listStyles });

  const createBrandMut = useMutation({
    mutationFn: () => adminApi.createBrand({ name: brandName }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-brands'] });
      setBrandName('');
      toast.success('Đã thêm thương hiệu');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const createStyleMut = useMutation({
    mutationFn: () => adminApi.createStyle({ name: styleName, description: styleDesc }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-styles'] });
      setStyleName('');
      setStyleDesc('');
      toast.success('Đã thêm phong cách nội thất');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
        <h3 className="text-lg font-bold text-ink">Thương hiệu (Brands)</h3>
        <div className="flex gap-2">
          <input
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="Tên thương hiệu mới..."
            className="flex-1 rounded-xl border border-stone-200 px-3 py-2 text-sm"
          />
          <Button size="sm" onClick={() => createBrandMut.mutate()}>
            Thêm
          </Button>
        </div>
        <div className="divide-y divide-stone-100 text-sm">
          {(brands ?? []).map((b) => (
            <div key={b.id} className="py-2.5 flex justify-between items-center">
              <span>{b.name}</span>
              <span className="text-xs text-muted">{b._count?.products ?? 0} sản phẩm</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
        <h3 className="text-lg font-bold text-ink">Phong cách nội thất (Styles)</h3>
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              value={styleName}
              onChange={(e) => setStyleName(e.target.value)}
              placeholder="VD: Scandinavian, Japandi..."
              className="flex-1 rounded-xl border border-stone-200 px-3 py-2 text-sm"
            />
            <Button size="sm" onClick={() => createStyleMut.mutate()}>
              Thêm
            </Button>
          </div>
          <input
            value={styleDesc}
            onChange={(e) => setStyleDesc(e.target.value)}
            placeholder="Mô tả phong cách..."
            className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
          />
        </div>
        <div className="divide-y divide-stone-100 text-sm">
          {(styles ?? []).map((s) => (
            <div key={s.id} className="py-2.5 flex justify-between items-center">
              <div>
                <p className="font-medium">{s.name}</p>
                <p className="text-xs text-muted">{s.description}</p>
              </div>
              <span className="text-xs text-muted">{s._count?.productStyles ?? 0} sản phẩm</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
