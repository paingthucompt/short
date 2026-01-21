# VPS Deployment Guide

This guide covers deploying PaingThu Links to a VPS (Virtual Private Server).

## Prerequisites

- VPS with Ubuntu 22.04+ (or similar Linux)
- Docker and Docker Compose installed
- Domain name (optional but recommended)
- SSH access to your server

## Option 1: Docker Deployment (Recommended)

### 1. Prepare Your Server

```bash
# SSH into your server
ssh user@your-server-ip

# Update packages
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo apt install docker-compose-plugin -y

# Verify installation
docker --version
docker compose version
```

### 2. Clone Repository

```bash
# Clone to your server
git clone https://github.com/YOUR_USERNAME/paingthu-links.git
cd paingthu-links
```

### 3. Configure Environment

```bash
# Copy production env template
cp .env.production.example .env.production

# Edit with your production values
nano .env.production
```

Required values:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
VITE_SUPABASE_PROJECT_ID=your-project-id
VITE_BASE_URL=https://yourdomain.com
```

### 4. Deploy

```bash
# Make scripts executable
chmod +x scripts/*.sh

# Run deployment
./scripts/deploy_vps.sh
```

### 5. Verify Deployment

```bash
# Check container status
docker compose ps

# View logs
docker compose logs -f app

# Test health endpoint
curl http://localhost:3000/health
```

## Option 2: Manual Deployment

### 1. Install Node.js

```bash
# Install nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc

# Install Node.js
nvm install 20
nvm use 20
```

### 2. Build Application

```bash
cd paingthu-links

# Install dependencies
npm install

# Set environment variables
export VITE_SUPABASE_URL=...
export VITE_SUPABASE_PUBLISHABLE_KEY=...
export VITE_SUPABASE_PROJECT_ID=...

# Build
npm run build
```

### 3. Serve with Nginx

```bash
# Install Nginx
sudo apt install nginx -y

# Copy built files
sudo cp -r dist/* /var/www/html/

# Copy nginx config
sudo cp nginx.conf /etc/nginx/sites-available/paingthu-links
sudo ln -s /etc/nginx/sites-available/paingthu-links /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default

# Test and reload
sudo nginx -t
sudo systemctl reload nginx
```

## Setting Up HTTPS (SSL)

### Using Certbot (Let's Encrypt)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Get certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal is enabled by default
sudo certbot renew --dry-run
```

## Reverse Proxy Configuration

If running Docker behind Nginx:

```nginx
# /etc/nginx/sites-available/paingthu-links

server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Updating the Application

```bash
cd paingthu-links

# Pull latest changes
git pull origin main

# Rebuild and restart
./scripts/deploy_vps.sh
```

## Monitoring

### View Logs
```bash
# All services
docker compose logs -f

# Just the app
docker compose logs -f app

# Last 100 lines
docker compose logs --tail=100 app
```

### Check Resource Usage
```bash
docker stats
```

## Backup

### Database (if self-hosting PostgreSQL)
```bash
# Create backup
docker compose exec postgres pg_dump -U postgres paingthu_links > backup.sql

# Restore
cat backup.sql | docker compose exec -T postgres psql -U postgres paingthu_links
```

## Troubleshooting

### Container won't start
```bash
# Check logs
docker compose logs app

# Check container status
docker compose ps -a

# Rebuild
docker compose build --no-cache app
```

### Port already in use
```bash
# Find process using port
sudo lsof -i :3000

# Kill process
sudo kill -9 <PID>
```

### Out of disk space
```bash
# Clean Docker resources
docker system prune -a --volumes
```

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for more solutions.
