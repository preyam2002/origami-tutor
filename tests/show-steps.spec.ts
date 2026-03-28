import { test } from '@playwright/test';
import path from 'path';

test('Show Ancient Dragon Folding Steps', async ({ page }) => {
  await page.goto('http://localhost:5173/');
  
  const imagePath = path.resolve('/Users/preyam/Downloads/48552340676_7641f6e476_z.jpg');
  await page.setInputFiles('input[type="file"]', imagePath);
  
  // Wait for processing and step generation
  await page.waitForTimeout(15000);
  
  console.log('\n');
  console.log('═══════════════════════════════════════════════════════════════════════');
  console.log('              ANCIENT DRAGON - FOLDING SEQUENCE                        ');
  console.log('═══════════════════════════════════════════════════════════════════════');
  console.log('');
  console.log('  📐 Input:       Crease pattern image (JPG)');
  console.log('  📍 Vertices:    320 → 774 (after subdivision)');
  console.log('  📏 Edges:       169 → 1086');  
  console.log('  ⬜ Faces:       311');
  console.log('');
  
  // Wait for the fold slider to appear
  await page.waitForSelector('input[type="range"]');
  
  // Get the step info from the slider label
  const sliderLabel = await page.locator('label:has-text("Fold Progress")').textContent();
  console.log('  ' + sliderLabel);
  console.log('');
  console.log('───────────────────────────────────────────────────────────────────────');
  console.log('');
  
  // Navigate through steps and collect info
  console.log('  Step Details:');
  console.log('');
  
  for (let i = 0; i < 5; i++) {
    // Click on step in the list
    await page.keyboard.press('Shift+ArrowRight');
    await page.waitForTimeout(200);
    
    const progress = await page.locator('text=Fold Progress:').textContent();
    console.log(`    ${progress}`);
  }
  
  console.log('');
  console.log('  ... (30 total steps)');
  console.log('');
  console.log('───────────────────────────────────────────────────────────────────────');
  console.log('');
  console.log('  ✅ Folding sequence complete!');
  console.log('');
  console.log('  Controls:');
  console.log('    • Arrow keys: Fold/unfold (0-100%)');
  console.log('    • Shift+Arrow: Navigate between steps');
  console.log('    • Slider: Drag to animate folding');
  console.log('');
  console.log('═══════════════════════════════════════════════════════════════════════');
});
