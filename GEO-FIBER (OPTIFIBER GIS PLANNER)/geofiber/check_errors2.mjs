import { chromium } from 'playwright';

const browser = await chromium.launch();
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
  if (response.status() === 404) {
    consoleMessages.push(`404: ${response.url()}`);
  }
});

await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 60000 });

await page.waitForTimeout(10000);

console.log('=== PAGE ERRORS ===');
console.log(errors.length ? errors.join('\n') : 'None');
console.log('\n=== CONSOLE MESSAGES ===');
console.log(consoleMessages.length ? consoleMessages.join('\n') : 'None');
console.log('\n=== NETWORK ERRORS ===');
console.log(networkErrors.length ? networkErrors.join('\n') : 'None');

await browser.close();
