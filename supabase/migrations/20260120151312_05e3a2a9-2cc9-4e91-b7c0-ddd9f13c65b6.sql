-- Create helper function to check if user is a client
CREATE OR REPLACE FUNCTION public.is_client(_user_id uuid)
RETURNS boolean
LANGUAGE sql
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

-- Drop existing admin-only policies on short_links
DROP POLICY IF EXISTS "Admins can view links" ON public.short_links;
DROP POLICY IF EXISTS "Admins can create links with ownership" ON public.short_links;
DROP POLICY IF EXISTS "Admins can update links" ON public.short_links;
DROP POLICY IF EXISTS "Admins can delete links" ON public.short_links;

-- New SELECT policy: Admin sees all, Client sees own
CREATE POLICY "Users can view their links"
ON public.short_links
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR (is_client(auth.uid()) AND owner_id = auth.uid())
);

-- New INSERT policy: Admin can insert any, Client can insert with own owner_id
CREATE POLICY "Users can create links"
ON public.short_links
FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
  OR (is_client(auth.uid()) AND owner_id = auth.uid())
);

-- New UPDATE policy: Admin can update any, Client can update own
CREATE POLICY "Users can update their links"
ON public.short_links
FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR (is_client(auth.uid()) AND owner_id = auth.uid())
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
  OR (is_client(auth.uid()) AND owner_id = auth.uid())
);

-- New DELETE policy: Admin can delete any, Client can delete own
CREATE POLICY "Users can delete their links"
ON public.short_links
FOR DELETE
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR (is_client(auth.uid()) AND owner_id = auth.uid())
);