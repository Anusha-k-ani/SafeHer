-- Create a public-only profile whenever Supabase Auth creates a user.
-- User metadata is editable and is never used to set the authorization role.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  metadata jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  display_name text;
  username text;
BEGIN
  display_name := LEFT(
    COALESCE(
      NULLIF(BTRIM(metadata ->> 'display_name'), ''),
      NULLIF(SPLIT_PART(COALESCE(NEW.email, ''), '@', 1), ''),
      'Citizen'
    ),
    80
  );
  username := NULLIF(LOWER(BTRIM(metadata ->> 'username')), '');

  -- Treat metadata as untrusted. The signup API applies the same validation.
  IF username IS NOT NULL AND username !~ '^[a-z0-9_]{3,24}$' THEN
    username := NULL;
  END IF;

  INSERT INTO public.profiles (id, display_name, role, username)
  VALUES (NEW.id, display_name, 'public'::public.app_role, username)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();
