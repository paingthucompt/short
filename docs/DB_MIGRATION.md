# Database Migration Guide

This guide covers database setup and migrations for PaingThu Links.

## Schema Overview

```
users
├── id (UUID, PK)
├── email (TEXT, UNIQUE)
├── password_hash (TEXT)
├── created_at (TIMESTAMPTZ)
└── updated_at (TIMESTAMPTZ)

user_roles
├── id (UUID, PK)
├── user_id (UUID, FK → users)
├── role (ENUM: admin, user, client)
└── created_at (TIMESTAMPTZ)

short_links
├── id (UUID, PK)
├── code (TEXT, UNIQUE)
├── original_url (TEXT)
├── click_count (INTEGER)
├── owner_id (UUID, FK → users, nullable)
├── created_at (TIMESTAMPTZ)
└── updated_at (TIMESTAMPTZ)

click_events
├── id (UUID, PK)
├── link_id (UUID, FK → short_links)
├── code (TEXT)
├── referrer (TEXT, nullable)
├── user_agent (TEXT, nullable)
├── ip_hash (TEXT, nullable)
└── created_at (TIMESTAMPTZ)

refresh_tokens
├── id (UUID, PK)
├── user_id (UUID, FK → users)
├── token (TEXT, UNIQUE)
├── expires_at (TIMESTAMPTZ)
└── created_at (TIMESTAMPTZ)
```

## Initial Setup

### Using Docker

```bash
# Start PostgreSQL
docker-compose up -d postgres

# Wait for it to be ready
docker-compose exec postgres pg_isready -U postgres

# Run migrations
cd backend
npm run db:migrate
```

### Manual PostgreSQL Setup

```bash
# Install PostgreSQL (Ubuntu)
sudo apt install postgresql postgresql-contrib -y

# Create database
sudo -u postgres psql -c "CREATE DATABASE paingthu_links;"
sudo -u postgres psql -c "CREATE USER paingthu WITH PASSWORD 'your-password';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE paingthu_links TO paingthu;"

# Run migrations
cd backend
npm run db:migrate
```

## Running Migrations

```bash
cd backend

# Run all migrations
npm run db:migrate

# Seed admin user
npm run db:seed
```

## Migration Files

### Schema (backend/src/db/schema.sql)

The full schema is in `backend/src/db/schema.sql`. It includes:

1. UUID extension
2. Enum types
3. All tables
4. Indexes
5. Triggers for updated_at

### Adding New Migrations

Create a new SQL file in `backend/src/db/migrations/`:

```bash
# Create migration
touch backend/src/db/migrations/002_add_new_feature.sql
```

```sql
-- 002_add_new_feature.sql
-- Add description field to short_links

ALTER TABLE short_links ADD COLUMN IF NOT EXISTS description TEXT;
```

Update `migrate.ts` to run all migration files in order.

## Backup and Restore

### Backup

```bash
# Docker
docker-compose exec postgres pg_dump -U postgres paingthu_links > backup.sql

# Direct
pg_dump -h localhost -U postgres paingthu_links > backup.sql
```

### Restore

```bash
# Docker
cat backup.sql | docker-compose exec -T postgres psql -U postgres paingthu_links

# Direct
psql -h localhost -U postgres paingthu_links < backup.sql
```

## Exporting from Supabase

If migrating from Supabase:

```bash
# 1. Go to Supabase Dashboard
# 2. Settings → Database → Backups
# 3. Download latest backup

# Or use pg_dump with Supabase connection string:
pg_dump "postgresql://postgres:password@db.xxx.supabase.co:5432/postgres" \
  --data-only \
  --table=short_links \
  --table=click_events \
  > supabase_data.sql
```

## Query Examples

### Get all links with click count

```sql
SELECT 
    code, 
    original_url, 
    click_count, 
    created_at
FROM short_links
ORDER BY click_count DESC
LIMIT 10;
```

### Daily clicks for last 7 days

```sql
SELECT 
    DATE(created_at) as date,
    COUNT(*) as clicks
FROM click_events
WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;
```

### Users with their roles

```sql
SELECT 
    u.email,
    ARRAY_AGG(ur.role) as roles
FROM users u
LEFT JOIN user_roles ur ON u.id = ur.user_id
GROUP BY u.id, u.email;
```

## Indexes

The schema includes these indexes for performance:

```sql
-- Users
CREATE INDEX idx_users_email ON users(email);

-- User Roles
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);

-- Short Links
CREATE INDEX idx_short_links_code ON short_links(code);
CREATE INDEX idx_short_links_owner_id ON short_links(owner_id);

-- Click Events
CREATE INDEX idx_click_events_link_id ON click_events(link_id);
CREATE INDEX idx_click_events_code ON click_events(code);
CREATE INDEX idx_click_events_created_at ON click_events(created_at);
```

## Maintenance

### Vacuum and Analyze

```sql
-- Reclaim space and update statistics
VACUUM ANALYZE;

-- For specific table
VACUUM ANALYZE click_events;
```

### Check Table Sizes

```sql
SELECT 
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname || '.' || tablename)) as size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname || '.' || tablename) DESC;
```

### Clean Old Click Events (optional)

```sql
-- Delete events older than 1 year
DELETE FROM click_events 
WHERE created_at < CURRENT_DATE - INTERVAL '1 year';
```
