import { expect, test } from '@playwright/test';

test('public site exposes intake paths, client access, and the non-engagement notice', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Legal work built on disciplined preparation');
  await expect(
    page.locator('main').getByRole('link', { name: 'Send an Inquiry', exact: true }),
  ).toHaveAttribute('href', '/inquiry');
  await expect(page.getByRole('link', { name: 'Client Portal', exact: true }).first()).toHaveAttribute(
    'href',
    '/portal/login',
  );
  await expect(page.getByText('An inquiry is not yet an engagement.')).toBeVisible();

  await page.goto('/portal/login');
  await expect(page.getByRole('heading', { level: 1, name: 'Secure matter access' })).toBeVisible();
});
