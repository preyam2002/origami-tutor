import { test, expect } from '@playwright/test';

test.describe('Origami Tutor E2E', () => {
  test('should load the main page', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Check header
    await expect(page.getByRole('heading', { name: 'Origami Tutor' })).toBeVisible();
    
    // Check panels exist
    await expect(page.getByRole('heading', { name: 'Upload Crease Pattern' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '3D View' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Folding Instructions' })).toBeVisible();
  });

  test('should load example pattern and show steps', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // Click on an example
    await page.getByRole('button', { name: 'Simple Square' }).click();
    
    // Wait for file to load
    await page.waitForTimeout(1000);
    
    // Check that validation info shows (use more specific selector)
    await expect(page.getByText('Creases:')).toBeVisible();
  });

  test('should show upload placeholder when no file', async ({ page }) => {
    await page.goto('http://localhost:5178/');
    
    // 3D view should show placeholder
    await expect(page.getByText('Upload a crease pattern to view')).toBeVisible();
  });
});
