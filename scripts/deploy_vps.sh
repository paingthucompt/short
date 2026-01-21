#!/bin/sh
# PaingThu Links - VPS Deployment Script
# Deploys the full stack with Docker Compose

set -e

echo "=========================================="
echo "  PaingThu Links - VPS Deployment"
echo "=========================================="
echo ""

# Check for Docker
if ! command -v docker >/dev/null 2>&1; then
    echo "✗ Error: Docker not found. Please install Docker."
    exit 1
fi

# Determine docker compose command
if docker compose version >/dev/null 2>&1; then
    COMPOSE_CMD="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
    COMPOSE_CMD="docker-compose"
else
    echo "✗ Error: Docker Compose not found."
    exit 1
fi

echo "✓ Docker found"
echo "✓ Using: $COMPOSE_CMD"

# Check for .env file
if [ ! -f .env ]; then
    echo ""
    echo "⚠️  .env file not found"
    echo "   Creating from .env.example..."
    cp .env.example .env
    echo ""
    echo "✗ IMPORTANT: Edit .env with your production values!"
    echo "   Required: JWT_SECRET, IP_HASH_SALT, POSTGRES_PASSWORD"
    echo "   Then run this script again."
    exit 1
fi

# Validate required env vars
echo ""
echo "→ Validating environment..."

. ./.env

if [ -z "$JWT_SECRET" ] || [ "$JWT_SECRET" = "your-super-secret-jwt-key-generate-with-openssl-rand-base64-64" ]; then
    echo "✗ Error: JWT_SECRET not set or using default value"
    echo "   Generate with: openssl rand -base64 64"
    exit 1
fi

if [ -z "$IP_HASH_SALT" ] || [ "$IP_HASH_SALT" = "your-random-salt-for-ip-hashing" ]; then
    echo "✗ Error: IP_HASH_SALT not set or using default value"
    echo "   Generate with: openssl rand -base64 32"
    exit 1
fi

echo "✓ Environment validated"

# Stop existing containers
echo ""
echo "→ Stopping existing containers..."
$COMPOSE_CMD down --remove-orphans 2>/dev/null || true

# Build and start
echo ""
echo "→ Building and starting containers..."
$COMPOSE_CMD up -d --build

# Wait for services
echo ""
echo "→ Waiting for services to start..."
sleep 10

# Run database migrations
echo ""
echo "→ Running database migrations..."
$COMPOSE_CMD exec -T backend node dist/db/migrate.js || {
    echo "⚠️  Migration may have already run or failed. Check logs."
}

# Seed admin if needed
echo ""
echo "→ Checking for admin user..."
$COMPOSE_CMD exec -T backend node dist/db/seed.js 2>/dev/null || true

# Health check
echo ""
echo "→ Checking health..."

check_health() {
    curl -sf http://localhost:$1/health >/dev/null 2>&1
}

if check_health 4000; then
    echo "✓ Backend is healthy"
else
    echo "⚠️  Backend health check failed"
fi

if check_health 3000; then
    echo "✓ Frontend is healthy"
else
    echo "⚠️  Frontend health check failed"
fi

if check_health 80; then
    echo "✓ Nginx is healthy"
else
    echo "⚠️  Nginx health check failed (may need to configure)"
fi

echo ""
echo "=========================================="
echo "  Deployment Complete!"
echo "=========================================="
echo ""
echo "Services:"
echo "  Frontend:  http://localhost:3000"
echo "  Backend:   http://localhost:4000"
echo "  Nginx:     http://localhost:80"
echo ""
echo "Next Steps for SSL:"
echo "  1. Point your domain DNS to this server's IP"
echo "  2. Run: sudo ./scripts/setup_ssl.sh yourdomain.com"
echo "  3. Your site will be available at https://yourdomain.com"
echo ""
echo "Useful commands:"
echo "  View logs:     $COMPOSE_CMD logs -f"
echo "  Stop:          $COMPOSE_CMD down"
echo "  Restart:       $COMPOSE_CMD restart"
echo "  Backend logs:  $COMPOSE_CMD logs -f backend"
echo "  Setup SSL:     sudo ./scripts/setup_ssl.sh yourdomain.com email@example.com"
echo ""
