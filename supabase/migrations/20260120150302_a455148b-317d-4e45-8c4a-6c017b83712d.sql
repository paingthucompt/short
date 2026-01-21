-- Add owner_id column to track link ownership (null = public, UUID = admin-created)
ALTER TABLE public.short_links 
ADD COLUMN owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Create index for owner_id queries
CREATE INDEX idx_short_links_owner_id ON public.short_links(owner_id);

-- Add RLS policy for public link creation (anonymous users can create with null owner_id)
CREATE POLICY "Public can create links with null owner"
ON public.short_links
FOR INSERT
TO anon
WITH CHECK (owner_id IS NULL);

-- Update admin insert policy to require owner_id matches auth.uid()
DROP POLICY IF EXISTS "Admins can create links" ON public.short_links;
CREATE POLICY "Admins can create links with ownership"
ON public.short_links
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) AND (owner_id = auth.uid() OR owner_id IS NULL));