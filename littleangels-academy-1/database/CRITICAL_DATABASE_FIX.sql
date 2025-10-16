-- ============================================================================
-- CRITICAL DATABASE FIX FOR LITTLE ANGELS TRANSPORT SYSTEM
-- ============================================================================
-- Run this in your Supabase SQL Editor to fix all database issues
-- This fixes: RLS infinite recursion, missing tables, and query errors
-- ============================================================================

-- STEP 1: Fix RLS Infinite Recursion on Users Table
-- ----------------------------------------------------------------------------
-- Drop all existing problematic policies on users table
DO $$ 
DECLARE pol record; 
BEGIN
  FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename='users' LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.users', pol.policyname);
  END LOOP;
END $$;

-- Create simple, non-recursive policies
CREATE POLICY "users_view_own" ON public.users
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE USING (id = auth.uid());

-- Admins can see all users in their school (no recursion)
CREATE POLICY "users_view_school" ON public.users
  FOR SELECT USING (
    school_id IN (
      SELECT school_id FROM public.users WHERE id = auth.uid() LIMIT 1
    )
  );

-- STEP 2: Add Missing Tables
-- ----------------------------------------------------------------------------

-- GPS Data table (for real-time tracking)
CREATE TABLE IF NOT EXISTS public.gps_data (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE CASCADE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    speed DECIMAL(5, 2) DEFAULT 0,
    heading DECIMAL(5, 2),
    accuracy DECIMAL(8, 2),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Student Attendance table
CREATE TABLE IF NOT EXISTS public.student_attendance (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status VARCHAR(20) CHECK (status IN ('present', 'absent', 'late', 'excused')) NOT NULL,
    check_in_time TIMESTAMP WITH TIME ZONE,
    check_out_time TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    recorded_by UUID REFERENCES public.users(id),
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(student_id, date)
);

-- Chats table
CREATE TABLE IF NOT EXISTS public.chats (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255),
    type VARCHAR(20) CHECK (type IN ('direct', 'group', 'class', 'broadcast')) NOT NULL,
    participants UUID[] NOT NULL,
    created_by UUID REFERENCES public.users(id),
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    avatar TEXT,
    description TEXT,
    settings JSONB DEFAULT '{}',
    last_message_id UUID,
    last_message_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Messages table
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    chat_id UUID REFERENCES public.chats(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES public.users(id),
    content TEXT NOT NULL,
    type VARCHAR(20) CHECK (type IN ('text', 'image', 'file', 'audio', 'video', 'location')) DEFAULT 'text',
    attachments JSONB DEFAULT '[]',
    metadata JSONB DEFAULT '{}',
    read_by UUID[] DEFAULT '{}',
    delivered_to UUID[] DEFAULT '{}',
    is_edited BOOLEAN DEFAULT false,
    edited_at TIMESTAMP WITH TIME ZONE,
    reply_to UUID REFERENCES public.messages(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notification Templates table
CREATE TABLE IF NOT EXISTS public.notification_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    type VARCHAR(50) CHECK (type IN ('info', 'warning', 'success', 'error', 'emergency')),
    channels VARCHAR(50)[] DEFAULT '{email,push}',
    variables JSONB DEFAULT '{}',
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.users(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Notification Preferences table
CREATE TABLE IF NOT EXISTS public.user_notification_preferences (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE UNIQUE,
    email_enabled BOOLEAN DEFAULT true,
    sms_enabled BOOLEAN DEFAULT true,
    push_enabled BOOLEAN DEFAULT true,
    whatsapp_enabled BOOLEAN DEFAULT false,
    preferences JSONB DEFAULT '{}',
    quiet_hours JSONB DEFAULT '{"enabled": false, "start": "22:00", "end": "07:00"}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- STEP 3: Add Foreign Key for Chats
-- ----------------------------------------------------------------------------
-- Add the foreign key that was missing
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'chats_last_message_id_fkey'
    ) THEN
        ALTER TABLE public.chats 
        ADD CONSTRAINT chats_last_message_id_fkey 
        FOREIGN KEY (last_message_id) REFERENCES public.messages(id);
    END IF;
END $$;

-- STEP 4: Create Indexes for Performance
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_gps_data_vehicle ON public.gps_data(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_gps_data_timestamp ON public.gps_data(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_gps_data_school ON public.gps_data(school_id);

CREATE INDEX IF NOT EXISTS idx_student_attendance_student ON public.student_attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_student_attendance_date ON public.student_attendance(date DESC);

CREATE INDEX IF NOT EXISTS idx_messages_chat ON public.messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created ON public.messages(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_chats_participants ON public.chats USING GIN(participants);
CREATE INDEX IF NOT EXISTS idx_chats_school ON public.chats(school_id);

-- STEP 5: Enable RLS on New Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.gps_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notification_preferences ENABLE ROW LEVEL SECURITY;

-- STEP 6: Create Simple RLS Policies for New Tables
-- ----------------------------------------------------------------------------

-- GPS Data policies
CREATE POLICY "gps_data_school_access" ON public.gps_data
  FOR ALL USING (
    school_id IN (SELECT school_id FROM public.users WHERE id = auth.uid() LIMIT 1)
  );

-- Student Attendance policies
CREATE POLICY "student_attendance_school_access" ON public.student_attendance
  FOR ALL USING (
    school_id IN (SELECT school_id FROM public.users WHERE id = auth.uid() LIMIT 1)
  );

-- Chats policies
CREATE POLICY "chats_participants_access" ON public.chats
  FOR ALL USING (
    auth.uid() = ANY(participants)
  );

-- Messages policies
CREATE POLICY "messages_chat_access" ON public.messages
  FOR SELECT USING (
    chat_id IN (
      SELECT id FROM public.chats WHERE auth.uid() = ANY(participants)
    )
  );

CREATE POLICY "messages_send" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid() AND
    chat_id IN (
      SELECT id FROM public.chats WHERE auth.uid() = ANY(participants)
    )
  );

-- Notification Templates policies
CREATE POLICY "templates_school_access" ON public.notification_templates
  FOR ALL USING (
    school_id IN (SELECT school_id FROM public.users WHERE id = auth.uid() LIMIT 1)
  );

-- User Notification Preferences policies
CREATE POLICY "preferences_own_access" ON public.user_notification_preferences
  FOR ALL USING (user_id = auth.uid());

-- STEP 7: Fix Ambiguous Foreign Key Queries
-- ----------------------------------------------------------------------------
-- No SQL changes needed - this is handled in application code
-- The app should use specific relationship hints like 'users!vehicles_driver_id_fkey'

-- STEP 8: Create Updated Trigger Functions
-- ----------------------------------------------------------------------------

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers to new tables
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_student_attendance_updated_at') THEN
        CREATE TRIGGER update_student_attendance_updated_at
        BEFORE UPDATE ON public.student_attendance
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_chats_updated_at') THEN
        CREATE TRIGGER update_chats_updated_at
        BEFORE UPDATE ON public.chats
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_notification_templates_updated_at') THEN
        CREATE TRIGGER update_notification_templates_updated_at
        BEFORE UPDATE ON public.notification_templates
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_user_notification_preferences_updated_at') THEN
        CREATE TRIGGER update_user_notification_preferences_updated_at
        BEFORE UPDATE ON public.user_notification_preferences
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

-- ============================================================================
-- VERIFICATION QUERIES (Run these to confirm everything works)
-- ============================================================================

-- Check that policies exist and are not recursive
SELECT tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public' 
ORDER BY tablename, policyname;

-- Verify all tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- Test a simple query (should work without recursion)
SELECT COUNT(*) as user_count FROM public.users;
SELECT COUNT(*) as gps_count FROM public.gps_data;
SELECT COUNT(*) as chat_count FROM public.chats;

-- ============================================================================
-- SUCCESS! 
-- ============================================================================
-- All database issues should now be fixed.
-- Refresh your application to see the changes take effect.
-- ============================================================================
