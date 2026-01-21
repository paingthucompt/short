# Migration from Supabase Guide

This guide explains how to migrate PaingThu Links from Supabase to full self-hosting.

## Overview

The migration involves:
1. Exporting data from Supabase
2. Setting up self-hosted PostgreSQL
3. Importing data
4. Updating frontend to use new backend API
5. Disabling Supabase integration

## Pre-Migration Checklist

- [ ] Backup all data from Supabase
- [ ] Test self-hosted backend locally
- [ ] Plan for downtime (or gradual migration)
- [ ] Update DNS if needed

## Step 1: Export Data from Supabase

### Export via Dashboard

1. Go to Supabase Dashboard
2. Navigate to **Database → Backups**
3. Click "Create backup now"
4. Download the backup file

### Export via pg_dump

```bash
# Get your Supabase connection string from Dashboard → Settings → Database

# Export all tables
pg_dump "postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres" \
  --data-only \
  --no-owner \
  --no-privileges \
  -t short_links \
  -t click_events \
  -t user_roles \
  > supabase_export.sql
```

**Note**: Supabase users are in `auth.users`, which is managed by Supabase Auth. You'll need to recreate users in the self-hosted system.

## Step 2: Map User Data

Supabase stores users differently. You need to:

1. Export user list:
```sql
-- Run in Supabase SQL Editor
SELECT id, email, created_at FROM auth.users;
```

2. Create a mapping file for user IDs

3. For each user, you'll need to:
   - Create a new user in self-hosted system
   - Ask them to reset their password (or set temporary ones)

## Step 3: Set Up Self-Hosted Backend

```bash
# Clone and setup
git clone https://github.com/YOUR_USERNAME/paingthu-links.git
cd paingthu-links

# Configure environment
cp .env.example .env
nano .env  # Fill in values

# Start PostgreSQL
docker-compose up -d postgres

# Run migrations
cd backend
npm install
npm run db:migrate
```

## Step 4: Import Data

### Option A: Direct Import

```bash
# Import the exported data
psql -h localhost -U postgres -d paingthu_links < supabase_export.sql
```

### Option B: Transform and Import

If user IDs need to change:

```bash
# 1. Create new users first
cd backend
npm run db:seed  # Creates admin

# 2. Update the export to use new user IDs
sed -i 's/OLD_USER_UUID/NEW_USER_UUID/g' supabase_export.sql

# 3. Import
psql -h localhost -U postgres -d paingthu_links < supabase_export.sql
```

## Step 5: Recreate Users

Since Supabase Auth users can't be exported with passwords:

### Option A: Invite Users Again

1. Login as admin
2. Go to Clients tab
3. Re-invite each user with temporary password
4. Users reset password on first login

### Option B: Password Reset Flow

1. Import user emails
2. Implement "Forgot Password" flow
3. Ask users to reset passwords

```sql
-- Import users without passwords (they'll need to reset)
INSERT INTO users (id, email, password_hash, created_at)
SELECT 
    id,
    email,
    'NEEDS_RESET',  -- Placeholder
    created_at
FROM supabase_users;  -- Your exported list
```

## Step 6: Update Frontend

The frontend needs to use the new API client instead of Supabase.

### Replace Supabase Imports

**Before (Supabase):**
```typescript
import { supabase } from "@/integrations/supabase/client";

// Usage
const { data } = await supabase
  .from('short_links')
  .select('*');
```

**After (Self-hosted API):**
```typescript
import { api } from "@/lib/api";

// Usage
const { data } = await api.getLinks();
```

### Key Files to Update

1. `src/hooks/useAuth.ts` - Replace Supabase auth with API auth
2. `src/pages/Admin.tsx` - Replace Supabase queries
3. `src/pages/Dashboard.tsx` - Replace Supabase queries
4. `src/pages/Index.tsx` - Update public link creation

### Auth Hook Example

```typescript
// src/hooks/useAuth.ts - New version

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

export function useAuth() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    const { data, error } = await api.getUser();
    if (data?.user) {
      setUser(data.user);
    }
    setLoading(false);
  }

  async function signIn(email: string, password: string) {
    const result = await api.signIn(email, password);
    if (result.data?.user) {
      setUser(result.data.user);
    }
    return result;
  }

  async function signOut() {
    await api.signOut();
    setUser(null);
  }

  const isAdmin = user?.roles?.includes('admin');
  const isClient = user?.roles?.includes('client');

  return { user, loading, isAdmin, isClient, signIn, signOut };
}
```

## Step 7: Environment Configuration

Update environment files:

```bash
# .env (root)
VITE_API_URL=http://localhost:4000
# Remove Supabase vars or comment out

# frontend/.env
VITE_API_URL=http://localhost:4000
VITE_USE_SUPABASE=false
```

## Step 8: Test Everything

Before going live:

1. [ ] User login works
2. [ ] Link creation works
3. [ ] Redirects work
4. [ ] Analytics display correctly
5. [ ] Admin can manage clients
6. [ ] Rate limiting works

```bash
# Run tests
cd backend
npm test

# Manual tests
curl http://localhost:4000/health
curl -X POST http://localhost:4000/api/links/public \
  -H "Content-Type: application/json" \
  -d '{"original_url": "https://example.com"}'
```

## Step 9: Deploy

```bash
./scripts/deploy_vps.sh
```

## Step 10: Disable Supabase

Once everything works:

1. In Lovable: Settings → Connectors → Lovable Cloud → Disable
2. Remove Supabase environment variables
3. Delete Supabase project (optional, keep for backup)

## Rollback Plan

If something goes wrong:

1. Keep Supabase project active during migration
2. Have DNS ready to switch back
3. Keep backup of original frontend code
4. Test thoroughly before full cutover

## Data Mapping Reference

| Supabase | Self-Hosted |
|----------|-------------|
| `auth.users` | `users` |
| `public.user_roles` | `user_roles` |
| `public.short_links` | `short_links` |
| `public.click_events` | `click_events` |
| Supabase Auth (JWT) | Custom JWT |
| Edge Functions | Express Routes |
| RLS Policies | Backend Middleware |

## Common Issues

### "Invalid token" after migration
- Clear localStorage: `localStorage.clear()`
- Re-login

### Missing click events
- Check link_id foreign keys match
- Verify import order (links before events)

### User can't login
- Password hash format might differ
- Reset password for affected users
