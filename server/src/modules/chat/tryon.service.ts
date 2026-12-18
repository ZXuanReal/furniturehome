import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { imageAiQueue } from '../../utils/aiQueue';
import { modelQuotaGuard } from '../../utils/modelQuota';
import { PlacementHint } from './chat.validation';

const TRYON_DIR = path.resolve(__dirname, '../../../uploads/tryon');
const TRYON_TTL_MS = 24 * 60 * 60 * 1000;
const TRYON_TIMEOUT_MS = 28 * 1000;

const PLACEMENT_DESCRIPTIONS: Record<PlacementHint, string> = {
  CENTER: 'đặt ở vị trí trung tâm không gian phòng',
  LEFT_WALL: 'đặt sát khu vực tường bên trái',
  RIGHT_WALL: 'đặt sát khu vực tường bên phải',
  BY_WINDOW: 'đặt cạnh khu vực cửa sổ đón sáng',
  CORNER: 'đặt gọn vào góc phòng',
};

async function ensureTryOnDir() {
  await fs.mkdir(TRYON_DIR, { recursive: true });
}

async function cleanupExpiredTryOnFiles() {
  try {
    await ensureTryOnDir();
    const files = await fs.readdir(TRYON_DIR);
    const now = Date.now();
    await Promise.all(
      files.map(async (file) => {
        if (file === '.gitkeep') return;
        const fullPath = path.join(TRYON_DIR, file);
        const stat = await fs.stat(fullPath).catch(() => null);
        if (stat && stat.isFile() && now - stat.mtimeMs > TRYON_TTL_MS) {
          await fs.unlink(fullPath).catch(() => undefined);
        }
      })
    );
  } catch {
    // Non-blocking cleanup
  }
}

async function loadTrustedProductImage(
  imageUrl: string,
  signal: AbortSignal
): Promise<{ data: string; mimeType: string } | null> {
  if (!imageUrl) return null;

  if (imageUrl.startsWith('/uploads/')) {
    const localPath = path.resolve(__dirname, '../../..', imageUrl.slice(1));
    const buf = await fs.readFile(localPath).catch(() => null);
    if (!buf) return null;
    const ext = path.extname(localPath).toLowerCase();
    const mimeType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    return { data: buf.toString('base64'), mimeType };
  }

  if (!/^https?:\/\//i.test(imageUrl)) {
    return null;
  }

  const res = await fetch(imageUrl, { signal });
  if (!res.ok) return null;
  const contentType = res.headers.get('content-type') || 'image/jpeg';
  const arrayBuf = await res.arrayBuffer();
  return {
    data: Buffer.from(arrayBuf).toString('base64'),
    mimeType: contentType.split(';')[0].trim(),
  };
}

function formatDimensions(variant: {
  widthCm: unknown;
  depthCm: unknown;
  heightCm: unknown;
}): string {
  const w = variant.widthCm !== null && variant.widthCm !== undefined ? Number(variant.widthCm) : 0;
  const d = variant.depthCm !== null && variant.depthCm !== undefined ? Number(variant.depthCm) : 0;
  const h = variant.heightCm !== null && variant.heightCm !== undefined ? Number(variant.heightCm) : 0;
  return w > 0 && d > 0 && h > 0 ? `${w} × ${d} × ${h} cm` : 'Theo thông số chuẩn';
}

