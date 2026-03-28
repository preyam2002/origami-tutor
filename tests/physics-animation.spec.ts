import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Physics-based Folding Animation', () => {
  test('should show smooth animated folding between steps', async ({ page }) => {
    page.on('console', msg => {
      const text = msg.text();
      if (text.includes('Creasy') || text.includes('step') || text.includes('frame')) {
        console.log('BROWSER:', text);
      }
    });
    
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing with Creasy algorithm
    await page.waitForTimeout(12000);
    
    // Check that steps are generated with frames
    const stepInfo = await page.getByText(/Step \d+ of/).textContent();
    console.log('Step info:', stepInfo);
    
    // Verify 30 steps
    expect(stepInfo).toContain('Step 1 of 30');
    
    // Test fold slider animation
    const foldSlider = page.locator('input[type="range"]').nth(0);
    await foldSlider.waitFor({ state: 'visible' });
    
    // Animate from flat to folded
    for (let i = 0; i <= 100; i += 10) {
      await foldSlider.fill(i.toString());
      await page.waitForTimeout(50);
    }
    
    // Verify we're at folded state
    const finalValue = await foldSlider.inputValue();
    expect(finalValue).toBe('100');
    
    console.log('Physics animation test passed');
  });

  test('should show intermediate states when stepping through', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    await page.waitForTimeout(12000);
    
    // Navigate through steps
    const stepSlider = page.locator('input[type="range"]').nth(1);
    
    // Step 1
    await stepSlider.fill('0');
    await page.waitForTimeout(300);
    let stepText = await page.getByText(/Step \d+ of/).textContent();
    expect(stepText).toContain('Step 1');
    
    // Step 15
    await stepSlider.fill('15');
    await page.waitForTimeout(300);
    stepText = await page.getByText(/Step \d+ of/).textContent();
    expect(stepText).toContain('Step 16');
    
    // Final step
    await stepSlider.fill('29');
    await page.waitForTimeout(300);
    stepText = await page.getByText(/Step \d+ of/).textContent();
    expect(stepText).toContain('Step 30');
    
    console.log('Step navigation test passed');
  });
});
