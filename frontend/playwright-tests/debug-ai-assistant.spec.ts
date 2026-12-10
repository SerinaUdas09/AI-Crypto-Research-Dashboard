import { test, expect } from '@playwright/test';

test('Debug AI Assistant page', async ({ page }) => {
  // Capture console messages
  page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  
  await page.goto('http://localhost:3002');
  await expect(page.getByRole('heading', { name: 'Market Overview' })).toBeVisible({ timeout: 30000 });
  
  console.log('After initial load, URL:', page.url());
  
  // Click AI Assistant in sidebar
  await page.click('aside >> text=AI Assistant');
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
  
  // Try to find BTC button in sidebar
  const btcButtons = await page.locator('aside >> text=BTC').allTextContents();
  console.log('=== BTC IN SIDEBAR ===');
  console.log(btcButtons);
  
  // Check the sidebar HTML
  const sidebarHtml = await page.locator('aside').innerHTML();
  console.log('=== SIDEBAR HTML (first 3000 chars) ===');
  console.log(sidebarHtml.substring(0, 3000));
  
  await page.waitForTimeout(5000);
});
