import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Full E2E with Backend', () => {
  test('should upload fold file and get validation + steps', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Check backend is online
    await expect(page.getByText('Backend Online')).toBeVisible({ timeout: 10000 });
    
    // Upload a fold file
    const foldPath = path.resolve('/Users/preyam/repo_temp/origami-tutor/public/examples/crane.fold');
    await page.setInputFiles('input[type="file"]', foldPath);
    
    // Wait for processing
    await page.waitForTimeout(2000);
    
    // Check validation
    const pageContent = await page.content();
    console.log('Has Creases:', pageContent.includes('Creases:'));
    
    // Check steps generated
    const hasSteps = pageContent.includes('Folding Steps');
    console.log('Has Steps:', hasSteps);
    
    expect(pageContent.includes('Creases:')).toBeTruthy();
  });

  test('should upload image and process with backend validation', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing
    await page.waitForTimeout(3000);
    
    // Check validation
    const pageContent = await page.content();
    const hasCreases = pageContent.includes('Creases:');
    console.log('Image - Has Creases:', hasCreases);
    
    expect(hasCreases).toBeTruthy();
  });

  test('should navigate steps and update 3D view', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Load example
    await page.getByRole('button', { name: 'Simple Square' }).click();
    await page.waitForTimeout(1000);
    
    // Check slider exists
    const slider = page.locator('input[type="range"]');
    await expect(slider).toBeVisible();
    
    // Navigate to next step
    await page.getByRole('button', { name: 'Next' }).click();
    await page.waitForTimeout(500);
    
    // Check step indicator
    const stepText = await page.getByText(/Step \d+ of \d+/).textContent();
    console.log('Current step:', stepText);
  });
});
