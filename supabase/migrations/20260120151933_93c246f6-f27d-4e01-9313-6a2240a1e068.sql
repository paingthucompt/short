-- Create click_events table for analytics
CREATE TABLE public.click_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id uuid REFERENCES public.short_links(id) ON DELETE CASCADE NOT NULL,
  code text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  referrer text NULL,
  user_agent text NULL,
  ip_hash text NULL
);

-- Create indexes for efficient queries
CREATE INDEX idx_click_events_link_created ON public.click_events(link_id, created_at DESC);
CREATE INDEX idx_click_events_created ON public.click_events(created_at DESC);

-- Enable RLS
ALTER TABLE public.click_events ENABLE ROW LEVEL SECURITY;

-- Admin can read all click events
CREATE POLICY "Admin can read all click events"
ON public.click_events
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Client can read click events for their own links
CREATE POLICY "Client can read own click events"
ON public.click_events
FOR SELECT
TO authenticated
USING (
  is_client(auth.uid()) AND 
  EXISTS (
    SELECT 1 FROM public.short_links 
    WHERE short_links.id = click_events.link_id 
    AND short_links.owner_id = auth.uid()
  )
);

-- Service role insert (for edge function) - no policy needed as edge function uses service role