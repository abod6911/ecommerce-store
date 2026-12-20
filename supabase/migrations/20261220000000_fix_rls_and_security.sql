-- ==============================================================================
-- SECURITY HARDENING MIGRATION: Fix RLS PII Leak, Privilege Escalation & Admin Helper
-- Migration: 20261220000000_fix_rls_and_security.sql
-- ==============================================================================

-- 1. Never trust user-controlled raw_user_meta_data for roles on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'مشترك جديد'),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    CASE
      WHEN (NEW.raw_app_meta_data->>'role') IN ('admin', 'super_admin', 'vip_client')
        THEN NEW.raw_app_meta_data->>'role'
      ELSE 'customer'
    END
  )
  ON CONFLICT (id) DO UPDATE
  SET
    full_name = EXCLUDED.full_name,
    phone = CASE WHEN EXCLUDED.phone <> '' THEN EXCLUDED.phone ELSE public.profiles.phone END,
    updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

-- 2. Upgrade is_admin() to recognize both admin and super_admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'super_admin') OR
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid()) AND role IN ('admin', 'super_admin')
    ),
    false
  );
$$;

-- 3. Prevent users from escalating their own role via UPDATE on public.profiles
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

CREATE POLICY "Users can update their own profile without changing role"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK (
    (SELECT auth.uid()) = id
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
  );

-- 4. CRITICAL FIX: Remove `auth.uid() IS NULL` PII leak on book_orders & consultation_bookings
DROP POLICY IF EXISTS "Users can view own orders" ON public.book_orders;
DROP POLICY IF EXISTS "Customers can select their own orders" ON public.book_orders;
CREATE POLICY "Customers can select their own orders"
  ON public.book_orders
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can view own bookings" ON public.consultation_bookings;
DROP POLICY IF EXISTS "Customers can select their own bookings" ON public.consultation_bookings;
CREATE POLICY "Customers can select their own bookings"
  ON public.consultation_bookings
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_admin());

-- 5. Enforce admin-only access using safe is_admin() helper
DROP POLICY IF EXISTS "Admins have full access to book orders" ON public.book_orders;
CREATE POLICY "Admins have full access to book orders"
  ON public.book_orders
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins have full access to consultation bookings" ON public.consultation_bookings;
CREATE POLICY "Admins have full access to consultation bookings"
  ON public.consultation_bookings
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can view telemetry logs" ON public.customer_activity_logs;
CREATE POLICY "Admins can view telemetry logs"
  ON public.customer_activity_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());
