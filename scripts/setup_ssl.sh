#!/bin/bash
# PaingThu Links - SSL Setup Script
# Sets up Let's Encrypt SSL certificates for production

set -e

echo "=========================================="
echo "  PaingThu Links - SSL Setup"
echo "=========================================="
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    echo "Please run as root or with sudo"
    exit 1
fi

# Get domain from argument or prompt
DOMAIN=${1:-}
if [ -z "$DOMAIN" ]; then
    read -p "Enter your domain (e.g., links.example.com): " DOMAIN
fi

if [ -z "$DOMAIN" ]; then
    echo "✗ Error: Domain is required"
    exit 1
fi

EMAIL=${2:-}
if [ -z "$EMAIL" ]; then
    read -p "Enter email for Let's Encrypt notifications: " EMAIL
fi

echo ""
echo "→ Setting up SSL for: $DOMAIN"
echo "→ Email: $EMAIL"
echo ""

# Install certbot if not present
if ! command -v certbot >/dev/null 2>&1; then
    echo "→ Installing Certbot..."
    apt-get update
    apt-get install -y certbot python3-certbot-nginx
fi

echo "✓ Certbot installed"

# Create webroot directory for challenge
mkdir -p /var/www/certbot

# Stop nginx temporarily if running via docker
echo ""
echo "→ Stopping nginx container temporarily..."
docker compose stop nginx 2>/dev/null || docker-compose stop nginx 2>/dev/null || true

# Get certificate
echo ""
echo "→ Obtaining SSL certificate..."
certbot certonly \
    --standalone \
    --preferred-challenges http \
    --agree-tos \
    --non-interactive \
    --email "$EMAIL" \
    -d "$DOMAIN" \
    -d "www.$DOMAIN" 2>/dev/null || \
certbot certonly \
    --standalone \
    --preferred-challenges http \
    --agree-tos \
    --non-interactive \
    --email "$EMAIL" \
    -d "$DOMAIN"

echo "✓ SSL certificate obtained"

# Copy SSL config and update domain
echo ""
echo "→ Configuring nginx for SSL..."

SSL_CONF="nginx/nginx.ssl.conf"
if [ -f "$SSL_CONF" ]; then
    sed -i "s/YOUR_DOMAIN/$DOMAIN/g" "$SSL_CONF"
    cp "$SSL_CONF" nginx/nginx.conf
    echo "✓ Nginx SSL configuration updated"
else
    echo "⚠️  SSL config template not found at $SSL_CONF"
    echo "   Please manually update nginx/nginx.conf with SSL settings"
fi

# Update docker-compose to mount SSL certs
echo ""
echo "→ Updating docker-compose for SSL..."

# Create SSL volume directory link
mkdir -p nginx/ssl
ln -sf /etc/letsencrypt nginx/ssl/letsencrypt 2>/dev/null || true

# Restart services
echo ""
echo "→ Restarting services..."
docker compose up -d --build 2>/dev/null || docker-compose up -d --build

# Setup auto-renewal
echo ""
echo "→ Setting up auto-renewal..."
(crontab -l 2>/dev/null | grep -v certbot; echo "0 0,12 * * * certbot renew --quiet --post-hook 'docker compose restart nginx'") | crontab -
echo "✓ Auto-renewal configured (runs twice daily)"

# Verify SSL
echo ""
echo "→ Verifying SSL setup..."
sleep 5

if curl -sf "https://$DOMAIN/health" >/dev/null 2>&1; then
    echo "✓ SSL is working!"
else
    echo "⚠️  SSL verification pending (may take a moment)"
fi

echo ""
echo "=========================================="
echo "  SSL Setup Complete!"
echo "=========================================="
echo ""
echo "Your site is now available at:"
echo "  https://$DOMAIN"
echo ""
echo "Certificate location:"
echo "  /etc/letsencrypt/live/$DOMAIN/"
echo ""
echo "To renew manually:"
echo "  sudo certbot renew"
echo ""
echo "To check certificate expiry:"
echo "  sudo certbot certificates"
echo ""
