import { expect, test } from '@playwright/test';

test('home page presents the verified law office, not a software project', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Batalla & Associates, Law & Business Offices',
  );

  // Primary actions lead with calling the office and requesting a consultation.
  await expect(
    page.getByRole('link', { name: 'Call the Office' }).first(),
  ).toHaveAttribute('href', 'tel:+639681841001');
  await expect(
    page.getByRole('link', { name: 'Request Consultation' }).first(),
  ).toHaveAttribute('href', '/book');

  // Verified contact details are published.
  await expect(page.getByText('1371 Capt. Apolinario Street').first()).toBeVisible();
  await expect(page.getByText('lawbatalla@gmail.com').first()).toBeVisible();

  // Banatao Systems ownership is present without competing with the office identity.
  const makerMark = page.locator('[data-banatao-maker-mark="true"]');
  await expect(makerMark).toBeVisible();
  await expect(makerMark).toContainText('Built by Banatao Systems');
  await expect(makerMark).toHaveAttribute('data-banatao-platform', 'battle');

  // No software-project / developer language leaks onto the public home page.
  const body = (await page.locator('body').innerText()).toLowerCase();
  expect(body).not.toContain('operations platform');
  expect(body).not.toContain('next slice');
  expect(body).not.toContain('coming soon');
});

test('services page lists exactly the four approved service headings', async ({ page }) => {
  await page.goto('/services');
  for (const heading of [
    'Legal Consultation',
    'Document Review and Preparation',
    'Notarial and Document-Related Inquiries',
    'Civil and Other Legal Matters',
  ]) {
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
});

test('meet the team page publishes the approved Nong Dan profile', async ({ page }) => {
  await page.goto('/meet-the-team');

  await expect(
    page.getByRole('heading', { name: 'Dan Devey “Nong Dan” Tejada' }),
  ).toBeVisible();
  await expect(
    page.getByText('Director of External Affairs & Community Partnerships'),
  ).toBeVisible();
  await expect(
    page.getByAltText('Portrait of Dan Devey “Nong Dan” Tejada wearing a dark suit and tie in a professional office setting.'),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Team profiles are being prepared' }),
  ).toHaveCount(0);
});

test('client portal remains reachable from the public site', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('link', { name: 'Client Portal', exact: true }).first(),
  ).toHaveAttribute('href', '/portal/login');

  await page.goto('/portal/login');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Secure matter access' }),
  ).toBeVisible();
});
