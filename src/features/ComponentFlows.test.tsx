import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { App } from '../app/App';
import { resetDbConnectionForTests } from '../storage/db';

describe('Component & Keyboard Interaction Coverage', () => {
  beforeEach(async () => {
    await resetDbConnectionForTests();
    globalThis.indexedDB = new IDBFactory();
    vi.restoreAllMocks();
  });

  it('supports starter selection during onboarding, view mode switching, collection creation, and keyboard shortcuts', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Complete onboarding with 2 starter websites
    await user.click(await screen.findByRole('button', { name: /Next: Optional Starters/i }));
    await user.click(screen.getByRole('button', { name: /Spotify/i }));
    await user.click(screen.getByRole('button', { name: /Wikipedia/i }));
    await user.click(screen.getByRole('button', { name: /Launch with 2 Selected/i }));

    expect(await screen.findByRole('heading', { name: 'Spotify' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Wikipedia' })).toBeInTheDocument();

    // Switch between Compact Grid, List View, Categorized, and Large Grid
    await user.click(screen.getByRole('button', { name: 'Compact Grid' }));
    expect(screen.getByRole('button', { name: 'Compact Grid' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: 'List View' }));
    expect(screen.getByRole('button', { name: 'List View' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: 'Categorized' }));
    expect(screen.getByRole('heading', { name: /Music & Audio \(1\)/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Large Grid' }));

    // Keyboard shortcut '/' focuses the search bar
    await user.keyboard('/');
    await waitFor(() => {
      expect(screen.getByLabelText(/Search websites/i)).toHaveFocus();
    });

    // Navigate to Collections and create a new custom collection
    const collectionsNav = screen.getAllByRole('button', { name: /Collections|Spaces/i });
    await user.click(collectionsNav[0]);

    await user.click(await screen.findByRole('button', { name: /New Collection/i }));
    const colDialog = await screen.findByRole('dialog');
    await user.type(within(colDialog).getByLabelText(/Collection Name/i), 'Evening Lounge');
    await user.click(within(colDialog).getByRole('button', { name: /Create Collection/i }));

    expect((await screen.findAllByText('Evening Lounge')).length).toBeGreaterThanOrEqual(1);

    // Toggle dark / light theme button
    const themeBtns = screen.getAllByRole('button', { name: /Toggle light and dark theme/i });
    await user.click(themeBtns[0]);
  }, 20_000);

  it('renders Settings tabs, updates appearance & privacy toggles, and executes 100-entry benchmark utility', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: /Start with Empty Library/i }));

    const settingsNav = screen.getAllByRole('button', { name: /Settings/i });
    await user.click(settingsNav[0]);

    expect(await screen.findByText(/General Preferences/i)).toBeInTheDocument();

    // Appearance tab
    await user.click(screen.getByRole('tab', { name: /Appearance/i }));
    await user.click(screen.getByRole('button', { name: /Daylight Frost/i }));
    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    await user.click(screen.getByRole('button', { name: /Dark Glass/i }));
    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });

    // Privacy tab
    await user.click(screen.getByRole('tab', { name: /Privacy/i }));
    expect(screen.getByText(/Transparent Web Platform Security Disclosure/i)).toBeInTheDocument();

    // Storage tab -> Add 100 Test Entries
    await user.click(screen.getByRole('tab', { name: /Storage/i }));
    await user.click(screen.getByRole('button', { name: /Add 100 Test Entries/i }));

    // Return to Library and verify 100 apps count
    const libraryNav = screen.getAllByRole('button', { name: /Library/i });
    await user.click(libraryNav[0]);
    expect(await screen.findByText('All (100)')).toBeInTheDocument();
  }, 20_000);
});