export const tryOnService = {
  async generateRoomTryOn(params: {
    roomImageBuffer: Buffer;
    roomImageMimeType: string;
    variantId: string;
    placementHint?: PlacementHint;
    userId: string;
  }) {
    const variant = await prisma.productVariant.findUnique({
      where: { id: BigInt(params.variantId) },
      include: {
        product: {
          include: {
            images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
          },
        },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      },
    });

    if (!variant || !variant.isActive || variant.product.status === 'INACTIVE') {
      throw ApiError.notFound('Không tìm thấy biến thể sản phẩm');
    }

    await cleanupExpiredTryOnFiles();
    await ensureTryOnDir();

    const dimensions = formatDimensions(variant);
    const variantMeta = {
      id: variant.id.toString(),
      productId: variant.product.id.toString(),
      productName: variant.product.name,
      sku: variant.sku,
      color: variant.color,
      material: variant.material,
      price: Number(variant.price),
      dimensions,
    };

    const disclaimer =
      'Hình ảnh AI mang tính chất minh họa phối cảnh và tỷ lệ tương đối. Vui lòng đối chiếu kích thước phủ bì trước khi đặt hàng.';

    const trustedProductImageUrl =
      variant.images[0]?.imageUrl || variant.product.images[0]?.imageUrl || '';

    if (env.TRYON_MODE !== 'live' || !env.GEMINI_API_KEY) {
      await new Promise((resolve) => setTimeout(resolve, 150));
      const filename = `${crypto.randomUUID()}.webp`;
      await fs.writeFile(path.join(TRYON_DIR, filename), params.roomImageBuffer);
      return {
        imageUrl: `/uploads/tryon/${filename}`,
        variant: variantMeta,
        disclaimer,
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TRYON_TIMEOUT_MS);

    try {
      const productImage = await loadTrustedProductImage(
        trustedProductImageUrl,
        controller.signal
      );

      const placementText = params.placementHint
        ? PLACEMENT_DESCRIPTIONS[params.placementHint]
        : PLACEMENT_DESCRIPTIONS.CENTER;

      const prompt = [
        `Hãy ghép sản phẩm nội thất "${variant.product.name}" (màu ${variant.color || 'tiêu chuẩn'}, chất liệu ${variant.material || 'tiêu chuẩn'}, kích thước ${dimensions}) vào ảnh căn phòng đính kèm.`,
        `Yêu cầu vị trí: ${placementText}.`,
        'Bắt buộc giữ nguyên kiến trúc tường, sàn nhà, cửa sổ, ánh sáng tự nhiên và phối cảnh của căn phòng gốc.',
        'Đổ bóng tiếp xúc chân nội thất tự nhiên xuống mặt sàn và khớp tỷ lệ kích thước hợp lý với không gian phòng.',
      ].join(' ');

      const parts: Array<
        { text: string } | { inlineData: { data: string; mimeType: string } }
      > = [
        { text: prompt },
        {
          inlineData: {
            data: params.roomImageBuffer.toString('base64'),
            mimeType: params.roomImageMimeType,
          },
        },
      ];

      if (productImage) {
        parts.push({ inlineData: productImage });
      }

      const response = await imageAiQueue.enqueue(async () => {
        const estimatedTokens = 1500;
        modelQuotaGuard.checkAndConsume('image', estimatedTokens);

        const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
        const aiRes = await ai.models.generateContent({
          model: env.GEMINI_IMAGE_MODEL,
          contents: [{ role: 'user', parts }],
          config: {
            responseModalities: ['IMAGE'],
            abortSignal: controller.signal,
          },
        });

        modelQuotaGuard.reconcileTokens(
          'image',
          estimatedTokens,
          aiRes.usageMetadata?.totalTokenCount
        );

        return aiRes;
      });

      const candidateParts = response.candidates?.[0]?.content?.parts || [];
      const generatedImagePart = candidateParts.find((p) => p.inlineData?.data);

      if (!generatedImagePart?.inlineData?.data) {
        throw new ApiError(
          502,
          'AI_UPSTREAM_ERROR',
          'Mô hình AI chưa trả về ảnh ghép hợp lệ. Vui lòng thử lại sau.'
        );
      }

      const outExt = generatedImagePart.inlineData.mimeType?.includes('png') ? 'png' : 'webp';
      const filename = `${crypto.randomUUID()}.${outExt}`;
      const outputBuffer = Buffer.from(generatedImagePart.inlineData.data, 'base64');
      await fs.writeFile(path.join(TRYON_DIR, filename), outputBuffer);

      return {
        imageUrl: `/uploads/tryon/${filename}`,
        variant: variantMeta,
        disclaimer,
      };
    } catch (err) {
      if (err instanceof ApiError) throw err;
      if (
        err instanceof Error &&
        (err.name === 'AbortError' || /abort|timeout/i.test(err.message))
      ) {
        throw new ApiError(
          504,
          'AI_TIMEOUT',
          'Hệ thống ghép ảnh AI đang quá tải hoặc vượt quá 28 giây. Vui lòng thử lại.'
        );
      }
      throw new ApiError(
        502,
        'AI_UPSTREAM_ERROR',
        'Không thể xử lý ảnh bằng AI lúc này. Vui lòng thử lại sau.'
      );
    } finally {
      clearTimeout(timer);
    }
  },
};
