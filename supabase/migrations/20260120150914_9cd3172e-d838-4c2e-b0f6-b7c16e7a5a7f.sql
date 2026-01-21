-- Remove unnecessary public insert policy since Edge Function uses service role
DROP POLICY IF EXISTS "Public can create links with null owner" ON public.short_links;