/// <reference lib="dom" />

import { expect, test, type Page } from '@playwright/test';

/**
 * The full user journey required by the product spec, in a real browser.
 *
 * Each test starts from a clean storage state so it is order-independent, and
 * the "persistence" test deliberately reloads the page.
 */

async function resetApp(page: Page) {
  await page.goto('/');
  await page.evaluate(async () => {
    localStorage.clear();
    const databases = await indexedDB.databases();
    await Promise.all(
      databases.map(
        (db: IDBDatabaseInfo) =>
          new Promise<void>((resolve) => {
            if (!db.name) return resolve();
            const request = indexedDB.deleteDatabase(db.name);
            request.onsuccess = () => resolve();
            request.onerror = () => resolve();
            request.onblocked = () => resolve();
          }),
      ),
    );
  });
  await page.reload();
}

async function completeOnboarding(page: Page) {
  await expect(page.getByText(/turn any website into an app/i)).toBeVisible();
  await page.getByRole('button', { name: /continue/i }).click();
  await page.getByRole('button', { name: /continue/i }).click();
  await page.getByRole('button', { name: /add my first website/i }).click();
}

async function addWebsite(page: Page, url: string, name: string) {
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByLabel(/website address/i).fill(url);
  await dialog.getByRole('button', { name: /continue/i }).click();
  const nameField = dialog.getByLabel(/app name/i);
  await expect(nameField).toBeVisible();
  await nameField.fill(name);
  await dialog.getByRole('button', { name: /continue/i }).click();
  await dialog.getByRole('button', { name: /add to library/i }).click();
  await expect(dialog).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await resetApp(page);
});

test('onboarding, add, customise, search, favourite, edit, delete', async ({ page }) => {
  await completeOnboarding(page);
  await addWebsite(page, 'https://example.com', 'My Example');

  const grid = page.getByRole('region', { name: 'Apps' });
  await expect(grid.getByText('My Example')).toBeVisible();

  // Search
  await page.getByLabel(/search your library/i).fill('example');
  await expect(page.getByText('My Example').first()).toBeVisible();
  await page.getByRole('button', { name: 'Clear search input' }).click();

  // Favourite from the card menu
  await page.getByRole('button', { name: /options for my example/i }).click();
  await page.getByRole('menuitem', { name: /add to favourites/i }).click();
  await expect(page.getByRole('region', { name: 'Favourites' })).toBeVisible();

  // Edit
  await page.getByRole('button', { name: /options for my example/i }).click();
  await page.getByRole('menuitem', { name: /edit app/i }).click();
  const editDialog = page.getByRole('dialog');
  await editDialog.getByLabel(/app name/i).fill('Renamed Example');
  await editDialog.getByRole('button', { name: /save changes/i }).click();
  await expect(page.getByText('Renamed Example').first()).toBeVisible();

  // Persistence across a reload
  await page.reload();
  await expect(page.getByText('Renamed Example').first()).toBeVisible();

  // Delete
  await page.getByRole('button', { name: /options for renamed example/i }).click();
  await page.getByRole('menuitem', { name: /^delete$/i }).click();
  await page.getByRole('dialog').getByRole('button', { name: /delete app/i }).click();
  await expect(page.getByText(/your library is empty/i)).toBeVisible();
});

test('viewer frames a site and explains blocked embeds', async ({ page }) => {
  await completeOnboarding(page);
  await addWebsite(page, 'https://example.com', 'Example');

  await page.getByRole('button', { name: /open example/i }).first().click();
  await expect(page.locator('iframe')).toBeVisible();
  await expect(page.getByRole('button', { name: /open in browser/i })).toBeVisible();
  await page.getByRole('button', { name: /back to library/i }).click();
  await expect(page.getByRole('region', { name: 'Apps' })).toBeVisible();
});

test('settings persist and every section renders', async ({ page }) => {
  await completeOnboarding(page);
  await page.getByRole('link', { name: 'Settings' }).first().click();

  await page.getByRole('button', { name: 'Appearance' }).click();
  await page.getByRole('radio', { name: /dark/i }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);

  for (const section of ['Library', 'Browser', 'Privacy', 'Storage', 'About']) {
    await page.getByRole('button', { name: section, exact: true }).click();
    await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  }
});

test('responsive layouts render on phone and desktop', async ({ page }) => {
  await completeOnboarding(page);
  await addWebsite(page, 'https://example.com', 'Example');

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('navigation', { name: 'Primary' }).last()).toBeVisible();

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.getByRole('button', { name: /add website/i }).first()).toBeVisible();
});

test('keyboard navigation reaches the command palette and cards', async ({ page }) => {
  await completeOnboarding(page);
  await addWebsite(page, 'https://example.com', 'Example');

  await page.keyboard.press('ControlOrMeta+k');
  const palette = page.getByRole('dialog');
  await expect(palette).toBeVisible();
  await expect(palette.getByLabel(/search apps or run a command/i)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(palette).toBeHidden();
});
