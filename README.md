# PaingThu Links

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Built with Lovable](https://img.shields.io/badge/Built%20with-Lovable-ff69b4)](https://lovable.dev)

**Fast & Secure URL Shortener** with analytics, client management, and privacy-first design.

![PaingThu Links Screenshot](docs/screenshots/home.png)

---

## 🚀 Features

- **URL Shortening** - Create short, memorable links instantly
- **Click Analytics** - Track clicks, referrers, user agents, and daily trends
- **Role-Based Access** - Admin and Client dashboards with RLS-protected data
- **Privacy First** - IP addresses are hashed (never stored raw)
- **Public API** - Create short links without an account
- **GDPR Compliant** - Cookie consent, Privacy Policy, Terms of Service
- **Responsive UI** - Works on mobile, tablet, and desktop

---

## 📋 Table of Contents

- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Database Schema](#-database-schema)
- [API & Edge Functions](#-api--edge-functions)
- [Deployment](#-deployment)
- [Documentation](#-documentation)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (React SPA)                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐ │
│  │  Index   │  │  Admin   │  │Dashboard │  │ Static Pages     │ │
│  │ (Public) │  │ (Admin)  │  │ (Client) │  │ Privacy/Terms/etc│ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └──────────────────┘ │
└───────┼─────────────┼─────────────┼─────────────────────────────┘
        │             │             │
        ▼             ▼             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SUPABASE / LOVABLE CLOUD                     │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                     Edge Functions                          ││
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ ││
│  │  │ public-create-  │  │       r/        │  │ invite-client│ ││
│  │  │     link        │  │  (Redirector)   │  │              │ ││
│  │  └─────────────────┘  └─────────────────┘  └──────────────┘ ││
│  └─────────────────────────────────────────────────────────────┘│
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                     PostgreSQL Database                     ││
│  │  ┌────────────┐  ┌──────────────┐  ┌─────────────────────┐  ││
│  │  │short_links │  │ click_events │  │    user_roles       │  ││
│  │  └────────────┘  └──────────────┘  └─────────────────────┘  ││
│  └─────────────────────────────────────────────────────────────┘│
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                        Auth (Supabase)                      ││
│  │           Email/Password + Role-Based Access Control        ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

### Application Flows

#### 1. Public Link Creation
```
User → POST /functions/v1/public-create-link → Validates URL → Generates code → INSERT short_links → Returns short URL
```

#### 2. Redirect + Analytics
```
User → GET /:code → Edge Function r/ → SELECT original_url → Log click_event (async) → 302 Redirect
```

#### 3. Admin Dashboard
```
Admin Login → Verify admin role → Full CRUD on all links → View all analytics → Manage clients
```

#### 4. Client Dashboard
```
Client Login → Verify client role → CRUD on own links only → View own analytics
```

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS, shadcn/ui |
| State | TanStack Query (React Query) |
| Routing | React Router v6 |
| Backend | Supabase Edge Functions (Deno) |
| Database | PostgreSQL (Supabase) |
| Auth | Supabase Auth |
| Hosting | Lovable Cloud / Self-hosted VPS |

---

## 🚦 Getting Started

### Prerequisites

- Node.js 18+ or Bun
- Supabase account (or self-hosted Supabase)
- Git

### Quick Start

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/paingthu-links.git
cd paingthu-links

# Run setup script
chmod +x scripts/*.sh
./scripts/setup.sh

# Start development server
./scripts/dev.sh
```

### Manual Setup

```bash
# Install dependencies
npm install
# or
bun install

# Copy environment file
cp .env.example .env

# Edit .env with your Supabase credentials
nano .env

# Start development server
npm run dev
```

---

## 🔐 Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | Yes | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase anon/public key |
| `VITE_SUPABASE_PROJECT_ID` | Yes | Supabase project ID |

### Edge Function Secrets (set in Supabase Dashboard)

| Secret | Required | Description |
|--------|----------|-------------|
| `SUPABASE_URL` | Yes | Internal Supabase URL |
| `SUPABASE_ANON_KEY` | Yes | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Service role key (admin access) |
| `IP_HASH_SALT` | Yes | Salt for hashing IP addresses |

---

## 🗄 Database Schema

### Tables

#### `short_links`
| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `code` | TEXT | Unique short code |
| `original_url` | TEXT | Destination URL |
| `click_count` | INTEGER | Total clicks |
| `owner_id` | UUID | User who created the link |
| `created_at` | TIMESTAMP | Creation time |
| `updated_at` | TIMESTAMP | Last update time |

#### `click_events`
| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `link_id` | UUID | FK to short_links |
| `code` | TEXT | Short code |
| `referrer` | TEXT | HTTP referrer |
| `user_agent` | TEXT | Browser user agent |
| `ip_hash` | TEXT | SHA-256 hash of IP |
| `created_at` | TIMESTAMP | Click time |

#### `user_roles`
| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `user_id` | UUID | FK to auth.users |
| `role` | app_role | 'admin', 'user', 'client' |
| `created_at` | TIMESTAMP | Assignment time |

### Row-Level Security (RLS)

All tables have RLS enabled with the following policies:

- **short_links**: Admins see all; Clients see only their own
- **click_events**: Admins see all; Clients see events for their links
- **user_roles**: Users can only view their own roles

---

## 🔌 API & Edge Functions

### Public Endpoints

#### Create Short Link
```http
POST /functions/v1/public-create-link
Content-Type: application/json

{
  "original_url": "https://example.com/very-long-url"
}
```

Response:
```json
{
  "code": "abc123",
  "short_url": "https://yourdomain.com/abc123"
}
```

#### Redirect
```http
GET /:code
→ 302 Redirect to original URL
```

### Protected Endpoints

- `POST /functions/v1/invite-client` - Invite a new client (Admin only)
- `GET /functions/v1/list-clients` - List all clients (Admin only)
- `POST /functions/v1/manage-client-role` - Update client role (Admin only)

---

## 🚢 Deployment

### Option 1: Lovable Cloud (Recommended)
Simply click "Publish" in Lovable editor. Backend and frontend are deployed automatically.

### Option 2: Docker (Self-Hosted)
```bash
# Build and start with Docker Compose
./scripts/deploy_vps.sh

# Or manually:
docker-compose up -d --build
```

### Option 3: Manual VPS (Cloudflare + SSL)
Use this when deploying to a subdomain (e.g., `short.paingthugroup.com`) with Cloudflare.

1) **Cloudflare DNS**
  - Add an **A** record: `short` → VPS public IP (set Proxy to **DNS only** initially)

2) **Cloudflare SSL/TLS**
  - Set mode to **Full (strict)**
  - Create an **Origin Certificate** for `short.paingthugroup.com`
  - Upload certs to VPS:
    - `/etc/letsencrypt/live/short.paingthugroup.com/fullchain.pem`
    - `/etc/letsencrypt/live/short.paingthugroup.com/privkey.pem`
    - `/etc/letsencrypt/live/short.paingthugroup.com/chain.pem`

3) **Server environment**
  - Create `.env` on the VPS (do **not** commit it)
  - Required values:
    - `FRONTEND_URL=https://short.paingthugroup.com`
    - `PUBLIC_URL=https://short.paingthugroup.com`
    - `DOMAIN_NAME=short.paingthugroup.com`
    - `POSTGRES_PASSWORD`, `JWT_SECRET`, `IP_HASH_SALT`

4) **Deploy**
```bash
docker compose -f docker-compose.ssl.yml up -d --build
```

5) **Health checks**
```bash
curl -sf http://localhost/health
curl -sf http://localhost:4000/health
```

### Option 4: Manual VPS (Docs)
See [docs/VPS_DEPLOY.md](docs/VPS_DEPLOY.md) for detailed instructions.

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [LOCAL_DEV.md](docs/LOCAL_DEV.md) | Local development setup |
| [VPS_DEPLOY.md](docs/VPS_DEPLOY.md) | VPS deployment guide |
| [SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md) | Supabase configuration |
| [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Common issues & fixes |
| [MIGRATION_TO_VPS.md](docs/MIGRATION_TO_VPS.md) | Migration options |

---

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## 🔒 Security

For security concerns, please see [SECURITY.md](SECURITY.md).

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- Built with [Lovable](https://lovable.dev)
- UI components from [shadcn/ui](https://ui.shadcn.com)
- Backend powered by [Supabase](https://supabase.com)

---

<p align="center">
  <strong>PaingThu Links</strong> — Fast & Secure URL Shortener
</p>
