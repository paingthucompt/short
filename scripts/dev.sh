#!/bin/sh
# PaingThu Links - Development Server Script
# POSIX-compliant development startup

set -e

echo "=========================================="
echo "  PaingThu Links - Development Server"
echo "=========================================="
echo ""

# Check for package manager
if command -v bun >/dev/null 2>&1; then
    PKG_MANAGER="bun"
elif command -v npm >/dev/null 2>&1; then
    PKG_MANAGER="npm"
else
    echo "✗ Error: Neither Bun nor npm found."
    exit 1
fi

# Check for .env file
if [ ! -f .env ]; then
    echo "⚠️  Warning: .env file not found"
    echo "   Run ./scripts/setup.sh first"
    echo ""
fi

# Check for node_modules
if [ ! -d node_modules ]; then
    echo "→ Installing dependencies..."
    if [ "$PKG_MANAGER" = "bun" ]; then
        bun install
    else
        npm install
    fi
fi

# Start development server
echo "→ Starting development server..."
echo ""

if [ "$PKG_MANAGER" = "bun" ]; then
    bun run dev
else
    npm run dev
fi
