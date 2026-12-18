import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Camera,
  Download,
  Loader2,
  LogIn,
  Maximize2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { productsApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import {
  chatApi,
  type PlacementHint,
  type RoomTryOnResponse,
} from '@/lib/api/chat.api';
import { cn, formatVND } from '@/lib/utils';

interface RoomTryOnPanelProps {
  initialVariantId?: string | null;
  initialProductLabel?: string | null;
  onCloseWidget?: () => void;
}

const PLACEMENT_OPTIONS: Array<{ value: PlacementHint; label: string }> = [
  { value: 'CENTER', label: 'Trung tâm phòng' },
  { value: 'LEFT_WALL', label: 'Sát tường bên trái' },
  { value: 'RIGHT_WALL', label: 'Sát tường bên phải' },
  { value: 'BY_WINDOW', label: 'Cạnh cửa sổ' },
  { value: 'CORNER', label: 'Góc phòng' },
];

async function resizeImageToMaxEdge(file: File, maxEdge = 1280): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const { width, height } = img;
      const longest = Math.max(width, height);
      if (longest <= maxEdge) {
        resolve(file);
        return;
      }

      const scale = maxEdge / longest;
      const targetW = Math.round(width * scale);
      const targetH = Math.round(height * scale);

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(new File([blob], file.name, { type: outputMime }));
        },
        outputMime,
        0.88
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export const RoomTryOnPanel: React.FC<RoomTryOnPanelProps> = ({
  initialVariantId,
  initialProductLabel,
  onCloseWidget,
}) => {
  const { isAuthenticated } = useAuth();
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState(initialVariantId || '');
  const [selectedLabel, setSelectedLabel] = useState(initialProductLabel || '');
  const [placementHint, setPlacementHint] = useState<PlacementHint>('CENTER');
  const [roomFile, setRoomFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<RoomTryOnResponse | null>(null);
  const [viewMode, setViewMode] = useState<'after' | 'before'>('after');
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    if (initialVariantId) {
      setSelectedVariantId(initialVariantId);
    }
    if (initialProductLabel) {
      setSelectedLabel(initialProductLabel);
    }
  }, [initialVariantId, initialProductLabel]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const { data: catalogData } = useQuery({
    queryKey: ['chat-tryon-products', searchKeyword],
    queryFn: () =>
      productsApi.list({
        search: searchKeyword.trim() || undefined,
        limit: 8,
        page: 1,
        sort: 'newest',
      }),
  });

  const variantChoices = (catalogData?.items || []).flatMap((product) =>
    (product.variants || [])
      .filter((v) => v.isActive)
      .slice(0, 2)
      .map((v) => ({
        id: String(v.id),
        label: `${product.name} — ${v.color || v.sku} (${formatVND(v.price)})`,
      }))
  );

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP');
      return;
    }

    const resized = await resizeImageToMaxEdge(file, 1280);
    if (resized.size > 5 * 1024 * 1024) {
      toast.error('Ảnh sau khi nén vẫn vượt quá 5MB, vui lòng chọn ảnh khác');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setRoomFile(resized);
    setPreviewUrl(URL.createObjectURL(resized));
    setResult(null);
  };

  const handleRunTryOn = async () => {
    if (!selectedVariantId) {
      toast.error('Vui lòng chọn sản phẩm/biến thể để đặt thử vào phòng');
      return;
    }
    if (!roomFile) {
      toast.error('Vui lòng tải lên ảnh góc phòng của bạn');
      return;
    }

    const formData = new FormData();
    formData.append('roomImage', roomFile);
    formData.append('variantId', selectedVariantId);
    formData.append('placementHint', placementHint);

    setIsGenerating(true);
    try {
      const data = await chatApi.roomTryOn(formData);
      setResult(data);
      setViewMode('after');
      toast.success('Đã hoàn tất phối cảnh sản phẩm vào phòng!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Không thể tạo ảnh dùng thử lúc này'));
    } finally {
      setIsGenerating(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#333A32]/10 text-[#333A32]">
          <LogIn className="h-6 w-6" />
        </div>
        <h4 className="mt-3 text-sm font-semibold text-ink">
          Đăng nhập để dùng thử vào phòng với AI
        </h4>
        <p className="mt-1.5 text-xs text-muted leading-relaxed">
          Tính năng ghép sản phẩm nội thất vào ảnh phòng thật hỗ trợ tối đa 5 lượt mỗi giờ cho khách hàng đã đăng nhập.
        </p>
        <Link
          to="/login"
          onClick={onCloseWidget}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#333A32] px-5 py-2 text-xs font-medium text-white hover:bg-[#333A32]/90"
        >
          <LogIn className="h-3.5 w-3.5" />
          Đăng nhập ngay
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
      {/* 1. Chọn biến thể sản phẩm */}
      <div className="rounded-2xl border border-wood/25 bg-white p-3 space-y-2">
        <label className="block text-xs font-semibold text-ink">
          1. Chọn mẫu nội thất muốn thử
        </label>
        {selectedLabel && selectedVariantId && (
          <div className="rounded-xl bg-[#F7F4EF] px-2.5 py-1.5 text-[11px] text-[#333A32] font-medium">
            Đang chọn: {selectedLabel} (#{selectedVariantId})
          </div>
        )}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="Tìm nhanh sofa, bàn ăn, tủ gỗ..."
            className="w-full rounded-xl border border-wood/25 bg-[#F7F4EF]/60 py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-[#333A32]"
          />
        </div>
        <select
          value={selectedVariantId}
          onChange={(e) => {
            const val = e.target.value;
            setSelectedVariantId(val);
            const found = variantChoices.find((c) => c.id === val);
            if (found) setSelectedLabel(found.label);
          }}
          className="w-full rounded-xl border border-wood/25 bg-white px-2.5 py-1.5 text-xs text-ink outline-none focus:border-[#333A32]"
        >
          <option value="">-- Chọn biến thể sản phẩm --</option>
          {selectedVariantId && !variantChoices.some((c) => c.id === selectedVariantId) && (
            <option value={selectedVariantId}>
              {selectedLabel || `Biến thể #${selectedVariantId}`}
            </option>
          )}
          {variantChoices.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* 2. Vị trí đặt & Upload ảnh phòng */}
      <div className="rounded-2xl border border-wood/25 bg-white p-3 space-y-2.5">
        <div>
          <label className="block text-xs font-semibold text-ink mb-1">
            2. Gợi ý vị trí đặt đồ
          </label>
          <select
            value={placementHint}
            onChange={(e) => setPlacementHint(e.target.value as PlacementHint)}
            className="w-full rounded-xl border border-wood/25 bg-white px-2.5 py-1.5 text-xs text-ink outline-none focus:border-[#333A32]"
          >
            {PLACEMENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1">
            3. Ảnh góc phòng của bạn (JPG/PNG/WEBP)
          </label>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-wood/40 bg-[#F7F4EF]/70 px-3 py-3 text-center hover:bg-beige/40">
            <Camera className="h-5 w-5 text-[#333A32]" />
            <span className="text-xs font-medium text-ink">
              {roomFile ? roomFile.name : 'Chọn ảnh phòng (tự tối ưu kích thước)'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleSelectFile}
              className="hidden"
            />
          </label>
        </div>

        <button
          type="button"
          disabled={isGenerating || !roomFile || !selectedVariantId}
          onClick={handleRunTryOn}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#333A32] py-2.5 text-xs font-semibold text-white transition hover:bg-[#333A32]/90 disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang phối nội thất vào ảnh phòng của bạn...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Phối sản phẩm vào phòng với AI
            </>
          )}
        </button>
      </div>

      {/* 3. So sánh Trước / Sau */}
      {(previewUrl || result) && (
        <div className="rounded-2xl border border-wood/25 bg-white p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-xl bg-[#F7F4EF] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('before')}
                className={cn(
                  'rounded-lg px-2.5 py-1 font-medium transition',
                  viewMode === 'before' ? 'bg-white text-ink shadow-sm' : 'text-muted'
                )}
              >
                Ảnh gốc
              </button>
              <button
                type="button"
                disabled={!result}
                onClick={() => setViewMode('after')}
                className={cn(
                  'rounded-lg px-2.5 py-1 font-medium transition disabled:opacity-40',
                  viewMode === 'after' ? 'bg-[#333A32] text-white shadow-sm' : 'text-muted'
                )}
              >
                Ảnh đã ghép
              </button>
            </div>

            {result && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="rounded-lg border border-wood/25 p-1.5 text-ink hover:bg-[#F7F4EF]"
                  title="Phóng to"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                <a
                  href={result.imageUrl}
                  download={`furnihome-tryon-${result.variant.sku}.webp`}
                  className="rounded-lg border border-wood/25 p-1.5 text-ink hover:bg-[#F7F4EF]"
                  title="Tải ảnh"
                >
                  <Download className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-xl bg-beige/40">
            <img
              src={viewMode === 'after' && result ? result.imageUrl : previewUrl || ''}
              alt={viewMode === 'after' ? 'Kết quả ghép nội thất' : 'Ảnh phòng gốc'}
              className="max-h-56 w-full object-cover"
            />
          </div>

          {result && (
            <div className="space-y-1 text-[11px] text-muted">
              <p className="font-medium text-ink">
                {result.variant.productName} ({result.variant.dimensions})
              </p>
              <p>{result.disclaimer}</p>
            </div>
          )}
        </div>
      )}

      {/* Zoom Modal */}
      {zoomOpen && result && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4">
          <div className="relative max-w-3xl w-full rounded-2xl bg-white p-3">
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="absolute right-4 top-4 rounded-full bg-black/60 p-1.5 text-white hover:bg-black"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={viewMode === 'after' ? result.imageUrl : previewUrl || result.imageUrl}
              alt="Phóng to ảnh dùng thử"
              className="max-h-[80vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
