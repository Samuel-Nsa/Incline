import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: false });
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

await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 60000 });

await page.waitForTimeout(5000);

// Check for init screen
const initBtn = await page.$('.init-btn');
if (initBtn) {
  console.log('Found init button - clicking to initialize globe');
  await initBtn.click();
  await page.waitForTimeout(5000);
}

// Check for Cesium canvas
const canvas = await page.$('canvas');
if (canvas) {
  console.log('Cesium canvas found');
  const canvasBox = await canvas.boundingBox();
  console.log('Canvas size:', canvasBox);
} else {
  console.log('NO CESIUM CANVAS FOUND');
}

// Check for #cesiumContainer
const container = await page.$('#cesiumContainer');
if (container) {
  console.log('Cesium container found');
  const containerBox = await container.boundingBox();
  console.log('Container size:', containerBox);
} else {
  console.log('NO #cesiumContainer FOUND');
}

console.log('\n=== PAGE ERRORS ===');
console.log(errors.length ? errors.join('\n') : 'None');
console.log('\n=== CONSOLE MESSAGES ===');
console.log(consoleMessages.length ? consoleMessages.join('\n') : 'None');
console.log('\n=== NETWORK ERRORS ===');
console.log(networkErrors.length ? networkErrors.join('\n') : 'None');

await browser.close();
