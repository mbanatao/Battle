import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'testingthelaws';

async function signInOffice(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Office email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in with password' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('secretary Needs Review escalation', () => {
  test.skip(
    process.env.E2E_AUTHENTICATED !== 'true',
    'Requires the local Supabase authenticated fixture.',
  );

  test('the secretary can send an uncertain item for checking, with review-before-save', async ({ page }) => {
    await signInOffice(page, 'pilot.secretary@batalla.test');

    await page.goto('/dashboard/needs-review/new');
    await expect(
      page.getByRole('heading', { name: /send this for checking/i }),
    ).toBeVisible();

    // Choose an uncertainty reason and write it down in plain language.
    await page.getByLabel('This might already be in the system').check();
    await page
      .getByPlaceholder('Write it in your own words. Do not record a legal decision here.')
      .fill('Synthetic: this caller might already be in the system from yesterday.');

    // Review-before-save: the secretary confirms a summary before anything saves.
    await page.getByRole('button', { name: 'Please check this' }).click();
    await expect(page.getByRole('heading', { name: 'Please check before saving' })).toBeVisible();

    await page.getByRole('button', { name: 'Save and add to the office queue' }).click();
    await expect(page.getByText('Sent for checking. The office queue has it now.')).toBeVisible();

    // The item appears in the office queue.
    await page.goto('/dashboard/needs-review');
    await expect(page.getByRole('heading', { level: 1, name: 'Needs Review' })).toBeVisible();
    await expect(
      page.getByText('This might already be in the system').first(),
    ).toBeVisible();

    // The secretary raised it but is not a reviewer: she gets no resolve control,
    // only the ability to withdraw her own item.
    await expect(page.getByPlaceholder('What was decided?')).toHaveCount(0);
  });
});
