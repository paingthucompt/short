# Troubleshooting Guide

Common issues and solutions for PaingThu Links.

## Development Issues

### "Cannot find module" or import errors

```bash
# Clear node_modules and reinstall
rm -rf node_modules
rm package-lock.json  # or bun.lockb
npm install
```

### TypeScript errors after schema changes

The Supabase types are auto-generated. If you see type mismatches:

1. Ensure `src/integrations/supabase/types.ts` is up to date
2. This file is read-only and managed by Lovable Cloud
3. If self-hosting, regenerate with: `supabase gen types typescript`

### Development server won't start

```bash
# Check if port is in use
lsof -i :5173

# Kill the process
kill -9 <PID>

# Or use a different port
npm run dev -- --port 3000
```

### Hot reload not working

1. Check if file is saved
2. Try restarting dev server
3. Clear browser cache

## Supabase Issues

### "Row level security policy violation"

This error means the user doesn't have permission:

1. **Check user role**: Ensure user has correct role in `user_roles`
2. **Check policy**: Verify RLS policies are set up correctly
3. **Check owner_id**: For client users, ensure `owner_id` matches their user ID

```sql
-- Check user's roles
SELECT * FROM user_roles WHERE user_id = 'your-user-uuid';

-- Add admin role
INSERT INTO user_roles (user_id, role) VALUES ('uuid', 'admin');
```

### Edge function returning 500 error

1. **Check logs**: Supabase Dashboard → Edge Functions → Logs
2. **Verify secrets**: Ensure all required secrets are set
3. **Check CORS**: Ensure CORS headers are included

### Authentication not working

1. **Check API keys**: Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`
2. **Check Site URL**: Supabase Auth → Settings → Site URL
3. **Email confirmation**: Disable if testing locally

### Short links not redirecting

1. **Check the code exists**: Query `short_links` table
2. **Check edge function**: View logs for `/functions/v1/r/:code`
3. **Check for 404**: Ensure routing doesn't conflict

```sql
-- Check if code exists
SELECT * FROM short_links WHERE code = 'your-code';
```

## Docker Issues

### Container won't start

```bash
# Check logs
docker compose logs app

# Check container status
docker compose ps -a

# Rebuild without cache
docker compose build --no-cache
```

### "Port already in use"

```bash
# Find process using port
sudo lsof -i :3000

# Stop Docker services
docker compose down

# Or kill the process
sudo kill -9 <PID>
```

### Build fails

```bash
# Check Docker has enough resources
docker system df

# Clean up
docker system prune -a --volumes

# Rebuild
docker compose build --no-cache
```

### Environment variables not working

1. Ensure `.env.production` exists and is populated
2. Rebuild after changing env vars:
   ```bash
   docker compose build --no-cache
   docker compose up -d
   ```

## Production Issues

### CORS errors

Ensure edge functions return proper CORS headers:

```javascript
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
```

### SSL certificate issues

```bash
# Renew certificate
sudo certbot renew

# Check certificate status
sudo certbot certificates
```

### High memory usage

```bash
# Check container stats
docker stats

# Restart containers
docker compose restart
```

### Slow redirects

1. Check database indexes are created
2. Monitor edge function logs for delays
3. Consider enabling caching

## Database Issues

### Missing tables

Run the setup SQL from [SUPABASE_SETUP.md](./SUPABASE_SETUP.md).

### Data not appearing

1. Check RLS policies
2. Verify user is authenticated
3. Check browser console for errors

### Slow queries

```sql
-- Check for missing indexes
SELECT tablename, indexname FROM pg_indexes 
WHERE schemaname = 'public';

-- Analyze tables
ANALYZE short_links;
ANALYZE click_events;
```

## Getting Help

If issues persist:

1. Check browser console for errors
2. Check network tab for failed requests
3. Review Supabase logs
4. Search existing GitHub issues
5. Create a new issue with:
   - Steps to reproduce
   - Error messages
   - Environment details (OS, browser, Node version)

## Useful Commands

```bash
# Clear all Docker data
docker system prune -a --volumes

# View all logs
docker compose logs -f

# Restart specific service
docker compose restart app

# Check disk usage
df -h

# Check memory
free -m

# Test endpoint
curl -v http://localhost:3000/health
```
