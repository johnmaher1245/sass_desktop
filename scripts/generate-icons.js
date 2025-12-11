const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

// Intuidesk brand colors from logo
const TEAL = '#4ABFBF';
const DARK_BLUE = '#2D4A5E';

// Ensure directories exist
const resourcesDir = path.join(__dirname, '../resources');
const trayDir = path.join(resourcesDir, 'tray');

if (!fs.existsSync(trayDir)) {
  fs.mkdirSync(trayDir, { recursive: true });
}

// Draw power button icon (matching your logo)
function drawPowerIcon(ctx, size, color, bgColor = null) {
  const centerX = size / 2;
  const centerY = size / 2;
  const radius = size * 0.35;
  const lineWidth = size * 0.12;

  // Background (optional)
  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, size, size);
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';

  // Draw the circle arc (power button ring)
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0.3 * Math.PI, 0.7 * Math.PI, true);
  ctx.stroke();

  // Draw the vertical line (power button stem)
  const stemLength = radius * 0.9;
  ctx.beginPath();
  ctx.moveTo(centerX, centerY - radius * 0.1);
  ctx.lineTo(centerX, centerY - stemLength);
  ctx.stroke();
}

// Generate tray icons (16x16 for macOS menu bar)
function generateTrayIcon(filename, iconColor, size = 16) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Transparent background
  ctx.clearRect(0, 0, size, size);

  // Draw power icon
  drawPowerIcon(ctx, size, iconColor);

  // Save as PNG
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(path.join(trayDir, filename), buffer);
  console.log(`Created: ${filename} (${size}x${size})`);
}

// Generate app icon (512x512)
function generateAppIcon() {
  const size = 512;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Rounded rectangle background
  const cornerRadius = size * 0.18;
  ctx.fillStyle = DARK_BLUE;
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, cornerRadius);
  ctx.fill();

  // Draw power icon
  drawPowerIcon(ctx, size, TEAL);

  // Save as PNG
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(path.join(resourcesDir, 'icon.png'), buffer);
  console.log('Created: icon.png (512x512)');
}

// Generate 1024x1024 icon for macOS icns
function generateLargeAppIcon() {
  const size = 1024;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  const cornerRadius = size * 0.18;
  ctx.fillStyle = DARK_BLUE;
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, cornerRadius);
  ctx.fill();

  drawPowerIcon(ctx, size, TEAL);

  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(path.join(resourcesDir, 'icon-1024.png'), buffer);
  console.log('Created: icon-1024.png (1024x1024)');
}

// Generate all icons
console.log('Generating Intuidesk icons...\n');

// Tray icons - 16x16 for standard displays
// Using distinct colors for each state
generateTrayIcon('available.png', '#22C55E', 16);      // Green - ready
generateTrayIcon('on-call.png', '#EF4444', 16);        // Red - on call
generateTrayIcon('ringing.png', '#F59E0B', 16);        // Orange - incoming
generateTrayIcon('offline.png', '#6B7280', 16);        // Gray - offline

// @2x versions for retina displays (32x32)
generateTrayIcon('available@2x.png', '#22C55E', 32);
generateTrayIcon('on-call@2x.png', '#EF4444', 32);
generateTrayIcon('ringing@2x.png', '#F59E0B', 32);
generateTrayIcon('offline@2x.png', '#6B7280', 32);

// Template versions for macOS dark mode support
generateTrayIcon('availableTemplate.png', '#000000', 16);
generateTrayIcon('availableTemplate@2x.png', '#000000', 32);

// App icons
generateAppIcon();
generateLargeAppIcon();

console.log('\nAll icons generated!');
console.log('\nNote: For production, convert icon-1024.png to:');
console.log('  - icon.icns (macOS) using: iconutil or online converter');
console.log('  - icon.ico (Windows) using: online converter');
