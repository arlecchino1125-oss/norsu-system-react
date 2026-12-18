-- Phase 3 (SQL Function Cutover): Update Postgres functions that still read or
-- write moved profile columns on public.students so they read and write the
-- corresponding public.student_profile_* tables directly.
--
-- Purely additive (CREATE OR REPLACE FUNCTION only; zero DROP/DELETE statements).
-- Preserves all function signatures, SECURITY DEFINER/INVOKER modes,
-- search_path settings, owners, and EXECUTE privileges.

-- ============================================================================
-- 1. public.get_students_directory_rows()
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_students_directory_rows()
RETURNS TABLE(
    id bigint,
    created_at timestamp with time zone,
    student_id text,
    first_name text,
    middle_name text,
    last_name text,
    suffix text,
    dob date,
    age integer,
    place_of_birth text,
    nationality text,
    sex text,
    gender_identity text,
    civil_status text,
    profile_picture_url text,
    facebook_url text,
    religion text,
    email text,
    mobile text,
    street text,
    city text,
    province text,
    zip_code text,
    region text,
    course text,
    year_level text,
    section text,
    department text,
    status text,
    school_last_attended text,
    elem_school text,
    elem_year_graduated text,
    junior_high_school text,
    junior_high_year_graduated text,
    senior_high_school text,
    senior_high_year_graduated text,
    college_school text,
    college_year_graduated text,
    honors_awards text,
    tesda_nc2_acquired text,
    eligibility_acquired text,
    special_trainings_attended text,
    extracurricular_activities text,
    holds_public_service_position boolean,
    public_service_position text,
    organizations_memberships text,
    sports_skills text,
    other_talents text,
    scholarships_availed text,
    profile_completed boolean,
    is_archived boolean,
    archived_at timestamp with time zone,
    address text,
    priority_course text,
    alt_course_1 text,
    alt_course_2 text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
    v_role text;
    v_department text;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;

    v_role := CASE
        WHEN public.is_admin() THEN 'Admin'
        ELSE public.current_staff_role()
    END;

    IF v_role IS NULL
       OR v_role NOT IN ('Admin', 'Care Staff', 'Registrar', 'Department Head') THEN
        RAISE EXCEPTION 'Staff access required' USING ERRCODE = '42501';
    END IF;

    IF v_role = 'Department Head' THEN
        v_department := nullif(btrim(coalesce(public.current_staff_department(), '')), '');

        IF v_department IS NULL THEN
            RAISE EXCEPTION 'Staff department required' USING ERRCODE = '42501';
        END IF;
    END IF;

    RETURN QUERY
    SELECT
        s.id,
        s.created_at,
        s.student_id,
        s.first_name,
        s.middle_name,
        s.last_name,
        s.suffix,
        p.dob,
        lg.age,
        p.place_of_birth,
        p.nationality,
        p.sex,
        p.gender_identity,
        p.civil_status,
        s.profile_picture_url,
        p.facebook_url,
        p.religion,
        s.email,
        p.mobile,
        p.street,
        p.city,
        p.province,
        p.zip_code,
        p.region,
        s.course,
        s.year_level,
        s.section,
        s.department,
        s.status,
        lg.school_last_attended,
        ed.elem_school,
        ed.elem_year_graduated,
        ed.junior_high_school,
        ed.junior_high_year_graduated,
        ed.senior_high_school,
        ed.senior_high_year_graduated,
        ed.college_school,
        ed.college_year_graduated,
        ed.honors_awards,
        ed.tesda_nc2_acquired,
        ed.eligibility_acquired,
        ed.special_trainings_attended,
        a.extracurricular_activities,
        a.holds_public_service_position,
        a.public_service_position,
        a.organizations_memberships,
        a.sports_skills,
        a.other_talents,
        sc.scholarships_availed,
        s.profile_completed,
        s.is_archived,
        s.archived_at,
        lg.address,
        lg.priority_course,
        lg.alt_course_1,
        lg.alt_course_2
    FROM public.students AS s
    LEFT JOIN public.student_profile_personal AS p ON p.student_id = s.student_id
    LEFT JOIN public.student_profile_education AS ed ON ed.student_id = s.student_id
    LEFT JOIN public.student_profile_activities AS a ON a.student_id = s.student_id
    LEFT JOIN public.student_profile_scholarships AS sc ON sc.student_id = s.student_id
    LEFT JOIN public.student_profile_legacy AS lg ON lg.student_id = s.student_id
    WHERE v_role IN ('Admin', 'Care Staff', 'Registrar')
       OR (v_role = 'Department Head' AND s.department = v_department);
END;
$$;

ALTER FUNCTION public.get_students_directory_rows() OWNER TO postgres;

REVOKE ALL ON FUNCTION public.get_students_directory_rows()
    FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.get_students_directory_rows()
    TO authenticated;

-- ============================================================================
-- 2. public.complete_nat_student_activation(...)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.complete_nat_student_activation(
    p_application_id uuid,
    p_student_id text,
    p_auth_user_id uuid,
    p_course text
)
RETURNS public.application_archives
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
declare
    v_application public.applications%rowtype;
    v_archive public.application_archives%rowtype;
    v_enrollment public.enrolled_students%rowtype;
    v_student_row_id bigint;
    v_student_id text := nullif(btrim(coalesce(p_student_id, '')), '');
    v_course text := nullif(btrim(coalesce(p_course, '')), '');
    v_department text;
    v_require_enrollment_key boolean := true;
    v_now timestamp with time zone := timezone('utc'::text, now());
begin
    if p_application_id is null
       or v_student_id is null
       or p_auth_user_id is null
       or v_course is null then
        raise exception using
            errcode = '22023',
            message = 'Missing required NAT activation details.';
    end if;

    select a.*
      into v_application
      from public.applications as a
     where a.id = p_application_id
     for update;

    if not found then
        raise exception using
            errcode = 'P0002',
            message = 'Application not found or already finalized.';
    end if;

    if v_application.status is distinct from 'Approved for Enrollment' then
        raise exception using
            errcode = '42501',
            message = 'Student account activation is not available yet.';
    end if;

    select coalesce(d.name, 'Unassigned')
      into v_department
      from public.courses as c
      left join public.departments as d on d.id = c.department_id
     where c.name = v_course;

    if not found then
        raise exception using
            errcode = '23503',
            message = 'The selected course is unavailable.';
    end if;

    select s.require_enrollment_key
      into v_require_enrollment_key
      from public.student_activation_settings as s
     where s.id = 1;

    if not found then
        v_require_enrollment_key := true;
    end if;

    if v_require_enrollment_key then
        select e.*
          into v_enrollment
          from public.enrolled_students as e
         where e.student_id = v_student_id
         for update;

        if not found then
            raise exception using
                errcode = 'P0002',
                message = 'Student ID not found in the enrollment list.';
        end if;

        if nullif(btrim(coalesce(v_enrollment.course, '')), '') is not null
           and lower(btrim(v_enrollment.course)) <> lower(v_course) then
            raise exception using
                errcode = '22023',
                message = format('Course mismatch. This ID is enrolled in %s.', v_enrollment.course);
        end if;

        if coalesce(v_enrollment.is_used, false)
           and lower(btrim(coalesce(v_enrollment.assigned_to_email, '')))
               <> lower(btrim(v_application.email)) then
            raise exception using
                errcode = '23505',
                message = 'This Student ID has already been activated by another user.';
        end if;
    else
        -- The students foreign key and staff ID-swap flow require a parent row.
        -- This is structural only: no key fields are checked, assigned, or used.
        insert into public.enrolled_students (student_id)
        values (v_student_id)
        on conflict (student_id) do nothing;
    end if;

    insert into public.students (
        student_id,
        auth_user_id,
        first_name,
        last_name,
        middle_name,
        suffix,
        email,
        course,
        year_level,
        status,
        department
    )
    values (
        v_student_id,
        p_auth_user_id,
        v_application.first_name,
        v_application.last_name,
        v_application.middle_name,
        v_application.suffix,
        lower(btrim(v_application.email)),
        v_course,
        '1st Year',
        'Active',
        v_department
    )
    on conflict (student_id) do update
       set auth_user_id = excluded.auth_user_id,
           first_name = excluded.first_name,
           last_name = excluded.last_name,
           middle_name = excluded.middle_name,
           suffix = excluded.suffix,
           email = excluded.email,
           course = excluded.course,
           year_level = excluded.year_level,
           status = excluded.status,
           department = excluded.department
     where public.students.auth_user_id is null
        or public.students.auth_user_id = excluded.auth_user_id
    returning id into v_student_row_id;

    if v_student_row_id is null then
        raise exception using
            errcode = '23505',
            message = 'This student record is already linked to a different auth account.';
    end if;

    insert into public.student_profile_personal (
        student_id,
        dob,
        place_of_birth,
        sex,
        gender_identity,
        civil_status,
        nationality,
        mobile,
        facebook_url,
        street,
        city,
        province,
        zip_code,
        updated_at
    )
    values (
        v_student_id,
        v_application.dob,
        v_application.place_of_birth,
        v_application.sex,
        v_application.gender_identity,
        v_application.civil_status,
        v_application.nationality,
        v_application.mobile,
        v_application.facebook_url,
        v_application.street,
        v_application.city,
        v_application.province,
        v_application.zip_code,
        v_now
    )
    on conflict (student_id) do update
       set dob = excluded.dob,
           place_of_birth = excluded.place_of_birth,
           sex = excluded.sex,
           gender_identity = excluded.gender_identity,
           civil_status = excluded.civil_status,
           nationality = excluded.nationality,
           mobile = excluded.mobile,
           facebook_url = excluded.facebook_url,
           street = excluded.street,
           city = excluded.city,
           province = excluded.province,
           zip_code = excluded.zip_code,
           updated_at = v_now;

    if v_application.age is not null
       or nullif(btrim(coalesce(v_application.priority_course, '')), '') is not null
       or nullif(btrim(coalesce(v_application.alt_course_1, '')), '') is not null
       or nullif(btrim(coalesce(v_application.alt_course_2, '')), '') is not null then
        insert into public.student_profile_legacy (
            student_id,
            age,
            priority_course,
            alt_course_1,
            alt_course_2,
            updated_at
        )
        values (
            v_student_id,
            v_application.age,
            v_application.priority_course,
            v_application.alt_course_1,
            v_application.alt_course_2,
            v_now
        )
        on conflict (student_id) do update
           set age = excluded.age,
               priority_course = excluded.priority_course,
               alt_course_1 = excluded.alt_course_1,
               alt_course_2 = excluded.alt_course_2,
               updated_at = v_now;
    end if;

    if v_require_enrollment_key then
        update public.enrolled_students
           set is_used = true,
               status = 'Activated',
               assigned_to_email = lower(btrim(v_application.email))
         where student_id = v_student_id;
    end if;

    v_archive := public.finalize_application(
        p_application_id,
        'enrolled',
        null,
        v_student_id,
        v_course
    );

    return v_archive;
end;
$function$;

ALTER FUNCTION public.complete_nat_student_activation(uuid, text, uuid, text) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.complete_nat_student_activation(uuid, text, uuid, text)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_nat_student_activation(uuid, text, uuid, text)
    TO service_role;

-- ============================================================================
-- 3. public.public_event_rate(...)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.public_event_rate(
    p_event_id bigint,
    p_student_id text,
    p_scores integer[],
    p_open_best text,
    p_open_suggestions text,
    p_open_comments text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
    v_student public.students;
    v_student_sex text;
    v_event public.events;
    v_end timestamptz;
    v_close timestamptz;
    v_score integer;
BEGIN
    v_student := public.public_resolve_student(p_student_id);
    IF v_student.student_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Student ID was not found.');
    END IF;

    IF NOT public.public_throttle_take(v_student.student_id, 'rate', 5, interval '5 minutes') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Too many attempts. Please wait a few minutes and try again.');
    END IF;

    IF coalesce(array_length(p_scores, 1), 0) <> 7 THEN
        RETURN jsonb_build_object('success', false, 'error', 'Rate all seven criteria.');
    END IF;

    FOREACH v_score IN ARRAY p_scores LOOP
        IF v_score IS NULL OR v_score < 1 OR v_score > 5 THEN
            RETURN jsonb_build_object('success', false, 'error', 'Each criterion must be rated 1 to 5.');
        END IF;
    END LOOP;

    SELECT * INTO v_event
    FROM public.events
    WHERE id = p_event_id AND NOT coalesce(is_archived, false)
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Event was not found.');
    END IF;

    SELECT w.end_at, w.checkin_close INTO v_end, v_close FROM public.public_event_window(v_event) w;

    IF v_end IS NULL OR now() < v_end THEN
        RETURN jsonb_build_object('success', false, 'error', 'You can rate this event after it ends.');
    END IF;
    IF now() > v_close THEN
        RETURN jsonb_build_object('success', false, 'error', 'Attendance for this event is closed.');
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.event_feedback
        WHERE event_id = p_event_id AND student_id = v_student.student_id
    ) THEN
        RETURN jsonb_build_object('success', false, 'error', 'You have already rated this event.');
    END IF;

    SELECT p.sex
      INTO v_student_sex
      FROM public.student_profile_personal AS p
     WHERE p.student_id = v_student.student_id;

    INSERT INTO public.event_feedback (
        event_id, student_id, student_name, rating, feedback, submitted_at,
        sex, college, date_of_activity,
        q1_score, q2_score, q3_score, q4_score, q5_score, q6_score, q7_score,
        open_best, open_suggestions, open_comments
    ) VALUES (
        p_event_id,
        v_student.student_id,
        trim(concat_ws(' ', v_student.first_name, v_student.middle_name, v_student.last_name, v_student.suffix)),
        round((p_scores[1] + p_scores[2] + p_scores[3] + p_scores[4] + p_scores[5] + p_scores[6] + p_scores[7])::numeric / 7),
        left(nullif(trim(coalesce(p_open_comments, '')), ''), 2000),
        now(),
        v_student_sex,
        format('%s - %s (%s)', coalesce(v_student.department, ''), coalesce(v_student.course, ''), coalesce(v_student.year_level, '')),
        v_event.event_date,
        p_scores[1], p_scores[2], p_scores[3], p_scores[4], p_scores[5], p_scores[6], p_scores[7],
        left(nullif(trim(coalesce(p_open_best, '')), ''), 2000),
        left(nullif(trim(coalesce(p_open_suggestions, '')), ''), 2000),
        left(nullif(trim(coalesce(p_open_comments, '')), ''), 2000)
    );

    RETURN jsonb_build_object('success', true);
END;
$function$;

ALTER FUNCTION public.public_event_rate(bigint, text, integer[], text, text, text) OWNER TO postgres;

-- ============================================================================
-- 4. public.public_submit_counseling_request(...)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.public_submit_counseling_request(
    p_student_id text,
    p_reason_for_referral text,
    p_personal_actions_taken text DEFAULT ''::text,
    p_date_duration_of_concern text DEFAULT ''::text,
    p_contact_number text DEFAULT ''::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
    v_student public.students;
    v_student_mobile text;
    v_student_name text;
    v_course_year text;
    v_contact text;
    v_req_id bigint;
    v_reason text := nullif(trim(p_reason_for_referral), '');
BEGIN
    IF nullif(trim(p_student_id), '') IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Please provide a valid Student ID.');
    END IF;

    IF v_reason IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Please provide your reason/s for requesting counseling.');
    END IF;

    v_student := public.public_resolve_student(p_student_id);
    IF v_student.student_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Student ID not found in records.');
    END IF;

    IF NOT public.public_throttle_take(v_student.student_id, 'counseling_req', 2, interval '5 minutes') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Too many requests submitted. Please wait a few moments.');
    END IF;

    SELECT p.mobile
      INTO v_student_mobile
      FROM public.student_profile_personal AS p
     WHERE p.student_id = v_student.student_id;

    v_student_name := trim(concat_ws(' ', v_student.first_name, v_student.middle_name, v_student.last_name, v_student.suffix));
    v_course_year := trim(concat_ws(' - ', v_student.course, v_student.year_level));
    v_contact := coalesce(nullif(trim(p_contact_number), ''), v_student_mobile, '');

    INSERT INTO public.counseling_requests (
        student_id,
        student_name,
        department,
        course_year,
        contact_number,
        request_type,
        description,
        reason_for_referral,
        personal_actions_taken,
        date_duration_of_concern,
        status
    ) VALUES (
        v_student.student_id,
        v_student_name,
        v_student.department,
        v_course_year,
        v_contact,
        'Self-Referral',
        v_reason,
        v_reason,
        coalesce(trim(p_personal_actions_taken), ''),
        coalesce(trim(p_date_duration_of_concern), ''),
        'Submitted'
    ) RETURNING id INTO v_req_id;

    RETURN jsonb_build_object(
        'success', true,
        'id', v_req_id,
        'student_name', v_student_name
    );
END;
$function$;

ALTER FUNCTION public.public_submit_counseling_request(text, text, text, text, text) OWNER TO postgres;

-- ============================================================================
-- 5. Privilege & Contract Verification
-- ============================================================================

DO $$
DECLARE
    v_dir_oid oid := to_regprocedure('public.get_students_directory_rows()');
    v_nat_oid oid := to_regprocedure('public.complete_nat_student_activation(uuid, text, uuid, text)');
BEGIN
    IF v_dir_oid IS NULL
       OR has_function_privilege('anon', v_dir_oid, 'EXECUTE')
       OR NOT has_function_privilege('authenticated', v_dir_oid, 'EXECUTE') THEN
        RAISE EXCEPTION 'get_students_directory_rows privilege contract is invalid.';
    END IF;

    IF v_nat_oid IS NULL
       OR has_function_privilege('anon', v_nat_oid, 'EXECUTE')
       OR has_function_privilege('authenticated', v_nat_oid, 'EXECUTE')
       OR NOT has_function_privilege('service_role', v_nat_oid, 'EXECUTE') THEN
        RAISE EXCEPTION 'complete_nat_student_activation privilege contract is invalid.';
    END IF;
END;
$$;

