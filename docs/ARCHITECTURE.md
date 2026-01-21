# PaingThu Links - Full Stack Architecture

## Overview

PaingThu Links is a self-hosted URL shortener with analytics, role-based access, and a production-ready deployment setup.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              NGINX (Port 80/443)                        │
│                           Reverse Proxy + SSL                           │
└─────────────────────────────────────────────────────────────────────────┘
                 │                    │                    │
                 │                    │                    │
                 ▼                    ▼                    ▼
          ┌──────────┐         ┌──────────┐         ┌──────────┐
          │    /*    │         │  /api/*  │         │   /r/*   │
          │ Frontend │         │  Backend │         │ Redirect │
          └──────────┘         └──────────┘         └──────────┘
                                    │
                                    ▼
                            ┌──────────────┐
                            │  PostgreSQL  │
                            │   Database   │
                            └──────────────┘
```

## Components

### 1. Frontend (React SPA)
- **Port**: 3000 (development: 5173)
- **Technology**: React 18, TypeScript, Vite, Tailwind CSS
- **Path**: `/` (root folder)
- **Responsibilities**:
  - Landing page with public link creator
  - Admin dashboard
  - Client dashboard
  - Analytics visualization
  - Static pages (Privacy, Terms, About, Contact)

### 2. Backend (Node.js API)
- **Port**: 4000
- **Technology**: Express.js, TypeScript, JWT
- **Path**: `/backend`
- **Responsibilities**:
  - Authentication (signup, login, JWT tokens)
  - Link CRUD operations
  - Redirect handling with analytics
  - Role-based access control
  - Client management

### 3. Database (PostgreSQL)
- **Port**: 5432
- **Responsibilities**:
  - User storage
  - Link storage
  - Click event logging
  - Role management

### 4. Nginx (Reverse Proxy)
- **Port**: 80, 443
- **Responsibilities**:
  - Route `/api/*` to backend
  - Route `/r/*` to backend (redirects)
  - Route `/*` to frontend
  - SSL termination
  - Rate limiting
  - Caching

## Data Flow

### Public Link Creation
```
1. User → Frontend (form submit)
2. Frontend → POST /api/links/public
3. Backend → Validate URL (SSRF protection)
4. Backend → Generate unique code
5. Backend → INSERT into short_links
6. Backend → Return { code, short_url }
7. Frontend → Display result
```

### Redirect with Analytics
```
1. User → GET /r/:code (or /:code via nginx)
2. Nginx → Forward to Backend
3. Backend → SELECT original_url FROM short_links
4. Backend → 302 Redirect (immediately)
5. Backend → (async) INSERT click_event
6. Backend → (async) UPDATE click_count
```

### Authentication Flow
```
1. User → POST /api/auth/login { email, password }
2. Backend → Verify credentials (bcrypt)
3. Backend → Generate JWT access token
4. Backend → Generate refresh token (stored in DB)
5. Backend → Return { user, token, refreshToken }
6. Frontend → Store token in localStorage
7. Frontend → Include token in Authorization header
```

### Role-Based Access
```
Admin:
  - Full CRUD on all links
  - View all analytics
  - Manage clients
  - Invite new users

Client:
  - CRUD on own links only
  - View own analytics
  - View own profile

Public (no auth):
  - Create public links (rate limited)
  - Use redirects
```

## Security Measures

### Input Validation
- Zod schemas for all inputs
- URL validation with SSRF protection
- Code format validation (alphanumeric only)

### Authentication
- Bcrypt password hashing (12 rounds)
- JWT with expiration
- Refresh token rotation
- httpOnly cookies option

### Rate Limiting
- API: 100 requests/minute per IP
- Public links: 10/minute per IP
- Auth: 10 attempts/15 minutes per IP

### Privacy
- IP addresses hashed with secret salt
- Never stored raw
- GDPR-compliant cookie consent

## Database Schema

```sql
┌─────────────────┐     ┌─────────────────┐
│     users       │     │   user_roles    │
├─────────────────┤     ├─────────────────┤
│ id (PK)         │────<│ user_id (FK)    │
│ email           │     │ role            │
│ password_hash   │     │ created_at      │
│ created_at      │     └─────────────────┘
│ updated_at      │
└─────────────────┘
        │
        │ owner_id
        ▼
┌─────────────────┐     ┌─────────────────┐
│  short_links    │     │  click_events   │
├─────────────────┤     ├─────────────────┤
│ id (PK)         │────<│ link_id (FK)    │
│ code (UNIQUE)   │     │ code            │
│ original_url    │     │ referrer        │
│ click_count     │     │ user_agent      │
│ owner_id (FK)   │     │ ip_hash         │
│ created_at      │     │ created_at      │
│ updated_at      │     └─────────────────┘
└─────────────────┘
```

## Deployment Options

### Option 1: Docker Compose (Recommended)
- Single command deployment
- All services containerized
- Automatic networking

### Option 2: Manual Deployment
- Install Node.js 20+
- Install PostgreSQL 15+
- Configure Nginx manually
- Use PM2 for process management

### Option 3: Hybrid (Supabase Backend)
- Keep Supabase for auth/database
- Self-host only frontend
- Lower maintenance

## Scaling Considerations

### Horizontal Scaling
- Frontend: Stateless, can scale infinitely
- Backend: Stateless (JWT), can scale with load balancer
- Database: Read replicas for analytics queries

### Caching
- Redis for rate limiting (production)
- CDN for static assets
- Database query caching

### Monitoring
- Prometheus + Grafana (recommended)
- Application logs to stdout
- Database connection pooling
