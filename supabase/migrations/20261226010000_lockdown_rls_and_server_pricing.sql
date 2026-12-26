-- ==============================================================================
-- SECURITY LOCKDOWN: Drop ALL Legacy Open INSERT Policies, Enforce Server Pricing
-- Migration: 20261226010000_lockdown_rls_and_server_pricing.sql
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Drop ALL legacy permissive INSERT policies by exact historical names
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Anon can create orders with valid data" ON public.book_orders;
DROP POLICY IF EXISTS "Authenticated users can create orders" ON public.book_orders;
DROP POLICY IF EXISTS "Anyone can create book orders" ON public.book_orders;
DROP POLICY IF EXISTS "Anyone can create a book order" ON public.book_orders;
DROP POLICY IF EXISTS "Public can insert book orders" ON public.book_orders;
DROP POLICY IF EXISTS "Public can insert pending book orders" ON public.book_orders;

DROP POLICY IF EXISTS "Anon can create bookings" ON public.consultation_bookings;
DROP POLICY IF EXISTS "Customers can create consultation bookings" ON public.consultation_bookings;
DROP POLICY IF EXISTS "Anyone can create consultation bookings" ON public.consultation_bookings;
DROP POLICY IF EXISTS "Anyone can create a consultation booking" ON public.consultation_bookings;
DROP POLICY IF EXISTS "Public can insert consultation bookings" ON public.consultation_bookings;
DROP POLICY IF EXISTS "Public can insert pending consultation bookings" ON public.consultation_bookings;

DROP POLICY IF EXISTS "Service role and system can insert audit logs" ON public.security_audit_logs;
DROP POLICY IF EXISTS "Super admins can insert audit logs" ON public.security_audit_logs;

DROP POLICY IF EXISTS "Anyone can log telemetry" ON public.customer_activity_logs;
DROP POLICY IF EXISTS "Admins can insert telemetry logs" ON public.customer_activity_logs;

-- ------------------------------------------------------------------------------
-- 2. Restrict direct writes (no anon/customer INSERT on orders or bookings)
--    Public submissions MUST go through the SECURITY DEFINER RPCs below.
-- ------------------------------------------------------------------------------
CREATE POLICY "Super admins can insert audit logs"
  ON public.security_audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid()) AND role = 'super_admin'
    )
  );

CREATE POLICY "Admins can insert telemetry logs"
  ON public.customer_activity_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 3. Safe defaults & quantity bounds
-- ------------------------------------------------------------------------------
ALTER TABLE public.book_orders
  ALTER COLUMN payment_status SET DEFAULT 'pending';

ALTER TABLE public.consultation_bookings
  ALTER COLUMN payment_status SET DEFAULT 'pending';

ALTER TABLE public.book_orders
  DROP CONSTRAINT IF EXISTS book_orders_quantity_check;

ALTER TABLE public.book_orders
  ADD CONSTRAINT book_orders_quantity_check
  CHECK (quantity >= 1 AND quantity <= 50);

-- ------------------------------------------------------------------------------
-- 4. RPC #1: create_book_order_public (Server Pricing + Rate Limit + Pending)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_book_order_public(
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_email TEXT DEFAULT NULL,
  p_shipping_city TEXT DEFAULT 'جدة',
  p_shipping_address TEXT DEFAULT '',
  p_book_title TEXT DEFAULT '',
  p_items JSONB DEFAULT '[]'::jsonb,
  p_quantity INTEGER DEFAULT 1,
  p_payment_method TEXT DEFAULT 'cod',
  p_notes TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  order_number TEXT,
  tracking_code TEXT,
  amount_sar NUMERIC,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT := LEFT(TRIM(COALESCE(p_customer_name, '')), 120);
  v_phone TEXT := LEFT(REGEXP_REPLACE(COALESCE(p_customer_phone, ''), '\D', '', 'g'), 15);
  v_email TEXT := NULLIF(LOWER(LEFT(TRIM(COALESCE(p_customer_email, '')), 160)), '');
  v_city TEXT := LEFT(COALESCE(NULLIF(TRIM(p_shipping_city), ''), 'جدة'), 60);
  v_address TEXT := LEFT(TRIM(COALESCE(p_shipping_address, '')), 250);
  v_title TEXT := LEFT(COALESCE(NULLIF(TRIM(p_book_title), ''), 'طلب من متجر أحمد الشوا'), 250);
  v_notes TEXT := NULLIF(LEFT(TRIM(COALESCE(p_notes, '')), 400), '');
  v_payment_method TEXT := LOWER(TRIM(COALESCE(p_payment_method, 'cod')));
  v_recent_count INTEGER := 0;
  v_site_data JSONB := '{}'::jsonb;
  v_item JSONB;
  v_item_id TEXT;
  v_item_qty INTEGER;
  v_unit_price NUMERIC;
  v_total_sar NUMERIC := 0;
  v_total_qty INTEGER := 0;
  v_default_book_price NUMERIC := 50;
  v_order_number TEXT;
  v_tracking_code TEXT;
  v_courier TEXT;
  v_created public.book_orders%ROWTYPE;
