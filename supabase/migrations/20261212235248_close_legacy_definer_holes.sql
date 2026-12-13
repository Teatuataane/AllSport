-- ─── Close legacy definer holes (v0.75.0.2, janitor audit 13 Dec 2026) ─────────
-- Found by a read-only audit of the LIVE catalog (pg_proc, pg_policies), not the
-- migration files: these objects predate the current migrations or were never
-- revisited when points were retired.
--
-- 1. The points-era RPC award_session_points(uuid) is SECURITY DEFINER, checks
--    no caller, and anon could execute it. Called on a LIVE game it stamps
--    sessions.points_awarded_at, and the real close trigger (the zero-argument
--    award_session_points(), "atomic claim") then finds it stamped and skips
--    placements and the summary row for that game. A signed-out visitor could
--    do this to every game. Nothing in the app calls it.
--    Its points-era siblings write retired tables (colour_awards, player_totals,
--    rankings) or read results for anyone; none has an app caller either.
--    Their only callers in the database are definer functions and triggers
--    (award_session_points() -> calculate_streak, claim_colour_award ->
--    recompute_player_total), which run as the owner, so revoking client
--    EXECUTE breaks nothing. Revoked, not dropped: reversible with one GRANT.
--
-- 2. referrals had INSERT WITH CHECK (true) and UPDATE USING (true) for every
--    role, anon included: anyone could invent a referral between two other
--    players or mark one qualified (koha tiers count qualified referrals).
--    The app only ever inserts "my referrer is X" (app/my-koha/page.tsx), and
--    the session count is kept by the definer trigger
--    increment_referral_session_count, which needs no policy.
--
-- 3. Nine definer functions had no pinned search_path (CLAUDE.md §13: every
--    SECURITY DEFINER function pins it). Bodies are unchanged.

-- 1 ──────────────────────────────────────────────────────────────────────────
REVOKE EXECUTE ON FUNCTION public.award_session_points(uuid)                  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.award_colour_rungs(uuid, uuid)              FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.recompute_player_total(uuid)                FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.refresh_rankings_rank(integer)              FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.calculate_streak(uuid)                      FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_player_season_pr(uuid, text, integer)   FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_player_top_event(uuid, text)            FROM PUBLIC, anon, authenticated;

-- 2 ──────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS referrals_insert ON public.referrals;
DROP POLICY IF EXISTS referrals_update ON public.referrals;

-- You may name your own referrer, once (the unique key on referred_id), never
-- yourself, and the row starts unqualified.
CREATE POLICY referrals_insert_self ON public.referrals
  FOR INSERT TO authenticated
  WITH CHECK (
    referred_id = auth.uid()
    AND referrer_id <> auth.uid()
    AND session_count = 0
    AND qualified_at IS NULL
  );

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.referrals FROM anon;
REVOKE UPDATE, DELETE, TRUNCATE ON public.referrals FROM authenticated;

-- 3 ──────────────────────────────────────────────────────────────────────────
ALTER FUNCTION public.award_session_points()                    SET search_path = public;
ALTER FUNCTION public.award_session_points(uuid)                SET search_path = public;
ALTER FUNCTION public.calculate_streak(uuid)                    SET search_path = public;
ALTER FUNCTION public.get_player_season_pr(uuid, text, integer) SET search_path = public;
ALTER FUNCTION public.get_referrer_by_code(text)                SET search_path = public;
ALTER FUNCTION public.increment_referral_session_count()        SET search_path = public;
ALTER FUNCTION public.refresh_rankings_rank(integer)            SET search_path = public;
ALTER FUNCTION public.set_player_referral_code()                SET search_path = public;
ALTER FUNCTION public.update_average_placement()                SET search_path = public;

-- Assertion: fail the whole migration rather than half-apply it.
DO $$
BEGIN
  IF has_function_privilege('anon', 'public.award_session_points(uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.award_session_points(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'award_session_points(uuid) is still executable by a client';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'referrals'
             AND cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
             AND (coalesce(qual, '') = 'true' OR coalesce(with_check, '') = 'true')) THEN
    RAISE EXCEPTION 'referrals still has an open write policy';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
             WHERE n.nspname = 'public' AND p.prosecdef
               AND NOT EXISTS (SELECT 1 FROM unnest(coalesce(p.proconfig, '{}')) c WHERE c LIKE 'search_path=%')) THEN
    RAISE EXCEPTION 'a SECURITY DEFINER function in public still has no pinned search_path';
  END IF;
END $$;
