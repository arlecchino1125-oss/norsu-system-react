-- =============================================================================
-- Peer facilitator hours: one tap per shift.
--
-- Facilitators kept forgetting to time out, leaving sessions "ongoing" for days
-- (the auto_timeout_records sweep only ran when someone opened a portal page,
-- and the staff/student pages lost EXECUTE on it in 20260922100000).
--
-- New rule: a facilitator only taps Time In. The session is closed at the end
-- of the shift the moment it is created, so nothing is ever left open:
--   * Morning shift   07:00 – 12:00 (Asia/Manila) -> time_out = 12:00 PM
--   * Afternoon shift 12:00 – 17:00 (Asia/Manila) -> time_out =  5:00 PM
--   * Outside 07:00 – 17:00 there is no shift to join; time-in is refused.
-- One time-in per shift per facilitator. There is no time-out step anymore.
-- Trade-off (accepted): a facilitator who leaves early is still credited to
-- the end of the shift. Care Staff can still correct a row directly.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Shift end for a given moment, or NULL when no shift is open.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.peer_shift_end(p_at timestamptz)
RETURNS timestamptz
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
    SELECT CASE
        WHEN (p_at AT TIME ZONE 'Asia/Manila')::time < time '07:00' THEN NULL
        WHEN (p_at AT TIME ZONE 'Asia/Manila')::time < time '12:00'
            THEN ((p_at AT TIME ZONE 'Asia/Manila')::date + time '12:00') AT TIME ZONE 'Asia/Manila'
        WHEN (p_at AT TIME ZONE 'Asia/Manila')::time < time '17:00'
            THEN ((p_at AT TIME ZONE 'Asia/Manila')::date + time '17:00') AT TIME ZONE 'Asia/Manila'
        ELSE NULL
    END
$$;

-- The stamp trigger runs as the inserting student, so authenticated needs it.
REVOKE ALL ON FUNCTION public.peer_shift_end(timestamptz) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.peer_shift_end(timestamptz) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Stamp trigger: a student's time-in is stamped server-side and closed at
--    the end of the current shift.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.stamp_peer_facilitator_attendance_times()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
    v_shift_end timestamptz;
BEGIN
    -- Non-students (Care Staff, Admin, service role, SECURITY DEFINER portal
    -- RPCs) keep their supplied values. A staff insert without a time_out is
    -- still closed at its shift end so it never shows as "ongoing".
    IF public.current_student_id() IS NULL THEN
        IF TG_OP = 'INSERT' AND NEW.time_out IS NULL THEN
            v_shift_end := public.peer_shift_end(NEW.time_in);
            IF v_shift_end IS NOT NULL AND v_shift_end > NEW.time_in THEN
                NEW.time_out := v_shift_end;
            END IF;
        END IF;
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN
        v_shift_end := public.peer_shift_end(now());
        IF v_shift_end IS NULL THEN
            RAISE EXCEPTION 'Time-in is only open from 7:00 AM to 5:00 PM.'
                USING ERRCODE = 'P0001';
        END IF;

        -- Serialize double taps from the same facilitator.
        PERFORM pg_advisory_xact_lock(hashtext('peer_shift:' || NEW.student_id));
        IF EXISTS (
            SELECT 1
            FROM public.peer_facilitator_attendance a
            WHERE a.student_id = NEW.student_id
              AND a.time_in >= v_shift_end - interval '10 hours'
              AND public.peer_shift_end(a.time_in) = v_shift_end
        ) THEN
            RAISE EXCEPTION 'You are already timed in for this shift.'
                USING ERRCODE = 'P0001';
        END IF;

        NEW.time_in := now();
        NEW.time_out := v_shift_end;
        RETURN NEW;
    END IF;

    -- Students have no update policy anymore; this branch only runs for
    -- SECURITY DEFINER maintenance executed inside a student's session.
    NEW.time_in := OLD.time_in;
    IF NEW.time_out IS NOT NULL AND NEW.time_out <= NEW.time_in THEN
        NEW.time_out := NEW.time_in + interval '1 minute';
    END IF;
    RETURN NEW;
END;
$$;

-- Students no longer close sessions themselves.
DROP POLICY IF EXISTS "peer_facilitator_attendance_student_close_own" ON public.peer_facilitator_attendance;

