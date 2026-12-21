import { defineConfig } from '@playwright/test';

import e2e from './playwright.config';

const [server] = [e2e.webServer ?? []].flat();
const after = new URL(String(server.url));
const before = new URL(after);

before.port = String(Number(after.port) + 1000);

export default defineConfig({
  ...e2e,
  testMatch: '*.shots.ts',
  outputDir: '.shots/results',
  projects: [
    { name: 'before', use: { baseURL: before.origin } },
    { name: 'after', use: { baseURL: after.origin } },
  ],
  webServer: [
    { ...server, command: 'sh scripts/serve-shots.sh after' },
    {
      ...server,
      command: 'sh scripts/serve-shots.sh before',
      url: before.origin,
      env: { ...server.env, BASE_URL: before.origin, PORT: before.port },
    },
  ],
});
