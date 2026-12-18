-- Move legacy student `section` into `public.student_profile_legacy`, mirror it
-- via `sync_students_to_profile_tables()`, and cut over the 7 Postgres functions
-- that previously read `public.students.section`.
--
-- Purely additive: preserves `public.students.section` until Phase 4 cleanup and
-- preserves all function signatures, security modes, search_path settings, and grants.

-- ============================================================================
-- 1. Add `section` to public.student_profile_legacy and backfill all rows
-- ============================================================================

ALTER TABLE public.student_profile_legacy
    ADD COLUMN IF NOT EXISTS section text;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'student_profile_legacy_section_len'
          AND conrelid = 'public.student_profile_legacy'::regclass
    ) THEN
        ALTER TABLE public.student_profile_legacy
            ADD CONSTRAINT student_profile_legacy_section_len
            CHECK ((section IS NULL) OR (char_length(section) <= 32)) NOT VALID;
    END IF;
END;
$$;

INSERT INTO public.student_profile_legacy (
    student_id,
    section,
    updated_at
)
SELECT
    s.student_id,
    s.section,
    timezone('utc'::text, now())
FROM public.students AS s
ON CONFLICT (student_id) DO UPDATE SET
    section = EXCLUDED.section,
    updated_at = timezone('utc'::text, now())
WHERE public.student_profile_legacy.section IS DISTINCT FROM EXCLUDED.section;

-- ============================================================================
-- 2. Extend dual-write bridge trigger function to mirror `section`
-- ============================================================================

CREATE OR REPLACE FUNCTION public.sync_students_to_profile_tables()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
    v_now timestamp with time zone := timezone('utc'::text, now());
    v_has_legacy boolean;
