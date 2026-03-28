import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Ancient Dragon Full E2E', () => {
  test('should upload Ancient Dragon image and see 3D folding', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing (edge detection + subdivision + folding)
    await page.waitForTimeout(6000);
    
    // Check validation shows creases
    const pageContent = await page.content();
    console.log('Has Creases:', pageContent.includes('Creases:'));
    console.log('Has Vertices:', pageContent.includes('Vertices:'));
    
    // Check 3D folding indicator is visible
    const has3D = await page.getByText('3D Folding Available').isVisible();
    console.log('Has 3D Folding:', has3D);
    
    // Check fold animation slider exists
    const foldSlider = page.locator('input[type="range"]').nth(1);
    const hasSlider = await foldSlider.isVisible();
    console.log('Has Fold Slider:', hasSlider);
    
    // Move slider to see folded state
    if (hasSlider) {
      await foldSlider.fill('1');
      await page.waitForTimeout(500);
      console.log('Moved to folded state');
    }
    
    // Verify all indicators
    expect(has3D).toBeTruthy();
    expect(hasSlider).toBeTruthy();
  });
});
