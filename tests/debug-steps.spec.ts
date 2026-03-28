import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Full Creasy Algorithm', () => {
  test('should generate 30 folding steps for Ancient Dragon', async ({ page }) => {
    page.on('console', msg => {
      const text = msg.text();
      if (text.includes('step') || text.includes('Step') || text.includes('SLIDER') || text.includes('Local step')) {
        console.log('BROWSER:', text);
      }
    });
    
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing
    await page.waitForTimeout(10000);
    
    // Check the step indicator text
    const stepInfo = await page.getByText(/Step \d+ of/).textContent();
    console.log('STEP INFO:', stepInfo);
    
    // Verify we have 30 steps (Full Creasy algorithm)
    expect(stepInfo).toContain('Step 1 of 30');
    
    // There are 2 sliders: fold slider (first) and step slider (second)
    const sliders = page.locator('input[type="range"]');
    const foldSlider = sliders.nth(0);
    const stepSlider = sliders.nth(1);
    
    const foldMaxValue = await foldSlider.getAttribute('max');
    const stepMaxValue = await stepSlider.getAttribute('max');
    
    console.log('FOLD SLIDER MAX:', foldMaxValue);
    console.log('STEP SLIDER MAX:', stepMaxValue);
    
    // Fold slider should have max=100 for smooth interpolation
    expect(parseInt(foldMaxValue || '0')).toBe(100);
    // Step slider should have max=29 (0-29 = 30 steps)
    expect(parseInt(stepMaxValue || '0')).toBe(29);
    
    // Test stepping through steps
    await stepSlider.fill('6');
    await page.waitForTimeout(200);
    const stepMid = await page.getByText(/Step \d+ of/).textContent();
    console.log('At step:', stepMid);
    expect(stepMid).toContain('Step 7 of 30');
    
    // Move back to first step
    await stepSlider.fill('0');
    await page.waitForTimeout(200);
    const stepFirst = await page.getByText(/Step \d+ of/).textContent();
    expect(stepFirst).toContain('Step 1 of 30');
  });
});
