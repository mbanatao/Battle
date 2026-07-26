import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'testingthelaws';
const SECRETARY_EMAIL = 'pilot.secretary@batalla.test';
const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2f0sAAAAASUVORK5CYII=',
  'base64',
);

async function signInOffice(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Office email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in with password' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('Android camera capture surface', () => {
  test.skip(
    process.env.E2E_AUTHENTICATED !== 'true',
    'Requires the local Supabase authenticated fixture.',
  );

  test('secretary can switch from a chosen file to the rear camera without stale input or bypassing secure gates', async ({ page }) => {
    await signInOffice(page, SECRETARY_EMAIL);

    await page.goto('/dashboard/scan');
    await expect(page.getByRole('heading', { level: 1, name: 'Scan and File' })).toBeVisible();

    const cameraInput = page.getByLabel('Take document photo');
    await expect(cameraInput).toHaveAttribute('accept', /image\/jpeg/);
    await expect(cameraInput).toHaveAttribute('accept', /image\/png/);
    await expect(cameraInput).toHaveAttribute('accept', /\.jpe?g/);
    await expect(cameraInput).toHaveAttribute('accept', /\.png/);
    await expect(cameraInput).toHaveAttribute('capture', 'environment');

    const fileInput = page.getByLabel('Scanned file');
    await expect(fileInput).toHaveAttribute('accept', /application\/pdf/);

    await fileInput.setInputFiles({
      name: 'prior-scanned-file.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Synthetic prior file selection. No client data.'),
    });
    await expect(fileInput).toHaveJSProperty('files', expect.anything());
    expect(await fileInput.evaluate((input: HTMLInputElement) => input.files?.length ?? 0)).toBe(1);

    await page.getByLabel('Document title').fill('');
    await cameraInput.setInputFiles({
      name: 'android-camera-document.png',
      mimeType: 'image/png',
      buffer: ONE_PIXEL_PNG,
    });

    expect(await fileInput.evaluate((input: HTMLInputElement) => input.files?.length ?? 0)).toBe(0);
    expect(await cameraInput.evaluate((input: HTMLInputElement) => input.files?.length ?? 0)).toBe(1);
    await expect(page.getByAltText('Selected scanned document preview')).toBeVisible();
    await expect(page.getByLabel('Document title')).toHaveValue(/Paper document photo/);
    await expect(page.getByRole('button', { name: 'Upload and quarantine scan' })).toBeDisabled();

    await page.getByLabel(/I checked the paper folder label/).check();
    await expect(page.getByRole('button', { name: 'Upload and quarantine scan' })).toBeEnabled();
  });
});
