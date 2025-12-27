-- Price Agreements Table for Phase 7
-- Run this in Supabase SQL Editor

-- ============================================
-- PRICE AGREEMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.price_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID REFERENCES public.alerts(id) ON DELETE CASCADE,
  requester_id UUID REFERENCES public.profiles(id),
  helper_id UUID REFERENCES public.profiles(id),
  proposed_price DECIMAL(10,2) NOT NULL,
  agreed_price DECIMAL(10,2),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'counter')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS price_agreements_alert_idx ON public.price_agreements(alert_id);

-- Row Level Security
ALTER TABLE public.price_agreements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own price agreements" 
  ON public.price_agreements FOR SELECT USING (
    auth.uid() = requester_id OR auth.uid() = helper_id
  );

CREATE POLICY "Users can create price agreements" 
  ON public.price_agreements FOR INSERT WITH CHECK (
    auth.uid() = requester_id OR auth.uid() = helper_id
  );

CREATE POLICY "Users can update their own price agreements" 
  ON public.price_agreements FOR UPDATE USING (
    auth.uid() = requester_id OR auth.uid() = helper_id
  );

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.price_agreements;
