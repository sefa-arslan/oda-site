// Serves SITE_ROOT (default: the repo root, one level above tests/) on a local port.
import { defineConfig } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.env.SITE_ROOT ? path.resolve(process.env.SITE_ROOT) : path.resolve(here, '..');
const port = Number(process.env.HW_PORT || 4777);

export default defineConfig({
  testDir: here,
  testMatch: 'heading-wrap.spec.mjs',
  workers: 2,
  reporter: [['list']],
  outputDir: path.join(process.env.TMPDIR || '/tmp', 'heading-wrap-results'),
  use: { baseURL: `http://127.0.0.1:${port}`, channel: process.env.HW_CHANNEL || 'chrome' },
  webServer: { command: `python3 -m http.server ${port} --bind 127.0.0.1 --directory "${root}"`, url: `http://127.0.0.1:${port}/`, reuseExistingServer: false },
});
