import { expect, test, type Page, type TestInfo } from '@playwright/test';

const PASSWORD = 'testingthelaw';
const PHYSICAL_FOLDER_ID = '20000000-0000-0000-0000-000000000009';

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

async function signInClient(page: Page): Promise<void> {
  await page.goto('/portal/login');
  await page.getByLabel('Email used by the law office').fill(accounts.client);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in with password' }).click();
  await expect(page).toHaveURL(/\/portal$/);
}

async function expectMetric(page: Page, label: string, value: number): Promise<void> {
  const metric = page.locator('article').filter({
    has: page.getByText(label, { exact: true }),
  }).first();
  await expect(metric).toBeVisible();
  await expect(metric.getByText(String(value), { exact: true })).toBeVisible();
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const dimensions = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);
}

async function captureEvidence(page: Page, testInfo: TestInfo, name: string): Promise<void> {
  await page.screenshot({
    path: testInfo.outputPath(`${name}.png`),
    fullPage: true,
  });
}

test.describe('authenticated four-role pilot', () => {
  test.skip(process.env.E2E_AUTHENTICATED !== 'true', 'Requires the local Supabase authenticated fixture.');

  test('Atty. Batalla receives the Executive Command Center and firm-wide attention counts', async ({ page }, testInfo) => {
    await signInOffice(page, accounts.attorney);

    const roleHome = page.getByTestId('role-home');
    await expect(roleHome).toHaveAttribute('data-workspace', 'executive_command_center');
    await expect(roleHome.getByText('Executive Command Center', { exact: true })).toBeVisible();
    await expect(roleHome.getByRole('heading', { level: 1 })).toContainText('Atty. Batalla');
    await expectMetric(page, 'New inquiries', 1);
    await expectMetric(page, 'Appointment requests', 1);
    await expectMetric(page, 'Pending Decisions', 1);
    await expectMetric(page, 'Open cases', 1);
    await expectMetric(page, 'Urgent work', 1);
    await expect(roleHome.getByText("Dan's Recommendation remains separate", { exact: false })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    await captureEvidence(page, testInfo, 'executive-command-center');
  });

  test("Dan receives Dan's Desk with only assigned case and review work", async ({ page }, testInfo) => {
    await signInOffice(page, accounts.dan);

    const roleHome = page.getByTestId('role-home');
    await expect(roleHome).toHaveAttribute('data-workspace', 'dan_desk');
    await expect(roleHome.getByText("Dan's Desk", { exact: true })).toBeVisible();
    await expect(roleHome.getByRole('heading', { level: 1 })).toContainText('Dan');
    await expectMetric(page, 'My open cases', 1);
    await expectMetric(page, 'Reviews for me', 1);
    await expectMetric(page, 'Pending Conflict Checks', 1);
    await expect(roleHome.getByText("Dan's Recommendation remains separate", { exact: false })).toBeVisible();
    await expect(roleHome.getByRole('heading', { name: 'New Client' })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    await captureEvidence(page, testInfo, 'dan-desk');
  });

  test('the secretary receives the Quick Desk, finds the paper folder and prints its authenticated QR', async ({ page }, testInfo) => {
    await signInOffice(page, accounts.secretary);

    const roleHome = page.getByTestId('role-home');
    await expect(roleHome).toHaveAttribute('data-workspace', 'secretary_quick_desk');
    await expect(roleHome.getByText('Secretary Quick Desk', { exact: true })).toBeVisible();
    await expect(roleHome.getByRole('heading', { level: 1 })).toContainText('Pilot Secretary');
    await expectMetric(page, 'New inquiries', 1);
    await expectMetric(page, 'Appointment requests', 1);
    await expect(roleHome.getByRole('heading', { name: 'New Client' })).toBeVisible();
    await expect(roleHome.getByText("Dan's Desk", { exact: true })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    await captureEvidence(page, testInfo, 'secretary-quick-desk');

    await roleHome.getByRole('link', { name: /Find Folder/ }).click();
    await expect(page).toHaveURL(/\/dashboard\/folders$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Find Folder' })).toBeVisible();
    await expect(page.getByText('PILOT-LOCAL-001-V1', { exact: true })).toBeVisible();
    await expect(page.getByText('Cabinet A · Drawer 2 · Pilot files', { exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await captureEvidence(page, testInfo, 'secretary-find-folder');

    await page.getByText('PILOT-LOCAL-001-V1', { exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/folders/${PHYSICAL_FOLDER_ID}$`));
    await page.getByRole('link', { name: 'Print cover and movement slip' }).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/folders/${PHYSICAL_FOLDER_ID}/print$`));

    const qr = page.getByRole('img', {
      name: 'Authenticated folder lookup for PILOT-LOCAL-001-V1',
    });
    await expect(qr).toBeVisible();
    await expect(qr).toHaveAttribute(
      'data-qr-value',
      new RegExp(`^http://(?:127\\.0\\.0\\.1|localhost):3000/dashboard/folders/${PHYSICAL_FOLDER_ID}$`),
    );
    await expect(page.getByText('No folder identity is sent to a public QR-generation service.')).toBeVisible();

    await captureEvidence(page, testInfo, 'physical-folder-cover-with-authenticated-qr');
  });

  test('the client sees one approved matter and cannot enter the internal dashboard', async ({ page }, testInfo) => {
    await signInClient(page);

    await expect(page.getByRole('heading', { level: 1, name: 'My matters' })).toBeVisible();
    await expect(page.getByText('PILOT-LOCAL-001', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Authenticated Role Pilot Matter' })).toBeVisible();
    await expect(page.getByText('Restricted by design', { exact: true })).toBeVisible();
    await expect(page.getByText('Internal notes, tasks, evidence, billing records', { exact: false })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await captureEvidence(page, testInfo, 'client-portal');

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/access-pending$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Firm access is not assigned.' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});
