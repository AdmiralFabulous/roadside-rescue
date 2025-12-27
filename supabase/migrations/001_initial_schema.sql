-- Roadside Rescue Database Schema
-- Run this in Supabase SQL Editor

-- Enable PostGIS for geospatial queries
CREATE EXTENSION IF NOT EXISTS postgis;

-- ============================================
-- USERS TABLE (profiles linked to auth.users)
-- ============================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  name TEXT,
  phone TEXT,
  avatar_url TEXT,
  verified BOOLEAN DEFAULT FALSE,
  verification_type TEXT, -- 'email', 'phone', 'id'
  reputation INTEGER DEFAULT 0,
  helps_given INTEGER DEFAULT 0,
  helps_received INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- ALERTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID REFERENCES public.profiles(id),
  responder_id UUID REFERENCES public.profiles(id),
  type TEXT NOT NULL CHECK (type IN ('flat_tyre', 'dead_battery', 'out_of_petrol', 'custom', 'travel_needed', 'travel_offered')),
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
  location GEOGRAPHY(POINT, 4326),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Spatial index for efficient location queries
CREATE INDEX IF NOT EXISTS alerts_location_idx ON public.alerts USING GIST(location);
CREATE INDEX IF NOT EXISTS alerts_status_idx ON public.alerts(status);
CREATE INDEX IF NOT EXISTS alerts_requester_idx ON public.alerts(requester_id);

-- ============================================
-- CONVERSATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID REFERENCES public.alerts(id),
  requester_id UUID REFERENCES public.profiles(id),
  responder_id UUID REFERENCES public.profiles(id),
  last_message TEXT,
  last_message_at TIMESTAMP WITH TIME ZONE,
  unread_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS conversations_requester_idx ON public.conversations(requester_id);
CREATE INDEX IF NOT EXISTS conversations_responder_idx ON public.conversations(responder_id);

-- ============================================
-- MESSAGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS messages_conversation_idx ON public.messages(conversation_id);

-- ============================================
-- TRAVEL POSTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.travel_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id),
  type TEXT NOT NULL CHECK (type IN ('travel_needed', 'travel_offered')),
  origin TEXT NOT NULL,
  origin_location GEOGRAPHY(POINT, 4326),
  destination TEXT NOT NULL,
  destination_location GEOGRAPHY(POINT, 4326),
  departure_time TIMESTAMP WITH TIME ZONE,
  description TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'matched', 'completed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- CONTACTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, contact_id)
);

-- ============================================
-- REVIEWS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id UUID REFERENCES public.profiles(id),
  reviewed_id UUID REFERENCES public.profiles(id),
  alert_id UUID REFERENCES public.alerts(id),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  help_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS reviews_reviewed_idx ON public.reviews(reviewed_id);

-- ============================================
-- RPC FUNCTION: Get Nearby Alerts
-- ============================================
CREATE OR REPLACE FUNCTION public.get_nearby_alerts(
  user_lat FLOAT,
  user_long FLOAT,
  radius_meters INT DEFAULT 160934 -- 100 miles
)
RETURNS TABLE (
  id UUID,
  requester_id UUID,
  responder_id UUID,
  type TEXT,
  status TEXT,
  description TEXT,
  distance FLOAT,
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.id,
    a.requester_id,
    a.responder_id,
    a.type,
    a.status,
    a.description,
    ST_Distance(
      a.location::geography,
      ST_SetSRID(ST_MakePoint(user_long, user_lat), 4326)::geography
    ) as distance,
    a.created_at
  FROM public.alerts a
  WHERE a.status = 'open'
    AND ST_DWithin(
      a.location::geography,
      ST_SetSRID(ST_MakePoint(user_long, user_lat), 4326)::geography,
      radius_meters
    )
  ORDER BY distance;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

-- Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone" 
  ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" 
  ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Alerts
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Alerts are viewable by everyone" 
  ON public.alerts FOR SELECT USING (true);

CREATE POLICY "Users can insert own alerts" 
  ON public.alerts FOR INSERT WITH CHECK (auth.uid() = requester_id);

CREATE POLICY "Users can update own alerts or accepted alerts" 
  ON public.alerts FOR UPDATE USING (
    auth.uid() = requester_id OR auth.uid() = responder_id
  );

-- Conversations
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own conversations" 
  ON public.conversations FOR SELECT USING (
    auth.uid() = requester_id OR auth.uid() = responder_id
  );

CREATE POLICY "Users can insert conversations" 
  ON public.conversations FOR INSERT WITH CHECK (
    auth.uid() = requester_id OR auth.uid() = responder_id
  );

-- Messages
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages in their conversations" 
  ON public.messages FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
      AND (c.requester_id = auth.uid() OR c.responder_id = auth.uid())
    )
  );

CREATE POLICY "Users can send messages" 
  ON public.messages FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- Reviews
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviews are viewable by everyone" 
  ON public.reviews FOR SELECT USING (true);

CREATE POLICY "Users can create reviews" 
  ON public.reviews FOR INSERT WITH CHECK (auth.uid() = reviewer_id);

-- Contacts
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own contacts" 
  ON public.contacts FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own contacts" 
  ON public.contacts FOR ALL USING (auth.uid() = user_id);

-- Travel Posts
ALTER TABLE public.travel_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Travel posts are viewable by everyone" 
  ON public.travel_posts FOR SELECT USING (true);

CREATE POLICY "Users can manage own travel posts" 
  ON public.travel_posts FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- ENABLE REALTIME
-- ============================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.alerts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
