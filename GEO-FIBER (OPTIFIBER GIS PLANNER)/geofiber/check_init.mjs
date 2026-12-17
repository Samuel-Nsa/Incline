import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const errors = [];
const consoleMessages = [];

page.on('console', (msg) => {
  consoleMessages.push(`${msg.type()}: ${msg.text()}`);
});

page.on('pageerror', (error) => {
  errors.push(error.message);
});

try {
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);
  
  // Check for init screen
  const initScreen = await page.$('.init-screen');
  const initBtn = await page.$('.init-btn');
  const viewport = await page.$('.viewport');
  const cesiumContainer = await page.$('#cesiumContainer');
  const canvas = await page.$('canvas');
  
  console.log('Init screen visible:', !!initScreen);
  console.log('Init button visible:', !!initBtn);
  console.log('Viewport element:', !!viewport);
  console.log('Cesium container:', !!cesiumContainer);
  console.log('Canvas element:', !!canvas);
  
  if (initBtn) {
    console.log('\nClicking init button...');
    await initBtn.click();
    await page.waitForTimeout(8000);
    
    const canvasAfter = await page.$('canvas');
    const cesiumContainerAfter = await page.$('#cesiumContainer');
    console.log('Canvas after click:', !!canvasAfter);
    console.log('Cesium container after click:', !!cesiumContainerAfter);
    
    if (canvasAfter) {
      const box = await canvasAfter.boundingBox();
      console.log('Canvas size:', box);
    }
  }
  
  console.log('\n=== PAGE ERRORS ===');
  console.log(errors.length ? errors.join('\n') : 'None');
  console.log('\n=== CONSOLE MESSAGES ===');
  console.log(consoleMessages.length ? consoleMessages.join('\n') : 'None');
  
  await browser.close();
} catch (e) {
  console.error('Error:', e);
  await browser.close();
}
