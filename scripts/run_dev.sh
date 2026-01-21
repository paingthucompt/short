#!/bin/sh
# PaingThu Links - Development Server Script
# Runs both frontend and backend in development mode

set -e

echo "=========================================="
echo "  PaingThu Links - Development Server"
echo "=========================================="
echo ""

# Check if PostgreSQL is running
echo "→ Checking PostgreSQL..."
if command -v pg_isready >/dev/null 2>&1; then
    if pg_isready -q; then
        echo "✓ PostgreSQL is running"
    else
        echo "⚠️  PostgreSQL doesn't seem to be running"
        echo "   Start it with: docker-compose up -d postgres"
    fi
fi

# Start backend in background
echo ""
echo "→ Starting backend..."
cd backend
npm run dev &
BACKEND_PID=$!
cd ..

# Wait for backend to start
sleep 3

# Start frontend
echo ""
echo "→ Starting frontend..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "=========================================="
echo "  Development servers starting..."
echo "=========================================="
echo ""
echo "Frontend: http://localhost:5173"
echo "Backend:  http://localhost:4000"
echo "API Docs: http://localhost:4000/health"
echo ""
echo "Press Ctrl+C to stop both servers"
echo ""

# Handle shutdown
cleanup() {
    echo ""
    echo "Stopping servers..."
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    exit 0
}

trap cleanup INT TERM

# Wait for either process
wait
