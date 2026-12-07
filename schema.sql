-- ====================================================================
-- College Sports Talent & Team Management - Supabase PostgreSQL Schema
-- Run this script in the Supabase Dashboard -> SQL Editor
-- ====================================================================

-- 1. Create STUDENTS table
CREATE TABLE IF NOT EXISTS public."STUDENTS" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    phone TEXT,
    department TEXT,
    year TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create COLLEGES table
CREATE TABLE IF NOT EXISTS public."COLLEGES" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    location TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Seed default test college (test@college.com / 123456)
INSERT INTO public."COLLEGES" (name, email, password, location)
VALUES (
    'State Sports & Athletic Institute', 
    'test@college.com', 
    '123456', 
    'Main Campus Sports Complex'
)
ON CONFLICT (email) DO NOTHING;

-- 3. Create SPORTS table
CREATE TABLE IF NOT EXISTS public."SPORTS" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public."STUDENTS"(id) ON DELETE CASCADE,
    sport_name TEXT NOT NULL,
    skill_level TEXT NOT NULL, -- e.g., 'Beginner', 'Intermediate', 'Advanced', 'State Level', 'National'
    achievements TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Create TEAMS table
CREATE TABLE IF NOT EXISTS public."TEAMS" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public."STUDENTS"(id) ON DELETE CASCADE,
    college_id UUID REFERENCES public."COLLEGES"(id) ON DELETE SET NULL,
    sport_name TEXT NOT NULL,
    team_status TEXT NOT NULL DEFAULT 'Selected', -- 'Selected', 'Under Review', 'Reserve'
    practice_time TEXT NOT NULL, -- e.g., 'Mon-Fri 06:00 AM - 08:00 AM'
    gender TEXT DEFAULT NULL, -- 'Boys', 'Girls', or NULL for unassigned
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Migration for existing TEAMS table:
ALTER TABLE IF EXISTS public."TEAMS" ADD COLUMN IF NOT EXISTS gender TEXT DEFAULT NULL;
ALTER TABLE IF EXISTS public.teams ADD COLUMN IF NOT EXISTS gender TEXT DEFAULT NULL;

-- 5. Enable Row Level Security (RLS) policies for public anon access or custom rules
ALTER TABLE public."STUDENTS" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."COLLEGES" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SPORTS" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."TEAMS" ENABLE ROW LEVEL SECURITY;

-- Allow anon read/write for demo/API integration
CREATE POLICY "Allow public all access on STUDENTS" ON public."STUDENTS" FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public all access on COLLEGES" ON public."COLLEGES" FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public all access on SPORTS" ON public."SPORTS" FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public all access on TEAMS" ON public."TEAMS" FOR ALL USING (true) WITH CHECK (true);
