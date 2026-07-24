import { expect, test, type Page, type TestInfo } from '@playwright/test';

const PASSWORD = 'testingthelaws';

const accounts = {
  attorney: 'pilot.attorney@batalla.test',
  dan: 'pilot.dan@batalla.test',
  secretary: 'pilot.secretary@batalla.test',
  client: 'pilot.client@batalla.test',
} as const;

async function signInOffice(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Office email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in with password' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function openOfficeGuide(page: Page, email: string): Promise<void> {
  await signInOffice(page, email);
  await page.getByTestId('role-home').getByRole('link', { name: /Role Guide/ }).click();
  await expect(page).toHaveURL(/\/dashboard\/guide$/);
}

async function captureEvidence(page: Page, testInfo: TestInfo, name: string): Promise<void> {
  await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
}

test.describe('role-specific observed-pilot guides', () => {
  test.skip(process.env.E2E_AUTHENTICATED !== 'true', 'Requires the local Supabase authenticated fixture.');

  test('Atty. Batalla sees the managing-lawyer guide and checklist', async ({ page }, testInfo) => {
    await openOfficeGuide(page, accounts.attorney);

    await expect(page.getByRole('heading', { level: 1, name: 'Atty. Batalla Pilot Guide' })).toBeVisible();
    await expect(page.getByText('Managing lawyer / final legal decision-maker', { exact: true })).toBeVisible();
    await expect(page.getByText(/Dan’s recommendation remains separately attributed/)).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Observed pilot checklist' })).toBeVisible();
    await expect(page.getByText('Secretary Quick Desk Pilot Guide', { exact: true })).toHaveCount(0);

    await captureEvidence(page, testInfo, 'attorney-pilot-guide');
  });

  test('Dan sees the recommendation guide without lawyer authority', async ({ page }, testInfo) => {
    await openOfficeGuide(page, accounts.dan);

    await expect(page.getByRole('heading', { level: 1, name: 'Dan’s Desk Pilot Guide' })).toBeVisible();
    await expect(page.getByText(/You may not record Atty\. Batalla’s final legal decision/)).toBeVisible();
    await expect(page.getByText('Atty. Batalla Pilot Guide', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Secretary Quick Desk Pilot Guide', { exact: true })).toHaveCount(0);

    await captureEvidence(page, testInfo, 'dan-pilot-guide');
  });

  test('the secretary sees paper-first scan and folder stop rules', async ({ page }, testInfo) => {
    await openOfficeGuide(page, accounts.secretary);

    await expect(page.getByRole('heading', { level: 1, name: 'Secretary Quick Desk Pilot Guide' })).toBeVisible();
    await expect(page.getByText('Use Find Folder for custody', { exact: true })).toBeVisible();
    await expect(page.getByText('Use Scan and File for documents', { exact: true })).toBeVisible();
    await expect(page.getByText(/paper-folder label and digital matter number do not match/)).toBeVisible();
    await expect(page.getByText('Dan’s Desk Pilot Guide', { exact: true })).toHaveCount(0);

    await captureEvidence(page, testInfo, 'secretary-pilot-guide');
  });

  test('the client sees only the restricted portal guide', async ({ page }, testInfo) => {
    await page.goto('/portal/login');
    await page.getByLabel('Email used by the law office').fill(accounts.client);
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Sign in with password' }).click();
    await expect(page).toHaveURL(/\/portal$/);

    await page.getByRole('link', { name: 'Portal guide' }).click();
    await expect(page).toHaveURL(/\/portal\/guide$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Client Portal Pilot Guide' })).toBeVisible();
    await expect(page.getByText(/Internal notes, tasks, evidence, billing records and unshared documents remain hidden/)).toBeVisible();
    await expect(page.getByText('Atty. Batalla Pilot Guide', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Secretary Quick Desk Pilot Guide', { exact: true })).toHaveCount(0);

    await captureEvidence(page, testInfo, 'client-pilot-guide');
  });
});
