# SSL/HTTPS Setup Guide

This guide covers setting up SSL/HTTPS for PaingThu Links in production.

## Quick Setup

If you've already deployed with `deploy_vps.sh`, run:

```bash
sudo ./scripts/setup_ssl.sh yourdomain.com admin@yourdomain.com
```

This will:
1. Install Certbot (if needed)
2. Obtain Let's Encrypt certificate
3. Configure nginx for HTTPS
4. Set up auto-renewal

## Manual Setup

### Prerequisites

- Domain pointing to your server's IP
- Ports 80 and 443 open
- Docker and Docker Compose installed

### Step 1: Install Certbot

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install -y certbot

# CentOS/RHEL
sudo yum install -y certbot
```

### Step 2: Stop Nginx Container

```bash
docker compose stop nginx
```

### Step 3: Obtain Certificate

```bash
sudo certbot certonly \
    --standalone \
    --preferred-challenges http \
    --agree-tos \
    --email your-email@example.com \
    -d yourdomain.com \
    -d www.yourdomain.com
```

### Step 4: Configure Nginx for SSL

Copy the SSL template:

```bash
cp nginx/nginx.ssl.conf nginx/nginx.conf
```

Edit `nginx/nginx.conf` and replace `YOUR_DOMAIN` with your actual domain:

```bash
sed -i 's/YOUR_DOMAIN/yourdomain.com/g' nginx/nginx.conf
```

### Step 5: Use SSL Docker Compose

```bash
# Use SSL-enabled compose file
cp docker-compose.ssl.yml docker-compose.override.yml

# Restart services
docker compose up -d
```

### Step 6: Verify SSL

```bash
curl -I https://yourdomain.com/health
```

You should see:
```
HTTP/2 200
strict-transport-security: max-age=63072000; includeSubDomains; preload
```

## SSL Configuration Details

### Security Headers

The SSL nginx config includes these security headers:

| Header | Value | Purpose |
|--------|-------|---------|
| `Strict-Transport-Security` | max-age=63072000 | Force HTTPS for 2 years |
| `X-Frame-Options` | SAMEORIGIN | Prevent clickjacking |
| `X-Content-Type-Options` | nosniff | Prevent MIME sniffing |
| `X-XSS-Protection` | 1; mode=block | XSS filter |
| `Referrer-Policy` | strict-origin-when-cross-origin | Control referrer |
| `Content-Security-Policy` | ... | Control resource loading |

### TLS Configuration

- **Protocols**: TLSv1.2, TLSv1.3 (no SSLv3, TLSv1, TLSv1.1)
- **Ciphers**: Modern AEAD ciphers only
- **OCSP Stapling**: Enabled for faster validation
- **Session Cache**: 50MB shared cache
- **Session Tickets**: Disabled (better forward secrecy)

### Certificate Renewal

Certificates auto-renew via cron job:

```bash
# Check crontab
crontab -l

# Manual renewal
sudo certbot renew

# Test renewal (dry run)
sudo certbot renew --dry-run
```

## Troubleshooting

### Certificate Not Found

```
nginx: [emerg] cannot load certificate
```

**Solution**: Ensure certificate path matches your domain:
```bash
ls -la /etc/letsencrypt/live/
```

### Port 80 Already in Use

```
Certbot failed: port 80 is already in use
```

**Solution**: Stop nginx before getting certificate:
```bash
docker compose stop nginx
sudo certbot certonly --standalone -d yourdomain.com
docker compose start nginx
```

### DNS Not Propagated

```
Challenge failed: DNS not resolving
```

**Solution**: Wait for DNS propagation (can take up to 48 hours):
```bash
# Check DNS
dig yourdomain.com
nslookup yourdomain.com
```

### Certificate Expired

```
SSL certificate has expired
```

**Solution**: Renew the certificate:
```bash
sudo certbot renew --force-renewal
docker compose restart nginx
```

## Alternative: Cloudflare SSL

If you're using Cloudflare:

1. Set SSL mode to "Full (Strict)" in Cloudflare dashboard
2. Use Cloudflare Origin Certificate instead of Let's Encrypt
3. Download certificate from Cloudflare dashboard
4. Place in `/etc/ssl/cloudflare/`

```nginx
ssl_certificate /etc/ssl/cloudflare/cert.pem;
ssl_certificate_key /etc/ssl/cloudflare/key.pem;
```

## Security Best Practices

1. **Always use HTTPS** - HTTP redirects to HTTPS automatically
2. **HSTS Preload** - Consider adding your domain to HSTS preload list
3. **Monitor expiry** - Set up alerts for certificate expiration
4. **Regular updates** - Keep Certbot and nginx updated
5. **Backup certificates** - Keep backups of `/etc/letsencrypt/`

## Testing SSL

Use these tools to verify your SSL configuration:

- [SSL Labs](https://www.ssllabs.com/ssltest/) - Comprehensive SSL test
- [Security Headers](https://securityheaders.com/) - Header analysis
- [Mozilla Observatory](https://observatory.mozilla.org/) - Security scan

Target grade: **A+** on SSL Labs
