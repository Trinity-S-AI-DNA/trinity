import { test, expect } from '@playwright/test'

// The regression that matters: the chat mounted INSIDE an iframe.
// A hook nested in a hook crashed the framed chat with React #321 on
// 2026-12-18 while the standalone page stayed green — this test is the
// permanent guard.
const HOST = 'http://127.0.0.1:4173/__test_host.html'

test('chat mounts inside the iframe: input, footer, no console errors', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(String(e)))

  await page.goto(HOST)
  const chat = page.frameLocator('#chat')

  // The chat boots: message log + composer + footer controls.
  await expect(chat.locator('.cc-log')).toBeVisible({ timeout: 20_000 })
  await expect(chat.locator('.cc-form')).toBeVisible()
  await expect(chat.locator('textarea, .cc-in')).toBeVisible()
  await expect(chat.getByText('1 agent')).toBeVisible()

  // The boot spinner must be gone (chat-boot removed on mount).
  await expect(chat.locator('html')).toHaveClass('', { timeout: 5_000 })

  // No React #321 / no module 404s (the 2026-12-18 failure modes).
  const fatal = errors.filter((e) => /321|404|Failed to fetch|Minified React/.test(e))
  expect(fatal, `console errors: ${errors.join(' | ')}`).toEqual([])
})

test('chat route direct: no kit-curator status line in the footer', async ({ page }) => {
  await page.goto('http://127.0.0.1:4173/index.html?v=blackglass2&bg=1&lang=ru#/course-chat?course=vibecoding&lessonNo=1')
  const body = page.locator('body')
  await expect(body).toContainText('1 agent', { timeout: 20_000 })
  await expect(body).not.toContainText('kit-curator on')
})