import { test } from '@playwright/test';
import path from 'path';

test.describe('Simple Folding', () => {
  test('should compute flat-folded geometry for simple pattern', async ({ page }) => {
    page.on('console', msg => {
      const text = msg.text();
      if (text.includes('Fold data') || text.includes('folded geometry') || text.includes('Error')) {
        console.log('CONSOLE:', text);
      }
    });
    
    await page.goto('http://localhost:5178/');
    
    // Upload simple.fold which should work
    const foldPath = path.resolve('/Users/preyam/repo_temp/origami-tutor/public/examples/simple.fold');
    await page.setInputFiles('input[type="file"]', foldPath);
    
    // Wait for processing
    await page.waitForTimeout(2000);
    
    // Check for 3D indicator
    const has3D = await page.getByText('3D Folding Available').isVisible().catch(() => false);
    console.log('Simple has 3D:', has3D);
  });
});
