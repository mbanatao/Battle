import { expect, test, type Page, type TestInfo } from '@playwright/test';

const PASSWORD = 'testingthelaws';

async function signInOffice(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Office email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in with password' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function captureEvidence(page: Page, testInfo: TestInfo, name: string): Promise<void> {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

test.describe('office account security', () => {
  test.skip(process.env.E2E_AUTHENTICATED !== 'true', 'Requires the local Supabase authenticated fixture.');

  test('the managing lawyer receives the privileged MFA enrollment warning', async ({ page }, testInfo) => {
    await signInOffice(page, 'pilot.attorney@batalla.test');
    await page.getByRole('link', { name: 'Account Security' }).click();

    await expect(page).toHaveURL(/\/dashboard\/account\/security$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Protect your office login' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Multi-factor security is required for this office role' })).toBeVisible();
    await expect(page.getByText('No verified authenticator is enrolled yet.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enroll authenticator' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Change office password' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Control active office sessions' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign out other devices' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign out everywhere' })).toBeVisible();

    await captureEvidence(page, testInfo, 'managing-lawyer-account-security');
  });

  test('the secretary can manage an individual password, authenticator and sessions without administration access', async ({ page }, testInfo) => {
    await signInOffice(page, 'pilot.secretary@batalla.test');
    await page.getByRole('link', { name: 'Account Security' }).click();

    await expect(page).toHaveURL(/\/dashboard\/account\/security$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Protect your office login' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Multi-factor security is required for this office role' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Enroll authenticator' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Change office password' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Control active office sessions' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign out other devices' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Security', exact: true })).toHaveCount(0);

    await captureEvidence(page, testInfo, 'secretary-account-security');
  });
});
