# PaingThu Links Backend

Production-ready Node.js API for PaingThu Links URL shortener.

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env
# Edit .env with your values

# Run database migrations
npm run db:migrate

# Seed admin user
npm run db:seed

# Start development server
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login and get JWT
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout (invalidate tokens)
- `GET /api/auth/me` - Get current user

### Links
- `POST /api/links/public` - Create public link (no auth)
- `GET /api/links` - Get user's links
- `POST /api/links` - Create link (auth required)
- `PUT /api/links/:id` - Update link
- `DELETE /api/links/:id` - Delete link
- `POST /api/links/bulk-delete` - Bulk delete

### Redirect
- `GET /r/:code` - Redirect to original URL

### Analytics
- `GET /api/analytics/summary` - Overall stats
- `GET /api/analytics/daily` - Daily click stats
- `GET /api/analytics/top-links` - Top performing links
- `GET /api/analytics/link/:id` - Detailed link analytics

### Clients (Admin only)
- `GET /api/clients` - List all clients
- `POST /api/clients/invite` - Create client account
- `PUT /api/clients/:id/role` - Update client role
- `DELETE /api/clients/:id` - Delete client

## Environment Variables

See `.env.example` for all required variables.