-- ---------------------------------------------------------------------------
-- 3. Public portal: attendance status ("open" = shift still running).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.public_get_peer_attendance(p_student_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_student public.students;
    v_peer public.peer_facilitators;
    v_settings public.peer_facilitator_settings;
    v_sessions jsonb;
    v_open_session jsonb;
BEGIN
    PERFORM public.auto_timeout_records();

    v_student := public.public_resolve_student(p_student_id);
    IF v_student.student_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Student ID was not found.');
    END IF;

    SELECT * INTO v_peer
    FROM public.peer_facilitators
    WHERE student_id = v_student.student_id
      AND archived_at IS NULL
    LIMIT 1;

    IF v_peer.id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'You are not registered as an active Peer Facilitator.');
    END IF;

    SELECT * INTO v_settings FROM public.peer_facilitator_settings WHERE id = 1;

    SELECT coalesce(jsonb_agg(s ORDER BY s.time_in DESC), '[]'::jsonb)
    INTO v_sessions
    FROM (
        SELECT id, student_id, time_in, time_out
        FROM public.peer_facilitator_attendance
        WHERE student_id = v_student.student_id
        ORDER BY time_in DESC
        LIMIT 100
    ) s;

    -- The shift currently running (time_out is the scheduled shift end).
    SELECT jsonb_build_object('id', id, 'time_in', time_in, 'time_out', time_out)
    INTO v_open_session
    FROM public.peer_facilitator_attendance
    WHERE student_id = v_student.student_id
      AND (time_out IS NULL OR time_out > now())
    ORDER BY time_in DESC
    LIMIT 1;

    RETURN jsonb_build_object(
        'success', true,
        'is_peer', true,
        'first_name', coalesce(v_student.first_name, ''),
        'last_name', coalesce(v_student.last_name, ''),
        'course', coalesce(v_student.course, ''),
        'year_level', coalesce(v_student.year_level, ''),
        'section', coalesce(v_student.section, ''),
        'peer_year', coalesce(v_peer.peer_year, v_settings.school_year, ''),
        'time_in_enabled', coalesce(v_settings.time_in_enabled, true),
        'school_year', coalesce(v_settings.school_year, ''),
        'open_session', v_open_session,
        'sessions', v_sessions
    );
END;
$$;

REVOKE ALL ON FUNCTION public.public_get_peer_attendance(text) FROM public;
GRANT EXECUTE ON FUNCTION public.public_get_peer_attendance(text) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Public portal: one-tap time-in, closed at shift end.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.public_peer_time_in(p_student_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_student public.students;
    v_peer public.peer_facilitators;
    v_settings public.peer_facilitator_settings;
    v_now timestamptz := now();
    v_shift_end timestamptz;
    v_new_id bigint;
BEGIN
    PERFORM public.auto_timeout_records();

    IF NOT public.public_throttle_take(p_student_id, 'peer_time', 5, interval '5 minutes') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Too many attempts. Please wait a moment and try again.');
    END IF;

    v_student := public.public_resolve_student(p_student_id);
    IF v_student.student_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Student ID was not found.');
    END IF;

    SELECT * INTO v_peer
    FROM public.peer_facilitators
    WHERE student_id = v_student.student_id
      AND archived_at IS NULL
    LIMIT 1;

    IF v_peer.id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'You are not registered as an active Peer Facilitator.');
    END IF;

    SELECT * INTO v_settings FROM public.peer_facilitator_settings WHERE id = 1;
    IF v_settings.id IS NOT NULL AND NOT coalesce(v_settings.time_in_enabled, true) THEN
        RETURN jsonb_build_object('success', false, 'error', 'Hours logging is currently paused by the CARE Center.');
    END IF;

    v_shift_end := public.peer_shift_end(v_now);
    IF v_shift_end IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Time-in is only open from 7:00 AM to 5:00 PM.');
    END IF;

    PERFORM pg_advisory_xact_lock(hashtext('peer_shift:' || v_student.student_id));
    IF EXISTS (
        SELECT 1
        FROM public.peer_facilitator_attendance a
        WHERE a.student_id = v_student.student_id
          AND a.time_in >= v_shift_end - interval '10 hours'
          AND public.peer_shift_end(a.time_in) = v_shift_end
    ) THEN
        RETURN jsonb_build_object('success', false, 'error', 'You are already timed in for this shift.');
    END IF;

    INSERT INTO public.peer_facilitator_attendance (student_id, time_in, time_out)
    VALUES (v_student.student_id, v_now, v_shift_end)
    RETURNING id INTO v_new_id;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Timed in. Your hours are credited until '
            || to_char(v_shift_end AT TIME ZONE 'Asia/Manila', 'FMHH12:MI AM') || '.',
        'session', jsonb_build_object('id', v_new_id, 'time_in', v_now, 'time_out', v_shift_end)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.public_peer_time_in(text) FROM public;
GRANT EXECUTE ON FUNCTION public.public_peer_time_in(text) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Public portal: time-out is retired. Kept (not dropped) so an older cached
--    PWA build gets a clear message instead of a "function not found" error.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.public_peer_time_out(p_student_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN jsonb_build_object(
        'success', false,
        'error', 'Time out is no longer needed. Your shift closes automatically at 12:00 PM or 5:00 PM.'
    );
END;
$$;

REVOKE ALL ON FUNCTION public.public_peer_time_out(text) FROM public;
GRANT EXECUTE ON FUNCTION public.public_peer_time_out(text) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. Backfill: close every session still left open under the old flow at the
--    end of its shift (sessions started after 5 PM get a 1-minute stub).
-- ---------------------------------------------------------------------------
UPDATE public.peer_facilitator_attendance
SET time_out = GREATEST(
    time_in + interval '1 minute',
    coalesce(public.peer_shift_end(time_in), time_in + interval '1 minute')
)
WHERE time_out IS NULL;

