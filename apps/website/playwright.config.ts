import { defineConfig } from '@playwright/test'

// The framed-chat regression test. The 2026-12-18 outage crashed the chat only
// when framed (React #321 from a hook nested in a hook) — the standalone page
// stayed green, so this test mounts the chat in an iframe, the way hosts do.
// Builds the site, then serves public/ statically.
export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  use: { headless: true, viewport: { width: 1280, height: 800 } },
  webServer: {
    command: 'npx vite build && cp tests/host.html public/__test_host.html && python3 -m http.server 4173 --directory public',
    url: 'http://127.0.0.1:4173/__test_host.html',
    reuseExistingServer: false,
    timeout: 240_000,
  },
})