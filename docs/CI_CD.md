# CI/CD Pipeline Documentation

This guide covers the GitHub Actions CI/CD pipeline for PaingThu Links.

## Overview

The pipeline consists of three workflows:

1. **CI** (`ci.yml`) - Runs on all PRs and pushes to main
2. **Deploy** (`deploy.yml`) - Deploys to VPS after CI passes
3. **Security** (`security.yml`) - Weekly security scans

## Workflow Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Pull Request                            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  CI Workflow                                                 │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐   │
│  │ Lint & Types  │  │ Frontend Test │  │ Backend Test  │   │
│  └───────────────┘  └───────────────┘  └───────────────┘   │
│           │                  │                  │           │
│           └──────────────────┼──────────────────┘           │
│                              ▼                               │
│                    ┌───────────────┐                        │
│                    │     Build     │                        │
│                    └───────────────┘                        │
│                              │                               │
│                              ▼                               │
│                    ┌───────────────┐                        │
│                    │ Docker Build  │ (main branch only)     │
│                    └───────────────┘                        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼ (on main branch)
┌─────────────────────────────────────────────────────────────┐
│  Deploy Workflow                                             │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐   │
│  │  SSH to VPS   │─▶│    Deploy     │─▶│ Health Check  │   │
│  └───────────────┘  └───────────────┘  └───────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Setup Instructions

### 1. Required Secrets

Add these secrets to your GitHub repository (`Settings → Secrets → Actions`):

| Secret | Description | Example |
|--------|-------------|---------|
| `VPS_HOST` | VPS IP address or hostname | `203.0.113.50` |
| `VPS_USER` | SSH username | `deploy` |
| `VPS_SSH_KEY` | Private SSH key for deployment | `-----BEGIN OPENSSH PRIVATE KEY-----...` |

### 2. Required Variables

Add these variables (`Settings → Variables → Actions`):

| Variable | Description | Example |
|----------|-------------|---------|
| `PUBLIC_BASE_URL` | Your public URL | `https://links.example.com` |
| `DEPLOY_PATH` | Path on VPS | `/opt/paingthu-links` |
| `VITE_API_URL` | API URL for frontend | `/api` |

### 3. SSH Key Setup

Generate a dedicated deploy key:

```bash
# On your local machine
ssh-keygen -t ed25519 -C "github-deploy" -f deploy_key

# Copy public key to VPS
ssh-copy-id -i deploy_key.pub user@your-vps-ip

# Add private key to GitHub Secrets as VPS_SSH_KEY
cat deploy_key
```

### 4. VPS Preparation

On your VPS, ensure:

```bash
# Docker and Docker Compose installed
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Deploy directory exists
sudo mkdir -p /opt/paingthu-links
sudo chown $USER:$USER /opt/paingthu-links

# .env file configured
cp .env.example /opt/paingthu-links/.env
nano /opt/paingthu-links/.env  # Edit with production values
```

## Workflow Details

### CI Workflow (`ci.yml`)

Triggered on:
- Push to `main` branch
- Pull requests to `main` branch

Jobs:
1. **Lint & Type Check**: ESLint + TypeScript
2. **Frontend Tests**: Vitest
3. **Backend Tests**: Jest/Node tests
4. **Build**: Vite production build
5. **Docker Build**: Builds and pushes to GHCR (main only)

### Deploy Workflow (`deploy.yml`)

Triggered on:
- CI workflow completion (success)
- Manual dispatch

Features:
- Automatic backup before deploy
- Zero-downtime deployment
- Database migrations
- Health checks
- Automatic rollback on failure
- Keeps last 5 backups

### Security Workflow (`security.yml`)

Triggered on:
- Weekly (Sunday midnight)
- Pull requests
- Manual dispatch

Scans:
- NPM dependency audit
- CodeQL static analysis
- Docker image vulnerability scan (Trivy)

## Manual Deployment

Trigger a manual deployment:

1. Go to Actions → Deploy → Run workflow
2. Select environment (production/staging)
3. Click "Run workflow"

## Rollback

To rollback to a previous version:

```bash
# SSH to VPS
ssh user@your-vps-ip

# List backups
ls -la /opt/paingthu-links.backup.*

# Manual rollback
cd /opt/paingthu-links
docker compose down
sudo mv /opt/paingthu-links /opt/paingthu-links.failed
sudo mv /opt/paingthu-links.backup.YYYYMMDD_HHMMSS /opt/paingthu-links
docker compose up -d
```

## Monitoring Deployments

View deployment logs:

1. Go to repository → Actions
2. Click on the workflow run
3. Expand job logs

Or on VPS:

```bash
# View container logs
docker compose logs -f

# Check deployment status
docker compose ps
```

## Troubleshooting

### SSH Connection Failed

```
Permission denied (publickey)
```

**Solution**: Verify SSH key is correctly added:
```bash
# Test SSH connection
ssh -i deploy_key user@your-vps-ip
```

### Docker Build Failed

```
Error: failed to solve: process "/bin/sh -c npm ci"
```

**Solution**: Check `package-lock.json` is committed:
```bash
git add package-lock.json
git commit -m "fix: add lockfile"
```

### Health Check Failed

```
Backend health check failed
```

**Solution**: Check backend logs:
```bash
ssh user@your-vps-ip
cd /opt/paingthu-links
docker compose logs backend
```

### Deployment Timeout

**Solution**: Increase timeout in workflow or optimize build:
```yaml
- name: Deploy on VPS
  timeout-minutes: 15  # Increase if needed
```

## Best Practices

1. **Never commit secrets** - Use GitHub Secrets
2. **Test locally first** - Run `./scripts/run_dev.sh`
3. **Use semantic commits** - `feat:`, `fix:`, `chore:`
4. **Review PR checks** - Wait for CI before merging
5. **Monitor after deploy** - Check logs and metrics

## GitHub Container Registry

Docker images are pushed to GHCR:

```bash
# Pull images
docker pull ghcr.io/YOUR_USERNAME/YOUR_REPO/frontend:latest
docker pull ghcr.io/YOUR_USERNAME/YOUR_REPO/backend:latest
```

To use GHCR images on VPS:

```bash
# Login to GHCR
echo $GITHUB_TOKEN | docker login ghcr.io -u USERNAME --password-stdin

# Pull and run
docker pull ghcr.io/YOUR_USERNAME/YOUR_REPO/frontend:latest
```
