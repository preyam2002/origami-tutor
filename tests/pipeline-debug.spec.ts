import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Ancient Dragon Full Pipeline', () => {
  test('should build complete 3D model from crease pattern image', async ({ page }) => {
    const logs: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'log') {
        logs.push(msg.text());
      }
    });
    
    await page.goto('http://localhost:5178/');
    
    // Upload Ancient Dragon image
    const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
    await page.setInputFiles('input[type="file"]', imagePath);
    
    // Wait for processing
    await page.waitForTimeout(8000);
    
    console.log('\n=== ANCIENT DRAGON PROCESSING RESULTS ===\n');
    
    // Find relevant logs
    const foldDataLogs = logs.filter(l => l.includes('Fold data:') || l.includes('vertices') || l.includes('edges') || l.includes('faces') || l.includes('subdiv') || l.includes('geometry'));
    
    for (const log of foldDataLogs) {
      console.log(log);
    }
    
    // Check validation info on page
    const hasCreases = await page.getByText(/Creases:/).isVisible();
    const hasVertices = await page.getByText(/Vertices:/).isVisible();
    const hasFaces = await page.getByText(/Faces:/).isVisible();
    const has3D = await page.getByText('3D Folding Available').isVisible();
    
    console.log('\n=== PAGE DISPLAY ===');
    console.log('Creases detected:', hasCreases);
    console.log('Vertices shown:', hasVertices);
    console.log('Faces shown:', hasFaces);
    console.log('3D Folding Available:', has3D);
    
    // Get actual counts from the page
    if (hasVertices) {
      const vertexText = await page.getByText(/Vertices:/).textContent();
      console.log('Vertex count:', vertexText);
    }
    if (hasFaces) {
      const faceText = await page.getByText(/Faces:/).textContent();
      console.log('Face count:', faceText);
    }
    
    expect(has3D).toBeTruthy();
  });
});
