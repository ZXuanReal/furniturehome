import { expect, test } from '@playwright/test';
import { fetchFirstProductSlug, loginAs } from './helpers';

test.describe('Responsive mobile viewport audit (375x812)', () => {
  test('Public storefront pages have no horizontal overflow on mobile', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-chromium', 'Mobile viewport audit only');
    const product = await fetchFirstProductSlug(page);

    for (const route of ['/', '/products', `/products/${product.slug}`, '/compare']) {
      await page.goto(route);
      await page.waitForLoadState('networkidle').catch(() => undefined);
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        metrics.scrollWidth,
        `Route ${route} overflowed horizontally (${metrics.scrollWidth} > ${metrics.clientWidth})`
      ).toBeLessThanOrEqual(metrics.clientWidth + 1);
    }
  });

  test('Audit Staff and Admin fixed sidebar overflow on mobile', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-chromium', 'Mobile viewport audit only');

    await loginAs(page, 'staff@furnihome.vn');
    await page.goto('/staff');
    await page.waitForLoadState('networkidle').catch(() => undefined);
    const staffMetrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    testInfo.annotations.push({
      type: 'mobile-overflow-audit',
      description: `/staff at 375x812: scrollWidth=${staffMetrics.scrollWidth}, clientWidth=${staffMetrics.clientWidth}`,
    });

    await page.goto('/login');
    await loginAs(page, 'admin@furnihome.vn');
    await page.goto('/admin');
    await page.waitForLoadState('networkidle').catch(() => undefined);
    const adminMetrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    testInfo.annotations.push({
      type: 'mobile-overflow-audit',
      description: `/admin at 375x812: scrollWidth=${adminMetrics.scrollWidth}, clientWidth=${adminMetrics.clientWidth}`,
    });

    expect(staffMetrics.clientWidth).toBe(375);
    expect(adminMetrics.clientWidth).toBe(375);
  });
});
