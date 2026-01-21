#!/bin/sh
# PaingThu Links - Setup Script
# POSIX-compliant setup for local development

set -e

echo "=========================================="
echo "  PaingThu Links - Setup Script"
echo "=========================================="
echo ""

# Check for Node.js or Bun
if command -v bun >/dev/null 2>&1; then
    PKG_MANAGER="bun"
    echo "✓ Found Bun"
elif command -v npm >/dev/null 2>&1; then
    PKG_MANAGER="npm"
    echo "✓ Found npm"
else
    echo "✗ Error: Neither Bun nor npm found. Please install Node.js or Bun."
    exit 1
fi

# Install dependencies
echo ""
echo "→ Installing dependencies..."
if [ "$PKG_MANAGER" = "bun" ]; then
    bun install
else
    npm install
fi
echo "✓ Dependencies installed"

# Copy environment file if not exists
echo ""
echo "→ Setting up environment..."
if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "✓ Created .env from .env.example"
        echo ""
        echo "⚠️  IMPORTANT: Edit .env with your Supabase credentials"
        echo "   Open .env and fill in:"
        echo "   - VITE_SUPABASE_URL"
        echo "   - VITE_SUPABASE_PUBLISHABLE_KEY"
        echo "   - VITE_SUPABASE_PROJECT_ID"
    else
        echo "✗ Warning: .env.example not found"
    fi
else
    echo "✓ .env already exists"
fi

# Build check
echo ""
echo "→ Checking build..."
if [ "$PKG_MANAGER" = "bun" ]; then
    bun run build
else
    npm run build
fi
echo "✓ Build successful"

echo ""
echo "=========================================="
echo "  Setup Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "  1. Edit .env with your Supabase credentials"
echo "  2. Run: ./scripts/dev.sh"
echo ""
