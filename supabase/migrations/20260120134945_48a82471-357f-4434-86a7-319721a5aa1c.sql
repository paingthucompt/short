-- Drop the problematic policy
DROP POLICY IF EXISTS "Admins can view roles" ON public.user_roles;

-- Create a simpler policy: users can view their own roles
CREATE POLICY "Users can view own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());