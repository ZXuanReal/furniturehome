import { expect, test } from '@playwright/test';
import { fetchFirstProductSlug, loginAs, saveReportScreenshot } from './helpers';

test.describe('RBAC, Checkout flow & Staff/Admin dashboards', () => {
  test('Guest cannot access protected or role routes', async ({ page }) => {
    for (const target of ['/cart', '/staff', '/admin']) {
      await page.goto(target);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test('Customer RBAC and checkout preview (safe order mutation flag)', async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await loginAs(page, 'customer@furnihome.vn');

    // Customer blocked from Staff & Admin
    await page.goto('/staff');
    await expect(page).not.toHaveURL(/\/staff/);
    await page.goto('/admin');
    await expect(page).not.toHaveURL(/\/admin/);

    // Add 1 product to cart for checkout screenshot
    const sample = await fetchFirstProductSlug(page);
    await page.goto(`/products/${sample.slug}`);
    await page.getByRole('button', { name: 'Thêm vào giỏ hàng' }).click();
    await page.goto('/checkout');
    await expect(page.getByRole('heading', { name: 'Thanh toán đơn hàng' })).toBeVisible();
    await saveReportScreenshot(page, testInfo, 'checkout.png');

    if (process.env.ALLOW_ORDER_MUTATION === 'true') {
      await page.getByRole('button', { name: 'Tiếp tục bước 2' }).click();
      await page.getByRole('button', { name: 'Tiếp tục bước 3' }).click();
      await page.getByRole('button', { name: /Đặt hàng|Xác nhận đặt hàng/i }).click();
      await expect(page).toHaveURL(/\/orders\//);
      await expect(page.getByText('Chờ xác nhận')).toBeVisible();
      // Cancel immediately to restore stock
      const cancelBtn = page.getByRole('button', { name: /Hủy đơn hàng/i });
      if (await cancelBtn.isVisible()) {
        await cancelBtn.click();
        const confirmBtn = page.getByRole('button', { name: /Xác nhận hủy/i });
        if (await confirmBtn.isVisible()) {
          await confirmBtn.click();
        }
        await expect(page.getByText('Đơn hàng đã bị hủy')).toBeVisible();
      }
    } else {
      // Clean up cart item so Neon DB stays clean
      await page.goto('/cart');
      const deleteButtons = page.locator('button[title="Xóa"], button:has(svg.lucide-trash-2)');
      if ((await deleteButtons.count()) > 0) {
        await deleteButtons.first().click();
      }
    }

    expect(errors).toEqual([]);
  });

  test('Staff dashboard & support workspace render without crash', async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await loginAs(page, 'staff@furnihome.vn');
    await page.goto('/staff');
    await expect(page.getByText('Staff Workspace')).toBeVisible();

    await page.goto('/staff/support');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await saveReportScreenshot(page, testInfo, 'staff-support.png');
    expect(errors).toEqual([]);
  });

  test('Admin dashboard, products, coupons & activity logs render without crash', async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await loginAs(page, 'admin@furnihome.vn');
    await page.goto('/admin');
    await expect(page.getByText('Admin Console')).toBeVisible();

    await page.goto('/admin/products');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await saveReportScreenshot(page, testInfo, 'admin-products.png');

    await page.goto('/admin/coupons');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await saveReportScreenshot(page, testInfo, 'admin-coupons.png');

    await page.goto('/admin/activity-logs');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await saveReportScreenshot(page, testInfo, 'admin-activity-logs.png');

    expect(errors).toEqual([]);
  });
});
