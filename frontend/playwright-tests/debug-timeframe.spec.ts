import { test, expect } from '@playwright/test';

test('Debug Timeframe selector', async ({ page }) => {
  // Capture console messages
  page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  
  await page.goto('http://localhost:3002');
  await expect(page.getByRole('heading', { name: 'Market Overview' })).toBeVisible({ timeout: 30000 });
  
  console.log('After initial load, URL:', page.url());
  
  // Click Technical Analysis in sidebar
  await page.click('aside >> text=Technical Analysis');
  console.log('After click, URL:', page.url());
  
  // Wait for page to load
  await page.waitForTimeout(5000);
  
  // Get page content
  const bodyText = await page.locator('body').innerText();
  console.log('=== PAGE CONTENT (first 3000) ===');
  console.log(bodyText.substring(0, 3000));
  
  // Check for timeframe buttons
  const timeframeButtons = await page.locator('button:has-text("4h")').allTextContents();
  console.log('=== 4H BUTTON ===');
  console.log(timeframeButtons);
  
  // Click 4h button
  await page.click('button:has-text("4h")');
  console.log('Clicked 4h button');
  
  // Wait for data to reload
  await page.waitForTimeout(15000);
  
  // Check for chart canvas
  const canvas = await page.locator('.tv-lightweight-charts canvas').first();
  const isVisible = await canvas.isVisible();
  console.log('=== CANVAS VISIBLE ===');
  console.log(isVisible);
  
  // Check the HTML
  const html = await page.content();
  console.log('=== HTML (first 5000 chars) ===');
  console.log(html.substring(0, 5000));
  
  await page.waitForTimeout(5000);
});
