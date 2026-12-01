import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../app/App';
import {
  clearAllWorkspaceDataInDB,
  resetDatabaseConnectionForTests,
} from '../storage/db';

describe('SiteDeck Complete End-to-End Component & Persistence Workflow', () => {
  beforeEach(async () => {
    await clearAllWorkspaceDataInDB();
    await resetDatabaseConnectionForTests();
  });

  it('completes onboarding, adds/customizes/searches/favorites/edits/views/persists/exports/imports websites', async () => {
    const user = userEvent.setup();

    // 1. Launch the application
    const firstRender = render(<App />);

    // 2. Complete onboarding (set custom workspace name, step through, start empty)
    const onboardingHeading = await screen.findByText('Your Personal Web-App Workspace');
    expect(onboardingHeading).toBeInTheDocument();

    const wsInput = screen.getByLabelText('Workspace Title');
    await user.clear(wsInput);
    await user.type(wsInput, 'Melbourne Deck');
    await user.click(screen.getByRole('button', { name: /Personalize Look/i }));

    expect(await screen.findByText('Customize Liquid Glass Appearance')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Dark Glass/i }));
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    expect(await screen.findByText('Start Clean or Add Optional Examples')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Start Empty/i }));

    // Empty library state appears with custom workspace heading
    expect(await screen.findByRole('heading', { name: 'Melbourne Deck' })).toBeInTheDocument();
    expect(screen.getByText('Your Personal Web-App Library Is Empty')).toBeInTheDocument();

    // 3. Open Add Website wizard & verify URL security validation first
    await user.click(screen.getByRole('button', { name: /Add Your First Website/i }));
    const urlInput = await screen.findByLabelText(/Website Address/i);
    await user.type(urlInput, 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: /Inspect Website/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Unsafe URL scheme rejected/i);

    // Enter a real embeddable website URL
    await user.clear(urlInput);
    await user.type(urlInput, 'https://en.wikipedia.org');
    await user.click(screen.getByRole('button', { name: /Inspect Website/i }));

    // Step 2: Verified metadata & Embedded App View Ready
    expect(await screen.findByText('Verified URL')).toBeInTheDocument();
    expect(screen.getByText('Embedded App View Ready')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Customize Appearance/i }));

    // 4. Customize its name and icon (Monogram)
    const nameInput = await screen.findByLabelText('App Name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Wiki Encyclopedia');
    await user.click(screen.getByRole('button', { name: 'Monogram' }));
    const monogramInput = screen.getByLabelText(/Letters/i);
    await user.clear(monogramInput);
    await user.type(monogramInput, 'WK');

    // 5. Save it
    await user.click(screen.getByRole('button', { name: /Quick Save Now/i }));

    // 6. Find it in the library
    expect(await screen.findByText('Wiki Encyclopedia')).toBeInTheDocument();

    // 7. Search for it (and test non-matching search)
    const searchInput = screen.getByLabelText('Search websites');
    await user.type(searchInput, 'NonExistentAppXYZ');
    expect(await screen.findByText('No Matching Websites Found')).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, 'Wiki');
    expect(await screen.findByText('Wiki Encyclopedia')).toBeInTheDocument();
    await user.clear(searchInput);

    // 8. Add it to favorites
    await user.click(screen.getByRole('button', { name: /Add Wiki Encyclopedia to favorites/i }));
    expect(await screen.findByLabelText('Quick Favorites Dock')).toBeInTheDocument();

    // 9. Open in Embedded Viewer and verify iframe renders cleanly
    await user.click(screen.getByRole('button', { name: /Launch Wiki Encyclopedia/i }));
    const viewerRegion = await screen.findByRole('region', {
      name: /Wiki Encyclopedia App Workspace/i,
    });
    expect(within(viewerRegion).getByTitle('Wiki Encyclopedia Embedded Workspace')).toHaveAttribute(
      'src',
      'https://en.wikipedia.org/',
    );
    // Return to library
    await user.click(within(viewerRegion).getByRole('button', { name: /Library/i }));

    // Edit website via card Actions menu
    await user.click(screen.getByRole('button', { name: /Actions for Wiki Encyclopedia/i }));
    await user.click(await screen.findByText('Edit Website…'));
    const editNameInput = await screen.findByLabelText('App Name');
    await user.clear(editNameInput);
    await user.type(editNameInput, 'Wiki Research Hub');
    await user.click(screen.getByRole('button', { name: /Save Changes/i }));

    expect(
      await screen.findByRole('heading', { name: 'Wiki Research Hub' }),
    ).toBeInTheDocument();

    // 11 & 12. Simulate browser refresh: unmount and mount a fresh <App /> backed by IndexedDB
    firstRender.unmount();
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Melbourne Deck' })).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Wiki Research Hub' }),
    ).toBeInTheDocument();

    // 13. Export configuration via Settings -> Storage, then delete website, then Import back!
    const navButtons = screen.getAllByRole('button', { name: /Settings/i });
    await user.click(navButtons[0]);

    const storageTab = await screen.findByRole('tab', { name: /Storage/i });
    await user.click(storageTab);

    // Spy clipboard to capture exported JSON string cleanly
    let capturedJson = '';
    const writeTextMock = vi.fn(async (text: string) => {
      capturedJson = text;
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    await user.click(screen.getByRole('button', { name: /Copy JSON/i }));
    await waitFor(() => expect(capturedJson).toContain('Wiki Research Hub'));

    // Navigate back to Library and delete the website
    const libButtons = screen.getAllByRole('button', { name: /Library/i });
    await user.click(libButtons[0]);

    await user.click(await screen.findByRole('button', { name: /Actions for Wiki Research Hub/i }));
    await user.click(await screen.findByText('Delete Website'));
    // Confirm deletion dialog
    await user.click(await screen.findByRole('button', { name: 'Delete Website' }));
    expect(await screen.findByText('Your Personal Web-App Library Is Empty')).toBeInTheDocument();

    // 14 & 15. Re-import the exported JSON and verify restoration!
    await user.click(screen.getAllByRole('button', { name: /Settings/i })[0]);
    await user.click(await screen.findByRole('tab', { name: /Storage/i }));

    const pasteArea = screen.getByLabelText('Paste Backup JSON');
    await user.click(pasteArea);
    await user.paste(capturedJson);
    await user.click(screen.getByRole('button', { name: /Validate & Import Pasted JSON/i }));

    await user.click(screen.getAllByRole('button', { name: /Library/i })[0]);
    expect(
      await screen.findByRole('heading', { name: 'Wiki Research Hub' }),
    ).toBeInTheDocument();
  });

  it('displays graceful Direct Launch fallback when opening a frame-restricted website in Viewer', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Skip onboarding quickly
    await user.click(await screen.findByRole('button', { name: /Skip Setup/i }));

    // Add Spotify (known CSP frame-ancestors restriction) and force open in Embedded Viewer
    await user.click(await screen.findByRole('button', { name: /Add Your First Website/i }));
    const urlInput = await screen.findByLabelText(/Website Address/i);
    await user.type(urlInput, 'https://open.spotify.com');
    await user.click(screen.getByRole('button', { name: /Inspect Website/i }));
    expect(await screen.findByText(/Direct \/ Popup Launch Recommended/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Customize Appearance/i }));
    await user.click(screen.getByRole('button', { name: /Quick Save Now/i }));

    expect(await screen.findByText('Spotify')).toBeInTheDocument();

    // Open Spotify explicitly in Embedded Viewer via card menu to verify blocked-embed fallback UI
    await user.click(screen.getByRole('button', { name: /Actions for Spotify/i }));
    await user.click(await screen.findByText('Open in Embedded Viewer'));

    expect(await screen.findByText('Iframe Embedding Restricted by Website')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Open App Window/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Open in New Tab/i })).toBeInTheDocument();
  });

  it('supports keyboard Command Palette (Ctrl+K), custom Collections, and all 4 Library display modes', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: /Skip Setup/i }));
    await screen.findByRole('button', { name: /Add Your First Website/i });

    // Open Command Palette via Ctrl+K keyboard shortcut and trigger Add New Website
    await user.keyboard('{Control>}k{/Control}');
    expect(await screen.findByPlaceholderText(/Jump to a website, collection, or command/i)).toBeInTheDocument();
    await user.click(screen.getByText('Add New Website…'));

    const urlInput = await screen.findByLabelText(/Website Address/i);
    await user.type(urlInput, 'https://excalidraw.com');
    await user.click(screen.getByRole('button', { name: /Inspect Website/i }));
    await user.click(screen.getByRole('button', { name: /Customize Appearance/i }));
    await user.click(screen.getByRole('button', { name: /Quick Save Now/i }));

    expect(await screen.findByRole('heading', { name: 'Excalidraw' })).toBeInTheDocument();

    // Switch across Compact Grid, List View, Categorized, and Large Grid
    await user.click(screen.getByRole('button', { name: 'Compact Grid' }));
    expect(screen.getByText('Excalidraw')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'List View' }));
    expect(screen.getByText('Excalidraw')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Categorized' }));
    expect(screen.getByRole('heading', { name: 'Design & Creative' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Large Grid' }));
    expect(screen.getByRole('heading', { name: 'Excalidraw' })).toBeInTheDocument();

    // Create a custom Collection and filter by it
    await user.click(screen.getByRole('button', { name: 'Manage' }));
    const colInput = await screen.findByLabelText('Collection Name');
    await user.type(colInput, 'Creative Canvas');
    await user.click(screen.getByRole('button', { name: 'Create Collection' }));
    expect(await screen.findByLabelText('Delete Creative Canvas')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close collections dialog' }));

    // Assign Excalidraw to Creative Canvas via Actions menu
    await user.click(screen.getByRole('button', { name: 'Actions for Excalidraw' }));
    await user.click(await screen.findByRole('menuitem', { name: /Creative Canvas/i }));

    // Click Creative Canvas in sidebar and verify Excalidraw appears inside it
    await user.click(screen.getByRole('button', { name: /Creative Canvas/i }));
    expect(await screen.findByRole('heading', { name: 'Creative Canvas' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Excalidraw' })).toBeInTheDocument();
  });
});
