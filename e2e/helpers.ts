import fs from 'node:fs';
import path from 'node:path';
import { expect, type Page, type TestInfo } from '@playwright/test';

export const SCREENSHOT_DIR = path.resolve(__dirname, 'screenshots');

export async function ensureScreenshotDir() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

export async function saveReportScreenshot(
  page: Page,
  testInfo: TestInfo,
  filename: string
) {
  if (testInfo.project.name !== 'desktop-chromium') return;
  await ensureScreenshotDir();
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, filename),
    fullPage: false,
  });
}

export async function loginAs(page: Page, email: string, password = 'Password123!') {
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login$/);
}

export async function fetchFirstProductSlug(page: Page): Promise<{
  slug: string;
  name: string;
  id: string;
}> {
  const res = await page.request.get('http://localhost:5000/api/v1/products?limit=20');
  expect(res.ok()).toBeTruthy();
  const body = (await res.json()) as {
    data: Array<{ id: string; slug: string; name: string; variants?: Array<{ id: string }> }>;
  };
  const candidate =
    body.data.find((p) => (p.variants?.length ?? 0) >= 2) ?? body.data[0];
  expect(candidate).toBeTruthy();
  return { id: candidate.id, slug: candidate.slug, name: candidate.name };
}

export async function fetchTwoSameTypeProducts(page: Page) {
  const res = await page.request.get('http://localhost:5000/api/v1/products?limit=50');
  expect(res.ok()).toBeTruthy();
  const body = (await res.json()) as {
    data: Array<{ id: string; slug: string; name: string }>;
  };
  const chairs = body.data.filter((p) => /^ghế\s/i.test(p.name));
  const tables = body.data.filter((p) => /^bàn\s/i.test(p.name));
  return {
    same: chairs.slice(0, 2),
    different: tables[0],
  };
}
