import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, waitFor } from '@testing-library/react';
import { TimerProvider, useTimers } from './TimerContext';

function Starter({ onApi }: { onApi: (api: ReturnType<typeof useTimers>) => void }) {
  onApi(useTimers());
  return null;
}

describe('timers in the background', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('keeps the screen on while a timer runs and sends a notification when it ends unseen', async () => {
    const release = vi.fn(() => Promise.resolve());
    const request = vi.fn(() => Promise.resolve({ release }));
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
    const shown: string[] = [];
    class FakeNotification {
      static permission = 'granted';
      static requestPermission = vi.fn();
      constructor(title: string) {
        shown.push(title);
      }
    }
    vi.stubGlobal('Notification', FakeNotification);

    let api!: ReturnType<typeof useTimers>;
    render(
      <TimerProvider>
        <Starter onApi={(a) => (api = a)} />
      </TimerProvider>,
    );
    expect(request).not.toHaveBeenCalled();

    act(() => api.start({ recipeId: 1, recipeTitle: 'Pizza', step: 2, stepText: 'Backen.' }, 1 / 60));
    await waitFor(() => expect(request).toHaveBeenCalledWith('screen'));

    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    await waitFor(() => expect(shown).toEqual(['Timer abgelaufen: Pizza']), { timeout: 3000 });
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });

    act(() => api.remove(api.timers[0]!.id));
    await waitFor(() => expect(release).toHaveBeenCalled());
  });
});
