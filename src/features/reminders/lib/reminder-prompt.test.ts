import { describe, expect, it } from 'vite-plus/test';

import { reminderStatus, showsReminderCard } from './reminder-prompt';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

const ANDROID =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

const WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

const NOW = Date.UTC(2026, 11, 31);

const showsOn = (userAgent: string, device = {}) =>
  showsReminderCard({
    userAgent,
    maxTouchPoints: 5,
    isInstalled: false,
    canNotify: true,
    hasServerKey: true,
    permission: 'default',
    isSubscribed: false,
    closedAt: 0,
    now: NOW,
    ...device,
  });

describe(showsReminderCard, () => {
  it('shows on Android and on a computer', () => {
    expect(showsOn(ANDROID)).toBe(true);
    expect(showsOn(WINDOWS, { maxTouchPoints: 0 })).toBe(true);
  });

  it('shows on an iPhone only once Chiche is installed', () => {
    expect(showsOn(IPHONE)).toBe(false);
    expect(showsOn(IPHONE, { isInstalled: true })).toBe(true);
  });

  it('stays hidden when the server has no keys', () => {
    expect(showsOn(ANDROID, { hasServerKey: false })).toBe(false);
  });

  it('stays hidden once this device is saved or has refused', () => {
    expect(showsOn(ANDROID, { permission: 'granted', isSubscribed: true })).toBe(false);
    expect(showsOn(ANDROID, { permission: 'denied' })).toBe(false);
  });

  it('shows again when the permission stays but the device was removed', () => {
    expect(showsOn(ANDROID, { permission: 'granted' })).toBe(true);
  });

  it('stays hidden for 30 days once closed', () => {
    expect(showsOn(ANDROID, { closedAt: Date.UTC(2026, 11, 1) + 1 })).toBe(false);
    expect(showsOn(ANDROID, { closedAt: Date.UTC(2026, 11, 1) })).toBe(true);
  });
});

const statusOn = (userAgent: string, device = {}) =>
  reminderStatus({
    userAgent,
    maxTouchPoints: 5,
    isInstalled: false,
    canNotify: true,
    hasServerKey: true,
    permission: 'default',
    isSubscribed: false,
    ...device,
  });

describe(reminderStatus, () => {
  it('is off until this device is saved, then on', () => {
    expect(statusOn(ANDROID)).toBe('off');
    expect(statusOn(ANDROID, { permission: 'granted', isSubscribed: true })).toBe('on');
  });

  it('asks to install Chiche first on an iPhone', () => {
    expect(statusOn(IPHONE, { canNotify: false })).toBe('install');
    expect(statusOn(IPHONE, { isInstalled: true })).toBe('off');
  });

  it('is unsupported without the keys or without notifications in the browser', () => {
    expect(statusOn(ANDROID, { hasServerKey: false })).toBe('unsupported');
    expect(statusOn(ANDROID, { canNotify: false })).toBe('unsupported');
  });

  it('is denied once the permission is refused', () => {
    expect(statusOn(ANDROID, { permission: 'denied' })).toBe('denied');
  });
});
