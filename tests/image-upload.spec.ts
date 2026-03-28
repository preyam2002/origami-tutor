import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Image Upload E2E', () => {
  test('should detect creases from Ancient Dragon image', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon pattern image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing
    await page.waitForTimeout(3000);
    
    // Check if validation info appears - should show crease count
    const pageContent = await page.content();
    const hasCreases = pageContent.includes('Creases:');
    const hasVertices = pageContent.includes('Vertices:');
    
    console.log('Has Creases:', hasCreases);
    console.log('Has Vertices:', hasVertices);
    
    // Get validation panel content
    const validationPanel = page.locator('.text-xs').filter({ hasText: 'Creases:' });
    const validationText = await validationPanel.textContent().catch(() => 'Not found');
    console.log('Validation text:', validationText);
    
    // Should have processed the image successfully
    expect(hasCreases).toBeTruthy();
  });
});
