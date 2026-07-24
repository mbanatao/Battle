import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'testingthelaws';

async function signInOffice(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Office email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in with password' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('secretary safe drafts and review-before-save', () => {
  test.skip(
    process.env.E2E_AUTHENTICATED !== 'true',
    'Requires the local Supabase authenticated fixture.',
  );

  test('an interrupted call form is recovered from a safe draft', async ({ page }) => {
    await signInOffice(page, 'pilot.secretary@batalla.test');
    await page.goto('/dashboard/calls');

    const callerName = `Synthetic Draft ${Date.now()}`;
    await page.getByLabel('Caller name').fill(callerName);
    await page.getByLabel('Phone number').fill('+63 917 555 0199');
    await page.getByLabel('What is the call about?').fill('Synthetic draft-recovery check');

    // Let the debounced autosave persist, then simulate an interruption.
    await page.waitForTimeout(800);
    await page.reload();

    // The secretary is offered her unsaved work back rather than losing it.
    await expect(page.getByText('We kept what you were typing', { exact: false })).toBeVisible();
    await page.getByRole('button', { name: 'Restore it' }).click();
    await expect(page.getByLabel('Caller name')).toHaveValue(callerName);

    // Review-before-save still guards the actual save.
    await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Synthetic message; no legal advice requested.');
    await page.getByRole('button', { name: 'Please check this call' }).click();
    await expect(page.getByRole('heading', { name: 'Please check before saving' })).toBeVisible();

    // Clean up the local draft so the fixture browser is left tidy.
    await page.getByRole('button', { name: 'Go back and change it' }).click();
  });
});
