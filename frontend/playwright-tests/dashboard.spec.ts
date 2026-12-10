import { test, expect } from '@playwright/test';

test.describe('Crypto Research Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3002');
    // Wait for React app to render - wait for the main heading
    await expect(page.getByRole('heading', { name: 'Market Overview' })).toBeVisible({ timeout: 30000 });
  });

  test('Market Overview page loads and displays data', async ({ page }) => {
    // Check page title - use getByRole for the specific heading
    await expect(page.getByRole('heading', { name: 'Market Overview' })).toBeVisible();

    // Check asset table/watchlist is present
    await expect(page.locator('text=Watchlist')).toBeVisible();

    // Check stats cards are rendered - wait for card-grid to be visible
    await expect(page.locator('.card-grid')).toBeVisible({ timeout: 10000 });

    // Wait for OHLCV data to load and chart to render
    // The chart is inside a div with the chart component - wait for canvas to appear
    // Use first() to avoid strict mode violation (multiple canvases for chart, price scale, time scale)
    await expect(page.locator('.tv-lightweight-charts canvas').first()).toBeVisible({ timeout: 30000 });
  });

  async function navigateToPage(page: any, pageName: string, expectedHeading: string) {
    // Click the NavLink by its text inside the sidebar nav
    await page.click(`aside >> text=${pageName}`);
    // Wait for the heading to appear (client-side navigation)
    await expect(page.getByRole('heading', { name: expectedHeading })).toBeVisible({ timeout: 30000 });
    // Don't wait for networkidle as it can hang with long-polling/websockets
  }

  test('Navigation to Technical Analysis works', async ({ page }) => {
    await navigateToPage(page, 'Technical Analysis', 'Technical Analysis');

    // Check indicator toggles - the h3 says "Indicators" with CSS uppercase transform
    // Use a more flexible selector that matches the text content
    await expect(page.locator('h3:has-text("Indicators")').first()).toBeVisible({ timeout: 20000 });
    await expect(page.locator('input[type="checkbox"]').first()).toBeVisible({ timeout: 10000 });
  });

  test('Navigation to Backtesting works', async ({ page }) => {
    await navigateToPage(page, 'Backtesting', 'Backtesting Engine');
    // Use button role to avoid strict mode violation with text
    await expect(page.getByRole('button', { name: '+ New Backtest' })).toBeVisible({ timeout: 15000 });
  });

  test('Navigation to Paper Trading works', async ({ page }) => {
    // Navigate without using navigateToPage helper - Paper Trading may have different loading
    await page.click(`aside >> text=Paper Trading`);
    // Wait for accounts to load (the page fetches accounts on mount via useEffect)
    // Wait for the "New Account" button which appears after accounts fetch
    await expect(page.getByRole('button', { name: '+ New Account' })).toBeVisible({ timeout: 35000 });
    await expect(page.getByRole('button', { name: '+ New Order' })).toBeVisible({ timeout: 35000 });
    // Also verify heading is present
    await expect(page.getByRole('heading', { name: 'Paper Trading' })).toBeVisible({ timeout: 10000 });
  });

  test('Navigation to AI Assistant works', async ({ page }) => {
    await navigateToPage(page, 'AI Assistant', 'AI Research Assistant');
    // Need an asset selected for the analysis button to appear
    // Click the first asset button in the sidebar (BTC is typically first)
    // The asset buttons are inside the aside, use a more specific selector
    await page.waitForSelector('aside button:has-text("BTC")', { timeout: 20000 });
    await page.click('aside button:has-text("BTC")');

    // Wait for the analysis to start - button will show "Analyzing..." then "Refresh Analysis"
    await page.waitForTimeout(10000);

    // The analysis button appears after asset is selected and analysis starts
    await expect(page.locator('button:has-text("Refresh Analysis"), button:has-text("Analyzing")').first()).toBeVisible({ timeout: 25000 });
  });

  test('Navigation to Risk Analysis works', async ({ page }) => {
    await navigateToPage(page, 'Risk Analysis', 'Risk Analysis');
    // Wait for either the stats to load or the "Select an asset" message
    // The message ends with a period - check for exact match or risk metrics stats
    await expect(
      page.locator('text=Select an asset to view its risk metrics.').first()
        .or(page.locator('text=24h Volatility').first())
    ).toBeVisible({ timeout: 20000 });
  });

  test('Navigation to Settings works', async ({ page }) => {
    await navigateToPage(page, 'Settings', 'Settings');
    await expect(page.locator('text=Appearance')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Market Data Source')).toBeVisible({ timeout: 10000 });
  });

  test('Asset selection updates charts', async ({ page }) => {
    // Select ETH from watchlist - click the button containing ETH in the sidebar
    await page.waitForSelector('text=ETH', { timeout: 15000 });
    await page.click('text=ETH');
    await page.waitForTimeout(2000);

    // Chart should update - use first() to avoid strict mode violation
    await expect(page.locator('.tv-lightweight-charts canvas').first()).toBeVisible({ timeout: 20000 });
  });

  test('Timeframe selector works', async ({ page }) => {
    await navigateToPage(page, 'Technical Analysis', 'Technical Analysis');

    // Change timeframe - click the 4h button in the timeframe selector
    // The TimeframeSelector is in the header area, let's locate button with text 4h
    await page.waitForSelector('button:has-text("4h")', { timeout: 20000 });
    const btn4h = page.locator('button:has-text("4h")').first();
    await btn4h.waitFor({ state: 'visible', timeout: 20000 });
    await btn4h.click();

    // Wait for data to reload and chart to render (timeframe change triggers new data fetch)
    // The chart may take a moment to fetch new OHLCV data and re-initialize lightweight-charts
    await page.waitForTimeout(15000);

    // Chart should update - use first() to avoid strict mode violation
    // The canvas may appear inside a container that needs the chart to initialize
    await expect(page.locator('.tv-lightweight-charts canvas').first()).toBeVisible({ timeout: 35000 });
  });
});