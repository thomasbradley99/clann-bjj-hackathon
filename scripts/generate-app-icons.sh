#!/bin/bash
# Generate app icons for iOS and Android from base icon
# Requires ImageMagick: brew install imagemagick

set -e

BASE_ICON="public/jujisu-icon.png"
RESOURCES_DIR="resources"

echo "🎨 Generating mobile app icons and splash screens..."

# Create resources directory
mkdir -p "$RESOURCES_DIR"

# Check if ImageMagick is installed
if ! command -v magick &> /dev/null; then
    echo "❌ ImageMagick not found. Please install it:"
    echo "   macOS: brew install imagemagick"
    echo "   Linux: apt-get install imagemagick"
    exit 1
fi

# iOS App Icon - 1024x1024 (App Store)
echo "📱 Creating iOS App Icon (1024x1024)..."
magick "$BASE_ICON" -resize 1024x1024 "$RESOURCES_DIR/icon.png"

# Android Adaptive Icon - 432x432 (foreground + background)
echo "🤖 Creating Android Adaptive Icons..."
magick "$BASE_ICON" -resize 432x432 "$RESOURCES_DIR/icon-foreground.png"
magick -size 432x432 xc:"#000000" "$RESOURCES_DIR/icon-background.png"

# iOS Splash Screen - 2732x2732 (iPad Pro 12.9")
echo "💦 Creating iOS Splash Screen..."
magick -size 2732x2732 xc:"#000000" \
  \( "$BASE_ICON" -resize 800x800 \) \
  -gravity center -composite \
  "$RESOURCES_DIR/splash.png"

# Android Splash Screen - 2732x2732
echo "💦 Creating Android Splash Screen..."
magick -size 2732x2732 xc:"#000000" \
  \( "$BASE_ICON" -resize 800x800 \) \
  -gravity center -composite \
  "$RESOURCES_DIR/splash-dark.png"

echo "✅ Mobile app icons generated successfully!"
echo "   Location: $RESOURCES_DIR/"
echo ""
echo "📦 Files created:"
echo "   - icon.png (iOS App Store icon)"
echo "   - icon-foreground.png (Android adaptive icon)"
echo "   - icon-background.png (Android adaptive background)"
echo "   - splash.png (iOS splash screen)"
echo "   - splash-dark.png (Android splash screen)"
echo ""
echo "Next steps:"
echo "   1. Run: npm run cap:add:ios"
echo "   2. Run: npm run cap:add:android"
echo "   3. Run: npx cap sync"


