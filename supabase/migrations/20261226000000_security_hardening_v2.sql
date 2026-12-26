-- ==============================================================================
-- SECURITY HARDENING V2: Mandatory Phone Verification in Order Tracking + Safe Inserts
-- Migration: 20261226000000_security_hardening_v2.sql
-- ==============================================================================

-- 1. Replace public order tracking RPC:
--    - Fixes SQL operator precedence parentheses bug
--    - Requires BOTH order/tracking number AND last 4 digits of customer phone
--    - Never exposes customer_name, customer_phone, customer_email, or shipping_address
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
DECLARE
  v_query TEXT := UPPER(TRIM(COALESCE(p_order_number, '')));
  v_suffix TEXT := RIGHT(REGEXP_REPLACE(COALESCE(p_phone_suffix, ''), '\D', '', 'g'), 4);
BEGIN
  IF LENGTH(v_query) < 4 OR LENGTH(v_suffix) < 4 THEN
    RETURN;
  END IF;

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
  WHERE (
      UPPER(o.order_number) = v_query
      OR UPPER(COALESCE(o.tracking_code, '')) = v_query
    )
    AND RIGHT(REGEXP_REPLACE(COALESCE(o.customer_phone, ''), '\D', '', 'g'), 4) = v_suffix
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.track_order_public(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_order_public(TEXT, TEXT) TO anon, authenticated;

-- 2. Tighten public INSERT policies so callers cannot forge paid/delivered orders
DROP POLICY IF EXISTS "Anyone can create a book order" ON public.book_orders;
DROP POLICY IF EXISTS "Public can insert book orders" ON public.book_orders;
CREATE POLICY "Public can insert pending book orders"
  ON public.book_orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    payment_status = 'pending'
    AND shipping_status = 'processing'
    AND amount_sar >= 0
    AND quantity >= 1
    AND quantity <= 50
  );

DROP POLICY IF EXISTS "Anyone can create a consultation booking" ON public.consultation_bookings;
DROP POLICY IF EXISTS "Public can insert consultation bookings" ON public.consultation_bookings;
CREATE POLICY "Public can insert pending consultation bookings"
  ON public.consultation_bookings
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    payment_status = 'pending'
    AND status = 'upcoming'
    AND price_sar >= 0
  );
