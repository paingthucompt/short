# Supabase Setup Guide

This guide covers setting up Supabase for PaingThu Links.

## Creating a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click "New Project"
3. Fill in:
   - Project name: `paingthu-links`
   - Database password: (save this securely!)
   - Region: Choose closest to your users
4. Click "Create new project"
5. Wait for project to initialize (~2 minutes)

## Getting Your API Keys

1. Go to **Settings → API**
2. Note down:
   - **Project URL**: `https://xxxx.supabase.co`
   - **anon public key**: `eyJhbGciOiJIUzI1NiIs...`
   - **service_role key**: `eyJhbGciOiJIUzI1NiIs...` (keep secret!)

## Database Setup

### Option A: Using Lovable Cloud (Automatic)

If using Lovable Cloud, the database is set up automatically when you enable Cloud features.

### Option B: Manual Setup

Run these SQL commands in **SQL Editor**:

```sql
-- 1. Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'user', 'client');

-- 2. Create short_links table
CREATE TABLE public.short_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    original_url TEXT NOT NULL,
    click_count INTEGER NOT NULL DEFAULT 0,
    owner_id UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 3. Create click_events table
CREATE TABLE public.click_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    link_id UUID NOT NULL REFERENCES public.short_links(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    referrer TEXT,
    user_agent TEXT,
    ip_hash TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 4. Create user_roles table
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    role public.app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, role)
);

-- 5. Create indexes
CREATE INDEX idx_short_links_code ON public.short_links(code);
CREATE INDEX idx_short_links_owner_id ON public.short_links(owner_id);
CREATE INDEX idx_click_events_link_id ON public.click_events(link_id);
CREATE INDEX idx_click_events_created_at ON public.click_events(created_at);
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);

-- 6. Enable RLS
ALTER TABLE public.short_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.click_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
```

### RLS Policies

```sql
-- Helper function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Helper function for client check
CREATE OR REPLACE FUNCTION public.is_client(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'client'
  )
$$;

-- short_links policies
CREATE POLICY "Users can view their links" ON public.short_links
    FOR SELECT USING (
        has_role(auth.uid(), 'admin') OR 
        (is_client(auth.uid()) AND owner_id = auth.uid())
    );

CREATE POLICY "Users can create links" ON public.short_links
    FOR INSERT WITH CHECK (
        has_role(auth.uid(), 'admin') OR 
        (is_client(auth.uid()) AND owner_id = auth.uid())
    );

CREATE POLICY "Users can update their links" ON public.short_links
    FOR UPDATE USING (
        has_role(auth.uid(), 'admin') OR 
        (is_client(auth.uid()) AND owner_id = auth.uid())
    );

CREATE POLICY "Users can delete their links" ON public.short_links
    FOR DELETE USING (
        has_role(auth.uid(), 'admin') OR 
        (is_client(auth.uid()) AND owner_id = auth.uid())
    );

-- click_events policies
CREATE POLICY "Admin can read all click events" ON public.click_events
    FOR SELECT USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Client can read own click events" ON public.click_events
    FOR SELECT USING (
        is_client(auth.uid()) AND 
        EXISTS (
            SELECT 1 FROM short_links 
            WHERE short_links.id = click_events.link_id 
            AND short_links.owner_id = auth.uid()
        )
    );

-- user_roles policies
CREATE POLICY "Users can view own roles" ON public.user_roles
    FOR SELECT USING (user_id = auth.uid());
```

## Setting Up Secrets

Go to **Settings → Edge Functions → Secrets**:

| Secret Name | Value |
|-------------|-------|
| `IP_HASH_SALT` | Random 32+ character string |

The following are auto-provided:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## Deploying Edge Functions

### Option A: Via Lovable Cloud

Edge functions deploy automatically when you push code.

### Option B: Via Supabase CLI

```bash
# Install CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref your-project-id

# Deploy functions
supabase functions deploy
```

## Creating the First Admin User

1. Create an account via the app's signup form
2. In Supabase Dashboard → SQL Editor:

```sql
-- Replace with your user's ID (find in Authentication → Users)
INSERT INTO public.user_roles (user_id, role)
VALUES ('your-user-uuid', 'admin');
```

## Authentication Settings

Go to **Authentication → Settings**:

1. **Site URL**: Set to your production domain
2. **Redirect URLs**: Add your domain(s)
3. **Email Auth**: Enabled
4. **Confirm email**: Disable for development, enable for production

## Testing

1. Create a short link via the home page
2. Try the redirect
3. Login as admin to view dashboard
4. Check click analytics

## Common Issues

### "Row level security policy violation"
- Ensure RLS policies are created correctly
- Check user has appropriate role in `user_roles`

### Edge functions not working
- Check function is deployed: `supabase functions list`
- Check logs: Supabase Dashboard → Edge Functions → Logs

### Authentication errors
- Verify API keys are correct
- Check Site URL and Redirect URLs settings

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for more solutions.
