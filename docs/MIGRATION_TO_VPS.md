# Migration to VPS Guide

This document outlines options for migrating PaingThu Links to a self-hosted VPS environment.

## Overview

There are two main migration paths:

1. **Hybrid**: Keep Supabase for backend, self-host frontend
2. **Full Self-Host**: Replace Supabase entirely with self-hosted services

---

## Option 1: Hybrid (Recommended)

**Keep Supabase for Auth, Database, and Edge Functions. Self-host only the frontend.**

### Pros
- ✅ No backend code changes required
- ✅ Supabase handles auth, RLS, and edge functions
- ✅ Automatic database backups
- ✅ Free tier available
- ✅ Quick to deploy

### Cons
- ❌ Dependency on Supabase service
- ❌ Data stored on Supabase servers

### Steps

1. **Deploy frontend to VPS**
   ```bash
   ./scripts/deploy_vps.sh
   ```

2. **Configure DNS**
   - Point your domain to VPS IP
   - Set up SSL with Let's Encrypt

3. **Update Supabase settings**
   - Site URL: `https://yourdomain.com`
   - Allowed redirect URLs: `https://yourdomain.com`

4. **Test all functionality**
   - Public link creation
   - Redirects
   - Admin/Client login
   - Analytics

---

## Option 2: Full Self-Host

**Replace Supabase entirely with self-hosted PostgreSQL and a custom Node.js API.**

### Pros
- ✅ Full control over data
- ✅ No external dependencies
- ✅ Can run completely offline
- ✅ No vendor lock-in

### Cons
- ❌ Significant development effort
- ❌ Must implement auth system
- ❌ Must replace edge functions with API endpoints
- ❌ Must manage database backups
- ❌ Must handle security yourself

### Architecture Change

```
Current (Supabase):
React SPA → Supabase Edge Functions → Supabase PostgreSQL
                 ↓
         Supabase Auth (JWT)

Self-Hosted:
React SPA → Express/Fastify API → PostgreSQL
                 ↓
         Custom Auth (JWT) or Passport.js
```

### Migration Steps

#### Phase 1: Database (1-2 hours)

1. **Export Supabase data**
   ```bash
   # In Supabase Dashboard → Database → Backups
   # Download latest backup
   ```

2. **Set up PostgreSQL**
   - Use Docker: Already configured in `docker-compose.yml`
   - Or install directly: `sudo apt install postgresql`

3. **Import schema**
   ```bash
   psql -U postgres -d paingthu_links < scripts/init-db.sql
   ```

4. **Import data**
   ```bash
   psql -U postgres -d paingthu_links < supabase_backup.sql
   ```

#### Phase 2: Authentication (4-8 hours)

Options:

**A. Use Supabase Auth (Self-Hosted)**
- Deploy [Supabase locally](https://supabase.com/docs/guides/self-hosting)
- Most compatible option

**B. Custom JWT Auth**
- Implement login/signup endpoints
- Generate JWT tokens
- Validate in middleware

**C. Use Passport.js**
- Popular Node.js auth library
- Supports multiple strategies

Example auth middleware:
```typescript
// api/middleware/auth.ts
import jwt from 'jsonwebtoken';

export const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};
```

#### Phase 3: API Endpoints (4-8 hours)

Replace each edge function with an Express route:

| Edge Function | API Endpoint |
|---------------|--------------|
| `public-create-link` | `POST /api/links` |
| `r/:code` | `GET /api/r/:code` |
| `invite-client` | `POST /api/clients/invite` |
| `list-clients` | `GET /api/clients` |
| `manage-client-role` | `PUT /api/clients/:id/role` |

Example:
```typescript
// api/routes/links.ts
import { Router } from 'express';
import { pool } from '../db';
import { generateCode } from '../utils';

const router = Router();

router.post('/', async (req, res) => {
  const { original_url } = req.body;
  
  // Validate URL
  if (!isValidUrl(original_url)) {
    return res.status(400).json({ error: 'Invalid URL' });
  }
  
  // Generate code
  const code = generateCode(8);
  
  // Insert
  const result = await pool.query(
    'INSERT INTO short_links (code, original_url) VALUES ($1, $2) RETURNING *',
    [code, original_url]
  );
  
  res.json({ code, short_url: `${process.env.BASE_URL}/${code}` });
});

export default router;
```

#### Phase 4: Frontend Updates (2-4 hours)

Update Supabase client calls to use new API:

```typescript
// Before (Supabase)
const { data } = await supabase.functions.invoke('public-create-link', {
  body: { original_url }
});

// After (API)
const response = await fetch('/api/links', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ original_url })
});
const data = await response.json();
```

#### Phase 5: Security (2-4 hours)

Implement security measures:

1. **Rate limiting**
   ```typescript
   import rateLimit from 'express-rate-limit';
   
   const limiter = rateLimit({
     windowMs: 60 * 1000, // 1 minute
     max: 100
   });
   
   app.use('/api', limiter);
   ```

2. **Input validation**
   - Use Zod or Joi for schema validation

3. **SQL injection prevention**
   - Always use parameterized queries

4. **CORS configuration**
   ```typescript
   import cors from 'cors';
   app.use(cors({ origin: process.env.FRONTEND_URL }));
   ```

---

## Estimated Timeline

| Component | Hybrid | Full Self-Host |
|-----------|--------|----------------|
| Frontend deployment | 1 hour | 1 hour |
| Database migration | N/A | 2 hours |
| Auth implementation | N/A | 6 hours |
| API development | N/A | 6 hours |
| Frontend updates | N/A | 3 hours |
| Security hardening | N/A | 3 hours |
| Testing | 1 hour | 4 hours |
| **Total** | **~2 hours** | **~25 hours** |

---

## Recommendation

For most users, **Option 1 (Hybrid)** is recommended because:

1. Minimal development effort
2. Supabase free tier is generous
3. Backend is already production-ready
4. Focus on growing your user base instead of infrastructure

Consider **Option 2 (Full Self-Host)** only if:

1. You have strict data residency requirements
2. You need to run completely offline
3. You have the development resources
4. Cost becomes a concern at scale

---

## Resources

- [Supabase Self-Hosting Guide](https://supabase.com/docs/guides/self-hosting)
- [Express.js Documentation](https://expressjs.com/)
- [Passport.js Documentation](http://www.passportjs.org/)
- [PostgreSQL Docker Guide](https://hub.docker.com/_/postgres)
