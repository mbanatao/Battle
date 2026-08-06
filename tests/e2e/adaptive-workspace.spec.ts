import { expect, test } from '@playwright/test';

const prototypePath = '/prototypes/atty-batalla/index.html';

const viewports = [
  { name: 'phone-360x640', width: 360, height: 640 },
  { name: 'phone-390x844', width: 390, height: 844 },
  { name: 'short-landscape-640x360', width: 640, height: 360 },
  { name: 'tablet-portrait-768x1024', width: 768, height: 1024 },
  { name: 'tablet-landscape-1024x768', width: 1024, height: 768 },
  { name: 'desktop-1280x720', width: 1280, height: 720 },
  { name: 'desktop-1440x900', width: 1440, height: 900 },
] as const;

for (const viewport of viewports) {
  test(`${viewport.name}: adaptive shell remains usable`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto(prototypePath);

    await expect(page.locator('#phone')).toBeVisible();
    await expect(page.locator('#screen')).toBeVisible();
    await expect(page.locator('#bottom-nav')).toBeVisible();
    await expect(page.locator('.nav-item')).toHaveCount(5);

    const overflow = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      shell: document.getElementById('phone')!.scrollWidth - document.getElementById('phone')!.clientWidth,
      screen: document.getElementById('screen')!.scrollWidth - document.getElementById('screen')!.clientWidth,
    }));

    expect(overflow.document).toBeLessThanOrEqual(1);
    expect(overflow.shell).toBeLessThanOrEqual(1);
    expect(overflow.screen).toBeLessThanOrEqual(1);

    const decisionsNav = page.locator('[data-route="decisions"]').last();
    await decisionsNav.focus();
    await expect(decisionsNav).toBeFocused();
    await decisionsNav.click();

    await page.locator('[data-review]').first().click();
    await expect(page.locator('#review-submit')).toBeVisible();

    const layout = await page.evaluate(() => {
      const screen = document.getElementById('screen')!.getBoundingClientRect();
      const actions = document.getElementById('sticky-actions')!.getBoundingClientRect();
      return { screenBottom: screen.bottom, actionsTop: actions.top };
    });

    expect(layout.screenBottom).toBeLessThanOrEqual(layout.actionsTop + 1);

    await page.locator('#review-submit').click();
    await expect(page.locator('.sheet-backdrop')).toHaveClass(/open/);
    await expect(page.locator('#confirm-record')).toBeFocused();
    await page.locator('#cancel-record').click();
    await expect(page.locator('#review-submit')).toBeFocused();
  });
}

test('print packet removes application chrome in print media', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(prototypePath);
  await page.locator('[data-route="print"]').last().click();
  await page.locator('[data-route="packet"]').click();
  await expect(page.locator('.paper')).toBeVisible();

  await page.emulateMedia({ media: 'print' });

  await expect(page.locator('.paper')).toBeVisible();
  await expect(page.locator('#bottom-nav')).toBeHidden();
  await expect(page.locator('#app-header')).toBeHidden();
  await expect(page.locator('#sticky-actions')).toBeHidden();
  await expect(page.locator('.status-bar')).toBeHidden();
});
