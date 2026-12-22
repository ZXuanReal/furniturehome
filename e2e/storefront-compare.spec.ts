import { expect, test } from '@playwright/test';
import {
  fetchFirstProductSlug,
  fetchTwoSameTypeProducts,
  saveReportScreenshot,
} from './helpers';

test.describe('Storefront filtering, variant switch, room checker & same-type compare', () => {
  test('Filter maxWidth, switch SKU variant, and check 60cm room fit', async ({ page }) => {
    await page.goto('/products');
    const maxWidthInput = page.getByPlaceholder('260');
    if (await maxWidthInput.isVisible()) {
      await maxWidthInput.fill('220');
      await expect(page).toHaveURL(/maxWidth=220/);
    }

    const sample = await fetchFirstProductSlug(page);
    await page.goto(`/products/${sample.slug}`);
    await expect(page.getByRole('heading', { name: sample.name })).toBeVisible();

    const variantButtons = page.locator('button:has-text("Kích thước:")');
    if ((await variantButtons.count()) >= 2) {
      const skuBefore = await page.locator('span.font-mono', { hasText: 'SKU:' }).first().textContent();
      await variantButtons.nth(1).click();
      const skuAfter = await page.locator('span.font-mono', { hasText: 'SKU:' }).first().textContent();
      expect(skuAfter).not.toEqual(skuBefore);
    }

    // Room Size Checker 300 x 400 cm
    const roomInputs = page.locator('input[type="number"]');
    if ((await roomInputs.count()) >= 2) {
      await roomInputs.nth(0).fill('300');
      await roomInputs.nth(1).fill('400');
    }
    await expect(page.getByText(/60 cm/)).toBeVisible();
  });

  test('Enforce same-type comparison (2-3 items) and display optimal conclusion', async ({
    page,
  }, testInfo) => {
    const { same, different } = await fetchTwoSameTypeProducts(page);
    expect(same.length).toBeGreaterThanOrEqual(2);
    expect(different).toBeTruthy();

    // Add 1st chair
    await page.goto(`/products/${same[0].slug}`);
    await expect(page.getByRole('heading', { name: same[0].name })).toBeVisible();
    await page.getByRole('button', { name: /So sánh sản phẩm/i }).first().click();

    // Attempt to add different type (table) -> should be blocked with clear toast
    await page.goto(`/products/${different.slug}`);
    await expect(page.getByRole('heading', { name: different.name })).toBeVisible();
    await page.getByRole('button', { name: /So sánh sản phẩm/i }).first().click();
    await expect(page.getByText(/Chỉ có thể so sánh các sản phẩm cùng loại/i)).toBeVisible();

    // Add 2nd chair -> navigate to /compare
    await page.goto(`/products/${same[1].slug}`);
    await expect(page.getByRole('heading', { name: same[1].name })).toBeVisible();
    await page.getByRole('button', { name: /So sánh sản phẩm/i }).first().click();

    await page.goto('/compare');
    await expect(page.getByRole('heading', { name: /So sánh thông số sản phẩm/i })).toBeVisible();
    await expect(page.getByText('Lựa chọn tối ưu').first()).toBeVisible();
    await expect(page.getByText(/Kết luận & Gợi ý tối ưu/i)).toBeVisible();
    await expect(page.getByText(/Điểm nổi bật/i).first()).toBeVisible();

    await saveReportScreenshot(page, testInfo, 'compare.png');
  });
});
