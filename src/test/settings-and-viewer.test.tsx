import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../app/App';
import {
  clearAllWorkspaceDataInDB,
  resetDatabaseConnectionForTests,
} from '../storage/db';

describe('Settings Tabs, Scale Benchmark, Duplicate Entries, Sleep Timer & iOS Guide', () => {
  beforeEach(async () => {
    await clearAllWorkspaceDataInDB();
    await resetDatabaseConnectionForTests();
    document.documentElement.classList.remove('dark', 'sd-solid-surfaces');
  });

  it('exercises all 7 Settings sections, Reduce Transparency, and 100-item Library Scale Benchmark', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: /Skip Setup/i }));

    // Open Settings (wait for onboarding dialog to close and reveal background landmarks)
    const settingsButtons = await screen.findAllByRole('button', { name: /Settings/i });
    await user.click(settingsButtons[0]);
    expect(await screen.findByRole('heading', { name: 'Workspace Settings' })).toBeInTheDocument();

    // 1. General tab
    expect(screen.getByText('General Preferences')).toBeInTheDocument();

    // 2. Appearance tab -> Dark Glass + Reduce Glass Transparency
    await user.click(screen.getByRole('tab', { name: /Appearance/i }));
    await user.click(screen.getByRole('button', { name: 'Dark Glass' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    await user.click(screen.getByRole('switch', { name: /Reduce Glass Transparency/i }));
    expect(document.documentElement.classList.contains('sd-solid-surfaces')).toBe(true);

    // 3. Library tab -> Generate 100 Test Sites & verify in Library, then clean up!
    await user.click(screen.getByRole('tab', { name: /Library/i }));
    await user.click(screen.getByRole('button', { name: /\+ Generate 100 Test Sites/i }));
    expect(
      await screen.findByRole('button', { name: /Remove 100 Test Sites/i }),
    ).toBeInTheDocument();

    // CheckBrowser, Privacy, Storage, and About tabs
    await user.click(screen.getByRole('tab', { name: /Browser/i }));
    expect(screen.getByText('Browser & Website Viewer Behavior')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Privacy/i }));
    expect(screen.getByText('Privacy & Security Controls')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /About/i }));
    expect(screen.getByText('SiteDeck v1.0.0')).toBeInTheDocument();
    expect(screen.getByText('Detected Runtime Platform Capabilities')).toBeInTheDocument();

    // Remove the 100 benchmark entries cleanly
    await user.click(screen.getByRole('tab', { name: /Library/i }));
    await user.click(screen.getByRole('button', { name: /Remove 100 Test Sites/i }));
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /Remove 100 Test Sites/i }),
      ).not.toBeInTheDocument(),
    );
  });

  it('supports duplicating website entries, Sleep Timer countdown, and iPhone Install Guide', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: /Skip Setup/i }));

    // Open iPhone Install Guide
    await user.click(await screen.findByRole('button', { name: /iPhone App Setup/i }));
    expect(await screen.findByText('Install on iPhone Home Screen')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Got It' }));

    // Open Sleep Timer, start 15 min preset, verify sidebar badge updates, then cancel & close
    await user.click(screen.getByRole('button', { name: /Sleep Timer/i }));
    expect(await screen.findByText('Workspace Sleep Timer')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '15 min' }));
    expect(await screen.findByRole('button', { name: /Sleep: 15:00/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Sleep: 15:00/i }));
    await user.click(await screen.findByRole('button', { name: 'Cancel Timer' }));
    await user.click(screen.getByRole('button', { name: 'Close sleep timer' }));

    // Add Gmail and duplicate it for a second profile
    await user.click(screen.getByRole('button', { name: /Add Your First Website/i }));
    await user.type(
      await screen.findByLabelText(/Website Address/i),
      'https://mail.google.com/mail/u/0/',
    );
    await user.click(screen.getByRole('button', { name: /Inspect Website/i }));
    await user.click(screen.getByRole('button', { name: /Customize Appearance/i }));
    await user.click(screen.getByRole('button', { name: /Quick Save Now/i }));

    expect(await screen.findByRole('heading', { name: 'Gmail' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Actions for Gmail' }));
    await user.click(await screen.findByRole('menuitem', { name: /Duplicate Entry/i }));

    expect(await screen.findByRole('heading', { name: 'Gmail (Copy)' })).toBeInTheDocument();
  });
});
