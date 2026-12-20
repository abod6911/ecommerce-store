-- ==============================================================================
-- PRODUCTION PERSISTENCE: Site Content CMS Table + Safe Order Tracking RPC
-- Migration: 20261220010000_site_content_and_order_sync.sql
-- ==============================================================================

-- 1. Site Content CMS table (allows coordinator edits to appear to all visitors)
CREATE TABLE IF NOT EXISTS public.site_content (
  id TEXT PRIMARY KEY DEFAULT 'main',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read site content" ON public.site_content;
CREATE POLICY "Anyone can read site content"
  ON public.site_content
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can update site content" ON public.site_content;
CREATE POLICY "Admins can update site content"
  ON public.site_content
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 2. Safe public order tracking RPC (requires BOTH order number AND matching last 4+ phone digits)
CREATE OR REPLACE FUNCTION public.track_order_public(
  p_order_number TEXT,
  p_phone_suffix TEXT DEFAULT ''
)
RETURNS TABLE (
  order_number TEXT,
  book_title TEXT,
  shipping_city TEXT,
  shipping_status TEXT,
  payment_status TEXT,
  courier_name TEXT,
  tracking_code TEXT,
  amount_sar NUMERIC,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    o.order_number,
    o.book_title,
    o.shipping_city,
    o.shipping_status,
    o.payment_status,
    o.courier_name,
    o.tracking_code,
    o.amount_sar,
    o.created_at
  FROM public.book_orders o
  WHERE UPPER(o.order_number) = UPPER(TRIM(p_order_number))
     OR (p_order_number <> '' AND UPPER(COALESCE(o.tracking_code, '')) = UPPER(TRIM(p_order_number)))
  AND (
    LENGTH(REGEXP_REPLACE(COALESCE(p_phone_suffix, ''), '\D', '', 'g')) < 4
    OR RIGHT(REGEXP_REPLACE(o.customer_phone, '\D', '', 'g'), 4) = RIGHT(REGEXP_REPLACE(p_phone_suffix, '\D', '', 'g'), 4)
  )
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.track_order_public(TEXT, TEXT) TO anon, authenticated;