BEGIN
  IF v_name = '' OR LENGTH(v_phone) < 9 OR v_address = '' THEN
    RAISE EXCEPTION 'INVALID_ORDER_INPUT';
  END IF;

  IF v_payment_method NOT IN ('mada', 'apple_pay', 'credit_card', 'bank_transfer', 'cod') THEN
    v_payment_method := 'cod';
  END IF;

  -- Rate limit: max 3 orders per phone or email in 10 minutes
  SELECT COUNT(*) INTO v_recent_count
  FROM public.book_orders o
  WHERE o.created_at > (timezone('utc'::text, now()) - INTERVAL '10 minutes')
    AND (
      REGEXP_REPLACE(COALESCE(o.customer_phone, ''), '\D', '', 'g') = v_phone
      OR (v_email IS NOT NULL AND LOWER(COALESCE(o.customer_email, '')) = v_email)
    );

  IF v_recent_count >= 3 THEN
    RAISE EXCEPTION 'RATE_LIMIT_EXCEEDED';
  END IF;

  -- Load authoritative catalog prices from site_content
  SELECT sc.data INTO v_site_data
  FROM public.site_content sc
  WHERE sc.id = 'main'
  LIMIT 1;

  IF v_site_data IS NULL THEN
    v_site_data := '{}'::jsonb;
  END IF;

  SELECT COALESCE(NULLIF((v_site_data->'books'->0->>'price')::numeric, 0), 50)
    INTO v_default_book_price;

  IF jsonb_typeof(p_items) = 'array' AND jsonb_array_length(p_items) > 0 THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
      v_item_id := COALESCE(v_item->>'id', '');
      v_item_qty := LEAST(50, GREATEST(1, COALESCE(FLOOR((v_item->>'quantity')::numeric)::integer, 1)));
      v_unit_price := NULL;

      SELECT (elem->>'price')::numeric INTO v_unit_price
      FROM jsonb_array_elements(COALESCE(v_site_data->'books', '[]'::jsonb)) elem
      WHERE elem->>'id' = v_item_id
      LIMIT 1;

      IF v_unit_price IS NULL THEN
        SELECT (elem->>'price')::numeric INTO v_unit_price
        FROM jsonb_array_elements(COALESCE(v_site_data->'courses', '[]'::jsonb)) elem
        WHERE elem->>'id' = v_item_id
        LIMIT 1;
      END IF;

      IF v_unit_price IS NULL OR v_unit_price < 0 THEN
        v_unit_price := 50;
      END IF;

      v_total_sar := v_total_sar + (v_unit_price * v_item_qty);
      v_total_qty := v_total_qty + v_item_qty;
    END LOOP;
    v_total_qty := LEAST(50, GREATEST(1, v_total_qty));
  ELSE
    v_total_qty := LEAST(50, GREATEST(1, COALESCE(p_quantity, 1)));
    v_total_sar := v_default_book_price * v_total_qty;
  END IF;

  v_total_sar := GREATEST(0, ROUND(v_total_sar, 2));
  v_order_number := 'SHW-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', '') FROM 1 FOR 6));
  v_tracking_code := 'TRK-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', '') FROM 7 FOR 8));
  v_courier := CASE WHEN v_city = 'جدة' THEN 'LOCAL_DRIVER' ELSE 'SMSA' END;

  INSERT INTO public.book_orders (
    order_number,
    user_id,
    customer_name,
    customer_phone,
    customer_email,
    shipping_city,
    shipping_address,
    book_title,
    quantity,
    amount_sar,
    payment_method,
    payment_status,
    shipping_status,
    courier_name,
    tracking_code,
    notes
  )
  VALUES (
    v_order_number,
    auth.uid(),
    v_name,
    v_phone,
    v_email,
    v_city,
    v_address,
    v_title,
    v_total_qty,
    v_total_sar,
    v_payment_method,
    'pending',
    'processing',
    v_courier,
    v_tracking_code,
    v_notes
  )
  RETURNING * INTO v_created;

  INSERT INTO public.customer_activity_logs (user_id, event_type, metadata, ip_address)
  VALUES (
    auth.uid(),
    'book_order_created',
    jsonb_build_object(
      'orderNumber', v_created.order_number,
      'amountSar', v_created.amount_sar,
      'city', v_created.shipping_city
    ),
    'rpc'
  );

  RETURN QUERY
  SELECT
    v_created.id,
    v_created.order_number,
    v_created.tracking_code,
    v_created.amount_sar,
    v_created.created_at;
END;
$$;

