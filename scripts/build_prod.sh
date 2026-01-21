#!/bin/sh
# PaingThu Links - Production Build Script
# Builds both frontend and backend for production

set -e

echo "=========================================="
echo "  PaingThu Links - Production Build"
echo "=========================================="
echo ""

# Build backend
echo "→ Building backend..."
cd backend
npm ci
npm run build
echo "✓ Backend built successfully"
cd ..

# Build frontend
echo ""
echo "→ Building frontend..."
npm ci
npm run build
echo "✓ Frontend built successfully"

echo ""
echo "=========================================="
echo "  Production Build Complete!"
echo "=========================================="
echo ""
echo "Output directories:"
echo "  Backend:  ./backend/dist"
echo "  Frontend: ./dist"
echo ""
