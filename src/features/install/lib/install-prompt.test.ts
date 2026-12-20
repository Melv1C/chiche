import { describe, expect, it } from 'vite-plus/test';

import { installPrompt } from './install-prompt';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

const ANDROID =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

const WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

const NOW = Date.UTC(2026, 11, 31);

const promptOn = (userAgent: string, device = {}) =>
  installPrompt({
    userAgent,
    maxTouchPoints: 5,
    hasInstallDialog: false,
    isInstalled: false,
    closedAt: 0,
    now: NOW,
    ...device,
  });

describe(installPrompt, () => {
  it('lists the steps on an iPhone, and on an iPad that reports itself as a Mac', () => {
    expect(promptOn(IPHONE)).toBe('steps');
    expect(promptOn(MAC)).toBe('steps');
  });

  it('offers the dialog on Android, only when the browser has one', () => {
    expect(promptOn(ANDROID, { hasInstallDialog: true })).toBe('dialog');
    expect(promptOn(ANDROID)).toBeNull();
  });

  it('shows nothing on a computer, even one whose browser can install', () => {
    expect(promptOn(MAC, { maxTouchPoints: 0, hasInstallDialog: true })).toBeNull();
    expect(promptOn(WINDOWS, { hasInstallDialog: true })).toBeNull();
  });

  it('shows nothing in the installed app', () => {
    expect(promptOn(IPHONE, { isInstalled: true })).toBeNull();
  });

  it('stays hidden for 30 days once closed', () => {
    expect(promptOn(IPHONE, { closedAt: Date.UTC(2026, 11, 1) + 1 })).toBeNull();
    expect(promptOn(IPHONE, { closedAt: Date.UTC(2026, 11, 1) })).toBe('steps');
  });
});
