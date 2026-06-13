#!/usr/bin/env node
/**
 * Generate PWA icons from the base icon
 * Run: node scripts/generate-pwa-icons.js
 * 
 * Note: This uses ImageMagick for resizing. Install with:
 * macOS: brew install imagemagick
 * Linux: apt-get install imagemagick
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const baseIcon = path.join(__dirname, '../public/jujisu-icon.png');
const iconsDir = path.join(__dirname, '../public/icons');

// PWA icon sizes
const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

console.log('🎨 Generating PWA icons...');

// Check if ImageMagick is installed
try {
  execSync('convert -version', { stdio: 'ignore' });
} catch (error) {
  console.error('❌ ImageMagick not found. Please install it:');
  console.error('   macOS: brew install imagemagick');
  console.error('   Linux: apt-get install imagemagick');
  process.exit(1);
}

// Ensure icons directory exists
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Generate each icon size
sizes.forEach(size => {
  const outputPath = path.join(iconsDir, `icon-${size}x${size}.png`);
  console.log(`  Creating ${size}x${size}...`);
  
  try {
    execSync(
      `convert "${baseIcon}" -resize ${size}x${size} "${outputPath}"`,
      { stdio: 'inherit' }
    );
  } catch (error) {
    console.error(`  ❌ Failed to create ${size}x${size}`);
  }
});

console.log('✅ PWA icons generated successfully!');
console.log(`   Location: ${iconsDir}`);


