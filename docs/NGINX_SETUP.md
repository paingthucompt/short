# Nginx Setup Guide

This guide covers configuring Nginx as a reverse proxy for PaingThu Links.

## Architecture

```
Internet → Nginx (80/443) → Frontend (3000) + Backend (4000)
                │
                ├── /          → Frontend (React SPA)
                ├── /api/*     → Backend (Express API)
                └── /r/*       → Backend (Redirect handler)
```

## Docker Setup (Recommended)

If using Docker Compose, Nginx is already configured. Just run:

```bash
docker-compose up -d nginx
```

## Manual Setup

### 1. Install Nginx

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install nginx -y

# CentOS/RHEL
sudo yum install nginx -y
```

### 2. Create Configuration

```bash
sudo nano /etc/nginx/sites-available/paingthu-links
```

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;
    ssl_prefer_server_ciphers off;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';" always;

    # Gzip
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    # Rate Limiting Zones
    limit_req_zone $binary_remote_addr zone=api:10m rate=100r/m;
    limit_req_zone $binary_remote_addr zone=redirect:10m rate=200r/m;

    # Health Check
    location /health {
        access_log off;
        return 200 "healthy\n";
        add_header Content-Type text/plain;
    }

    # API Routes
    location /api {
        limit_req zone=api burst=20 nodelay;

        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 60s;
    }

    # Redirect Routes
    location /r/ {
        limit_req zone=redirect burst=50 nodelay;

        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 10s;
    }

    # Short links at root (/:code)
    # Matches codes like /abc123 but not /api or /login
    location ~ "^/([a-zA-Z0-9_-]{3,50})$" {
        limit_req zone=redirect burst=50 nodelay;

        # Rewrite to /r/:code
        rewrite ^/(.*)$ /r/$1 break;
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Frontend (SPA)
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;

        # SPA fallback
        try_files $uri $uri/ @frontend;
    }

    location @frontend {
        proxy_pass http://127.0.0.1:3000;
    }
}
```

### 3. Enable Site

```bash
sudo ln -s /etc/nginx/sites-available/paingthu-links /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
```

### 4. Test and Reload

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## SSL with Let's Encrypt

### Install Certbot

```bash
sudo apt install certbot python3-certbot-nginx -y
```

### Get Certificate

```bash
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

### Auto-Renewal

```bash
# Test renewal
sudo certbot renew --dry-run

# Cron job (usually auto-added)
# 0 0,12 * * * certbot renew --quiet
```

## Performance Tuning

### Worker Configuration

```nginx
# /etc/nginx/nginx.conf

worker_processes auto;
worker_connections 2048;
```

### Caching Static Assets

```nginx
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
    proxy_pass http://127.0.0.1:3000;
}
```

## Troubleshooting

### Check Nginx Status
```bash
sudo systemctl status nginx
```

### View Logs
```bash
# Access log
sudo tail -f /var/log/nginx/access.log

# Error log
sudo tail -f /var/log/nginx/error.log
```

### Test Configuration
```bash
sudo nginx -t
```

### Common Issues

**502 Bad Gateway**
- Backend not running
- Check: `curl http://localhost:4000/health`

**504 Gateway Timeout**
- Backend too slow
- Increase `proxy_read_timeout`

**Connection Refused**
- Wrong port or IP
- Check service is listening: `netstat -tlnp`
