import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../app/App';
import {
  clearAllWorkspaceDataInDB,
  loadAllWorkspaceData,
  putManyWebsitesToDB,
  resetDatabaseConnectionForTests,
} from '../storage/db';
import { createStarterEntryFromPreset, RETIRED_STARTER_EXAMPLES } from '../utils/seedGenerator';
import { openServiceWindow, resetServiceWindowsForTests } from '../utils/serviceWindow';

function fakeWindow() {
  return {
    closed: false,
    opener: window,
    focus: vi.fn(),
    document: { open: vi.fn(), write: vi.fn(), close: vi.fn() },
    location: { replace: vi.fn() },
  };
}

beforeEach(async () => {
  await resetDatabaseConnectionForTests();
  await clearAllWorkspaceDataInDB();
  resetServiceWindowsForTests();
  vi.restoreAllMocks();
});

describe('Music hub', () => {
  it('shows exactly Spotify, YouTube and SoundCloud on first run', async () => {
    render(<App />);

    const list = await screen.findByRole('list', { name: 'Your music services' });
    const tiles = within(list).getAllByRole('link');

    expect(tiles).toHaveLength(3);
    expect(tiles[0]).toHaveTextContent('Spotify');
    expect(tiles[1]).toHaveTextContent('YouTube');
    expect(tiles[2]).toHaveTextContent('SoundCloud');

    // Nothing from the old general-purpose starter list is offered or shown.
    for (const preset of RETIRED_STARTER_EXAMPLES) {
      expect(screen.queryByText(preset.name)).not.toBeInTheDocument();
    }
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('opens a service in its own window and reuses that window next time', async () => {
    const win = fakeWindow();
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(win as unknown as Window);
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('link', { name: /Spotify/ }));

    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(openSpy.mock.calls[0][0]).toBe('');
    expect(openSpy.mock.calls[0][1]).toMatch(/^music_/);
    expect(openSpy.mock.calls[0][2]).toContain('width=');
    expect(win.location.replace).toHaveBeenCalledWith('https://open.spotify.com/');
    expect(win.opener).toBeNull();

    // Tapping again brings the same window forward instead of restarting the music.
    await user.click(screen.getByRole('link', { name: /Spotify/ }));
    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(win.focus).toHaveBeenCalledTimes(1);
    expect(win.location.replace).toHaveBeenCalledTimes(1);
  });

  it('reports a blocked window so the tile can fall back to a new tab', () => {
    vi.spyOn(window, 'open').mockReturnValue(null);

    expect(
      openServiceWindow({
        url: 'https://open.spotify.com/',
        name: 'Spotify',
        windowName: 'music_blocked',
      }),
    ).toBe('blocked');
  });

  it('removes a service only after a confirmation, and keeps it removed', async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await screen.findByRole('link', { name: /Spotify/ });

    await user.click(screen.getByRole('button', { name: 'Remove Spotify' }));
    expect(screen.getByRole('link', { name: /Spotify/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Confirm removing Spotify' }));
    expect(screen.queryByRole('link', { name: /Spotify/ })).not.toBeInTheDocument();

    first.unmount();
    render(<App />);
    expect(await screen.findByRole('link', { name: /YouTube/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Spotify/ })).not.toBeInTheDocument();
  });

  it('adds another music service and remembers it', async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await screen.findByRole('link', { name: /Spotify/ });

    await user.click(screen.getByRole('button', { name: /Add a service/i }));
    await user.type(screen.getByLabelText('Website address'), 'music.apple.com');

    const nameInput = screen.getByLabelText('Name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Apple Music');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByRole('link', { name: /Apple Music/ })).toBeInTheDocument();

    first.unmount();
    render(<App />);
    expect(await screen.findByRole('link', { name: /Apple Music/ })).toBeInTheDocument();
  });

  it('rejects an invalid address and a service that is already there', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('link', { name: /Spotify/ });

    await user.click(screen.getByRole('button', { name: /Add a service/i }));
    await user.type(screen.getByLabelText('Website address'), 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/valid web address/i);

    const urlInput = screen.getByLabelText('Website address');
    await user.clear(urlInput);
    await user.type(urlInput, 'https://open.spotify.com');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already on your screen/i);
  });

  it('cleans the old general-purpose starters out of an existing library', async () => {
    const wikipedia = RETIRED_STARTER_EXAMPLES.find((preset) => preset.name === 'Wikipedia');
    expect(wikipedia).toBeDefined();
    await putManyWebsitesToDB([createStarterEntryFromPreset(wikipedia!, 0, false)]);

    render(<App />);
    expect(await screen.findByRole('link', { name: /SoundCloud/ })).toBeInTheDocument();
    expect(screen.queryByText('Wikipedia')).not.toBeInTheDocument();

    const stored = await loadAllWorkspaceData();
    expect(stored.websites).toHaveLength(3);
    expect(stored.websites.map((site) => site.name).sort()).toEqual([
      'SoundCloud',
      'Spotify',
      'YouTube',
    ]);
  });

  it('switches between light and dark', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('link', { name: /Spotify/ });

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
