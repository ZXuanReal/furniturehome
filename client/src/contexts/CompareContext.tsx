import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from 'sonner';

export interface CompareProductItem {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  minPrice: number;
}

interface CompareContextValue {
  items: CompareProductItem[];
  toggleCompare: (product: CompareProductItem) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  isInCompare: (id: string) => boolean;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);
const STORAGE_KEY = 'furnihome_compare_items';

export const CompareProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CompareProductItem[]>(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CompareProductItem[]) : [];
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

  const toggleCompare = (product: CompareProductItem) => {
    setItems((prev) => {
      if (prev.some((i) => i.id === product.id)) {
        toast.info(`Đã bỏ "${product.name}" khỏi danh sách so sánh`);
        return prev.filter((i) => i.id !== product.id);
      }
      if (prev.length >= 3) {
        toast.warning('Chỉ có thể so sánh tối đa 3 sản phẩm cùng lúc');
        return prev;
      }
      toast.success(`Đã thêm "${product.name}" vào bảng so sánh`);
      return [...prev, product];
    });
  };

  const removeCompare = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCompare = () => setItems([]);

  return (
    <CompareContext.Provider
      value={{ items, toggleCompare, removeCompare, clearCompare, isInCompare }}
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
