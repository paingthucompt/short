-- PaingThu Links - Database Initialization Script
-- Used when self-hosting with PostgreSQL (not Supabase)
-- This creates the base schema without Supabase-specific features

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================================
-- Enum Types
-- ===========================================

CREATE TYPE app_role AS ENUM ('admin', 'user', 'client');

-- ===========================================
-- Tables
-- ===========================================

-- Short Links table
CREATE TABLE IF NOT EXISTS short_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT NOT NULL UNIQUE,
    original_url TEXT NOT NULL,
    click_count INTEGER NOT NULL DEFAULT 0,
    owner_id UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create index on code for fast lookups
CREATE INDEX IF NOT EXISTS idx_short_links_code ON short_links(code);
CREATE INDEX IF NOT EXISTS idx_short_links_owner_id ON short_links(owner_id);

-- Click Events table
CREATE TABLE IF NOT EXISTS click_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    link_id UUID NOT NULL REFERENCES short_links(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    referrer TEXT,
    user_agent TEXT,
    ip_hash TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Create indexes for analytics queries
CREATE INDEX IF NOT EXISTS idx_click_events_link_id ON click_events(link_id);
CREATE INDEX IF NOT EXISTS idx_click_events_code ON click_events(code);
CREATE INDEX IF NOT EXISTS idx_click_events_created_at ON click_events(created_at);

-- User Roles table (simplified for self-hosting)
CREATE TABLE IF NOT EXISTS user_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    role app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);

-- ===========================================
-- Functions
-- ===========================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for short_links
DROP TRIGGER IF EXISTS update_short_links_updated_at ON short_links;
CREATE TRIGGER update_short_links_updated_at
    BEFORE UPDATE ON short_links
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ===========================================
-- Initial Data (Optional)
-- ===========================================

-- Insert sample links for testing (comment out in production)
-- INSERT INTO short_links (code, original_url) VALUES
--     ('fb1', 'https://facebook.com'),
--     ('yt1', 'https://youtube.com');

-- ===========================================
-- Notes for Self-Hosting
-- ===========================================
-- 
-- This schema is a simplified version for self-hosting.
-- If using Supabase, the schema is managed via migrations.
--
-- For full self-hosting without Supabase:
-- 1. You'll need to implement your own auth system
-- 2. RLS policies won't apply (handle in application code)
-- 3. Edge functions need to be replaced with a Node.js API
--
-- See docs/MIGRATION_TO_VPS.md for details.
