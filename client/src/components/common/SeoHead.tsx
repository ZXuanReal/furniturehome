import React from 'react';
import { Helmet } from 'react-helmet-async';

export const DEFAULT_SEO_TITLE = 'FurniHome — Nội thất tinh tế cho không gian sống';
export const DEFAULT_SEO_DESCRIPTION =
  'FurniHome — Nội thất Scandinavian & Japandi gỗ tự nhiên bền vững. Lọc kích thước R×S×C, đo phòng chừa lối đi 60cm, so sánh cùng loại và tư vấn AI.';
export const DEFAULT_SEO_IMAGE =
  'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1600&q=80';

export function truncateDescription(text: string | null | undefined, maxLen = 158): string {
  if (!text) return DEFAULT_SEO_DESCRIPTION;
  const cleaned = text
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return DEFAULT_SEO_DESCRIPTION;
  if (cleaned.length <= maxLen) return cleaned;
  const cut = cleaned.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > maxLen * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

export interface SeoHeadProps {
  title?: string;
  description?: string;
  image?: string | null;
  url?: string;
  type?: 'website' | 'product' | 'article';
  noindex?: boolean;
  priceAmount?: number;
  priceCurrency?: string;
}

export const SeoHead: React.FC<SeoHeadProps> = ({
  title,
  description,
  image,
  url,
  type = 'website',
  noindex = false,
  priceAmount,
  priceCurrency = 'VND',
}) => {
  const finalTitle = title?.trim() || DEFAULT_SEO_TITLE;
  const finalDescription = truncateDescription(description, 160);
  const finalImage =
    image && /^https?:\/\//i.test(image)
      ? image
      : typeof window !== 'undefined' && image
        ? new URL(image, window.location.origin).toString()
        : DEFAULT_SEO_IMAGE;
  const canonicalUrl =
    url || (typeof window !== 'undefined' ? window.location.href : 'http://localhost:5173/');

  return (
    <Helmet>
      <title>{finalTitle}</title>
      <meta name="description" content={finalDescription} />
      <link rel="canonical" href={canonicalUrl} />
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow" />
      )}

      <meta property="og:type" content={type} />
      <meta property="og:locale" content="vi_VN" />
      <meta property="og:site_name" content="FurniHome" />
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:image" content={finalImage} />
      <meta property="og:url" content={canonicalUrl} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={finalTitle} />
      <meta name="twitter:description" content={finalDescription} />
      <meta name="twitter:image" content={finalImage} />

      {type === 'product' && typeof priceAmount === 'number' && priceAmount > 0 && (
        <meta property="product:price:amount" content={String(priceAmount)} />
      )}
      {type === 'product' && typeof priceAmount === 'number' && priceAmount > 0 && (
        <meta property="product:price:currency" content={priceCurrency} />
      )}
    </Helmet>
  );
};
