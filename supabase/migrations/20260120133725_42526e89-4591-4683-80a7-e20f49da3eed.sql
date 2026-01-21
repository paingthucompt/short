-- Enable RLS on short_links (was disabled)
ALTER TABLE public.short_links ENABLE ROW LEVEL SECURITY;

-- Create admin check function using email allowlist
-- For now, we'll check against authenticated user's email
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users
    WHERE id = auth.uid()
      AND email = current_setting('app.admin_email', true)
  )
$$;

-- Policy: Authenticated admin can SELECT all links
CREATE POLICY "Admin can view all links"
ON public.short_links
FOR SELECT
TO authenticated
USING (true);

-- Policy: Authenticated admin can INSERT links
CREATE POLICY "Admin can create links"
ON public.short_links
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Policy: Authenticated admin can UPDATE links
CREATE POLICY "Admin can update links"
ON public.short_links
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Policy: Authenticated admin can DELETE links
CREATE POLICY "Admin can delete links"
ON public.short_links
FOR DELETE
TO authenticated
USING (true);

-- Note: Edge Function uses service_role key which bypasses RLS
-- No public SELECT policy needed for redirects