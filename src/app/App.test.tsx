import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { App } from './App';
import {
  createExportBackup,
  loadWorkspaceSnapshot,
  resetDbConnectionForTests,
} from '../storage/db';

describe('SiteDeck Full Application Integration Workflow', () => {
  beforeEach(async () => {
    await resetDbConnectionForTests();
    globalThis.indexedDB = new IDBFactory();
    vi.restoreAllMocks();
  });

  it('completes onboarding, adds/customizes/favorites/searches/edits/deletes websites, persists across remount, and imports/exports JSON', async () => {
    const user = userEvent.setup();
    const firstMount = render(<App />);

    // 1. Onboarding appears on first launch
    expect(
      await screen.findByText(/Every website you love, organized like native apps/i),
    ).toBeInTheDocument();

    const workspaceInput = screen.getByLabelText(/Name Your Personal Workspace/i);
    await user.clear(workspaceInput);
    await user.type(workspaceInput, 'Melbourne Deck');
    await user.click(screen.getByRole('button', { name: /Start with Empty Library/i }));

    // Empty state appears with custom workspace name
    expect(await screen.findByRole('heading', { name: 'Melbourne Deck' })).toBeInTheDocument();
    expect(screen.getByText(/Your SiteDeck Library Is Ready/i)).toBeInTheDocument();

    // 2. Open Add Website Studio and test URL validation error first
    await user.click(screen.getByRole('button', { name: /Add Your First Website/i }));
    const urlField = await screen.findByLabelText(/Website URL/i);
    await user.type(urlField, 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Unsafe URL scheme/i);

    // 3. Enter valid website URL, customize name & monogram icon, mark favorite, and save
    await user.clear(urlField);
    await user.type(urlField, 'https://en.wikipedia.org/wiki/Main_Page');
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    const nameField = await screen.findByLabelText(/App Name/i);
    await user.clear(nameField);
    await user.type(nameField, 'Wiki Research');

    await user.click(screen.getByRole('button', { name: /Monogram/i }));
    const monogramField = screen.getByLabelText(/Monogram Letters/i);
    await user.clear(monogramField);
    await user.type(monogramField, 'WR');

    await user.click(screen.getByRole('button', { name: /Mark as favorite/i }));
    await user.click(screen.getByRole('button', { name: /Save to Library/i }));

    // 4. Verify card appears in library & favorites spotlight
    expect((await screen.findAllByText('Wiki Research')).length).toBeGreaterThanOrEqual(1);

    // 5. Add a second website (frame-restricted site: Spotify) to test search & viewer fallback
    const addButtons = screen.getAllByRole('button', { name: /Add Website/i });
    await user.click(addButtons[0]);
    const urlField2 = await screen.findByLabelText(/Website URL/i);
    await user.type(urlField2, 'https://open.spotify.com');
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));
    expect(await screen.findByText(/Smart Launch Detected/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Save to Library/i }));

    expect((await screen.findAllByText('Spotify')).length).toBeGreaterThanOrEqual(1);

    // 6. Search filtering
    const searchInput = screen.getByLabelText(/Search websites/i);
    await user.type(searchInput, 'Wiki');
    expect(screen.getAllByText('Wiki Research').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole('heading', { name: 'Spotify' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Clear search/i }));
    expect(await screen.findByRole('heading', { name: 'Spotify' })).toBeInTheDocument();

    // 7. Launch Spotify -> opens Smart Viewer with clear frame-restriction fallback
    await user.click(screen.getByRole('heading', { name: 'Spotify' }));
    expect(await screen.findByText(/Direct App Launch Ready/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Return to SiteDeck library/i }));

    // 8. Edit Wiki Research via actions menu
    const actionsBtn = screen.getByRole('button', { name: /Actions for Wiki Research/i });
    await user.click(actionsBtn);
    await user.click(await screen.findByRole('menuitem', { name: /Edit Website/i }));

    const editNameInput = await screen.findByLabelText(/App Name/i);
    await user.clear(editNameInput);
    await user.type(editNameInput, 'Wikipedia Studio');
    await user.click(screen.getByRole('button', { name: /Save Changes/i }));

    expect((await screen.findAllByText('Wikipedia Studio')).length).toBeGreaterThanOrEqual(1);

    // 9. Unmount & Remount App (simulating full page refresh) -> verify IndexedDB persistence
    firstMount.unmount();

    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Melbourne Deck' })).toBeInTheDocument();
    expect((await screen.findAllByText('Wikipedia Studio')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { name: 'Spotify' })).toBeInTheDocument();

    // Capture backup snapshot before deleting Spotify
    const snapBeforeDelete = await loadWorkspaceSnapshot();
    const exportedJson = JSON.stringify(
      createExportBackup({
        settings: snapBeforeDelete.settings,
        collections: snapBeforeDelete.collections,
        websites: snapBeforeDelete.websites,
        activity: snapBeforeDelete.activity,
      }),
    );

    // 10. Delete Spotify with confirmation dialog
    await user.click(screen.getByRole('button', { name: /Actions for Spotify/i }));
    await user.click(await screen.findByRole('menuitem', { name: /Delete Website/i }));

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Delete Website/i }));

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Spotify' })).not.toBeInTheDocument();
    });

    // 11. Navigate to Settings -> Storage -> Import the JSON backup to restore Spotify
    const settingsNavButtons = screen.getAllByRole('button', { name: /Settings/i });
    await user.click(settingsNavButtons[0]);

    const storageTab = await screen.findByRole('tab', { name: /Storage/i });
    await user.click(storageTab);

    const fileInput = await screen.findByLabelText(/Import backup JSON file/i);
    const backupFile = new File([exportedJson], 'sitedeck-backup.json', {
      type: 'application/json',
    });
    await user.upload(fileInput, backupFile);

    expect(await screen.findByText(/Imported 1 websites/i)).toBeInTheDocument();

    // Return to Library and confirm Spotify was restored
    const libraryNavButtons = screen.getAllByRole('button', { name: /Library/i });
    await user.click(libraryNavButtons[0]);
    expect(await screen.findByRole('heading', { name: 'Spotify' })).toBeInTheDocument();
  }, 25_000);
});