REVOKE ALL ON FUNCTION public.create_book_order_public(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, INTEGER, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_book_order_public(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, INTEGER, TEXT, TEXT) TO anon, authenticated;

-- ------------------------------------------------------------------------------
-- 5. RPC #2: create_consultation_public (Server Pricing + Rate Limit + Pending)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_consultation_public(
  p_client_name TEXT,
  p_client_phone TEXT,
  p_client_email TEXT DEFAULT NULL,
  p_session_type TEXT DEFAULT 'in_person_jeddah',
  p_session_date DATE DEFAULT CURRENT_DATE,
  p_time_slot TEXT DEFAULT '',
  p_extra_hours INTEGER DEFAULT 0,
  p_payment_method TEXT DEFAULT 'whatsapp',
  p_intake_data JSONB DEFAULT '{}'::jsonb
)
RETURNS TABLE (
  id UUID,
  price_sar NUMERIC,
  session_type TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT := LEFT(TRIM(COALESCE(p_client_name, '')), 120);
  v_phone TEXT := LEFT(REGEXP_REPLACE(COALESCE(p_client_phone, ''), '\D', '', 'g'), 15);
  v_email TEXT := NULLIF(LOWER(LEFT(TRIM(COALESCE(p_client_email, '')), 160)), '');
  v_session_type TEXT := CASE
    WHEN LOWER(COALESCE(p_session_type, '')) LIKE '%online%'
      OR LOWER(COALESCE(p_session_type, '')) LIKE '%zoom%'
    THEN 'online_zoom'
    ELSE 'in_person_jeddah'
  END;
  v_slot TEXT := LEFT(TRIM(COALESCE(p_time_slot, '')), 30);
  v_extra_hours INTEGER := LEAST(8, GREATEST(0, COALESCE(p_extra_hours, 0)));
  v_payment_method TEXT := LEFT(COALESCE(NULLIF(TRIM(p_payment_method), ''), 'whatsapp'), 30);
  v_recent_count INTEGER := 0;
  v_site_data JSONB := '{}'::jsonb;
  v_base_price NUMERIC := 800;
  v_extra_rate NUMERIC := 200;
  v_price_sar NUMERIC := 800;
  v_created public.consultation_bookings%ROWTYPE;
BEGIN
  IF v_name = '' OR LENGTH(v_phone) < 9 THEN
    RAISE EXCEPTION 'INVALID_BOOKING_INPUT';
  END IF;

  -- Rate limit: max 3 bookings per phone or email in 10 minutes
  SELECT COUNT(*) INTO v_recent_count
  FROM public.consultation_bookings b
  WHERE b.created_at > (timezone('utc'::text, now()) - INTERVAL '10 minutes')
    AND (
      REGEXP_REPLACE(COALESCE(b.client_phone, ''), '\D', '', 'g') = v_phone
      OR (v_email IS NOT NULL AND LOWER(COALESCE(b.client_email, '')) = v_email)
    );

  IF v_recent_count >= 3 THEN
    RAISE EXCEPTION 'RATE_LIMIT_EXCEEDED';
  END IF;

  -- Load authoritative consultation pricing from site_content
  SELECT sc.data INTO v_site_data
  FROM public.site_content sc
  WHERE sc.id = 'main'
  LIMIT 1;

  IF v_site_data IS NOT NULL THEN
    v_base_price := GREATEST(0, COALESCE((v_site_data->'consultationPricing'->>'basePrice')::numeric, 800));
    v_extra_rate := GREATEST(0, COALESCE((v_site_data->'consultationPricing'->>'extraHourPrice')::numeric, 200));
  END IF;

  v_price_sar := ROUND(v_base_price + (v_extra_hours * v_extra_rate), 2);

  INSERT INTO public.consultation_bookings (
    user_id,
    client_name,
    client_phone,
    client_email,
    session_type,
    session_date,
    time_slot,
    price_sar,
    payment_status,
    payment_method,
    zoom_url,
    status,
    intake_data
  )
  VALUES (
    auth.uid(),
    v_name,
    v_phone,
    v_email,
    v_session_type,
    COALESCE(p_session_date, CURRENT_DATE),
    v_slot,
    v_price_sar,
    'pending',
    v_payment_method,
    NULL,
    'upcoming',
    COALESCE(p_intake_data, '{}'::jsonb)
  )
  RETURNING * INTO v_created;

  INSERT INTO public.customer_activity_logs (user_id, event_type, metadata, ip_address)
  VALUES (
    auth.uid(),
    'consultation_booked',
    jsonb_build_object(
      'bookingId', v_created.id,
      'sessionType', v_created.session_type,
      'priceSar', v_created.price_sar
    ),
    'rpc'
  );

  RETURN QUERY
  SELECT
    v_created.id,
    v_created.price_sar,
    v_created.session_type,
    v_created.created_at;
END;
$$;

REVOKE ALL ON FUNCTION public.create_consultation_public(TEXT, TEXT, TEXT, TEXT, DATE, TEXT, INTEGER, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_consultation_public(TEXT, TEXT, TEXT, TEXT, DATE, TEXT, INTEGER, TEXT, JSONB) TO anon, authenticated;
