#!/bin/sh
# PaingThu Links - Local Setup Script
# POSIX-compliant setup for local development

set -e

echo "=========================================="
echo "  PaingThu Links - Local Setup"
echo "=========================================="
echo ""

# Check for required tools
check_command() {
    if ! command -v $1 >/dev/null 2>&1; then
        echo "✗ Error: $1 is required but not installed."
        exit 1
    fi
    echo "✓ Found $1"
}

check_command "node"
check_command "npm"

# Setup root .env
echo ""
echo "→ Setting up environment files..."

if [ ! -f .env ]; then
    cp .env.example .env
    echo "✓ Created .env from .env.example"
else
    echo "✓ .env already exists"
fi

# Setup backend
echo ""
echo "→ Setting up backend..."
cd backend

if [ ! -f .env ]; then
    cp .env.example .env
    echo "✓ Created backend/.env"
fi

npm install
echo "✓ Backend dependencies installed"

cd ..

# Setup frontend
echo ""
echo "→ Setting up frontend..."

if [ ! -f frontend/.env ]; then
    if [ -f frontend/.env.example ]; then
        cp frontend/.env.example frontend/.env
        echo "✓ Created frontend/.env"
    fi
fi

npm install
echo "✓ Frontend dependencies installed"

echo ""
echo "=========================================="
echo "  Setup Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "  1. Start PostgreSQL (local or Docker)"
echo "  2. Edit .env files with your database credentials"
echo "  3. Run: cd backend && npm run db:migrate"
echo "  4. Run: cd backend && npm run db:seed"
echo "  5. Run: ./scripts/run_dev.sh"
echo ""
