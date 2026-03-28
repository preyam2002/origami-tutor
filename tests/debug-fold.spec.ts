import { test } from '@playwright/test';
import path from 'path';

test.describe('Flat-folded Geometry Debug', () => {
  test('should compute flat-folded geometry from image', async ({ page }) => {
    page.on('console', msg => console.log('CONSOLE:', msg.text()));
    
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing
    await page.waitForTimeout(5000);
    
    // Check for 3D indicator
    const has3D = await page.getByText('3D Folding Available').isVisible().catch(() => false);
    console.log('Has 3D:', has3D);
  });
});
