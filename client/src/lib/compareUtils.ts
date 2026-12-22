import type { ProductDTO } from '@/lib/api/types';
import { formatVND } from '@/lib/utils';

export interface CompareGroup {
  key: string;
  label: string;
}

export interface CompareGroupInput {
  name: string;
  categoryId?: string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
}

/**
 * Xác định nhóm loại nội thất cụ thể để đảm bảo chỉ so sánh các sản phẩm cùng loại
 * (VD: bàn với bàn, ghế với ghế, ngay cả khi chúng nằm chung danh mục ghép như "Bàn & Ghế ăn").
 */
export function resolveCompareGroup(input: CompareGroupInput): CompareGroup {
  const n = input.name.trim().toLowerCase();

  // 1. Ưu tiên danh từ chính ở đầu tên sản phẩm (VD: "Bàn góc Sofa" -> Bàn, "Giường ngủ đầu giường bọc nỉ" -> Giường, "Bàn kèm tủ phụ" -> Bàn)
  if (/^(?:bộ\s+)?sofa(?:\s|$)/.test(n)) return { key: 'sofa', label: 'Sofa' };
  if (/^(?:bộ\s+)?đèn(?:\s|$)/.test(n)) return { key: 'den', label: 'Đèn chiếu sáng' };
  if (/^(?:bộ\s+)?thảm(?:\s|$)/.test(n)) return { key: 'tham', label: 'Thảm trải sàn' };
  if (/^(?:bộ\s+)?gương(?:\s|$)/.test(n)) return { key: 'guong', label: 'Gương' };
  if (/^(?:bộ\s+)?(?:tab|tủ|đảo bếp)(?:\s|$)/.test(n)) return { key: 'tu', label: 'Tủ & Lưu trữ' };
  if (/^(?:bộ\s+)?giường(?:\s|$)/.test(n)) return { key: 'giuong', label: 'Giường ngủ' };
  if (/^(?:bộ\s+)?bàn(?:\s|$)/.test(n)) return { key: 'ban', label: 'Bàn' };
  if (/^(?:bộ\s+)?(?:ghế|đôn)(?:\s|$)/.test(n)) return { key: 'ghe', label: 'Ghế' };
  if (/^(?:bộ\s+)?(?:kệ|giá sách)(?:\s|$)/.test(n)) return { key: 'ke', label: 'Kệ' };
  if (/^(?:bộ\s+)?(?:tranh|bình|lọ|chậu|đồng hồ|gối|khay|giỏ)(?:\s|$)/.test(n)) {
    return { key: 'decor', label: 'Đồ trang trí' };
  }

  // 2. Fallback theo từ khóa trong tên
  if (n.includes('đèn')) return { key: 'den', label: 'Đèn chiếu sáng' };
  if (n.includes('thảm')) return { key: 'tham', label: 'Thảm trải sàn' };
  if (n.includes('gương')) return { key: 'guong', label: 'Gương' };
  if (n.includes('tab') || n.includes('đầu giường') || n.includes('tủ') || n.includes('đảo bếp')) {
    return { key: 'tu', label: 'Tủ & Lưu trữ' };
  }
  if (n.includes('sofa')) return { key: 'sofa', label: 'Sofa' };
  if (n.includes('giường')) return { key: 'giuong', label: 'Giường ngủ' };
  if (n.includes('bàn')) return { key: 'ban', label: 'Bàn' };
  if (n.includes('ghế') || n.includes('đôn')) return { key: 'ghe', label: 'Ghế' };
  if (n.includes('kệ')) return { key: 'ke', label: 'Kệ' };
  if (
    n.includes('tranh') ||
    n.includes('bình') ||
    n.includes('lọ') ||
    n.includes('chậu') ||
    n.includes('đồng hồ') ||
    n.includes('gối') ||
    n.includes('khay') ||
    n.includes('giỏ')
  ) {
    return { key: 'decor', label: 'Đồ trang trí' };
  }

  return {
    key: input.categoryId || input.categorySlug || 'other',
    label: input.categoryName || 'Nội thất',
  };
}

