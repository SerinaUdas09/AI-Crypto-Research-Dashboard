import { test, expect } from '@playwright/test';

test('Debug Paper Trading page', async ({ page }) => {
  await page.goto('http://localhost:3002');
  await expect(page.getByRole('heading', { name: 'Market Overview' })).toBeVisible({ timeout: 30000 });
  
  // Click Paper Trading in sidebar
  await page.click('aside >> text=Paper Trading');
  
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
  
  // Check if fetch accounts happens
  const requests: string[] = [];
  page.on('request', request => {
    if (request.url().includes('paper-trading')) {
      console.log('REQUEST:', request.url());
    }
  });
  
  page.on('response', response => {
    if (response.url().includes('paper-trading')) {
      console.log('RESPONSE:', response.url(), response.status());
    }
  });
  
  await page.waitForTimeout(5000);
});
