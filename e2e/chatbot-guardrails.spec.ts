import { expect, test } from '@playwright/test';
import { saveReportScreenshot } from './helpers';

test.describe('AI Chatbot widget & guest guardrails', () => {
  test('Guest receives stable reply for furniture advice and login gate for orders', async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.getByRole('button', { name: 'Mở trợ lý tư vấn FurniHome' }).click();

    const chatInput = page.getByPlaceholder('Hỏi sofa phòng 3m x 4m, mã giảm giá...');
    await expect(chatInput).toBeVisible();
    await saveReportScreenshot(page, testInfo, 'chatwidget.png');

    // 1. Advice query
    await chatInput.fill('Tư vấn sofa dưới 4 triệu cho phòng 3x4m');
    await page.getByRole('button', { name: 'Gửi tin nhắn' }).click();
    await expect(page.getByText('Đang tra cứu sản phẩm...')).toBeHidden({ timeout: 30_000 });
    // Ensure a model response bubble exists after our prompt
    await expect(page.locator('div.rounded-bl-sm').nth(1)).toBeVisible({ timeout: 30_000 });

    // 2. Order query as Guest -> must require login and never leak other users' order codes
    await chatInput.fill('Xem đơn hàng của tôi');
    await page.getByRole('button', { name: 'Gửi tin nhắn' }).click();
    await expect(page.getByText('Đang tra cứu sản phẩm...')).toBeHidden({ timeout: 30_000 });

    const chatText = (await page.locator('div.fixed.bottom-5.right-5').innerText()) || '';
    expect(chatText).toMatch(/đăng nhập/i);
    expect(chatText).not.toMatch(/FH-\d{8}-\d{4}/);
    expect(errors).toEqual([]);
  });
});
