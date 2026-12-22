import { expect, test } from '@playwright/test';
import { fetchFirstProductSlug, loginAs, saveReportScreenshot } from './helpers';

test.describe('SEO On-page (Meta Description, Open Graph & robots)', () => {
  test('Public pages have valid SEO & Open Graph tags and dynamic product tags', async ({
    page,
  }) => {
    const product = await fetchFirstProductSlug(page);

    // 1. Trang chủ (/)
    await page.goto('/');
    await expect(page).toHaveTitle(/FurniHome/i);
    await expect(page.locator('title')).toHaveCount(1);

    const homeDesc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(homeDesc?.length ?? 0).toBeGreaterThan(50);
    expect(homeDesc?.length ?? 0).toBeLessThanOrEqual(200);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /FurniHome/i);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', /.+/);
    const homeOgImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(homeOgImage).toMatch(/^https?:\/\//);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image'
    );

    // 2. Trang danh mục (/products)
    await page.goto('/products');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /FurniHome/i);

    // 3. Trang chi tiết sản phẩm (/products/:slug)
    await page.goto(`/products/${product.slug}`);
    await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(product.name.slice(0, 12).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'product');
    const prodOgTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(prodOgTitle).toContain(product.name);
    const prodOgImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(prodOgImage).toMatch(/^https?:\/\//);
    const prodDesc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(prodDesc?.length ?? 0).toBeGreaterThan(20);
    expect(prodDesc?.length ?? 0).toBeLessThanOrEqual(200);
  });

  test('Private and admin routes render noindex, nofollow', async ({ page }, testInfo) => {
    // /login
    await page.goto('/login');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await saveReportScreenshot(page, testInfo, 'login.png');

    // /checkout as Customer
    await loginAs(page, 'customer@furnihome.vn');
    await page.goto('/checkout');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');

    // Logout & verify /staff as Staff
    await page.getByRole('button', { name: 'Đăng xuất' }).click().catch(async () => {
      await page.goto('/login');
    });
    await loginAs(page, 'staff@furnihome.vn');
    await page.goto('/staff');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');

    // Logout & verify /admin as Admin
    await page.getByRole('button', { name: 'Đăng xuất' }).click().catch(async () => {
      await page.goto('/login');
    });
    await loginAs(page, 'admin@furnihome.vn');
    await page.goto('/admin');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  });
});