BEGIN
    IF TG_OP = 'INSERT' OR (
        OLD.dob, OLD.place_of_birth, OLD.nationality, OLD.sex, OLD.gender_identity,
        OLD.civil_status, OLD.religion, OLD.mobile, OLD.facebook_url,
        OLD.street, OLD.city, OLD.province, OLD.zip_code, OLD.region, OLD.region_other
    ) IS DISTINCT FROM (
        NEW.dob, NEW.place_of_birth, NEW.nationality, NEW.sex, NEW.gender_identity,
        NEW.civil_status, NEW.religion, NEW.mobile, NEW.facebook_url,
        NEW.street, NEW.city, NEW.province, NEW.zip_code, NEW.region, NEW.region_other
    ) THEN
        INSERT INTO public.student_profile_personal (
            student_id, dob, place_of_birth, nationality, sex, gender_identity,
            civil_status, religion, mobile, facebook_url,
            street, city, province, zip_code, region, region_other, updated_at
        ) VALUES (
            NEW.student_id, NEW.dob, NEW.place_of_birth, NEW.nationality, NEW.sex, NEW.gender_identity,
            NEW.civil_status, NEW.religion, NEW.mobile, NEW.facebook_url,
            NEW.street, NEW.city, NEW.province, NEW.zip_code, NEW.region, NEW.region_other, v_now
        )
        ON CONFLICT (student_id) DO UPDATE SET
            dob = EXCLUDED.dob,
            place_of_birth = EXCLUDED.place_of_birth,
            nationality = EXCLUDED.nationality,
            sex = EXCLUDED.sex,
            gender_identity = EXCLUDED.gender_identity,
            civil_status = EXCLUDED.civil_status,
            religion = EXCLUDED.religion,
            mobile = EXCLUDED.mobile,
            facebook_url = EXCLUDED.facebook_url,
            street = EXCLUDED.street,
            city = EXCLUDED.city,
            province = EXCLUDED.province,
            zip_code = EXCLUDED.zip_code,
            region = EXCLUDED.region,
            region_other = EXCLUDED.region_other,
            updated_at = v_now;
    END IF;

    IF TG_OP = 'INSERT' OR (
        OLD.spouse_name, OLD.spouse_occupation, OLD.spouse_employer_name, OLD.spouse_employer_address,
        OLD.spouse_contact, OLD.num_children, OLD.children_names_birthdates, OLD.currently_pregnant,
        OLD.mother_last_name, OLD.mother_given_name, OLD.mother_middle_name, OLD.mother_occupation,
        OLD.mother_status, OLD.mother_contact, OLD.mother_address,
        OLD.father_last_name, OLD.father_given_name, OLD.father_middle_name, OLD.father_occupation,
        OLD.father_status, OLD.father_contact, OLD.father_address,
        OLD.parents_num_children, OLD.birth_order, OLD.birth_order_other
    ) IS DISTINCT FROM (
        NEW.spouse_name, NEW.spouse_occupation, NEW.spouse_employer_name, NEW.spouse_employer_address,
        NEW.spouse_contact, NEW.num_children, NEW.children_names_birthdates, NEW.currently_pregnant,
        NEW.mother_last_name, NEW.mother_given_name, NEW.mother_middle_name, NEW.mother_occupation,
        NEW.mother_status, NEW.mother_contact, NEW.mother_address,
        NEW.father_last_name, NEW.father_given_name, NEW.father_middle_name, NEW.father_occupation,
        NEW.father_status, NEW.father_contact, NEW.father_address,
        NEW.parents_num_children, NEW.birth_order, NEW.birth_order_other
    ) THEN
        INSERT INTO public.student_profile_family (
            student_id, spouse_name, spouse_occupation, spouse_employer_name, spouse_employer_address,
            spouse_contact, num_children, children_names_birthdates, currently_pregnant,
            mother_last_name, mother_given_name, mother_middle_name, mother_occupation,
            mother_status, mother_contact, mother_address,
            father_last_name, father_given_name, father_middle_name, father_occupation,
            father_status, father_contact, father_address,
            parents_num_children, birth_order, birth_order_other, updated_at
        ) VALUES (
            NEW.student_id, NEW.spouse_name, NEW.spouse_occupation, NEW.spouse_employer_name, NEW.spouse_employer_address,
            NEW.spouse_contact, NEW.num_children, NEW.children_names_birthdates, NEW.currently_pregnant,
            NEW.mother_last_name, NEW.mother_given_name, NEW.mother_middle_name, NEW.mother_occupation,
            NEW.mother_status, NEW.mother_contact, NEW.mother_address,
            NEW.father_last_name, NEW.father_given_name, NEW.father_middle_name, NEW.father_occupation,
            NEW.father_status, NEW.father_contact, NEW.father_address,
            NEW.parents_num_children, NEW.birth_order, NEW.birth_order_other, v_now
        )
        ON CONFLICT (student_id) DO UPDATE SET
            spouse_name = EXCLUDED.spouse_name,
            spouse_occupation = EXCLUDED.spouse_occupation,
            spouse_employer_name = EXCLUDED.spouse_employer_name,
            spouse_employer_address = EXCLUDED.spouse_employer_address,
            spouse_contact = EXCLUDED.spouse_contact,
            num_children = EXCLUDED.num_children,
            children_names_birthdates = EXCLUDED.children_names_birthdates,
            currently_pregnant = EXCLUDED.currently_pregnant,
            mother_last_name = EXCLUDED.mother_last_name,
            mother_given_name = EXCLUDED.mother_given_name,
            mother_middle_name = EXCLUDED.mother_middle_name,
            mother_occupation = EXCLUDED.mother_occupation,
            mother_status = EXCLUDED.mother_status,
            mother_contact = EXCLUDED.mother_contact,
            mother_address = EXCLUDED.mother_address,
            father_last_name = EXCLUDED.father_last_name,
            father_given_name = EXCLUDED.father_given_name,
            father_middle_name = EXCLUDED.father_middle_name,
            father_occupation = EXCLUDED.father_occupation,
            father_status = EXCLUDED.father_status,
            father_contact = EXCLUDED.father_contact,
            father_address = EXCLUDED.father_address,
            parents_num_children = EXCLUDED.parents_num_children,
            birth_order = EXCLUDED.birth_order,
            birth_order_other = EXCLUDED.birth_order_other,
            updated_at = v_now;
    END IF;

    IF TG_OP = 'INSERT' OR (
        OLD.supporter, OLD.supporter_contact, OLD.is_working_student, OLD.working_student_type,
        OLD.working_student_type_other, OLD.employer_name, OLD.employer_address, OLD.work_experiences,
        OLD.is_pwd, OLD.pwd_number, OLD.pwd_type, OLD.pwd_type_other, OLD.disability_cause, OLD.pwd_document_url,
        OLD.is_indigenous, OLD.indigenous_group, OLD.indigenous_group_other, OLD.ip_document_url,
        OLD.is_four_ps_member, OLD.four_ps_document_url, OLD.is_rebel_returnee,
        OLD.is_solo_parent, OLD.is_child_of_solo_parent, OLD.solo_parent_document_url,
        OLD.is_orphan, OLD.orphan_cause, OLD.orphan_cause_other,
        OLD.is_homeless_citizen, OLD.is_senior_citizen, OLD.senior_citizen_document_url
    ) IS DISTINCT FROM (
        NEW.supporter, NEW.supporter_contact, NEW.is_working_student, NEW.working_student_type,
        NEW.working_student_type_other, NEW.employer_name, NEW.employer_address, NEW.work_experiences,
        NEW.is_pwd, NEW.pwd_number, NEW.pwd_type, NEW.pwd_type_other, NEW.disability_cause, NEW.pwd_document_url,
        NEW.is_indigenous, NEW.indigenous_group, NEW.indigenous_group_other, NEW.ip_document_url,
        NEW.is_four_ps_member, NEW.four_ps_document_url, NEW.is_rebel_returnee,
        NEW.is_solo_parent, NEW.is_child_of_solo_parent, NEW.solo_parent_document_url,
        NEW.is_orphan, NEW.orphan_cause, NEW.orphan_cause_other,
        NEW.is_homeless_citizen, NEW.is_senior_citizen, NEW.senior_citizen_document_url
    ) THEN
        INSERT INTO public.student_profile_socio_economic (
            student_id, supporter, supporter_contact, is_working_student, working_student_type,
            working_student_type_other, employer_name, employer_address, work_experiences,
            is_pwd, pwd_number, pwd_type, pwd_type_other, disability_cause, pwd_document_url,
            is_indigenous, indigenous_group, indigenous_group_other, ip_document_url,
            is_four_ps_member, four_ps_document_url, is_rebel_returnee,
            is_solo_parent, is_child_of_solo_parent, solo_parent_document_url,
            is_orphan, orphan_cause, orphan_cause_other,
            is_homeless_citizen, is_senior_citizen, senior_citizen_document_url, updated_at
        ) VALUES (
            NEW.student_id, NEW.supporter, NEW.supporter_contact, NEW.is_working_student, NEW.working_student_type,
            NEW.working_student_type_other, NEW.employer_name, NEW.employer_address, NEW.work_experiences,
            NEW.is_pwd, NEW.pwd_number, NEW.pwd_type, NEW.pwd_type_other, NEW.disability_cause, NEW.pwd_document_url,
            NEW.is_indigenous, NEW.indigenous_group, NEW.indigenous_group_other, NEW.ip_document_url,
            NEW.is_four_ps_member, NEW.four_ps_document_url, NEW.is_rebel_returnee,
            NEW.is_solo_parent, NEW.is_child_of_solo_parent, NEW.solo_parent_document_url,
            NEW.is_orphan, NEW.orphan_cause, NEW.orphan_cause_other,
            NEW.is_homeless_citizen, NEW.is_senior_citizen, NEW.senior_citizen_document_url, v_now
        )
        ON CONFLICT (student_id) DO UPDATE SET
            supporter = EXCLUDED.supporter,
            supporter_contact = EXCLUDED.supporter_contact,
            is_working_student = EXCLUDED.is_working_student,
            working_student_type = EXCLUDED.working_student_type,
            working_student_type_other = EXCLUDED.working_student_type_other,
            employer_name = EXCLUDED.employer_name,
            employer_address = EXCLUDED.employer_address,
            work_experiences = EXCLUDED.work_experiences,
            is_pwd = EXCLUDED.is_pwd,
            pwd_number = EXCLUDED.pwd_number,
            pwd_type = EXCLUDED.pwd_type,
            pwd_type_other = EXCLUDED.pwd_type_other,
            disability_cause = EXCLUDED.disability_cause,
            pwd_document_url = EXCLUDED.pwd_document_url,
            is_indigenous = EXCLUDED.is_indigenous,
            indigenous_group = EXCLUDED.indigenous_group,
            indigenous_group_other = EXCLUDED.indigenous_group_other,
            ip_document_url = EXCLUDED.ip_document_url,
            is_four_ps_member = EXCLUDED.is_four_ps_member,
            four_ps_document_url = EXCLUDED.four_ps_document_url,
            is_rebel_returnee = EXCLUDED.is_rebel_returnee,
            is_solo_parent = EXCLUDED.is_solo_parent,
            is_child_of_solo_parent = EXCLUDED.is_child_of_solo_parent,
            solo_parent_document_url = EXCLUDED.solo_parent_document_url,
            is_orphan = EXCLUDED.is_orphan,
            orphan_cause = EXCLUDED.orphan_cause,
            orphan_cause_other = EXCLUDED.orphan_cause_other,
            is_homeless_citizen = EXCLUDED.is_homeless_citizen,
            is_senior_citizen = EXCLUDED.is_senior_citizen,
            senior_citizen_document_url = EXCLUDED.senior_citizen_document_url,
            updated_at = v_now;
    END IF;

    IF TG_OP = 'INSERT' OR (
        OLD.guardian_name, OLD.guardian_address, OLD.guardian_contact, OLD.guardian_relation
    ) IS DISTINCT FROM (
        NEW.guardian_name, NEW.guardian_address, NEW.guardian_contact, NEW.guardian_relation
    ) THEN
        INSERT INTO public.student_profile_guardian (
            student_id, guardian_name, guardian_address, guardian_contact, guardian_relation, updated_at
        ) VALUES (
            NEW.student_id, NEW.guardian_name, NEW.guardian_address, NEW.guardian_contact, NEW.guardian_relation, v_now
        )
        ON CONFLICT (student_id) DO UPDATE SET
            guardian_name = EXCLUDED.guardian_name,
            guardian_address = EXCLUDED.guardian_address,
            guardian_contact = EXCLUDED.guardian_contact,
            guardian_relation = EXCLUDED.guardian_relation,
            updated_at = v_now;
    END IF;

    IF TG_OP = 'INSERT' OR (
        OLD.emergency_name, OLD.emergency_address, OLD.emergency_relationship, OLD.emergency_number
    ) IS DISTINCT FROM (
        NEW.emergency_name, NEW.emergency_address, NEW.emergency_relationship, NEW.emergency_number
    ) THEN
        INSERT INTO public.student_profile_emergency (
            student_id, emergency_name, emergency_address, emergency_relationship, emergency_number, updated_at
        ) VALUES (
            NEW.student_id, NEW.emergency_name, NEW.emergency_address, NEW.emergency_relationship, NEW.emergency_number, v_now
        )
        ON CONFLICT (student_id) DO UPDATE SET
            emergency_name = EXCLUDED.emergency_name,
            emergency_address = EXCLUDED.emergency_address,
            emergency_relationship = EXCLUDED.emergency_relationship,
            emergency_number = EXCLUDED.emergency_number,
            updated_at = v_now;
    END IF;

    IF TG_OP = 'INSERT' OR (
        OLD.elem_school, OLD.elem_year_graduated, OLD.junior_high_school, OLD.junior_high_year_graduated,
        OLD.senior_high_school, OLD.senior_high_year_graduated, OLD.college_school, OLD.college_year_graduated,
        OLD.honors_awards, OLD.tesda_nc2_acquired, OLD.eligibility_acquired, OLD.special_trainings_attended
    ) IS DISTINCT FROM (
        NEW.elem_school, NEW.elem_year_graduated, NEW.junior_high_school, NEW.junior_high_year_graduated,
        NEW.senior_high_school, NEW.senior_high_year_graduated, NEW.college_school, NEW.college_year_graduated,
        NEW.honors_awards, NEW.tesda_nc2_acquired, NEW.eligibility_acquired, NEW.special_trainings_attended
    ) THEN
        INSERT INTO public.student_profile_education (
            student_id, elem_school, elem_year_graduated, junior_high_school, junior_high_year_graduated,
            senior_high_school, senior_high_year_graduated, college_school, college_year_graduated,
            honors_awards, tesda_nc2_acquired, eligibility_acquired, special_trainings_attended, updated_at
        ) VALUES (
            NEW.student_id, NEW.elem_school, NEW.elem_year_graduated, NEW.junior_high_school, NEW.junior_high_year_graduated,
            NEW.senior_high_school, NEW.senior_high_year_graduated, NEW.college_school, NEW.college_year_graduated,
            NEW.honors_awards, NEW.tesda_nc2_acquired, NEW.eligibility_acquired, NEW.special_trainings_attended, v_now
        )
        ON CONFLICT (student_id) DO UPDATE SET
            elem_school = EXCLUDED.elem_school,
            elem_year_graduated = EXCLUDED.elem_year_graduated,
            junior_high_school = EXCLUDED.junior_high_school,
            junior_high_year_graduated = EXCLUDED.junior_high_year_graduated,
            senior_high_school = EXCLUDED.senior_high_school,
            senior_high_year_graduated = EXCLUDED.senior_high_year_graduated,
            college_school = EXCLUDED.college_school,
            college_year_graduated = EXCLUDED.college_year_graduated,
            honors_awards = EXCLUDED.honors_awards,
            tesda_nc2_acquired = EXCLUDED.tesda_nc2_acquired,
            eligibility_acquired = EXCLUDED.eligibility_acquired,
            special_trainings_attended = EXCLUDED.special_trainings_attended,
            updated_at = v_now;
    END IF;

    IF TG_OP = 'INSERT' OR (
        OLD.extracurricular_activities, OLD.holds_public_service_position, OLD.public_service_position,
        OLD.organizations_memberships, OLD.sports_skills, OLD.other_talents
    ) IS DISTINCT FROM (
        NEW.extracurricular_activities, NEW.holds_public_service_position, NEW.public_service_position,
        NEW.organizations_memberships, NEW.sports_skills, NEW.other_talents
    ) THEN
        INSERT INTO public.student_profile_activities (
            student_id, extracurricular_activities, holds_public_service_position, public_service_position,
            organizations_memberships, sports_skills, other_talents, updated_at
        ) VALUES (
            NEW.student_id, NEW.extracurricular_activities, NEW.holds_public_service_position, NEW.public_service_position,
            NEW.organizations_memberships, NEW.sports_skills, NEW.other_talents, v_now
        )
        ON CONFLICT (student_id) DO UPDATE SET
            extracurricular_activities = EXCLUDED.extracurricular_activities,
            holds_public_service_position = EXCLUDED.holds_public_service_position,
            public_service_position = EXCLUDED.public_service_position,
            organizations_memberships = EXCLUDED.organizations_memberships,
            sports_skills = EXCLUDED.sports_skills,
            other_talents = EXCLUDED.other_talents,
            updated_at = v_now;
    END IF;

    IF TG_OP = 'INSERT' OR OLD.scholarships_availed IS DISTINCT FROM NEW.scholarships_availed THEN
        INSERT INTO public.student_profile_scholarships (
            student_id, scholarships_availed, updated_at
        ) VALUES (
            NEW.student_id, NEW.scholarships_availed, v_now
        )
        ON CONFLICT (student_id) DO UPDATE SET
            scholarships_availed = EXCLUDED.scholarships_availed,
            updated_at = v_now;
    END IF;

    IF TG_OP = 'INSERT' OR (
        OLD.has_been_criminally_charged, OLD.criminal_charge_details,
        OLD.has_been_convicted_of_crime, OLD.crime_conviction_details
    ) IS DISTINCT FROM (
        NEW.has_been_criminally_charged, NEW.criminal_charge_details,
        NEW.has_been_convicted_of_crime, NEW.crime_conviction_details
    ) THEN
        INSERT INTO public.student_profile_legal (
            student_id, has_been_criminally_charged, criminal_charge_details,
            has_been_convicted_of_crime, crime_conviction_details, updated_at
        ) VALUES (
            NEW.student_id, NEW.has_been_criminally_charged, NEW.criminal_charge_details,
            NEW.has_been_convicted_of_crime, NEW.crime_conviction_details, v_now
        )
        ON CONFLICT (student_id) DO UPDATE SET
            has_been_criminally_charged = EXCLUDED.has_been_criminally_charged,
            criminal_charge_details = EXCLUDED.criminal_charge_details,
            has_been_convicted_of_crime = EXCLUDED.has_been_convicted_of_crime,
            crime_conviction_details = EXCLUDED.crime_conviction_details,
            updated_at = v_now;
    END IF;

    v_has_legacy := (
        nullif(btrim(NEW.address), '') IS NOT NULL
        OR NEW.age IS NOT NULL
        OR nullif(btrim(NEW.emergency_contact), '') IS NOT NULL
        OR nullif(btrim(NEW.parent_address), '') IS NOT NULL
        OR nullif(btrim(NEW.num_brothers), '') IS NOT NULL
        OR nullif(btrim(NEW.num_sisters), '') IS NOT NULL
        OR nullif(btrim(NEW.mother_name), '') IS NOT NULL
        OR nullif(btrim(NEW.father_name), '') IS NOT NULL
        OR nullif(btrim(NEW.school_last_attended), '') IS NOT NULL
        OR nullif(btrim(NEW.priority_course), '') IS NOT NULL
        OR nullif(btrim(NEW.alt_course_1), '') IS NOT NULL
        OR nullif(btrim(NEW.alt_course_2), '') IS NOT NULL
        OR NEW.witnessed_conflict IS TRUE
        OR NEW.is_safe_in_community IS TRUE
        OR nullif(btrim(NEW.section), '') IS NOT NULL
    );

    IF (TG_OP = 'INSERT' AND v_has_legacy) OR (
        TG_OP = 'UPDATE' AND (
            OLD.address, OLD.age, OLD.emergency_contact, OLD.parent_address,
            OLD.num_brothers, OLD.num_sisters, OLD.mother_name, OLD.father_name,
            OLD.school_last_attended, OLD.priority_course, OLD.alt_course_1, OLD.alt_course_2,
            OLD.witnessed_conflict, OLD.is_safe_in_community, OLD.section
        ) IS DISTINCT FROM (
            NEW.address, NEW.age, NEW.emergency_contact, NEW.parent_address,
            NEW.num_brothers, NEW.num_sisters, NEW.mother_name, NEW.father_name,
            NEW.school_last_attended, NEW.priority_course, NEW.alt_course_1, NEW.alt_course_2,
            NEW.witnessed_conflict, NEW.is_safe_in_community, NEW.section
        )
    ) THEN
        INSERT INTO public.student_profile_legacy (
            student_id, address, age, emergency_contact, parent_address,
            num_brothers, num_sisters, mother_name, father_name,
            school_last_attended, priority_course, alt_course_1, alt_course_2,
            witnessed_conflict, is_safe_in_community, section, updated_at
        ) VALUES (
            NEW.student_id, NEW.address, NEW.age, NEW.emergency_contact, NEW.parent_address,
            NEW.num_brothers, NEW.num_sisters, NEW.mother_name, NEW.father_name,
            NEW.school_last_attended, NEW.priority_course, NEW.alt_course_1, NEW.alt_course_2,
            NEW.witnessed_conflict, NEW.is_safe_in_community, NEW.section, v_now
        )
        ON CONFLICT (student_id) DO UPDATE SET
            address = EXCLUDED.address,
            age = EXCLUDED.age,
            emergency_contact = EXCLUDED.emergency_contact,
            parent_address = EXCLUDED.parent_address,
            num_brothers = EXCLUDED.num_brothers,
            num_sisters = EXCLUDED.num_sisters,
            mother_name = EXCLUDED.mother_name,
            father_name = EXCLUDED.father_name,
            school_last_attended = EXCLUDED.school_last_attended,
            priority_course = EXCLUDED.priority_course,
            alt_course_1 = EXCLUDED.alt_course_1,
            alt_course_2 = EXCLUDED.alt_course_2,
            witnessed_conflict = EXCLUDED.witnessed_conflict,
            is_safe_in_community = EXCLUDED.is_safe_in_community,
            section = EXCLUDED.section,
            updated_at = v_now;
    END IF;

    RETURN NEW;
