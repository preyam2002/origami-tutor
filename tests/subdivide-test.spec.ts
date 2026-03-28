import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Flat-folded Geometry V2', () => {
  test('should compute flat-folded geometry with subdivision', async ({ page }) => {
    page.on('console', msg => {
      const text = msg.text();
      if (text.includes('Subdividing') || text.includes('Before') || text.includes('After') || text.includes('Computing') || text.includes('Error') || text.includes('failed')) {
        console.log('CONSOLE:', text);
      }
    });
    
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing
    await page.waitForTimeout(6000);
    
    // Check for 3D indicator
    const has3D = await page.getByText('3D Folding Available').isVisible().catch(() => false);
    console.log('Has 3D:', has3D);
    
    expect(has3D).toBeTruthy();
  });
});
