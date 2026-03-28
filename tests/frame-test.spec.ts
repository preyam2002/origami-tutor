import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('3D Folding with Frames', () => {
  test('should load crane.fold with frames and show 3D indicator', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Upload crane.fold which has pre-computed frames
    const foldPath = path.resolve('/Users/preyam/repo_temp/origami-tutor/public/examples/crane.fold');
    await page.setInputFiles('input[type="file"]', foldPath);
    
    // Wait for processing
    await page.waitForTimeout(2000);
    
    // Check for 3D indicator
    const has3D = await page.getByText('3D Folding Available').isVisible();
    console.log('Has 3D frames:', has3D);
    
    // Check fold animation slider exists
    const slider = page.locator('input[type="range"]').nth(1);
    const hasSlider = await slider.isVisible();
    console.log('Has fold slider:', hasSlider);
    
    // Try moving the slider
    if (hasSlider) {
      await slider.fill('1');
      await page.waitForTimeout(500);
      console.log('Moved to frame 2');
    }
    
    expect(has3D).toBeTruthy();
  });

  test('should load Ancient Dragon image and show step highlighting', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing
    await page.waitForTimeout(3000);
    
    // Should show creases
    const pageContent = await page.content();
    const hasCreases = pageContent.includes('Creases:');
    console.log('Has creases:', hasCreases);
    
    // Check validation stats
    const validationPanel = page.locator('.text-xs').filter({ hasText: 'Creases:' });
    const validationText = await validationPanel.textContent().catch(() => 'Not found');
    console.log('Validation:', validationText);
    
    expect(hasCreases).toBeTruthy();
  });
});
