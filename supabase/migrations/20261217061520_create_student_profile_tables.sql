-- Phase 1 (Expand): Create step-aligned 1:1 student profile tables and a
-- quarantine table for redundant/legacy columns.
--
-- Non-breaking: all existing columns, constraints, indexes, triggers, views, and
-- RPCs on public.students remain untouched in this migration.
--
-- Every satellite table uses student_id as both PRIMARY KEY and FOREIGN KEY
-- referencing public.students(student_id) ON UPDATE CASCADE ON DELETE CASCADE,
-- so student_id renames and swaps (swap_or_rename_student_ids) automatically
-- cascade across all profile tables. Do NOT add short char_length checks on
-- student_id in these child tables because swap_or_rename_student_ids temporarily
-- writes '<student_id>_temp_<epoch>' during swaps.

-- ============================================================================
-- 1. Directory-Safe Step Tables
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.student_profile_personal (
    student_id text PRIMARY KEY
        REFERENCES public.students(student_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    dob date,
    place_of_birth text,
    nationality text,
    sex text,
    gender_identity text,
    civil_status text,
    religion text,
    mobile text,
    facebook_url text,
    street text,
    city text,
    province text,
    zip_code text,
    region text,
    region_other text,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

COMMENT ON TABLE public.student_profile_personal IS
    'Step 1 (Personal Information): non-sensitive student demographics, contact info, and structured permanent address.';

CREATE TABLE IF NOT EXISTS public.student_profile_education (
    student_id text PRIMARY KEY
        REFERENCES public.students(student_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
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
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

COMMENT ON TABLE public.student_profile_education IS
    'Step 6 (Education): school history, honors/awards, and credentials/trainings.';

CREATE TABLE IF NOT EXISTS public.student_profile_activities (
    student_id text PRIMARY KEY
        REFERENCES public.students(student_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    extracurricular_activities text,
    holds_public_service_position boolean DEFAULT false,
    public_service_position text,
    organizations_memberships text,
    sports_skills text,
    other_talents text,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

COMMENT ON TABLE public.student_profile_activities IS
    'Step 7 (Activities & Skills): extracurriculars, public service, memberships, sports, and talents.';

CREATE TABLE IF NOT EXISTS public.student_profile_scholarships (
    student_id text PRIMARY KEY
        REFERENCES public.students(student_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    scholarships_availed text,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

COMMENT ON TABLE public.student_profile_scholarships IS
    'Step 8a (Scholarships): non-sensitive scholarship declarations.';

-- ============================================================================
-- 2. Sensitive / CARE-Only Step Tables
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.student_profile_family (
    student_id text PRIMARY KEY
        REFERENCES public.students(student_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    spouse_name text,
    spouse_occupation text,
    spouse_employer_name text,
    spouse_employer_address text,
    spouse_contact text,
    num_children text,
    children_names_birthdates text,
    currently_pregnant text,
    mother_last_name text,
    mother_given_name text,
    mother_middle_name text,
    mother_occupation text,
    mother_status text,
    mother_contact text,
    mother_address text,
    father_last_name text,
    father_given_name text,
    father_middle_name text,
    father_occupation text,
    father_status text,
    father_contact text,
    father_address text,
    parents_num_children text,
    birth_order text,
    birth_order_other text,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

COMMENT ON TABLE public.student_profile_family IS
    'Step 2 (Family Background): restricted spouse, children, pregnancy, parent, and sibling details.';

CREATE TABLE IF NOT EXISTS public.student_profile_socio_economic (
    student_id text PRIMARY KEY
        REFERENCES public.students(student_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    supporter text,
    supporter_contact text,
    is_working_student boolean DEFAULT false,
    working_student_type text,
    working_student_type_other text,
    employer_name text,
    employer_address text,
    work_experiences text,
    is_pwd boolean DEFAULT false,
    pwd_number text,
    pwd_type text,
    pwd_type_other text,
    disability_cause text,
    pwd_document_url text,
    is_indigenous boolean DEFAULT false,
    indigenous_group text,
    indigenous_group_other text,
    ip_document_url text,
    is_four_ps_member boolean DEFAULT false,
    four_ps_document_url text,
    is_rebel_returnee boolean DEFAULT false,
    is_solo_parent boolean DEFAULT false,
    is_child_of_solo_parent boolean DEFAULT false,
    solo_parent_document_url text,
    is_orphan boolean DEFAULT false,
    orphan_cause text,
    orphan_cause_other text,
    is_homeless_citizen boolean DEFAULT false,
    is_senior_citizen boolean DEFAULT false,
    senior_citizen_document_url text,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

COMMENT ON TABLE public.student_profile_socio_economic IS
    'Step 3 (Socio-Economic): restricted financial, employment, PWD, IP, 4Ps, and special-sector claims/documents.';

CREATE TABLE IF NOT EXISTS public.student_profile_guardian (
    student_id text PRIMARY KEY
        REFERENCES public.students(student_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    guardian_name text,
    guardian_address text,
    guardian_contact text,
    guardian_relation text,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

COMMENT ON TABLE public.student_profile_guardian IS
    'Step 4 (Guardian): restricted guardian contact details.';

CREATE TABLE IF NOT EXISTS public.student_profile_emergency (
    student_id text PRIMARY KEY
        REFERENCES public.students(student_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    emergency_name text,
    emergency_address text,
    emergency_relationship text,
    emergency_number text,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

COMMENT ON TABLE public.student_profile_emergency IS
    'Step 5 (Emergency Contact): restricted emergency contact details.';

CREATE TABLE IF NOT EXISTS public.student_profile_legal (
    student_id text PRIMARY KEY
        REFERENCES public.students(student_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    has_been_criminally_charged boolean DEFAULT false,
    criminal_charge_details text,
    has_been_convicted_of_crime boolean DEFAULT false,
    crime_conviction_details text,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

COMMENT ON TABLE public.student_profile_legal IS
    'Step 8b (Legal Declarations): restricted criminal charge and conviction disclosures.';

-- ============================================================================
-- 3. Quarantine Table for Redundant / Legacy Columns (Sparse)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.student_profile_legacy (
    student_id text PRIMARY KEY
        REFERENCES public.students(student_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    address text,
    age integer,
    emergency_contact text,
    parent_address text,
    num_brothers text,
    num_sisters text,
    mother_name text,
    father_name text,
    school_last_attended text,
    priority_course text,
    alt_course_1 text,
    alt_course_2 text,
    witnessed_conflict boolean DEFAULT false,
    is_safe_in_community boolean DEFAULT false,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

COMMENT ON TABLE public.student_profile_legacy IS
    'Quarantine table for superseded fallback, derived, duplicated NAT, and unused legacy student profile columns (restricted to Self, Admin, and Care Staff).';

-- ============================================================================
-- 4. Ownership, Privileges, and InitPlan Row-Level Security
-- ============================================================================

DO $$
DECLARE
    v_tbl text;
    v_all_tables text[] := ARRAY[
        'student_profile_personal',
        'student_profile_family',
        'student_profile_socio_economic',
        'student_profile_guardian',
        'student_profile_emergency',
        'student_profile_education',
        'student_profile_activities',
        'student_profile_scholarships',
        'student_profile_legal',
        'student_profile_legacy'
    ];
    v_directory_tables text[] := ARRAY[
        'student_profile_personal',
        'student_profile_education',
        'student_profile_activities',
        'student_profile_scholarships'
    ];
BEGIN
    FOREACH v_tbl IN ARRAY v_all_tables LOOP
        EXECUTE format('ALTER TABLE public.%I OWNER TO postgres;', v_tbl);
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', v_tbl);
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon;', v_tbl);
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated, service_role;', v_tbl);

        IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname = 'public' AND tablename = v_tbl AND policyname = v_tbl || '_self_read'
        ) THEN
            EXECUTE format(
                'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (student_id = (SELECT public.current_student_id()));',
                v_tbl || '_self_read',
                v_tbl
            );
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname = 'public' AND tablename = v_tbl AND policyname = v_tbl || '_admin_care_select'
        ) THEN
            EXECUTE format(
                'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((SELECT public.is_admin()) OR ((SELECT public.current_staff_role()) = ''Care Staff''::text));',
                v_tbl || '_admin_care_select',
                v_tbl
            );
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname = 'public' AND tablename = v_tbl AND policyname = v_tbl || '_admin_care_insert'
        ) THEN
            EXECUTE format(
                'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()) OR ((SELECT public.current_staff_role()) = ''Care Staff''::text));',
                v_tbl || '_admin_care_insert',
                v_tbl
            );
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname = 'public' AND tablename = v_tbl AND policyname = v_tbl || '_admin_care_update'
        ) THEN
            EXECUTE format(
                'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING ((SELECT public.is_admin()) OR ((SELECT public.current_staff_role()) = ''Care Staff''::text)) WITH CHECK ((SELECT public.is_admin()) OR ((SELECT public.current_staff_role()) = ''Care Staff''::text));',
                v_tbl || '_admin_care_update',
                v_tbl
            );
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname = 'public' AND tablename = v_tbl AND policyname = v_tbl || '_admin_delete'
        ) THEN
            EXECUTE format(
                'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING ((SELECT public.is_admin()));',
                v_tbl || '_admin_delete',
                v_tbl
            );
        END IF;
    END LOOP;

    FOREACH v_tbl IN ARRAY v_directory_tables LOOP
        IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname = 'public' AND tablename = v_tbl AND policyname = v_tbl || '_registrar_select'
        ) THEN
            EXECUTE format(
                'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((SELECT public.current_staff_role()) = ''Registrar''::text);',
                v_tbl || '_registrar_select',
                v_tbl
            );
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname = 'public' AND tablename = v_tbl AND policyname = v_tbl || '_dept_head_select'
        ) THEN
            EXECUTE format(
                'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (((SELECT public.current_staff_role()) = ''Department Head''::text) AND public.student_text_id_in_current_staff_department(student_id));',
                v_tbl || '_dept_head_select',
                v_tbl
            );
        END IF;
    END LOOP;
END;
$$;

-- ============================================================================
-- 5. Phase 1 Contract Verification
-- ============================================================================

DO $$
DECLARE
    v_expected_tables text[] := ARRAY[
        'student_profile_personal',
        'student_profile_family',
        'student_profile_socio_economic',
        'student_profile_guardian',
        'student_profile_emergency',
        'student_profile_education',
        'student_profile_activities',
        'student_profile_scholarships',
        'student_profile_legal',
        'student_profile_legacy'
    ];
    v_sensitive_tables text[] := ARRAY[
        'student_profile_family',
        'student_profile_socio_economic',
        'student_profile_guardian',
        'student_profile_emergency',
        'student_profile_legal',
        'student_profile_legacy'
    ];
    v_tbl text;
    v_rls_enabled boolean;
    v_fk_count integer;
    v_bad_fk_count integer;
    v_leaked_policy text;
BEGIN
    FOREACH v_tbl IN ARRAY v_expected_tables LOOP
        SELECT c.relrowsecurity
          INTO v_rls_enabled
          FROM pg_class AS c
          JOIN pg_namespace AS n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
           AND c.relname = v_tbl
           AND c.relkind = 'r';

        IF v_rls_enabled IS DISTINCT FROM true THEN
            RAISE EXCEPTION 'Table public.% is missing or does not have RLS enabled.', v_tbl;
        END IF;

        SELECT
            count(*) FILTER (WHERE con.confupdtype = 'c' AND con.confdeltype = 'c'),
            count(*) FILTER (WHERE con.confupdtype <> 'c' OR con.confdeltype <> 'c')
          INTO v_fk_count, v_bad_fk_count
          FROM pg_constraint AS con
          JOIN pg_class AS t ON t.oid = con.conrelid
          JOIN pg_namespace AS n ON n.oid = t.relnamespace
         WHERE n.nspname = 'public'
           AND t.relname = v_tbl
           AND con.contype = 'f'
           AND con.confrelid = 'public.students'::regclass;

        IF v_bad_fk_count > 0 OR v_fk_count <> 1 THEN
            RAISE EXCEPTION
                'Table public.% must have exactly 1 ON UPDATE CASCADE / ON DELETE CASCADE FK to public.students (valid=%, invalid=%).',
                v_tbl, v_fk_count, v_bad_fk_count;
        END IF;

        IF has_table_privilege('anon', format('public.%I', v_tbl)::regclass, 'SELECT')
           OR has_table_privilege('anon', format('public.%I', v_tbl)::regclass, 'INSERT')
           OR has_table_privilege('anon', format('public.%I', v_tbl)::regclass, 'UPDATE')
           OR has_table_privilege('anon', format('public.%I', v_tbl)::regclass, 'DELETE') THEN
            RAISE EXCEPTION 'anon must have zero privileges on public.%.', v_tbl;
        END IF;
    END LOOP;

    SELECT string_agg(p.tablename || '.' || p.policyname, ', ')
      INTO v_leaked_policy
      FROM pg_policies AS p
     WHERE p.schemaname = 'public'
       AND p.tablename = ANY(v_sensitive_tables)
       AND (p.policyname ~* '(registrar|dept_head)');

    IF v_leaked_policy IS NOT NULL THEN
        RAISE EXCEPTION 'Sensitive student profile tables must not expose Registrar or Dept Head policies: %', v_leaked_policy;
    END IF;
END;
$$;

