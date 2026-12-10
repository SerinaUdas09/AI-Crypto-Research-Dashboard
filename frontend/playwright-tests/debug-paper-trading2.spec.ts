import { test, expect } from '@playwright/test';

test('Debug Paper Trading page - check console', async ({ page }) => {
  // Capture console messages
  page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  
  await page.goto('http://localhost:3002');
  await expect(page.getByRole('heading', { name: 'Market Overview' })).toBeVisible({ timeout: 30000 });
  
  console.log('After initial load, URL:', page.url());
  
  // Click Paper Trading in sidebar
  await page.click('aside >> text=Paper Trading');
  console.log('After click, URL:', page.url());
  
  // Wait and see what's on the page
  await page.waitForTimeout(5000);
  
  // Get page content
  const bodyText = await page.locator('body').innerText();
  console.log('=== PAGE CONTENT ===');
  console.log(bodyText.substring(0, 3000));
  
  // Check for any buttons
  const buttons = await page.locator('button').allTextContents();
  console.log('=== BUTTONS ===');
  console.log(buttons);
  
  // Check for headings
  const headings = await page.locator('h1, h2, h3').allTextContents();
  console.log('=== HEADINGS ===');
  console.log(headings);
  
  // Check for the panel
  const panels = await page.locator('.panel').allTextContents();
  console.log('=== PANELS ===');
  console.log(panels);
  
  // Check the actual HTML
  const html = await page.content();
  console.log('=== HTML (first 5000 chars) ===');
  console.log(html.substring(0, 5000));
  
  await page.waitForTimeout(5000);
});