END;
$$;

ALTER FUNCTION public.sync_students_to_profile_tables() OWNER TO postgres;

REVOKE ALL ON FUNCTION public.sync_students_to_profile_tables()
    FROM PUBLIC, anon, authenticated, service_role;

-- ============================================================================
-- 3. Cut over the 7 SQL functions from students.section to student_profile_legacy.section
-- ============================================================================

-- 3a. public.get_students_directory_rows()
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
        lg.section,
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

-- 3b. public.search_care_students_impl(...)
CREATE OR REPLACE FUNCTION public.search_care_students_impl(
    p_search text DEFAULT ''::text,
    p_department text DEFAULT NULL::text,
    p_course text DEFAULT NULL::text,
    p_year_level text DEFAULT NULL::text,
    p_section text DEFAULT NULL::text,
    p_status text DEFAULT NULL::text,
    p_page integer DEFAULT 1,
    p_page_size integer DEFAULT 5,
    p_sort_column text DEFAULT 'created_at'::text,
    p_sort_ascending boolean DEFAULT false
)
RETURNS TABLE(
    id bigint,
    created_at timestamp with time zone,
    student_id text,
    first_name text,
    last_name text,
    course text,
    year_level text,
    section text,
    department text,
    status text,
    profile_completed boolean,
    course_year_update_required boolean,
    course_year_window_start timestamp with time zone,
    course_year_window_end timestamp with time zone,
    course_year_confirmed_at timestamp with time zone,
    course_year_archive jsonb,
    is_archived boolean,
    archived_at timestamp with time zone,
    archived_reason text,
    archived_by text,
    archive_note text,
    total_count bigint
)
LANGUAGE sql
STABLE
SET search_path TO 'public', 'extensions'
AS $$
    with params as (
        select
            regexp_split_to_array(lower(trim(coalesce(p_search, ''))), '\s+') as tokens,
            lower(trim(regexp_replace(coalesce(p_search, ''), '\s+', ' ', 'g'))) as phrase,
            greatest(1, least(coalesce(p_page_size, 5), 100)) as safe_page_size,
            greatest(0, (greatest(1, coalesce(p_page, 1)) - 1) * greatest(1, least(coalesce(p_page_size, 5), 100))) as safe_offset,
            nullif(p_department, 'All') as department_filter,
            nullif(p_course, 'All') as course_filter,
            nullif(p_year_level, 'All') as year_level_filter,
            nullif(p_section, 'All') as section_filter,
            nullif(p_status, 'All') as status_filter
    ),
    matched as (
        select
            s.id,
            s.created_at,
            s.student_id,
            s.first_name,
            s.last_name,
            s.course,
            s.year_level,
            lg.section,
            s.department,
            s.status,
            s.profile_completed,
            s.course_year_update_required,
            s.course_year_window_start,
            s.course_year_window_end,
            s.course_year_confirmed_at,
            s.course_year_archive,
            s.is_archived,
            s.archived_at,
            s.archived_reason,
            s.archived_by,
            s.archive_note,
            (
                case
                    when p.phrase = '' then 0
                    when lower(trim(concat_ws(' ', s.first_name, s.last_name))) = p.phrase
                      or lower(trim(concat_ws(' ', s.last_name, s.first_name))) = p.phrase then -20
                    when lower(trim(concat_ws(' ', s.first_name, s.last_name))) like p.phrase || '%'
                      or lower(trim(concat_ws(' ', s.last_name, s.first_name))) like p.phrase || '%' then -15
                    when lower(trim(concat_ws(' ', s.first_name, s.last_name))) like '%' || p.phrase || '%'
                      or lower(trim(concat_ws(' ', s.last_name, s.first_name))) like '%' || p.phrase || '%' then -6
                    else 0
                end
                +
                coalesce((
                    select sum(
                        case
                            when lower(coalesce(s.first_name, '')) = token.value
                              or lower(coalesce(s.last_name, '')) = token.value then 0
                            when lower(coalesce(s.first_name, '')) like token.value || '%'
                              or lower(coalesce(s.last_name, '')) like token.value || '%' then 1
                            when lower(coalesce(s.first_name, '')) like '%' || token.value || '%'
                              or lower(coalesce(s.last_name, '')) like '%' || token.value || '%' then 4
                            when lower(coalesce(s.student_id, '')) like '%' || token.value || '%' then 8
                            else 30
                        end
                    )
                    from unnest(p.tokens) as token(value)
                    where token.value <> ''
                ), 0)
            )::integer as search_rank
        from public.students s
        left join public.student_profile_legacy lg on lg.student_id = s.student_id
        cross join params p
        where s.is_archived = false
          and (p.department_filter is null or s.department = p.department_filter)
          and (p.course_filter is null or s.course = p.course_filter)
          and (p.year_level_filter is null or s.year_level = p.year_level_filter)
          and (p.section_filter is null or lg.section = p.section_filter)
          and (
              p.status_filter is null
              or (p.status_filter = 'Incomplete' and coalesce(s.profile_completed, false) = false)
              or (p.status_filter <> 'Incomplete' and s.status = p.status_filter)
          )
          and (
              p.phrase = ''
              or not exists (
                  select 1
                  from unnest(p.tokens) as token(value)
                  where token.value <> ''
                    and not (
                        lower(coalesce(s.first_name, '')) like '%' || token.value || '%'
                        or lower(coalesce(s.last_name, '')) like '%' || token.value || '%'
                        or lower(coalesce(s.student_id, '')) like '%' || token.value || '%'
                    )
              )
          )
    ),
    counted as (
        select matched.*, count(*) over() as total_count
        from matched
    )
    select
        counted.id,
        counted.created_at,
        counted.student_id,
        counted.first_name,
        counted.last_name,
        counted.course,
        counted.year_level,
        counted.section,
        counted.department,
        counted.status,
        counted.profile_completed,
        counted.course_year_update_required,
        counted.course_year_window_start,
        counted.course_year_window_end,
        counted.course_year_confirmed_at,
        counted.course_year_archive,
        counted.is_archived,
        counted.archived_at,
        counted.archived_reason,
        counted.archived_by,
        counted.archive_note,
        counted.total_count
    from counted
    order by
        counted.search_rank asc,
        case when p_sort_column = 'last_name' and coalesce(p_sort_ascending, true) then lower(counted.last_name) end asc nulls last,
        case when p_sort_column = 'last_name' and not coalesce(p_sort_ascending, true) then lower(counted.last_name) end desc nulls last,
        case when p_sort_column = 'student_id' and coalesce(p_sort_ascending, true) then counted.student_id end asc nulls last,
        case when p_sort_column = 'student_id' and not coalesce(p_sort_ascending, true) then counted.student_id end desc nulls last,
        case when p_sort_column = 'course' and coalesce(p_sort_ascending, true) then lower(counted.course) end asc nulls last,
        case when p_sort_column = 'course' and not coalesce(p_sort_ascending, true) then lower(counted.course) end desc nulls last,
        case when p_sort_column = 'status' and coalesce(p_sort_ascending, true) then lower(counted.status) end asc nulls last,
        case when p_sort_column = 'status' and not coalesce(p_sort_ascending, true) then lower(counted.status) end desc nulls last,
        case when p_sort_column = 'created_at' and coalesce(p_sort_ascending, false) then counted.created_at end asc nulls last,
        case when p_sort_column = 'created_at' and not coalesce(p_sort_ascending, false) then counted.created_at end desc nulls last,
        lower(counted.first_name) asc nulls last,
        lower(counted.last_name) asc nulls last,
        counted.student_id asc nulls last
    limit (select safe_page_size from params)
    offset (select safe_offset from params);
