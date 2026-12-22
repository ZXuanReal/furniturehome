import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from 'sonner';
import { resolveCompareGroup } from '@/lib/compareUtils';

export interface CompareProductItem {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  minPrice: number;
  categoryId?: string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  compareGroupKey?: string;
  compareGroupLabel?: string;
}

interface CompareContextValue {
  items: CompareProductItem[];
  activeGroupLabel: string | null;
  toggleCompare: (product: CompareProductItem) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  isInCompare: (id: string) => boolean;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);
const STORAGE_KEY = 'furnihome_compare_items';

function normalizeCompareItem(item: CompareProductItem): CompareProductItem {
  if (item.compareGroupKey && item.compareGroupLabel) {
    return item;
  }
  const group = resolveCompareGroup(item);
  return {
    ...item,
    compareGroupKey: group.key,
    compareGroupLabel: group.label,
  };
}

export const CompareProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CompareProductItem[]>(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as CompareProductItem[];
      return Array.isArray(parsed) ? parsed.map(normalizeCompareItem) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const isInCompare = (id: string) => items.some((i) => i.id === id);

  const activeGroupLabel = items.length > 0 ? normalizeCompareItem(items[0]).compareGroupLabel ?? null : null;

  const toggleCompare = (product: CompareProductItem) => {
    const incomingGroup = resolveCompareGroup(product);
    const enriched: CompareProductItem = {
      ...product,
      compareGroupKey: incomingGroup.key,
      compareGroupLabel: incomingGroup.label,
    };

    setItems((prev) => {
      if (prev.some((i) => i.id === enriched.id)) {
        toast.info(`Đã bỏ "${enriched.name}" khỏi danh sách so sánh`);
        return prev.filter((i) => i.id !== enriched.id);
      }

      if (prev.length > 0) {
        const existingGroup = resolveCompareGroup(prev[0]);
        if (existingGroup.key !== incomingGroup.key) {
          toast.error(
            `Chỉ có thể so sánh các sản phẩm cùng loại. Bảng hiện đang chọn nhóm "${existingGroup.label}", không thể thêm "${incomingGroup.label}".`
          );
          return prev;
        }
      }

      if (prev.length >= 3) {
        toast.warning('Chỉ có thể so sánh tối đa 3 sản phẩm cùng lúc');
        return prev;
      }

      toast.success(`Đã thêm "${enriched.name}" vào bảng so sánh (${incomingGroup.label})`);
      return [...prev, enriched];
    });
  };

  const removeCompare = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCompare = () => setItems([]);

  return (
    <CompareContext.Provider
      value={{ items, activeGroupLabel, toggleCompare, removeCompare, clearCompare, isInCompare }}
    >
      {children}
    </CompareContext.Provider>
  );
};

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider');
  return ctx;
}
