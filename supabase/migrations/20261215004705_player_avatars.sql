-- ════════════════════════════════════════════════════════════════════════════
-- Profile pictures (v0.78.0.0, Tāne 15 Dec 2026)
--
-- A player shows a photo, an AllSport icon, or their initial. Tāne's rules:
--   * an adult may upload a photo; a junior may only pick an icon, and no
--     junior photo is ever stored (the refusal is here, not only in the app);
--   * photos are public, like a name on the leaderboard;
--   * nobody approves a photo first; a head Kaiwhakawā removes a bad one.
--
-- The icon needs no schema: it is players.icon (already in players_public),
-- now 'event:<slug>' or 'domain:<number>' instead of an emoji. Old emoji
-- values are left alone and read as no icon (lib/avatar.ts).
--
-- The photo is a file in the public 'avatars' bucket at
-- '<player id>/<random id>.jpg', and one row in player_avatars naming it. The
-- row is the switch: no row, no photo, whatever files exist. players_public is
-- not touched, so no caller sweep.
--
-- Deploy the code first: every reader treats a missing table (PGRST205) as
-- "no photos yet".
-- ════════════════════════════════════════════════════════════════════════════

-- ── 1. The player a photo path belongs to ──────────────────────────────────
-- NULL for anything that is not exactly '<uuid>/<uuid>.jpg', so a policy can
-- call it on any name without a cast error.
CREATE OR REPLACE FUNCTION public.avatar_path_player(p_path text)
RETURNS uuid
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'
    THEN split_part(p_path, '/', 1)::uuid
  END
$$;

-- ── 2. Who may put up a photo for a player ─────────────────────────────────
-- Yourself or a child profile you manage, and only if that player is not a
-- junior. NOT can_log_for: that lets a head act for anyone, and a head only
-- ever removes. A junior is the Juniors division, anyone turning 16 or under
-- this NZ year (the roll_juniors rule), or a child profile with no birth date.
CREATE OR REPLACE FUNCTION public.avatar_photo_allowed(p_player_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND p_player_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM players p
    WHERE p.id = p_player_id
      AND (p.id = auth.uid() OR p.parent_id = auth.uid())
      AND coalesce(p.is_guest, false) = false
      AND coalesce(p.division, '') <> 'Juniors'
      AND NOT (p.parent_id IS NOT NULL AND p.date_of_birth IS NULL)
      AND (p.date_of_birth IS NULL
           OR date_part('year', (now() AT TIME ZONE 'Pacific/Auckland')::date)
              - date_part('year', p.date_of_birth) >= 17)
  )
$$;

