import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();

const errors = [];
const consoleMessages = [];

page.on('console', (msg) => {
  consoleMessages.push(`${msg.type()}: ${msg.text()}`);
});

page.on('pageerror', (error) => {
  errors.push(error.message);
});

await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 60000 });

await page.waitForTimeout(5000);

console.log('=== PAGE ERRORS ===');
console.log(errors.length ? errors.join('\n') : 'None');
console.log('\n=== CONSOLE MESSAGES ===');
console.log(consoleMessages.length ? consoleMessages.join('\n') : 'None');

const rootDiv = await page.$('#root');
const rootHTML = await rootDiv?.innerHTML();
console.log('\n=== ROOT CONTENT (first 500 chars) ===');
console.log(rootHTML ? rootHTML.substring(0, 500) : 'No content in #root');

await browser.close();
