import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'testingthelaws';
// Pending manual intake seeded by global-setup; the Add Party form renders only
// while an intake is still pending.
const PENDING_INTAKE_ID = '20000000-0000-0000-0000-000000000011';

async function signInOffice(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Office email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in with password' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('secretary duplicate-contact protection', () => {
  test.skip(
    process.env.E2E_AUTHENTICATED !== 'true',
    'Requires the local Supabase authenticated fixture.',
  );

  test('a possible-duplicate person is surfaced before a second record is created', async ({ page }) => {
    await signInOffice(page, 'pilot.secretary@batalla.test');
    await page.goto(`/dashboard/intakes/${PENDING_INTAKE_ID}`);

    // The intake detail page must load (not redirect) and show the Add Party form,
    // which renders only while the intake is still pending.
    await expect(page).toHaveURL(new RegExp(PENDING_INTAKE_ID));
    await expect(page.getByRole('heading', { name: 'Add Party' })).toBeVisible();

    // Distinctive synthetic person so the run is self-contained and repeatable.
    const personName = `Synthetic Duplicate ${Date.now()}`;

    // First capture: a genuinely new person is added directly.
    await page.getByLabel('Contact Name').fill(personName);
    await page.getByLabel('Phone (optional)').fill('0917 555 2024');
    await page.getByRole('button', { name: 'Add Party' }).click();
    await expect(page.getByText(personName, { exact: false }).first()).toBeVisible();

    // Second capture of the same person: the office is warned before a duplicate is made.
    await page.getByLabel('Contact Name').fill(personName);
    await page.getByRole('button', { name: 'Add Party' }).click();
    await expect(
      page.getByRole('heading', { name: 'Is this someone the office already knows?' }),
    ).toBeVisible();
    await expect(page.getByText(personName, { exact: false }).first()).toBeVisible();

    // The secretary can deliberately reuse the existing record rather than duplicate it.
    await page.getByRole('button', { name: 'Use this person' }).first().click();
    await expect(
      page.getByRole('heading', { name: 'Is this someone the office already knows?' }),
    ).toBeHidden();
  });
});