-- Who may take a photo down: yourself, a parent, or a head.
CREATE OR REPLACE FUNCTION public.avatar_remove_allowed(p_player_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND p_player_id IS NOT NULL AND (
    p_player_id = auth.uid()
    OR public.is_judge()
    OR EXISTS (SELECT 1 FROM players WHERE id = p_player_id AND parent_id = auth.uid())
  )
$$;

REVOKE ALL ON FUNCTION public.avatar_photo_allowed(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.avatar_remove_allowed(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.avatar_photo_allowed(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.avatar_remove_allowed(uuid) TO authenticated;

-- ── 3. The bucket ──────────────────────────────────────────────────────────
-- Public read (Tāne: photos are public). The phone crops to a 256px square
-- JPEG before upload, a few tens of KB; 300 KB is the ceiling.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('avatars', 'avatars', true, 300000, ARRAY['image/jpeg'])
ON CONFLICT (id) DO UPDATE SET
  public = true, file_size_limit = 300000, allowed_mime_types = ARRAY['image/jpeg'];

DROP POLICY IF EXISTS avatars_insert ON storage.objects;
DROP POLICY IF EXISTS avatars_select ON storage.objects;
DROP POLICY IF EXISTS avatars_delete ON storage.objects;

CREATE POLICY avatars_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars'
    AND public.avatar_photo_allowed(public.avatar_path_player(name)));

-- The Storage API reads the row back on remove; the files are public anyway.
CREATE POLICY avatars_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars');

CREATE POLICY avatars_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars'
    AND public.avatar_remove_allowed(public.avatar_path_player(name)));
-- No UPDATE policy: a new photo is a new file name, so a cached old one can
-- never show under the new link.

-- ── 4. Which photo is showing ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.player_avatars (
  player_id  uuid PRIMARY KEY REFERENCES public.players(id) ON DELETE CASCADE,
  path       text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT player_avatars_path_own CHECK (public.avatar_path_player(path) = player_id)
);

ALTER TABLE public.player_avatars ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.player_avatars FROM anon, authenticated;
GRANT SELECT ON public.player_avatars TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.player_avatars TO authenticated;

DROP POLICY IF EXISTS player_avatars_read ON public.player_avatars;
DROP POLICY IF EXISTS player_avatars_insert ON public.player_avatars;
DROP POLICY IF EXISTS player_avatars_update ON public.player_avatars;
DROP POLICY IF EXISTS player_avatars_delete ON public.player_avatars;

CREATE POLICY player_avatars_read ON public.player_avatars FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY player_avatars_insert ON public.player_avatars FOR INSERT TO authenticated
  WITH CHECK (public.avatar_photo_allowed(player_id));
CREATE POLICY player_avatars_update ON public.player_avatars FOR UPDATE TO authenticated
  USING (public.avatar_photo_allowed(player_id))
  WITH CHECK (public.avatar_photo_allowed(player_id));
-- A head removes a bad photo here (and its file through the Storage API).
CREATE POLICY player_avatars_delete ON public.player_avatars FOR DELETE TO authenticated
  USING (public.avatar_remove_allowed(player_id));

-- ── 5. Erasure takes the photo too ─────────────────────────────────────────
-- The live definition (read from pg_proc 15 Dec 2026, the same as
-- 20261125231115) with one added step. The file itself cannot be deleted from
-- SQL (storage.protect_delete); the app removes it through the Storage API
-- before calling this, and without this row no screen links to it.
CREATE OR REPLACE FUNCTION public.delete_my_account(p_player_id uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_self    BOOLEAN;
  v_targets UUID[];
  v_target  UUID;
  v_names   TEXT[];
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501';
  END IF;

  v_target := COALESCE(p_player_id, auth.uid());

  -- Yourself, or a child profile you are the parent of. Nothing else.
  IF v_target <> auth.uid() AND NOT EXISTS (
    SELECT 1 FROM players WHERE id = v_target AND parent_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'you can only erase your own account or a child profile you manage'
      USING ERRCODE = '42501';
  END IF;

  -- ADDED 20261125231115: erasing yourself erases the children you manage
  -- first. They have no sign-in of their own; once yours is gone nobody could
  -- reach them (Tāne, 26 Nov 2026).
  v_self := v_target = auth.uid();
  v_targets := CASE WHEN v_self
    THEN ARRAY(SELECT id FROM players WHERE parent_id = auth.uid() ORDER BY id) || v_target
    ELSE ARRAY[v_target] END;

  FOREACH v_target IN ARRAY v_targets LOOP
  -- ADDED 20261125231115: keep only the bands, before anything is wiped. The
  -- age band on the day of each game played, so past reports do not shift.
  -- ON CONFLICT: a second erasure must not overwrite them with Unknown.
  INSERT INTO former_players (player_id, sex, ethnic_groups, quintile)
  SELECT p.id,
         CASE WHEN p.gender IN ('Female', 'Male', 'Other') THEN p.gender END,
         former_ethnic_groups(pp.ethnicity),
         CASE WHEN s.nzdep BETWEEN 1 AND 10 THEN ceil(s.nzdep / 2.0)::smallint END
  FROM players p
  LEFT JOIN player_profile_private pp ON pp.player_id = p.id
  LEFT JOIN nz_suburbs s ON s.id = pp.suburb_id
  WHERE p.id = v_target
  ON CONFLICT (player_id) DO NOTHING;

  INSERT INTO former_player_games (player_id, session_id, age_band)
  SELECT DISTINCT r.player_id, r.session_id,
         former_age_band(date_part('year', age(se.session_date, p.date_of_birth))::int)
  FROM results r
  JOIN sessions se ON se.id = r.session_id
  JOIN players p ON p.id = r.player_id
  WHERE r.player_id = v_target
  ON CONFLICT (player_id, session_id) DO NOTHING;

  -- Health information goes entirely. WHO-5 answers are the most sensitive
  -- thing we hold, they are voluntary, and nothing outside the player's own
  -- dashboard reads a row: the kaiwhakawā report is an aggregate. Rows already
  -- folded into a published quarterly average cannot be traced back.
  DELETE FROM wellbeing_surveys WHERE player_id = v_target;

  -- ADDED 20261123230958: ethnicity, suburb, school, disability and consent.
  DELETE FROM player_profile_private WHERE player_id = v_target;

  -- ADDED 20261215004705: the profile picture. A face is personal information;
  -- without this row no screen shows the file, which the app removed first.
  DELETE FROM player_avatars WHERE player_id = v_target;

  -- ADDED 20260915051927: an exemption's reason can be medical, so it goes
  -- with the rest of the health information.
  DELETE FROM grade_exemptions WHERE player_id = v_target;

  -- ADDED 20260915214702: a training log records where and when someone
  -- trained, and unlike a game result it is not part of anyone else's
  -- competition record. The entries go with it (ON DELETE CASCADE).
  DELETE FROM workouts WHERE player_id = v_target;

  -- ADDED 20260922213125: dated bodyweights are health information and /privacy
  -- promises they go with the account. The table's ON DELETE CASCADE never
  -- fires here, because erasure ANONYMISES the players row rather than deleting
  -- it, so the delete has to be explicit.
  DELETE FROM player_bodyweights WHERE player_id = v_target;

  -- Capture every name this player has been known by BEFORE scrubbing, so the
  -- free-text opponent_name copies can be found afterwards.
  SELECT ARRAY_REMOVE(ARRAY[
    NULLIF(display_name, ''), NULLIF(username, ''), NULLIF(full_name, '')
  ], NULL)
  INTO v_names
  FROM players WHERE id = v_target;

  -- Every identifying attribute. display_name is set rather than nulled so the
  -- leaderboard and past game reports still render a row instead of a blank.
  UPDATE players SET
    full_name       = NULL,
    email           = NULL,
    phone           = NULL,
    date_of_birth   = NULL,
    gender          = NULL,
    city            = NULL,
    region          = NULL,
    country         = NULL,
    parent_name     = NULL,
    parent_email    = NULL,
    parent_phone    = NULL,
    referral_code   = NULL,
    username        = NULL,
    icon            = NULL,
    -- ADDED 20260915051927.
    bodyweight_band = NULL,
    -- ADDED 20260921232726: the first band is a bodyweight attribute too.
    bodyweight_band_first = NULL,
    display_name    = 'Former player',
    show_full_name  = FALSE,
    show_username   = FALSE,
    show_location   = FALSE,
    is_active       = FALSE
  WHERE id = v_target;

  -- ADDED 20261123230958: these two updates touch results in finished games,
  -- which guard_results_write refuses to a player ("session has ended"), so
  -- until now erasure failed for anyone who had played (found in this
  -- migration's rehearsal, 24 Nov 2026). The same transaction-local flag
  -- close_expired_sessions uses (20260824220633): unreachable from the API,
  -- and switched off again straight after.
  PERFORM set_config('allsport.server_write', 'on', true);

  -- The name a kaiwhakawā typed onto a score row is a second copy of it.
  UPDATE results SET player_name = 'Former player'
  WHERE player_id = v_target;

  -- Being named as somebody's opponent is their record of a match, but the
  -- string is this player's name. Scrub the copies; exact match only.
  IF v_names IS NOT NULL AND array_length(v_names, 1) > 0 THEN
    UPDATE results SET opponent_name = 'Former player'
    WHERE opponent_name = ANY (v_names);
  END IF;

  PERFORM set_config('allsport.server_write', 'off', true);
  END LOOP;

  -- ADDED 20261125231115: your sign-in goes too, and the email with it. The
  -- children's parent_id now points at your (erased) players row, not at the
  -- sign-in; vote answers and koha keep their numbers with no person (ON
  -- DELETE SET NULL above). A child erased on its own has no sign-in.
  IF v_self THEN
    DELETE FROM auth.users WHERE id = auth.uid();
  END IF;
END;
$function$;

-- ── 6. Assert ──────────────────────────────────────────────────────────────
DO $$
BEGIN
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.player_avatars'::regclass) THEN
    RAISE EXCEPTION 'player_avatars has no RLS';
  END IF;
  IF has_function_privilege('anon', 'public.avatar_photo_allowed(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'anon can execute avatar_photo_allowed';
  END IF;
  IF has_table_privilege('anon', 'public.player_avatars', 'INSERT') THEN
    RAISE EXCEPTION 'anon can insert player_avatars';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'avatars' AND public) THEN
    RAISE EXCEPTION 'avatars bucket missing';
  END IF;
  IF position('DELETE FROM player_avatars' IN pg_get_functiondef('public.delete_my_account(uuid)'::regprocedure)) = 0 THEN
    RAISE EXCEPTION 'delete_my_account does not erase the photo';
  END IF;
END $$;
