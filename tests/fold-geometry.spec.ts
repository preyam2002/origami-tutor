import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Flat-folded Geometry', () => {
  test('should compute flat-folded geometry from image', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing
    await page.waitForTimeout(4000);
    
    // Check for folded geometry indicator
    const has3D = await page.getByText('3D Folding Available').isVisible().catch(() => false);
    console.log('Has 3D geometry:', has3D);
    
    // Get validation panel content
    const validationPanel = page.locator('.text-xs').filter({ hasText: 'Creases:' });
    const validationText = await validationPanel.textContent().catch(() => 'Not found');
    console.log('Validation:', validationText);
    
    // Should have processed the image
    const pageContent = await page.content();
    expect(pageContent.includes('Creases:')).toBeTruthy();
  });

  test('should compute flat-folded geometry from fold file', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Upload crane.fold
    const foldPath = path.resolve('/Users/preyam/repo_temp/origami-tutor/public/examples/crane.fold');
    await page.setInputFiles('input[type="file"]', foldPath);
    
    // Wait for processing
    await page.waitForTimeout(2000);
    
    // Should show 3D folding indicator (crane has pre-computed frames)
    const has3D = await page.getByText('3D Folding Available').isVisible().catch(() => false);
    console.log('Crane has 3D:', has3D);
    
    expect(has3D).toBeTruthy();
  });
});
