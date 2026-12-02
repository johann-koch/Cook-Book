import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InstallHint } from './InstallHint';

describe('InstallHint', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows the Home Screen steps on iPad and can be dismissed for good', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)');
    const user = userEvent.setup();
    const { unmount } = render(<InstallHint />);
    expect(screen.getByText('Zum Home-Bildschirm')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hinweis ausblenden' }));
    expect(screen.queryByRole('region', { name: 'App installieren' })).not.toBeInTheDocument();
    unmount();
    render(<InstallHint />);
    expect(screen.queryByRole('region', { name: 'App installieren' })).not.toBeInTheDocument();
  });

  it('offers the browser install button where available, and hides once installed', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 15) Chrome/140');
    const prompt = vi.fn(() => Promise.resolve());
    const event = Object.assign(new Event('beforeinstallprompt'), { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) });
    window.dispatchEvent(event);
    const user = userEvent.setup();
    const { unmount } = render(<InstallHint />);
    await user.click(screen.getByRole('button', { name: 'Installieren' }));
    expect(prompt).toHaveBeenCalled();
    unmount();

    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(<InstallHint always />);
    expect(screen.queryByRole('region', { name: 'App installieren' })).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