$$;

ALTER FUNCTION public.search_care_students_impl(text, text, text, text, text, text, integer, integer, text, boolean) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.search_care_students_impl(text, text, text, text, text, text, integer, integer, text, boolean)
    FROM PUBLIC, anon, authenticated, service_role;

-- 3c. public.public_get_active_events(p_student_id text)
CREATE OR REPLACE FUNCTION public.public_get_active_events(p_student_id text DEFAULT NULL::text)
RETURNS TABLE(
    id bigint,
    created_at timestamp with time zone,
    title text,
    type text,
    description text,
    location text,
    event_date date,
    event_time text,
    end_time time without time zone,
    attendees bigint,
    is_archived boolean,
    participation_mode text,
    audience_type text,
    audience_departments text[],
    audience_courses text[],
    audience_year_levels text[],
    audience_sections text[],
    allow_walk_ins boolean,
    capacity integer,
    registration_deadline timestamp with time zone,
    require_photo boolean,
    require_geolocation boolean,
    attendance_closes_at timestamp with time zone
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    v_student public.students;
    v_student_section text;
BEGIN
    IF nullif(trim(coalesce(p_student_id, '')), '') IS NOT NULL THEN
        v_student := public.public_resolve_student(p_student_id);
        IF v_student.student_id IS NOT NULL THEN
            SELECT lg.section
            INTO v_student_section
            FROM public.student_profile_legacy AS lg
            WHERE lg.student_id = v_student.student_id;
        END IF;
    END IF;

    RETURN QUERY
    SELECT
        e.id, e.created_at, e.title, e.type, e.description, e.location,
        e.event_date, e.event_time, e.end_time, e.attendees, e.is_archived,
        e.participation_mode, e.audience_type, e.audience_departments,
        e.audience_courses, e.audience_year_levels, e.audience_sections,
        e.allow_walk_ins, e.capacity, e.registration_deadline,
        e.require_photo, e.require_geolocation, e.attendance_closes_at
    FROM public.events e
    WHERE NOT coalesce(e.is_archived, false)
      -- No id: a guest sees every live event, exactly as before.
      AND (
        v_student.student_id IS NULL
        OR (
            (e.audience_type <> 'graduating_students'
                OR lower(coalesce(v_student.status, '')) = 'graduating'
                OR lower(coalesce(v_student.year_level, '')) IN ('4th year', '5th year'))
            AND (cardinality(coalesce(e.audience_departments, '{}'::text[])) = 0
                OR coalesce(v_student.department, '') = ANY(e.audience_departments))
            AND (cardinality(coalesce(e.audience_courses, '{}'::text[])) = 0
                OR coalesce(v_student.course, '') = ANY(e.audience_courses))
            AND (cardinality(coalesce(e.audience_year_levels, '{}'::text[])) = 0
                OR coalesce(v_student.year_level, '') = ANY(e.audience_year_levels))
            AND (cardinality(coalesce(e.audience_sections, '{}'::text[])) = 0
                OR coalesce(v_student_section, '') = ANY(e.audience_sections))
        )
      )
    ORDER BY e.created_at DESC;
END;
$$;

ALTER FUNCTION public.public_get_active_events(text) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.public_get_active_events(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_get_active_events(text) TO anon, authenticated, service_role;

-- 3d. public.public_event_time_in(p_event_id bigint, p_student_id text, p_confirmed boolean)
CREATE OR REPLACE FUNCTION public.public_event_time_in(
    p_event_id bigint,
    p_student_id text,
    p_confirmed boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    v_student public.students;
    v_student_section text;
    v_event public.events;
    v_start timestamptz;
    v_end timestamptz;
    v_checkin_close timestamptz;
    v_mismatch_reason text := null;
BEGIN
    v_student := public.public_resolve_student(p_student_id);
    IF v_student.student_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Student ID was not found.');
    END IF;

    IF NOT public.public_throttle_take(v_student.student_id, 'time_in', 10, interval '5 minutes') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Too many attempts. Please wait a few minutes and try again.');
    END IF;

    SELECT lg.section
    INTO v_student_section
    FROM public.student_profile_legacy AS lg
    WHERE lg.student_id = v_student.student_id;

    SELECT * INTO v_event
    FROM public.events
    WHERE id = p_event_id AND NOT coalesce(is_archived, false)
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Event was not found.');
    END IF;

    IF lower(coalesce(v_event.type, '')) NOT IN ('event', 'seminar', 'orientation', 'meeting') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Attendance is not available for this item.');
    END IF;

    SELECT w.start_at, w.end_at, w.checkin_close
    INTO v_start, v_end, v_checkin_close
    FROM public.public_event_window(v_event) w;

    IF v_start IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'The event attendance window is not configured.');
    END IF;

    IF now() < v_start THEN
        RETURN jsonb_build_object('success', false, 'error', 'Time in is not open yet.');
    END IF;
    IF now() > v_checkin_close THEN
        RETURN jsonb_build_object('success', false, 'error', 'Time in is already closed.');
    END IF;

    -- Audience eligibility checks
    IF v_event.audience_type = 'peer_facilitators' THEN
        IF NOT EXISTS (
            SELECT 1 FROM public.peer_facilitators
            WHERE student_id = v_student.student_id AND archived_at IS NULL
        ) THEN
            v_mismatch_reason := 'This event is designated for CARE Peer Facilitators.';
        END IF;
    ELSIF v_event.audience_type = 'graduating_students'
       AND lower(coalesce(v_student.status, '')) <> 'graduating'
       AND lower(coalesce(v_student.year_level, '')) NOT IN ('4th year', '5th year') THEN
        v_mismatch_reason := 'This event is designated for graduating students.';
    ELSIF cardinality(coalesce(v_event.audience_year_levels, '{}'::text[])) > 0
       AND NOT (coalesce(v_student.year_level, '') = ANY(v_event.audience_year_levels)) THEN
        v_mismatch_reason := 'This event is designated for ' || array_to_string(v_event.audience_year_levels, ', ') || '.';
    ELSIF cardinality(coalesce(v_event.audience_departments, '{}'::text[])) > 0
       AND NOT (coalesce(v_student.department, '') = ANY(v_event.audience_departments)) THEN
        v_mismatch_reason := 'This event is designated for ' || array_to_string(v_event.audience_departments, ', ') || '.';
    ELSIF cardinality(coalesce(v_event.audience_courses, '{}'::text[])) > 0
       AND NOT (coalesce(v_student.course, '') = ANY(v_event.audience_courses)) THEN
        v_mismatch_reason := 'This event is designated for ' || array_to_string(v_event.audience_courses, ', ') || '.';
    ELSIF cardinality(coalesce(v_event.audience_sections, '{}'::text[])) > 0
       AND NOT (coalesce(v_student_section, '') = ANY(v_event.audience_sections)) THEN
        v_mismatch_reason := 'This event is designated for Section ' || array_to_string(v_event.audience_sections, ', ') || '.';
    END IF;

    IF v_mismatch_reason IS NOT NULL AND NOT p_confirmed THEN
        RETURN jsonb_build_object(
            'success', false,
            'needs_confirmation', true,
            'error', v_mismatch_reason || ' Are you sure you want to attend?'
        );
    END IF;

    IF v_event.participation_mode = 'registration_required'
       AND NOT coalesce(v_event.allow_walk_ins, false)
       AND NOT EXISTS (
           SELECT 1 FROM public.event_registrations
           WHERE event_id = p_event_id
             AND student_id = v_student.student_id
             AND status IN ('Registered', 'Attended')
       ) THEN
        RETURN jsonb_build_object('success', false, 'error', 'Register for this event in the student portal before timing in.');
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.event_attendance
        WHERE event_id = p_event_id AND student_id = v_student.student_id
    ) THEN
        RETURN jsonb_build_object('success', false, 'error', 'You are already timed in for this event.');
    END IF;

    INSERT INTO public.event_attendance (
        event_id,
        student_id,
        student_name,
        department,
        time_in,
        checked_in_at
    ) VALUES (
        p_event_id,
        v_student.student_id,
        trim(concat_ws(' ', v_student.first_name, v_student.middle_name, v_student.last_name, v_student.suffix)),
        v_student.department,
        now(),
        now()
    );

    UPDATE public.events
    SET attendees = (SELECT count(*) FROM public.event_attendance WHERE event_id = p_event_id)
    WHERE id = p_event_id;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Timed in. Your attendance has been recorded.'
    );
