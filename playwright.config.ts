import { defineConfig, devices } from '@playwright/test';
import { generateVAPIDKeys } from 'web-push';

import { E2E_AUTH_SECRET, e2eEnv } from './scripts/e2e-env';
import { loadEnvFiles } from './scripts/env-files';

loadEnvFiles();

const env = e2eEnv(process.env);
const vapid = generateVAPIDKeys();

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Pixel 7'],
    baseURL: env.BASE_URL,
    locale: 'fr-BE',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  metadata: { databaseUrl: env.DATABASE_URL },
  webServer: {
    command: 'vpx scripts/e2e-database.ts && vp build && node .output/server/index.mjs',
    url: env.BASE_URL,
    env: {
      ...env,
      BETTER_AUTH_SECRET: E2E_AUTH_SECRET,
      RESEND_API_KEY: '',
      VAPID_PUBLIC_KEY: vapid.publicKey,
      VAPID_PRIVATE_KEY: vapid.privateKey,
      // WARNING: lets the server reach the tests' fake push service and its self-signed certificate
      NODE_TLS_REJECT_UNAUTHORIZED: '0',
      PORT: new URL(env.BASE_URL).port,
    },
    // WARNING: a reused server could run on another database than the one the tests read
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
