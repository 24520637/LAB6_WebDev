import { defineConfig, devices } from '@playwright/test';

const authEnv = {
  VITE_FIREBASE_API_KEY: 'exercise-browser-test-placeholder',
  VITE_FIREBASE_AUTH_DOMAIN: 'example.invalid',
  VITE_FIREBASE_PROJECT_ID: 'exercise-browser-test',
  VITE_PUSHER_KEY: '',
  VITE_PUSHER_CLUSTER: '',
};

export default defineConfig({
  testDir: './tests',
  use: {
    ...devices['Desktop Chrome'],
    channel: process.env.LAB6_BROWSER_CHANNEL || undefined,
    baseURL: 'http://127.0.0.1:4173',
  },
  webServer: [{
    command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    env: {
      ...authEnv,
      VITE_API_BASE_URL: '',
    },
    reuseExistingServer: false,
  }, {
    command: 'npm run dev -- --host 127.0.0.1 --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174',
    env: { ...authEnv, VITE_API_BASE_URL: 'http://127.0.0.1:4174' },
    reuseExistingServer: false,
  }],
});
