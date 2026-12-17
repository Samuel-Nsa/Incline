import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const errors = [];
const consoleMessages = [];
const networkErrors = [];

page.on('console', (msg) => {
  consoleMessages.push(`${msg.type()}: ${msg.text()}`);
});

page.on('pageerror', (error) => {
  errors.push(error.message);
});

page.on('requestfailed', (request) => {
  networkErrors.push(`FAILED: ${request.url()} - ${request.failure()?.errorText}`);
});

page.on('response', (response) => {
  if (response.status() >= 400) {
    consoleMessages.push(`${response.status()}: ${response.url()}`);
  }
});

try {
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle', timeout: 60000 });
  
  await page.waitForTimeout(10000);
  
  // Check for init screen
  const initBtn = await page.waitForSelector('.init-btn', { timeout: 10000 }).catch(() => null);
  if (initBtn) {
    console.log('Found init button - clicking to initialize globe');
    await initBtn.click();
    await page.waitForTimeout(15000);
  }
  
  console.log('\n=== PAGE ERRORS ===');
  console.log(errors.length ? errors.join('\n') : 'None');
  console.log('\n=== CONSOLE MESSAGES ===');
  console.log(consoleMessages.length ? consoleMessages.join('\n') : 'None');
  console.log('\n=== NETWORK ERRORS ===');
  console.log(networkErrors.length ? networkErrors.join('\n') : 'None');
  
  await browser.close();
} catch (e) {
  console.error('Error:', e);
  await browser.close();
}
