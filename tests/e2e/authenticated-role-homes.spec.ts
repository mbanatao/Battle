import { expect, test, type Page, type TestInfo } from '@playwright/test';

const PASSWORD = 'testingthelaws';
const PHYSICAL_FOLDER_ID = '20000000-0000-0000-0000-000000000009';
const MATTER_ID = '20000000-0000-0000-0000-000000000002';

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
    const navigation = page.getByRole('navigation', { name: 'Executive Command Center navigation' });
    await expect(roleHome).toHaveAttribute('data-workspace', 'executive_command_center');
    await expect(roleHome.getByText('Executive Command Center', { exact: true })).toBeVisible();
    await expect(roleHome.getByRole('heading', { level: 1 })).toContainText('Atty. Batalla');
    await expect(navigation.getByRole('link', { name: 'Role Guide', exact: true })).toHaveAttribute(
      'href',
      '/dashboard/guide',
    );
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
    const navigation = page.getByRole('navigation', { name: "Dan's Desk navigation" });
    await expect(roleHome).toHaveAttribute('data-workspace', 'dan_desk');
    await expect(roleHome.getByText("Dan's Desk", { exact: true })).toBeVisible();
    await expect(roleHome.getByRole('heading', { level: 1 })).toContainText('Dan');
    await expect(navigation.getByRole('link', { name: 'Role Guide', exact: true })).toHaveAttribute(
      'href',
      '/dashboard/guide',
    );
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
    const navigation = page.getByRole('navigation', { name: 'Secretary Quick Desk navigation' });
    await expect(roleHome).toHaveAttribute('data-workspace', 'secretary_quick_desk');
    await expect(roleHome.getByText('Secretary Quick Desk', { exact: true })).toBeVisible();
    await expect(roleHome.getByRole('heading', { level: 1 })).toContainText('Pilot Secretary');
    await expect(navigation.getByRole('link', { name: 'Scan', exact: true })).toHaveAttribute(
      'href',
      '/dashboard/scan',
    );
    await expect(navigation.getByRole('link', { name: 'Calls', exact: true })).toHaveAttribute(
      'href',
      '/dashboard/calls',
    );
    await expect(navigation.getByRole('link', { name: 'Find Folder', exact: true })).toHaveAttribute(
      'href',
      '/dashboard/folders',
    );
    await expect(navigation.getByRole('link', { name: 'Role Guide', exact: true })).toHaveAttribute(
      'href',
      '/dashboard/guide',
    );
    await expectMetric(page, 'New inquiries', 1);
    await expectMetric(page, 'Appointment requests', 1);
    await expect(page.getByText('Calls to return', { exact: true })).toBeVisible();
    await expect(roleHome.getByRole('heading', { name: 'New Client' })).toBeVisible();
    await expect(roleHome.getByText("Dan's Desk", { exact: true })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    await captureEvidence(page, testInfo, 'secretary-quick-desk');

    await navigation.getByRole('link', { name: 'Find Folder', exact: true }).click();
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

  test('the secretary records and completes a synthetic callback', async ({ page }, testInfo) => {
    await signInOffice(page, accounts.secretary);

    const navigation = page.getByRole('navigation', { name: 'Secretary Quick Desk navigation' });
    await navigation.getByRole('link', { name: 'Calls', exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard\/calls$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Calls' })).toBeVisible();

    const callerName = `Synthetic Callback ${testInfo.project.name} ${testInfo.retry} ${Date.now()}`;
    await page.getByLabel('Caller name').fill(callerName);
    await page.getByLabel('Phone number').fill('+63 917 555 0101');
    await page.getByLabel('Email, if provided').fill('synthetic.caller@example.test');
    await page.getByLabel('What is the call about?').fill('Synthetic consultation follow-up');
    await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Please return this synthetic test call. No legal advice was requested.');
    await page.getByLabel('Priority').selectOption('urgent');
    await page.getByLabel('Someone must return this call').check();
    // Controlled callback-owner selector with an "other / not listed" safe path.
    await page.getByLabel('Callback for').selectOption({ label: 'Someone else (not listed)' });
    await page.getByLabel('Name of the person').fill('Atty. Batalla');

    // Review-before-save: confirm the summary before the record is saved.
    await page.getByRole('button', { name: 'Please check this call' }).click();
    await expect(page.getByRole('heading', { name: 'Please check before saving' })).toBeVisible();
    await page.getByRole('button', { name: 'Record call' }).click();

    await expect(page.getByRole('status')).toContainText('Call recorded and added to the callback queue.');
    const openCard = page.locator('article').filter({ hasText: callerName });
    await expect(openCard).toBeVisible();
    await expect(openCard.getByText('Callback needed', { exact: true }).first()).toBeVisible();
    await expect(openCard.getByText('Atty. Batalla', { exact: true })).toBeVisible();
    await expect(openCard.getByText('Urgent', { exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await captureEvidence(page, testInfo, 'secretary-call-callback-needed');

    await openCard.getByRole('button', { name: 'Mark completed' }).click();
    const closedCard = page.locator('article').filter({ hasText: callerName });
    await expect(closedCard.getByText('Completed', { exact: true })).toBeVisible();
    await expect(closedCard.getByRole('button', { name: 'Mark completed' })).toHaveCount(0);

    await captureEvidence(page, testInfo, 'secretary-call-completed');
  });

  test('the secretary scans, confirms, uploads and quarantines a paper document', async ({ page }, testInfo) => {
    await signInOffice(page, accounts.secretary);

    const navigation = page.getByRole('navigation', { name: 'Secretary Quick Desk navigation' });
    await navigation.getByRole('link', { name: 'Scan', exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard\/scan$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Scan and File' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Matter', exact: true })).toHaveValue(MATTER_ID);
    await expect(page.getByText('Authenticated Role Pilot Matter', { exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    const uniqueText = `Synthetic paper scan for ${testInfo.project.name}, retry ${testInfo.retry}, ${Date.now()}.`;
    await page.getByLabel('Scanned file').setInputFiles({
      name: `pilot-paper-scan-${testInfo.project.name}-${testInfo.retry}.txt`,
      mimeType: 'text/plain',
      buffer: Buffer.from(uniqueText),
    });
    await page.getByLabel('Document title').fill(`Pilot paper scan — ${testInfo.project.name} — ${testInfo.retry}`);
    await page.getByLabel('Classification').selectOption('confidential');
    await page.getByLabel(/I checked the paper folder label/).check();

    await expect(page.getByText(uniqueText, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Upload and quarantine scan' }).click();

    await expect(page.getByRole('status')).toContainText('Scan recorded and quarantined', { timeout: 60_000 });
    await expect(page.getByText(/Complete\. The document is quarantined until malware scanning clears it/)).toBeVisible();
    await expect(page.getByText(/successful upload is still unavailable until the private malware scanner reports a verified clean result/)).toBeVisible();

    await captureEvidence(page, testInfo, 'secretary-assisted-scan-quarantined');
  });

  test('the client sees one approved matter and cannot enter internal office routes', async ({ page }, testInfo) => {
    await signInClient(page);

    await expect(page.getByRole('heading', { level: 1, name: 'My matters' })).toBeVisible();
    await expect(page.getByText('PILOT-LOCAL-001', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Authenticated Role Pilot Matter' })).toBeVisible();
    await expect(page.getByText('Restricted by design', { exact: true })).toBeVisible();
    await expect(page.getByText('Internal notes, tasks, evidence, billing records', { exact: false })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await captureEvidence(page, testInfo, 'client-portal');

    await page.goto('/dashboard/calls');
    await expect(page).toHaveURL(/\/access-pending$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Firm access is not assigned.' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});
