-- =============================================================================
-- Staff-callable trigger for the auto time-out sweep.
--
-- 20260922100000 revoked EXECUTE on auto_timeout_records() from authenticated on
-- the assumption that only SECURITY DEFINER portal RPCs reached it. The Care
-- Staff logbook page also called it directly, so that call has been failing
-- silently and office visits stayed "Ongoing" until someone used the public
-- portal.
--
-- Rather than re-grant the internal function, expose a narrow wrapper that only
-- Care Staff and admins can trigger. It takes no input and returns nothing; the
-- sweep itself only closes records already past their cut-off.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.staff_run_auto_timeouts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF NOT (public.is_admin() OR public.current_staff_role() = 'Care Staff'::text) THEN
        RAISE EXCEPTION 'Only CARE staff can run the auto time-out sweep.'
            USING ERRCODE = '42501';
    END IF;

    PERFORM public.auto_timeout_records();
END;
$$;

-- Name anon explicitly: Supabase's default privileges grant it on new functions.
REVOKE ALL ON FUNCTION public.staff_run_auto_timeouts() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_run_auto_timeouts() TO authenticated, service_role;

-- Close anything already stale so the logbook is clean right after deploy.
SELECT public.auto_timeout_records();