END;
$$;

ALTER FUNCTION public.public_event_time_in(bigint, text, boolean) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.public_event_time_in(bigint, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_event_time_in(bigint, text, boolean) TO anon, authenticated, service_role;

-- 3e. public.public_get_peer_attendance(p_student_id text)
CREATE OR REPLACE FUNCTION public.public_get_peer_attendance(p_student_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
    v_student public.students;
    v_student_section text;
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

    SELECT lg.section
    INTO v_student_section
    FROM public.student_profile_legacy AS lg
    WHERE lg.student_id = v_student.student_id;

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
        'section', coalesce(v_student_section, ''),
        'peer_year', coalesce(v_peer.peer_year, v_settings.school_year, ''),
        'time_in_enabled', coalesce(v_settings.time_in_enabled, true),
        'school_year', coalesce(v_settings.school_year, ''),
        'open_session', v_open_session,
        'sessions', v_sessions
    );
END;
$$;

ALTER FUNCTION public.public_get_peer_attendance(text) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.public_get_peer_attendance(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_get_peer_attendance(text) TO anon, authenticated, service_role;

-- 3f. public.record_student_event_attendance(...)
CREATE OR REPLACE FUNCTION public.record_student_event_attendance(
    p_event_id bigint,
    p_action text,
    p_proof_url text DEFAULT NULL::text,
    p_latitude double precision DEFAULT NULL::double precision,
    p_longitude double precision DEFAULT NULL::double precision
)
RETURNS public.event_attendance
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    v_action text;
    v_student_id text;
    v_student public.students%rowtype;
    v_student_section text;
    v_event public.events%rowtype;
    v_attendance public.event_attendance%rowtype;
    v_event_start_at timestamptz;
    v_event_end_at timestamptz;
    v_close_at timestamptz;
    v_proof_prefix text;
    v_half_chord double precision;
    v_distance_meters double precision;
BEGIN
    v_action := lower(trim(coalesce(p_action, '')));
    IF v_action NOT IN ('check_in', 'check_out') THEN
        RAISE EXCEPTION 'Attendance action must be check_in or check_out.';
    END IF;

    v_student_id := public.current_student_id();
    IF v_student_id IS NULL THEN
        RAISE EXCEPTION 'Student account is not linked to the current session.';
    END IF;

    SELECT * INTO v_student
    FROM public.students
    WHERE student_id = v_student_id AND NOT coalesce(is_archived, false)
    LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Active student profile was not found.';
    END IF;

    SELECT lg.section
    INTO v_student_section
    FROM public.student_profile_legacy AS lg
    WHERE lg.student_id = v_student.student_id;

    SELECT * INTO v_event
    FROM public.events
    WHERE id = p_event_id AND NOT coalesce(is_archived, false)
    LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Event was not found.';
    END IF;

    IF lower(coalesce(v_event.type, '')) NOT IN ('event', 'seminar', 'orientation', 'meeting') THEN
        RAISE EXCEPTION 'Attendance is not available for this item.';
    END IF;

    IF v_event.event_date IS NULL OR nullif(trim(v_event.event_time), '') IS NULL THEN
        RAISE EXCEPTION 'The event attendance window is not configured.';
    END IF;

    BEGIN
        v_event_start_at := (v_event.event_date + v_event.event_time::time) AT TIME ZONE 'Asia/Manila';
        v_event_end_at := CASE
            WHEN v_event.end_time IS NOT NULL
                THEN (v_event.event_date + v_event.end_time) AT TIME ZONE 'Asia/Manila'
            ELSE v_event_start_at + interval '3 hours'
        END;
    EXCEPTION
        WHEN invalid_datetime_format OR datetime_field_overflow THEN
            RAISE EXCEPTION 'The event attendance window is invalid.';
    END;

    IF v_event_end_at <= v_event_start_at THEN
        RAISE EXCEPTION 'The event attendance window is invalid.';
    END IF;

    v_close_at := coalesce(v_event.attendance_closes_at, v_event_end_at + interval '3 days');

    IF v_action = 'check_in' THEN
        IF now() < v_event_start_at THEN
            RAISE EXCEPTION 'Check-in is not open yet.';
        END IF;
        IF now() > v_close_at THEN
            RAISE EXCEPTION 'Attendance for this event is closed.';
        END IF;

        IF v_event.audience_type = 'graduating_students'
           AND lower(coalesce(v_student.status, '')) <> 'graduating'
           AND lower(coalesce(v_student.year_level, '')) NOT IN ('4th year', '5th year') THEN
            RAISE EXCEPTION 'This event is only open to graduating students.';
        END IF;

        IF cardinality(coalesce(v_event.audience_departments, '{}'::text[])) > 0
           AND NOT (coalesce(v_student.department, '') = ANY(v_event.audience_departments)) THEN
            RAISE EXCEPTION 'This event is not open to your department.';
        END IF;

        IF cardinality(coalesce(v_event.audience_courses, '{}'::text[])) > 0
           AND NOT (coalesce(v_student.course, '') = ANY(v_event.audience_courses)) THEN
            RAISE EXCEPTION 'This event is not open to your course.';
        END IF;

        IF cardinality(coalesce(v_event.audience_year_levels, '{}'::text[])) > 0
           AND NOT (coalesce(v_student.year_level, '') = ANY(v_event.audience_year_levels)) THEN
            RAISE EXCEPTION 'This event is not open to your year level.';
        END IF;

        IF cardinality(coalesce(v_event.audience_sections, '{}'::text[])) > 0
           AND NOT (coalesce(v_student_section, '') = ANY(v_event.audience_sections)) THEN
            RAISE EXCEPTION 'This event is not open to your section.';
        END IF;

        IF v_event.participation_mode = 'registration_required'
           AND NOT coalesce(v_event.allow_walk_ins, false)
           AND NOT EXISTS (
               SELECT 1 FROM public.event_registrations
               WHERE event_id = p_event_id
                 AND student_id = v_student_id
                 AND status IN ('Registered', 'Attended')
           ) THEN
            RAISE EXCEPTION 'Register for the event before checking in.';
        END IF;

        IF now() <= v_event_end_at THEN
            IF coalesce(v_event.require_photo, false)
               AND nullif(trim(coalesce(p_proof_url, '')), '') IS NULL THEN
                RAISE EXCEPTION 'Attendance photo proof is required.';
            END IF;
        END IF;

        IF nullif(trim(coalesce(p_proof_url, '')), '') IS NOT NULL THEN
            v_proof_prefix := format('r2:students/%s/events/%s/attendance/', v_student.id, p_event_id);
            IF left(p_proof_url, length(v_proof_prefix)) <> v_proof_prefix THEN
                RAISE EXCEPTION 'Attendance photo proof does not belong to this student and event.';
            END IF;
        END IF;
    ELSE
        IF now() < v_event_end_at THEN
            RAISE EXCEPTION 'Check-out is not open yet.';
        END IF;
        IF now() > v_close_at THEN
            RAISE EXCEPTION 'Attendance for this event is closed.';
        END IF;
    END IF;

    IF (p_latitude IS NULL) <> (p_longitude IS NULL) THEN
        RAISE EXCEPTION 'Both latitude and longitude are required together.';
    END IF;

    IF p_latitude IS NOT NULL
       AND (p_latitude < -90 OR p_latitude > 90 OR p_longitude < -180 OR p_longitude > 180) THEN
        RAISE EXCEPTION 'Attendance location is invalid.';
    END IF;

    IF coalesce(v_event.require_geolocation, false) AND now() <= v_event_end_at THEN
        IF v_event.latitude IS NULL OR v_event.longitude IS NULL THEN
            RAISE EXCEPTION 'The event location is not configured.';
        END IF;
        IF p_latitude IS NULL OR p_longitude IS NULL THEN
            RAISE EXCEPTION 'Attendance location is required.';
        END IF;

        v_half_chord :=
            power(sin(radians(p_latitude - v_event.latitude) / 2), 2)
            + cos(radians(v_event.latitude)) * cos(radians(p_latitude))
            * power(sin(radians(p_longitude - v_event.longitude) / 2), 2);
        v_half_chord := least(1.0, greatest(0.0, v_half_chord));
        v_distance_meters := 6371000 * 2 * atan2(sqrt(v_half_chord), sqrt(1 - v_half_chord));

        IF v_distance_meters > 200 THEN
            RAISE EXCEPTION 'You are too far from the event venue.';
        END IF;
    END IF;

    IF v_action = 'check_in' THEN
        IF EXISTS (
            SELECT 1 FROM public.event_attendance
            WHERE event_id = p_event_id AND student_id = v_student_id
        ) THEN
            RAISE EXCEPTION 'Attendance is already recorded for this event.';
        END IF;

        INSERT INTO public.event_attendance (
            event_id, student_id, student_name, checked_in_at, time_in, time_out,
            proof_url, latitude, longitude, department
        ) VALUES (
            p_event_id,
            v_student_id,
            trim(concat_ws(' ', v_student.first_name, v_student.middle_name, v_student.last_name, v_student.suffix)),
            now(),
            now(),
            NULL,
            nullif(trim(coalesce(p_proof_url, '')), ''),
            p_latitude,
            p_longitude,
            v_student.department
        )
        RETURNING * INTO v_attendance;

        UPDATE public.events
        SET attendees = (SELECT count(*) FROM public.event_attendance WHERE event_id = p_event_id)
        WHERE id = p_event_id;

        RETURN v_attendance;
    END IF;

    SELECT * INTO v_attendance
    FROM public.event_attendance
    WHERE event_id = p_event_id AND student_id = v_student_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No attendance record was found. Check in first.';
    END IF;

    IF v_attendance.time_out IS NOT NULL THEN
        RAISE EXCEPTION 'Check-out is already recorded for this event.';
    END IF;

    UPDATE public.event_attendance
    SET time_out = now()
    WHERE id = v_attendance.id
    RETURNING * INTO v_attendance;

    RETURN v_attendance;
END;
$$;

ALTER FUNCTION public.record_student_event_attendance(bigint, text, text, double precision, double precision) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.record_student_event_attendance(bigint, text, text, double precision, double precision)
    FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.record_student_event_attendance(bigint, text, text, double precision, double precision)
    TO authenticated;

-- 3g. public.register_student_for_event(p_event_id bigint)
CREATE OR REPLACE FUNCTION public.register_student_for_event(p_event_id bigint)
RETURNS public.event_registrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
declare
    v_student_id text;
    v_student public.students%rowtype;
    v_student_section text;
    v_event public.events%rowtype;
    v_registration public.event_registrations%rowtype;
    v_active_count integer;
begin
    v_student_id := public.current_student_id();
    if v_student_id is null then
        raise exception 'Student account is not linked to the current session.';
    end if;

    select *
    into v_student
    from public.students
    where student_id = v_student_id
    limit 1;

    if not found then
        raise exception 'Student profile was not found.';
    end if;

    select lg.section
    into v_student_section
    from public.student_profile_legacy as lg
    where lg.student_id = v_student.student_id;

    select *
    into v_event
    from public.events
    where id = p_event_id
    limit 1;

    if not found then
        raise exception 'Event was not found.';
    end if;

    if coalesce(v_event.is_archived, false) then
        raise exception 'This event is no longer open for registration.';
    end if;

    if v_event.participation_mode <> 'registration_required' then
        raise exception 'This event does not require registration.';
    end if;

    if v_event.registration_deadline is not null
       and now() > v_event.registration_deadline then
        raise exception 'The registration deadline for this event has passed.';
    end if;

    if v_event.audience_type = 'graduating_students'
       and lower(coalesce(v_student.status, '')) <> 'graduating'
       and lower(coalesce(v_student.year_level, '')) not in ('4th year', '5th year') then
        raise exception 'This event is only open to graduating students.';
    end if;

    if cardinality(coalesce(v_event.audience_departments, '{}'::text[])) > 0
       and not (coalesce(v_student.department, '') = any(v_event.audience_departments)) then
        raise exception 'This event is not open to your department.';
    end if;

    if cardinality(coalesce(v_event.audience_courses, '{}'::text[])) > 0
       and not (coalesce(v_student.course, '') = any(v_event.audience_courses)) then
        raise exception 'This event is not open to your course.';
    end if;

    if cardinality(coalesce(v_event.audience_year_levels, '{}'::text[])) > 0
       and not (coalesce(v_student.year_level, '') = any(v_event.audience_year_levels)) then
        raise exception 'This event is not open to your year level.';
    end if;

    if cardinality(coalesce(v_event.audience_sections, '{}'::text[])) > 0
       and not (coalesce(v_student_section, '') = any(v_event.audience_sections)) then
        raise exception 'This event is not open to your section.';
    end if;

    select *
    into v_registration
    from public.event_registrations
    where event_id = p_event_id
      and student_id = v_student_id
    limit 1;

    if found and v_registration.status in ('Registered', 'Attended', 'Absent') then
        return v_registration;
    end if;

    if v_event.capacity is not null then
        select count(*)::integer
        into v_active_count
        from public.event_registrations
        where event_id = p_event_id
          and status <> 'Cancelled'
          and student_id <> v_student_id;

        if v_active_count >= v_event.capacity then
            raise exception 'This event has reached its registration capacity.';
        end if;
    end if;

    insert into public.event_registrations (
        event_id,
        student_id,
        student_name,
        email,
        department,
        course,
        year_level,
        section,
        status,
        registered_at,
        cancelled_at
    )
    values (
        p_event_id,
        v_student_id,
        trim(concat_ws(' ', v_student.first_name, v_student.middle_name, v_student.last_name, v_student.suffix)),
        v_student.email,
        v_student.department,
        v_student.course,
        v_student.year_level,
        v_student_section,
        'Registered',
        timezone('utc'::text, now()),
        null
    )
    on conflict (event_id, student_id)
    do update set
        student_name = excluded.student_name,
        email = excluded.email,
        department = excluded.department,
        course = excluded.course,
        year_level = excluded.year_level,
        section = excluded.section,
        status = 'Registered',
        registered_at = timezone('utc'::text, now()),
        cancelled_at = null,
        updated_at = timezone('utc'::text, now())
    returning * into v_registration;

    return v_registration;
end;
$$;

ALTER FUNCTION public.register_student_for_event(bigint) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.register_student_for_event(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_student_for_event(bigint) TO authenticated, service_role;

-- ============================================================================
-- 4. Parity & Privilege Verification
-- ============================================================================

DO $$
DECLARE
    v_diff_count bigint;
    v_missing_count bigint;
    v_search_impl_oid oid := to_regprocedure('public.search_care_students_impl(text, text, text, text, text, text, integer, integer, text, boolean)');
    v_dir_oid oid := to_regprocedure('public.get_students_directory_rows()');
    v_att_oid oid := to_regprocedure('public.record_student_event_attendance(bigint, text, text, double precision, double precision)');
    v_reg_oid oid := to_regprocedure('public.register_student_for_event(bigint)');
BEGIN
    SELECT count(*) INTO v_missing_count
    FROM public.students AS s
    LEFT JOIN public.student_profile_legacy AS lg ON lg.student_id = s.student_id
    WHERE lg.student_id IS NULL;

    IF v_missing_count <> 0 THEN
        RAISE EXCEPTION 'Missing % rows in public.student_profile_legacy after section backfill.', v_missing_count;
    END IF;

    SELECT count(*) INTO v_diff_count
    FROM public.students AS s
    JOIN public.student_profile_legacy AS lg ON lg.student_id = s.student_id
    WHERE s.section IS DISTINCT FROM lg.section;

    IF v_diff_count <> 0 THEN
        RAISE EXCEPTION 'Found % section parity diffs between public.students and public.student_profile_legacy.', v_diff_count;
    END IF;

    IF v_search_impl_oid IS NULL
       OR has_function_privilege('anon', v_search_impl_oid, 'EXECUTE')
       OR has_function_privilege('authenticated', v_search_impl_oid, 'EXECUTE')
       OR has_function_privilege('service_role', v_search_impl_oid, 'EXECUTE') THEN
        RAISE EXCEPTION 'search_care_students_impl privilege contract is invalid.';
    END IF;

    IF v_dir_oid IS NULL
       OR has_function_privilege('anon', v_dir_oid, 'EXECUTE')
       OR NOT has_function_privilege('authenticated', v_dir_oid, 'EXECUTE') THEN
        RAISE EXCEPTION 'get_students_directory_rows privilege contract is invalid.';
    END IF;

    IF v_att_oid IS NULL
       OR has_function_privilege('anon', v_att_oid, 'EXECUTE')
       OR NOT has_function_privilege('authenticated', v_att_oid, 'EXECUTE') THEN
        RAISE EXCEPTION 'record_student_event_attendance privilege contract is invalid.';
    END IF;

    IF v_reg_oid IS NULL
       OR has_function_privilege('anon', v_reg_oid, 'EXECUTE')
       OR NOT has_function_privilege('authenticated', v_reg_oid, 'EXECUTE') THEN
        RAISE EXCEPTION 'register_student_for_event privilege contract is invalid.';
    END IF;
END;
$$;
