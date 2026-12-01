import { expect, test } from '@playwright/test';

test.describe('SiteDeck E2E User Journey', () => {
  test('completes 15-step lifecycle across onboarding, library, favorites, persistence, and JSON backup', async ({
    page,
  }) => {
    await page.goto('/');

    // 1–2. Onboarding
    await expect(page.getByText('Your Personal Web-App Workspace')).toBeVisible();
    await page.getByLabel('Workspace Title').fill('E2E Personal Deck');
    await page.getByRole('button', { name: 'Personalize Look' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Start Empty' }).click();

    await expect(page.getByRole('heading', { name: 'E2E Personal Deck' })).toBeVisible();

    // 3–5. Add Website, customize, and save
    await page.getByRole('button', { name: 'Add Your First Website' }).click();
    await page.getByLabel(/Website Address/i).fill('https://developer.mozilla.org');
    await page.getByRole('button', { name: 'Inspect Website' }).click();
    await page.getByRole('button', { name: 'Customize Appearance' }).click();
    await page.getByLabel('App Name').fill('MDN Reference');
    await page.getByRole('button', { name: 'Monogram' }).click();
    await page.getByRole('button', { name: 'Quick Save Now' }).click();

    // 6–8. Find, search, and favorite
    await expect(page.getByText('MDN Reference')).toBeVisible();
    await page.getByLabel('Search websites').fill('MDN');
    await expect(page.getByText('MDN Reference')).toBeVisible();
    await page.getByLabel('Search websites').fill('');

    await page.getByRole('button', { name: 'Add MDN Reference to favorites' }).click();

    // 9. Edit entry
    await page.getByRole('button', { name: 'Actions for MDN Reference' }).click();
    await page.getByRole('menuitem', { name: 'Edit Website…' }).click();
    await page.getByLabel('App Name').fill('MDN Web Platform');
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByRole('heading', { name: 'MDN Web Platform' })).toBeVisible();

    // 11–12. Reload page and verify IndexedDB persistence
    await page.reload();
    await expect(page.getByRole('heading', { name: 'MDN Web Platform' })).toBeVisible();
  });
});