export interface ProductCompareAnalysis {
  product: ProductDTO;
  score: number;
  isOptimal: boolean;
  highlights: string[];
  footprintCm2: number | null;
}

export interface CompareSummaryResult {
  bestProduct: ProductDTO;
  bestScore: number;
  groupLabel: string;
  summaryReason: string;
  analyses: ProductCompareAnalysis[];
}

function getFootprintCm2(product: ProductDTO): number | null {
  const v = product.variants?.[0];
  if (!v || !v.widthCm || !v.depthCm) return null;
  const area = Number(v.widthCm) * Number(v.depthCm);
  return area > 0 ? area : null;
}

function uniqueStrings(values: Array<string | null | undefined>): string[] {
  return Array.from(new Set(values.map((v) => v?.trim()).filter((v): v is string => Boolean(v))));
}

export function analyzeComparedProducts(products: ProductDTO[]): CompareSummaryResult | null {
  if (products.length < 2) return null;

  const prices = products.map((p) => p.minPrice ?? 0).filter((p) => p > 0);
  const lowestMinPrice = prices.length ? Math.min(...prices) : 0;
  const maxWarranty = Math.max(...products.map((p) => p.warrantyMonths ?? 0), 0);
  const maxVariants = Math.max(...products.map((p) => p.variants?.length ?? 1), 1);
  const maxStock = Math.max(...products.map((p) => p.totalStock ?? 0), 1);
  const maxRating = Math.max(...products.map((p) => p.avgRating ?? 0), 0);
  const ratedCount = products.filter((p) => (p.reviewCount ?? 0) > 0).length;

  const footprints = products
    .map((p) => getFootprintCm2(p))
    .filter((a): a is number => a !== null);
  const minFootprint = footprints.length > 1 ? Math.min(...footprints) : null;
  const maxFootprint = footprints.length > 1 ? Math.max(...footprints) : null;

  const scored = products.map((p) => {
    const minPrice = p.minPrice ?? 0;
    const origPrice = p.maxOriginalPrice ?? 0;
    const hasDiscount = origPrice > minPrice && minPrice > 0;
    const discountPct = hasDiscount ? Math.round(((origPrice - minPrice) / origPrice) * 100) : 0;

    // 1. Price (35 pts)
    let pricePts = lowestMinPrice > 0 && minPrice > 0 ? (lowestMinPrice / minPrice) * 35 : 20;
    if (hasDiscount) {
      pricePts = Math.min(35, pricePts + 2);
    }

    // 2. Rating (30 pts)
    const reviewCount = p.reviewCount ?? 0;
    const avgRating = p.avgRating ?? 0;
    const ratingPts =
      reviewCount > 0 ? (avgRating / 5) * 26 + Math.min(4, reviewCount * 0.8) : 18;

    // 3. Warranty (15 pts)
    const warrantyMonths = p.warrantyMonths ?? 0;
    const warrantyPts = maxWarranty > 0 ? (warrantyMonths / maxWarranty) * 15 : 10;

    // 4. Variant variety (10 pts)
    const variantCount = p.variants?.length ?? 1;
    const variantPts = maxVariants > 0 ? (variantCount / maxVariants) * 10 : 5;

    // 5. Stock availability (10 pts)
    const totalStock = p.totalStock ?? 0;
    const stockPts = totalStock > 0 ? 6 + Math.min(4, (totalStock / maxStock) * 4) : 0;

    const totalScore = Math.round(
      Math.min(100, pricePts + ratingPts + warrantyPts + variantPts + stockPts)
    );

    // Build 2–3 distinct highlights
    const candidates: string[] = [];

    if (lowestMinPrice > 0 && minPrice === lowestMinPrice) {
      candidates.push(`Mức giá dễ tiếp cận nhất nhóm (${formatVND(minPrice)})`);
    }
    if (hasDiscount && discountPct >= 5) {
      candidates.push(`Đang ưu đãi giảm ${discountPct}% so với giá niêm yết`);
    }
    if (reviewCount > 0 && avgRating === maxRating && ratedCount > 0) {
      candidates.push(`Đánh giá cao nhất (${avgRating}★ từ ${reviewCount} nhận xét)`);
    }
    if (maxWarranty > 0 && warrantyMonths === maxWarranty && products.some((x) => (x.warrantyMonths ?? 0) !== maxWarranty)) {
      candidates.push(`Bảo hành dài nhất nhóm (${warrantyMonths} tháng)`);
    }

    const footprint = getFootprintCm2(p);
    const v0 = p.variants?.[0];
    if (footprint !== null && minFootprint !== null && maxFootprint !== null && minFootprint !== maxFootprint) {
      if (footprint === minFootprint) {
        candidates.push(`Thiết kế gọn gàng nhất (${v0?.widthCm} × ${v0?.depthCm} cm), tối ưu diện tích`);
      } else if (footprint === maxFootprint) {
        candidates.push(`Kích thước rộng rãi nhất (${v0?.widthCm} × ${v0?.depthCm} cm)`);
      }
    }

    const materials = uniqueStrings(p.variants?.map((v) => v.material) ?? []);
    const styles = uniqueStrings(p.styles?.map((s) => s.name) ?? []);
    if (materials.length > 0 && styles.length > 0) {
      candidates.push(`Chất liệu ${materials.slice(0, 2).join(', ')} · phong cách ${styles.slice(0, 2).join(', ')}`);
    } else if (materials.length > 0) {
      candidates.push(`Chất liệu nổi bật: ${materials.slice(0, 2).join(', ')}`);
    } else if (styles.length > 0) {
      candidates.push(`Phong cách ${styles.slice(0, 2).join(', ')}`);
    }

    if (variantCount > 1) {
      candidates.push(`Đa dạng lựa chọn với ${variantCount} phiên bản màu/kích thước`);
    }

    if (totalStock > 0) {
      candidates.push(`Sẵn kho ${totalStock} sản phẩm, có thể giao nhanh`);
    } else {
      candidates.push('Hiện tạm hết hàng, cần chờ nhập bổ sung');
    }

    // Fallback to guarantee at least 2 highlights
    if (candidates.length < 2) {
      candidates.push(`Bảo hành chính hãng ${warrantyMonths} tháng`);
    }

    const highlights = Array.from(new Set(candidates)).slice(0, 3);

    return {
      product: p,
      score: totalScore,
      highlights,
      footprintCm2: footprint,
    };
  });

  // Sort copy to pick optimal (tie-break: score -> avgRating -> lower minPrice)
  const ranked = [...scored].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const ratingDiff = (b.product.avgRating ?? 0) - (a.product.avgRating ?? 0);
    if (ratingDiff !== 0) return ratingDiff;
    return (a.product.minPrice ?? 0) - (b.product.minPrice ?? 0);
  });

  const best = ranked[0];
  const bp = best.product;
  const groupLabel = resolveCompareGroup({
    name: bp.name,
    categoryId: bp.category?.id,
    categoryName: bp.category?.name,
    categorySlug: bp.category?.slug,
  }).label;

  const reasonParts: string[] = [];
  if (lowestMinPrice > 0 && (bp.minPrice ?? 0) === lowestMinPrice) {
    reasonParts.push(`giá tốt nhất (${formatVND(bp.minPrice)})`);
  } else {
    reasonParts.push(`mức giá ${formatVND(bp.minPrice)} cân đối`);
  }
  if ((bp.reviewCount ?? 0) > 0) {
    reasonParts.push(`điểm đánh giá ${bp.avgRating}★ (${bp.reviewCount} lượt)`);
  }
  reasonParts.push(`bảo hành ${bp.warrantyMonths} tháng`);
  if ((bp.variants?.length ?? 0) > 1) {
    reasonParts.push(`${bp.variants?.length} phiên bản lựa chọn`);
  }

  const summaryReason = `${bp.name} đạt điểm tổng hợp cao nhất (${best.score}/100) trong nhóm ${groupLabel} nhờ ${reasonParts.join(', ')}.`;

  return {
    bestProduct: bp,
    bestScore: best.score,
    groupLabel,
    summaryReason,
    analyses: scored.map((item) => ({
      ...item,
      isOptimal: item.product.id === bp.id,
    })),
  };
}
