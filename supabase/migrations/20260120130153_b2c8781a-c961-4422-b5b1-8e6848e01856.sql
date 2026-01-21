-- Create short_links table for URL shortener
CREATE TABLE public.short_links (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  original_url TEXT NOT NULL,
  click_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for fast code lookups
CREATE INDEX idx_short_links_code ON public.short_links(code);

-- Create index for admin panel sorting
CREATE INDEX idx_short_links_created_at ON public.short_links(created_at DESC);

-- Disable RLS for now (Edge Function uses service role)
ALTER TABLE public.short_links DISABLE ROW LEVEL SECURITY;

-- Insert seed data
INSERT INTO public.short_links (code, original_url) VALUES
  ('fb1', 'https://www.facebook.com/aungthya'),
  ('yt1', 'https://www.youtube.com/');