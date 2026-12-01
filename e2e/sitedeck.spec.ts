import { test, expect } from '@playwright/test';

test.describe('SiteDeck E2E User Journey', () => {
  test('full lifecycle: onboarding, add/customize, search, favorite, edit, delete, persist, export & import', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Complete onboarding
    await expect(
      page.getByText(/Every website you love, organized like native apps/i),
    ).toBeVisible();
    const wsInput = page.getByLabel(/Name Your Personal Workspace/i);
    await wsInput.fill('E2E Studio');
    await page.getByRole('button', { name: /Start with Empty Library/i }).click();

    await expect(page.getByRole('heading', { name: 'E2E Studio' })).toBeVisible();

    // 2. Add a website & customize
    await page.getByRole('button', { name: /Add Your First Website/i }).click();
    await page.getByLabel(/Website URL/i).fill('https://en.wikipedia.org');
    await page.getByRole('button', { name: /^Continue$/i }).click();

    await page.getByLabel(/App Name/i).fill('Wiki E2E');
    await page.getByRole('button', { name: /Monogram/i }).click();
    await page.getByLabel(/Monogram Letters/i).fill('WK');
    await page.getByRole('button', { name: /Mark as favorite/i }).click();
    await page.getByRole('button', { name: /Save to Library/i }).click();

    await expect(page.getByRole('heading', { name: 'Wiki E2E' })).toBeVisible();

    // 3. Search for it
    const search = page.getByLabel(/Search websites/i);
    await search.fill('Wiki E2E');
    await expect(page.getByRole('heading', { name: 'Wiki E2E' })).toBeVisible();
    await page.getByRole('button', { name: /Clear search/i }).click();

    // 4. Edit it
    await page.getByRole('button', { name: /Actions for Wiki E2E/i }).click();
    await page.getByRole('menuitem', { name: /Edit Website/i }).click();
    await page.getByLabel(/App Name/i).fill('Wiki E2E Updated');
    await page.getByRole('button', { name: /Save Changes/i }).click();

    await expect(page.getByRole('heading', { name: 'Wiki E2E Updated' })).toBeVisible();

    // 5. Refresh page and verify persistence
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Wiki E2E Updated' })).toBeVisible();

    // 6. Export configuration from Settings -> Storage
    await page.getByRole('button', { name: /Settings/i }).first().click();
    await page.getByRole('tab', { name: /Storage/i }).click();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export SiteDeck JSON Backup/i }).click();
    const download = await downloadPromise;
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();

    // 7. Return to Library, delete website, then re-import backup
    await page.getByRole('button', { name: /Library/i }).first().click();
    await page.getByRole('button', { name: /Actions for Wiki E2E Updated/i }).click();
    await page.getByRole('menuitem', { name: /Delete Website/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Delete Website/i }).click();
    await expect(page.getByRole('heading', { name: 'Wiki E2E Updated' })).toHaveCount(0);

    await page.getByRole('button', { name: /Settings/i }).first().click();
    await page.getByRole('tab', { name: /Storage/i }).click();
    await page
      .getByLabel(/Import backup JSON file/i)
      .setInputFiles(downloadPath as string);

    await expect(page.getByText(/Imported 1 websites/i)).toBeVisible();
    await page.getByRole('button', { name: /Library/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Wiki E2E Updated' })).toBeVisible();
  });
});
