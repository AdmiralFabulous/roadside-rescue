-- Roadside Rescue: Auth Fixes Migration
-- Run this in Supabase SQL Editor (Dashboard > SQL Editor)

-- ============================================
-- 1. Add INSERT policy for profiles table
-- This allows the trigger or fallback code to insert profiles
-- ============================================
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

CREATE POLICY "Users can insert own profile" 
  ON public.profiles FOR INSERT 
  WITH CHECK (auth.uid() = id);

-- ============================================
-- 2. Update trigger to capture name from user metadata
-- This ensures the name is saved during signup
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name)
  VALUES (
    NEW.id, 
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- Verification: Check the policy was created
-- ============================================
-- SELECT * FROM pg_policies WHERE tablename = 'profiles';

