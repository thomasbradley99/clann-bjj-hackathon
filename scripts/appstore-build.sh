#!/bin/bash
# Simple App Store Build Script
# Automates everything we can

set -e  # Exit on error

echo "======================================"
echo "📱 APP STORE BUILD - AUTOMATED"
echo "======================================"
echo ""

# Get the directory of this script
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
FRONTEND_DIR="$( cd "$SCRIPT_DIR/.." && pwd )"

cd "$FRONTEND_DIR"

echo "📍 Working directory: $FRONTEND_DIR"
echo ""

# Step 1: Check prerequisites
echo "🔍 Checking prerequisites..."
echo ""

# Check if Xcode is installed
if ! command -v xcodebuild &> /dev/null; then
    echo "❌ Xcode not found!"
    echo "   Please install Xcode from the Mac App Store first."
    echo "   Then run this script again."
    exit 1
fi
echo "✅ Xcode found"

# Check if CocoaPods is installed
if ! command -v pod &> /dev/null; then
    echo "⚠️  CocoaPods not found. Installing..."
    sudo gem install cocoapods
fi
echo "✅ CocoaPods found"

# Check if iOS platform exists
if [ ! -d "ios" ]; then
    echo "⚠️  iOS platform not found. Adding..."
    npx cap add ios
fi
echo "✅ iOS platform found"

echo ""
echo "======================================"
echo "🔨 BUILDING APP..."
echo "======================================"
echo ""

# Step 2: Install dependencies
echo "📦 Installing npm dependencies..."
npm install --silent
echo "✅ Dependencies installed"
echo ""

# Step 3: Build for mobile
echo "🏗️  Building Next.js app for mobile..."
npm run build:mobile
echo "✅ Build complete"
echo ""

# Step 4: Sync with Capacitor
echo "🔄 Syncing with Capacitor..."
npx cap sync ios
echo "✅ Sync complete"
echo ""

# Step 5: Install iOS dependencies
echo "📱 Installing iOS dependencies (CocoaPods)..."
cd ios/App
pod install --silent
cd ../..
echo "✅ iOS dependencies installed"
echo ""

# Step 6: Open Xcode
echo "======================================"
echo "✅ BUILD COMPLETE!"
echo "======================================"
echo ""
echo "🚀 Opening Xcode..."
echo ""
echo "📋 NEXT STEPS IN XCODE:"
echo "   1. Wait for Xcode to open"
echo "   2. Click 'App' in left sidebar"
echo "   3. Click 'Signing & Capabilities' tab"
echo "   4. Select your Apple Developer Team"
echo "   5. Product → Archive"
echo "   6. Distribute App → App Store Connect"
echo ""
echo "💡 TIP: Make sure 'Any iOS Device' is selected (not simulator)"
echo ""

# Open Xcode
npx cap open ios

echo ""
echo "✨ All done! Xcode should be opening now."
echo ""

