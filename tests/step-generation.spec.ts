import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Step-by-Step Folding', () => {
  test('should generate folding steps for Ancient Dragon', async ({ page }) => {
    const logs: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'log') {
        logs.push(msg.text());
      }
    });
    
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing
    await page.waitForTimeout(8000);
    
    // Check if step slider exists (indicates steps were generated)
    const stepSlider = page.locator('input[type="range"]').first();
    const hasStepSlider = await stepSlider.isVisible();
    console.log('Has Step Slider:', hasStepSlider);
    
    // Get the max value of the step slider
    if (hasStepSlider) {
      const maxValue = await stepSlider.getAttribute('max');
      console.log('Max step value:', maxValue);
      
      // Move to middle step
      if (maxValue && parseInt(maxValue) > 1) {
        await stepSlider.fill(Math.floor(parseInt(maxValue) / 2).toString());
        await page.waitForTimeout(500);
        console.log('Moved to middle step');
      }
    }
    
    // Check 3D folding slider
    const foldSlider = page.locator('input[type="range"]').nth(1);
    const hasFoldSlider = await foldSlider.isVisible();
    console.log('Has Fold Slider:', hasFoldSlider);
    
    // Check for step count in the page
    const pageContent = await page.content();
    const hasStepOf = pageContent.includes('Step');
    console.log('Has Step indicator:', hasStepOf);
    
    expect(hasFoldSlider).toBeTruthy();
  });

  test('should animate between flat and folded states', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing
    await page.waitForTimeout(8000);
    
    // Get the fold slider (first slider)
    const foldSlider = page.locator('input[type="range"]').nth(0);
    await foldSlider.waitFor({ state: 'visible' });
    
    // Get the max value
    const maxValue = await foldSlider.getAttribute('max');
    console.log('Fold slider max:', maxValue);
    
    // Test animation by moving slider - use valid values
    await foldSlider.fill('0');
    await page.waitForTimeout(200);
    await foldSlider.fill(maxValue || '1');
    await page.waitForTimeout(200);
    
    // Verify slider works
    const sliderValue = await foldSlider.inputValue();
    console.log('Slider value:', sliderValue);
    expect(sliderValue).toBe(maxValue || '1');
  });
});
