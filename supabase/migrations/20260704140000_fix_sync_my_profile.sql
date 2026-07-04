-- Fix: current_role is a PostgreSQL built-in (returns "postgres"), not our variable.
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
