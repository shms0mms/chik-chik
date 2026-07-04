-- Роли: admin (полный доступ) и barber (клиенты + стрижки, без удаления)

DO $$ BEGIN
  CREATE TYPE app_role AS ENUM ('admin', 'barber');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'barber',
  email TEXT,
  name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

DROP POLICY IF EXISTS "profiles_select" ON profiles;
DROP POLICY IF EXISTS "profiles_update_admin" ON profiles;
DROP POLICY IF EXISTS "profiles_insert_admin" ON profiles;
DROP POLICY IF EXISTS "profiles_delete_admin" ON profiles;

CREATE POLICY "profiles_select" ON profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_update_admin" ON profiles
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "profiles_insert_admin" ON profiles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "profiles_delete_admin" ON profiles
  FOR DELETE TO authenticated
  USING (public.is_admin() AND id <> auth.uid());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role, email, name)
  VALUES (NEW.id, 'barber', NEW.email, '')
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- services / employees / payment_methods: чтение всем, изменения только admin
DROP POLICY IF EXISTS "services_auth" ON services;
DROP POLICY IF EXISTS "employees_auth" ON employees;
DROP POLICY IF EXISTS "payment_methods_auth" ON payment_methods;
DROP POLICY IF EXISTS "services_select" ON services;
DROP POLICY IF EXISTS "services_admin_write" ON services;
DROP POLICY IF EXISTS "employees_select" ON employees;
DROP POLICY IF EXISTS "employees_admin_write" ON employees;
DROP POLICY IF EXISTS "payment_methods_select" ON payment_methods;
DROP POLICY IF EXISTS "payment_methods_admin_write" ON payment_methods;

CREATE POLICY "services_select" ON services FOR SELECT TO authenticated USING (true);
CREATE POLICY "services_admin_write" ON services FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "employees_select" ON employees FOR SELECT TO authenticated USING (true);
CREATE POLICY "employees_admin_write" ON employees FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "payment_methods_select" ON payment_methods FOR SELECT TO authenticated USING (true);
CREATE POLICY "payment_methods_admin_write" ON payment_methods FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- clients: добавление всем, удаление только admin
DROP POLICY IF EXISTS "clients_auth" ON clients;
DROP POLICY IF EXISTS "clients_select" ON clients;
DROP POLICY IF EXISTS "clients_insert" ON clients;
DROP POLICY IF EXISTS "clients_update" ON clients;
DROP POLICY IF EXISTS "clients_delete_admin" ON clients;

CREATE POLICY "clients_select" ON clients FOR SELECT TO authenticated USING (true);
CREATE POLICY "clients_insert" ON clients FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "clients_update" ON clients FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "clients_delete_admin" ON clients FOR DELETE TO authenticated USING (public.is_admin());

-- visits: добавление всем, удаление только admin
DROP POLICY IF EXISTS "visits_auth" ON visits;
DROP POLICY IF EXISTS "visits_select" ON visits;
DROP POLICY IF EXISTS "visits_insert" ON visits;
DROP POLICY IF EXISTS "visits_update" ON visits;
DROP POLICY IF EXISTS "visits_delete_admin" ON visits;

CREATE POLICY "visits_select" ON visits FOR SELECT TO authenticated USING (true);
CREATE POLICY "visits_insert" ON visits FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "visits_update" ON visits FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "visits_delete_admin" ON visits FOR DELETE TO authenticated USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.sync_my_profile()
RETURNS app_role
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_email TEXT;
  profile_role app_role;
BEGIN
  SELECT email INTO user_email FROM auth.users WHERE id = auth.uid();
  SELECT role INTO profile_role FROM profiles WHERE id = auth.uid();

  IF profile_role IS NULL THEN
    INSERT INTO profiles (id, role, email, name)
    VALUES (auth.uid(), 'barber', user_email, '')
    ON CONFLICT (id) DO NOTHING;
    SELECT role INTO profile_role FROM profiles WHERE id = auth.uid();
  ELSE
    UPDATE profiles SET email = user_email WHERE id = auth.uid();
  END IF;

  RETURN COALESCE(profile_role, 'barber'::app_role);
END;
$$;

NOTIFY pgrst, 'reload schema';
