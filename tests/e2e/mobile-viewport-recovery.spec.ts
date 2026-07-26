import { expect, test } from '@playwright/test';

test.describe('Mobile viewport and recovery shell', () => {
  test('publishes safe viewport measurements and an accessible offline warning', async ({
    page,
    context,
  }) => {
    await page.goto('/');

    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
      'content',
      /viewport-fit=cover/,
    );
    await expect(page.locator('html')).toHaveAttribute('data-battle-viewport', 'web');

    const viewportState = await page.evaluate(() => {
      const styles = getComputedStyle(document.documentElement);
      return {
        height: styles.getPropertyValue('--battle-visual-viewport-height').trim(),
        keyboardInset: styles.getPropertyValue('--battle-keyboard-inset').trim(),
        keyboardOpen: document.documentElement.dataset.battleKeyboardOpen,
      };
    });

    expect(viewportState.height).toMatch(/^\d+px$/);
    expect(viewportState.keyboardInset).toMatch(/^\d+px$/);
    expect(viewportState.keyboardOpen).toBe('false');
    await expect(page.getByRole('status')).toHaveCount(0);

    await context.setOffline(true);
    await expect(page.getByRole('status')).toContainText('Battle is offline.');
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();

    await context.setOffline(false);
    await expect(page.getByRole('status')).toHaveCount(0);
  });
});
