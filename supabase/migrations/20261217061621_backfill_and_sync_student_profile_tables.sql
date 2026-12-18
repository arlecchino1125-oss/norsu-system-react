-- Phase 2 (Backfill + Dual-Write Sync): Populate all 10 student profile tables
-- from public.students, apply carried-over length CHECK constraints as NOT VALID,
-- and install an AFTER INSERT OR UPDATE trigger on public.students so legacy
-- writers stay synchronized while Phase 3 rolls out incrementally.

-- ============================================================================
-- 1. Idempotent Backfill (run BEFORE adding NOT VALID CHECK constraints)
-- ============================================================================

INSERT INTO public.student_profile_personal (
    student_id,
    dob,
    place_of_birth,
    nationality,
    sex,
    gender_identity,
    civil_status,
    religion,
    mobile,
    facebook_url,
    street,
    city,
    province,
    zip_code,
    region,
    region_other,
    updated_at
)
SELECT
    s.student_id,
    s.dob,
    s.place_of_birth,
    s.nationality,
    s.sex,
    s.gender_identity,
    s.civil_status,
    s.religion,
    s.mobile,
    s.facebook_url,
    s.street,
    s.city,
    s.province,
    s.zip_code,
    s.region,
    s.region_other,
    timezone('utc'::text, now())
FROM public.students AS s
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
    updated_at = timezone('utc'::text, now());

INSERT INTO public.student_profile_family (
    student_id,
    spouse_name,
    spouse_occupation,
    spouse_employer_name,
    spouse_employer_address,
    spouse_contact,
    num_children,
    children_names_birthdates,
    currently_pregnant,
    mother_last_name,
    mother_given_name,
    mother_middle_name,
    mother_occupation,
    mother_status,
    mother_contact,
    mother_address,
    father_last_name,
    father_given_name,
    father_middle_name,
    father_occupation,
    father_status,
    father_contact,
    father_address,
    parents_num_children,
    birth_order,
    birth_order_other,
    updated_at
)
SELECT
    s.student_id,
    s.spouse_name,
    s.spouse_occupation,
    s.spouse_employer_name,
    s.spouse_employer_address,
    s.spouse_contact,
    s.num_children,
    s.children_names_birthdates,
    s.currently_pregnant,
    s.mother_last_name,
    s.mother_given_name,
    s.mother_middle_name,
    s.mother_occupation,
    s.mother_status,
    s.mother_contact,
    s.mother_address,
    s.father_last_name,
    s.father_given_name,
    s.father_middle_name,
    s.father_occupation,
    s.father_status,
    s.father_contact,
    s.father_address,
    s.parents_num_children,
    s.birth_order,
    s.birth_order_other,
    timezone('utc'::text, now())
FROM public.students AS s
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
    updated_at = timezone('utc'::text, now());

INSERT INTO public.student_profile_socio_economic (
    student_id,
    supporter,
    supporter_contact,
    is_working_student,
    working_student_type,
    working_student_type_other,
    employer_name,
    employer_address,
    work_experiences,
    is_pwd,
    pwd_number,
    pwd_type,
    pwd_type_other,
    disability_cause,
    pwd_document_url,
    is_indigenous,
    indigenous_group,
    indigenous_group_other,
    ip_document_url,
    is_four_ps_member,
    four_ps_document_url,
    is_rebel_returnee,
    is_solo_parent,
    is_child_of_solo_parent,
    solo_parent_document_url,
    is_orphan,
    orphan_cause,
    orphan_cause_other,
    is_homeless_citizen,
    is_senior_citizen,
    senior_citizen_document_url,
    updated_at
)
SELECT
    s.student_id,
    s.supporter,
    s.supporter_contact,
    s.is_working_student,
    s.working_student_type,
    s.working_student_type_other,
    s.employer_name,
    s.employer_address,
    s.work_experiences,
    s.is_pwd,
    s.pwd_number,
    s.pwd_type,
    s.pwd_type_other,
    s.disability_cause,
    s.pwd_document_url,
    s.is_indigenous,
    s.indigenous_group,
    s.indigenous_group_other,
    s.ip_document_url,
    s.is_four_ps_member,
    s.four_ps_document_url,
    s.is_rebel_returnee,
    s.is_solo_parent,
    s.is_child_of_solo_parent,
    s.solo_parent_document_url,
    s.is_orphan,
    s.orphan_cause,
    s.orphan_cause_other,
    s.is_homeless_citizen,
    s.is_senior_citizen,
    s.senior_citizen_document_url,
    timezone('utc'::text, now())
FROM public.students AS s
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
    updated_at = timezone('utc'::text, now());

INSERT INTO public.student_profile_guardian (
    student_id,
    guardian_name,
    guardian_address,
    guardian_contact,
    guardian_relation,
    updated_at
)
SELECT
    s.student_id,
    s.guardian_name,
    s.guardian_address,
    s.guardian_contact,
    s.guardian_relation,
    timezone('utc'::text, now())
FROM public.students AS s
ON CONFLICT (student_id) DO UPDATE SET
    guardian_name = EXCLUDED.guardian_name,
    guardian_address = EXCLUDED.guardian_address,
    guardian_contact = EXCLUDED.guardian_contact,
    guardian_relation = EXCLUDED.guardian_relation,
    updated_at = timezone('utc'::text, now());

INSERT INTO public.student_profile_emergency (
    student_id,
    emergency_name,
    emergency_address,
    emergency_relationship,
    emergency_number,
    updated_at
)
SELECT
    s.student_id,
    s.emergency_name,
    s.emergency_address,
    s.emergency_relationship,
    s.emergency_number,
    timezone('utc'::text, now())
FROM public.students AS s
ON CONFLICT (student_id) DO UPDATE SET
    emergency_name = EXCLUDED.emergency_name,
    emergency_address = EXCLUDED.emergency_address,
    emergency_relationship = EXCLUDED.emergency_relationship,
    emergency_number = EXCLUDED.emergency_number,
    updated_at = timezone('utc'::text, now());

INSERT INTO public.student_profile_education (
    student_id,
    elem_school,
    elem_year_graduated,
    junior_high_school,
    junior_high_year_graduated,
    senior_high_school,
    senior_high_year_graduated,
    college_school,
    college_year_graduated,
    honors_awards,
    tesda_nc2_acquired,
    eligibility_acquired,
    special_trainings_attended,
    updated_at
)
SELECT
    s.student_id,
    s.elem_school,
    s.elem_year_graduated,
    s.junior_high_school,
    s.junior_high_year_graduated,
    s.senior_high_school,
    s.senior_high_year_graduated,
    s.college_school,
    s.college_year_graduated,
    s.honors_awards,
    s.tesda_nc2_acquired,
    s.eligibility_acquired,
    s.special_trainings_attended,
    timezone('utc'::text, now())
FROM public.students AS s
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
    updated_at = timezone('utc'::text, now());

INSERT INTO public.student_profile_activities (
    student_id,
    extracurricular_activities,
    holds_public_service_position,
    public_service_position,
    organizations_memberships,
    sports_skills,
    other_talents,
    updated_at
)
SELECT
    s.student_id,
    s.extracurricular_activities,
    s.holds_public_service_position,
    s.public_service_position,
    s.organizations_memberships,
    s.sports_skills,
    s.other_talents,
    timezone('utc'::text, now())
FROM public.students AS s
ON CONFLICT (student_id) DO UPDATE SET
    extracurricular_activities = EXCLUDED.extracurricular_activities,
    holds_public_service_position = EXCLUDED.holds_public_service_position,
    public_service_position = EXCLUDED.public_service_position,
    organizations_memberships = EXCLUDED.organizations_memberships,
    sports_skills = EXCLUDED.sports_skills,
    other_talents = EXCLUDED.other_talents,
    updated_at = timezone('utc'::text, now());

INSERT INTO public.student_profile_scholarships (
    student_id,
    scholarships_availed,
    updated_at
)
SELECT
    s.student_id,
    s.scholarships_availed,
    timezone('utc'::text, now())
FROM public.students AS s
ON CONFLICT (student_id) DO UPDATE SET
    scholarships_availed = EXCLUDED.scholarships_availed,
    updated_at = timezone('utc'::text, now());

INSERT INTO public.student_profile_legal (
    student_id,
    has_been_criminally_charged,
    criminal_charge_details,
    has_been_convicted_of_crime,
    crime_conviction_details,
    updated_at
)
SELECT
    s.student_id,
    s.has_been_criminally_charged,
    s.criminal_charge_details,
    s.has_been_convicted_of_crime,
    s.crime_conviction_details,
    timezone('utc'::text, now())
FROM public.students AS s
ON CONFLICT (student_id) DO UPDATE SET
    has_been_criminally_charged = EXCLUDED.has_been_criminally_charged,
    criminal_charge_details = EXCLUDED.criminal_charge_details,
    has_been_convicted_of_crime = EXCLUDED.has_been_convicted_of_crime,
    crime_conviction_details = EXCLUDED.crime_conviction_details,
    updated_at = timezone('utc'::text, now());

-- Sparse backfill for student_profile_legacy: only materialize rows for
-- students who actually hold at least one legacy/redundant value.
INSERT INTO public.student_profile_legacy (
    student_id,
    address,
    age,
    emergency_contact,
    parent_address,
    num_brothers,
    num_sisters,
    mother_name,
    father_name,
    school_last_attended,
    priority_course,
    alt_course_1,
    alt_course_2,
    witnessed_conflict,
    is_safe_in_community,
    updated_at
)
SELECT
    s.student_id,
    s.address,
    s.age,
    s.emergency_contact,
    s.parent_address,
    s.num_brothers,
    s.num_sisters,
    s.mother_name,
    s.father_name,
    s.school_last_attended,
    s.priority_course,
    s.alt_course_1,
    s.alt_course_2,
    s.witnessed_conflict,
    s.is_safe_in_community,
    timezone('utc'::text, now())
FROM public.students AS s
WHERE
    nullif(btrim(s.address), '') IS NOT NULL
    OR s.age IS NOT NULL
    OR nullif(btrim(s.emergency_contact), '') IS NOT NULL
    OR nullif(btrim(s.parent_address), '') IS NOT NULL
    OR nullif(btrim(s.num_brothers), '') IS NOT NULL
    OR nullif(btrim(s.num_sisters), '') IS NOT NULL
    OR nullif(btrim(s.mother_name), '') IS NOT NULL
    OR nullif(btrim(s.father_name), '') IS NOT NULL
    OR nullif(btrim(s.school_last_attended), '') IS NOT NULL
    OR nullif(btrim(s.priority_course), '') IS NOT NULL
    OR nullif(btrim(s.alt_course_1), '') IS NOT NULL
    OR nullif(btrim(s.alt_course_2), '') IS NOT NULL
    OR s.witnessed_conflict IS TRUE
    OR s.is_safe_in_community IS TRUE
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
    updated_at = timezone('utc'::text, now());

-- ============================================================================
-- 2. Carry Over Length CHECK Constraints (NOT VALID so historical rows pass)
-- ============================================================================

-- student_profile_personal
ALTER TABLE public.student_profile_personal
    ADD CONSTRAINT student_profile_personal_place_of_birth_len CHECK ((place_of_birth IS NULL) OR (char_length(place_of_birth) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_nationality_len CHECK ((nationality IS NULL) OR (char_length(nationality) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_sex_len CHECK ((sex IS NULL) OR (char_length(sex) <= 20)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_gender_identity_len CHECK ((gender_identity IS NULL) OR (char_length(gender_identity) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_civil_status_len CHECK ((civil_status IS NULL) OR (char_length(civil_status) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_religion_len CHECK ((religion IS NULL) OR (char_length(religion) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_mobile_len CHECK ((mobile IS NULL) OR (char_length(mobile) <= 24)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_facebook_url_len CHECK ((facebook_url IS NULL) OR (char_length(facebook_url) <= 2048)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_street_len CHECK ((street IS NULL) OR (char_length(street) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_city_len CHECK ((city IS NULL) OR (char_length(city) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_province_len CHECK ((province IS NULL) OR (char_length(province) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_zip_code_len CHECK ((zip_code IS NULL) OR (char_length(zip_code) <= 20)) NOT VALID,
    ADD CONSTRAINT student_profile_personal_region_len CHECK ((region IS NULL) OR (char_length(region) <= 80)) NOT VALID;

-- student_profile_family
ALTER TABLE public.student_profile_family
    ADD CONSTRAINT student_profile_family_spouse_name_len CHECK ((spouse_name IS NULL) OR (char_length(spouse_name) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_family_spouse_occupation_len CHECK ((spouse_occupation IS NULL) OR (char_length(spouse_occupation) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_family_spouse_employer_name_len CHECK ((spouse_employer_name IS NULL) OR (char_length(spouse_employer_name) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_family_spouse_employer_address_len CHECK ((spouse_employer_address IS NULL) OR (char_length(spouse_employer_address) <= 200)) NOT VALID,
    ADD CONSTRAINT student_profile_family_spouse_contact_len CHECK ((spouse_contact IS NULL) OR (char_length(spouse_contact) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_family_num_children_len CHECK ((num_children IS NULL) OR (char_length(num_children) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_family_children_names_birthdates_len CHECK ((children_names_birthdates IS NULL) OR (char_length(children_names_birthdates) <= 1000)) NOT VALID,
    ADD CONSTRAINT student_profile_family_currently_pregnant_len CHECK ((currently_pregnant IS NULL) OR (char_length(currently_pregnant) <= 20)) NOT VALID,
    ADD CONSTRAINT student_profile_family_mother_last_name_len CHECK ((mother_last_name IS NULL) OR (char_length(mother_last_name) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_family_mother_given_name_len CHECK ((mother_given_name IS NULL) OR (char_length(mother_given_name) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_family_mother_middle_name_len CHECK ((mother_middle_name IS NULL) OR (char_length(mother_middle_name) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_family_mother_occupation_len CHECK ((mother_occupation IS NULL) OR (char_length(mother_occupation) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_family_mother_status_len CHECK ((mother_status IS NULL) OR (char_length(mother_status) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_family_mother_contact_len CHECK ((mother_contact IS NULL) OR (char_length(mother_contact) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_family_mother_address_len CHECK ((mother_address IS NULL) OR (char_length(mother_address) <= 200)) NOT VALID,
    ADD CONSTRAINT student_profile_family_father_last_name_len CHECK ((father_last_name IS NULL) OR (char_length(father_last_name) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_family_father_given_name_len CHECK ((father_given_name IS NULL) OR (char_length(father_given_name) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_family_father_middle_name_len CHECK ((father_middle_name IS NULL) OR (char_length(father_middle_name) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_family_father_occupation_len CHECK ((father_occupation IS NULL) OR (char_length(father_occupation) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_family_father_status_len CHECK ((father_status IS NULL) OR (char_length(father_status) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_family_father_contact_len CHECK ((father_contact IS NULL) OR (char_length(father_contact) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_family_father_address_len CHECK ((father_address IS NULL) OR (char_length(father_address) <= 200)) NOT VALID,
    ADD CONSTRAINT student_profile_family_parents_num_children_len CHECK ((parents_num_children IS NULL) OR (char_length(parents_num_children) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_family_birth_order_len CHECK ((birth_order IS NULL) OR (char_length(birth_order) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_family_birth_order_other_len CHECK ((birth_order_other IS NULL) OR (char_length(birth_order_other) <= 80)) NOT VALID;

-- student_profile_socio_economic
ALTER TABLE public.student_profile_socio_economic
    ADD CONSTRAINT student_profile_socio_economic_supporter_len CHECK ((supporter IS NULL) OR (char_length(supporter) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_supporter_contact_len CHECK ((supporter_contact IS NULL) OR (char_length(supporter_contact) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_working_student_type_len CHECK ((working_student_type IS NULL) OR (char_length(working_student_type) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_employer_name_len CHECK ((employer_name IS NULL) OR (char_length(employer_name) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_employer_address_len CHECK ((employer_address IS NULL) OR (char_length(employer_address) <= 200)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_work_experiences_len CHECK ((work_experiences IS NULL) OR (char_length(work_experiences) <= 1000)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_pwd_number_len CHECK ((pwd_number IS NULL) OR (char_length(pwd_number) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_pwd_type_len CHECK ((pwd_type IS NULL) OR (char_length(pwd_type) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_disability_cause_len CHECK ((disability_cause IS NULL) OR (char_length(disability_cause) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_pwd_document_url_len CHECK ((pwd_document_url IS NULL) OR (char_length(pwd_document_url) <= 2048)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_indigenous_group_len CHECK ((indigenous_group IS NULL) OR (char_length(indigenous_group) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_ip_document_url_len CHECK ((ip_document_url IS NULL) OR (char_length(ip_document_url) <= 2048)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_four_ps_document_url_len CHECK ((four_ps_document_url IS NULL) OR (char_length(four_ps_document_url) <= 2048)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_solo_parent_document_url_len CHECK ((solo_parent_document_url IS NULL) OR (char_length(solo_parent_document_url) <= 2048)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_orphan_cause_len CHECK ((orphan_cause IS NULL) OR (char_length(orphan_cause) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_socio_economic_senior_citizen_document_url_len CHECK ((senior_citizen_document_url IS NULL) OR (char_length(senior_citizen_document_url) <= 2048)) NOT VALID;

-- student_profile_guardian
ALTER TABLE public.student_profile_guardian
    ADD CONSTRAINT student_profile_guardian_guardian_name_len CHECK ((guardian_name IS NULL) OR (char_length(guardian_name) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_guardian_guardian_address_len CHECK ((guardian_address IS NULL) OR (char_length(guardian_address) <= 200)) NOT VALID,
    ADD CONSTRAINT student_profile_guardian_guardian_contact_len CHECK ((guardian_contact IS NULL) OR (char_length(guardian_contact) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_guardian_guardian_relation_len CHECK ((guardian_relation IS NULL) OR (char_length(guardian_relation) <= 80)) NOT VALID;

-- student_profile_emergency
ALTER TABLE public.student_profile_emergency
    ADD CONSTRAINT student_profile_emergency_emergency_name_len CHECK ((emergency_name IS NULL) OR (char_length(emergency_name) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_emergency_emergency_address_len CHECK ((emergency_address IS NULL) OR (char_length(emergency_address) <= 200)) NOT VALID,
    ADD CONSTRAINT student_profile_emergency_emergency_relationship_len CHECK ((emergency_relationship IS NULL) OR (char_length(emergency_relationship) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_emergency_emergency_number_len CHECK ((emergency_number IS NULL) OR (char_length(emergency_number) <= 40)) NOT VALID;

-- student_profile_education
ALTER TABLE public.student_profile_education
    ADD CONSTRAINT student_profile_education_elem_school_len CHECK ((elem_school IS NULL) OR (char_length(elem_school) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_education_elem_year_graduated_len CHECK ((elem_year_graduated IS NULL) OR (char_length(elem_year_graduated) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_education_junior_high_school_len CHECK ((junior_high_school IS NULL) OR (char_length(junior_high_school) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_education_junior_high_year_graduated_len CHECK ((junior_high_year_graduated IS NULL) OR (char_length(junior_high_year_graduated) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_education_senior_high_school_len CHECK ((senior_high_school IS NULL) OR (char_length(senior_high_school) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_education_senior_high_year_graduated_len CHECK ((senior_high_year_graduated IS NULL) OR (char_length(senior_high_year_graduated) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_education_college_school_len CHECK ((college_school IS NULL) OR (char_length(college_school) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_education_college_year_graduated_len CHECK ((college_year_graduated IS NULL) OR (char_length(college_year_graduated) <= 80)) NOT VALID,
    ADD CONSTRAINT student_profile_education_honors_awards_len CHECK ((honors_awards IS NULL) OR (char_length(honors_awards) <= 1000)) NOT VALID,
    ADD CONSTRAINT student_profile_education_tesda_nc2_acquired_len CHECK ((tesda_nc2_acquired IS NULL) OR (char_length(tesda_nc2_acquired) <= 1000)) NOT VALID,
    ADD CONSTRAINT student_profile_education_eligibility_acquired_len CHECK ((eligibility_acquired IS NULL) OR (char_length(eligibility_acquired) <= 1000)) NOT VALID,
    ADD CONSTRAINT student_profile_education_special_trainings_attended_len CHECK ((special_trainings_attended IS NULL) OR (char_length(special_trainings_attended) <= 1000)) NOT VALID;

-- student_profile_activities
ALTER TABLE public.student_profile_activities
    ADD CONSTRAINT student_profile_activities_extracurricular_activities_len CHECK ((extracurricular_activities IS NULL) OR (char_length(extracurricular_activities) <= 1000)) NOT VALID,
    ADD CONSTRAINT student_profile_activities_public_service_position_len CHECK ((public_service_position IS NULL) OR (char_length(public_service_position) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_activities_organizations_memberships_len CHECK ((organizations_memberships IS NULL) OR (char_length(organizations_memberships) <= 1000)) NOT VALID,
    ADD CONSTRAINT student_profile_activities_sports_skills_len CHECK ((sports_skills IS NULL) OR (char_length(sports_skills) <= 1000)) NOT VALID,
    ADD CONSTRAINT student_profile_activities_other_talents_len CHECK ((other_talents IS NULL) OR (char_length(other_talents) <= 1000)) NOT VALID;

-- student_profile_scholarships
ALTER TABLE public.student_profile_scholarships
    ADD CONSTRAINT student_profile_scholarships_scholarships_availed_len CHECK ((scholarships_availed IS NULL) OR (char_length(scholarships_availed) <= 1000)) NOT VALID;

-- student_profile_legacy
ALTER TABLE public.student_profile_legacy
    ADD CONSTRAINT student_profile_legacy_address_len CHECK ((address IS NULL) OR (char_length(address) <= 300)) NOT VALID,
    ADD CONSTRAINT student_profile_legacy_emergency_contact_len CHECK ((emergency_contact IS NULL) OR (char_length(emergency_contact) <= 300)) NOT VALID,
    ADD CONSTRAINT student_profile_legacy_parent_address_len CHECK ((parent_address IS NULL) OR (char_length(parent_address) <= 200)) NOT VALID,
    ADD CONSTRAINT student_profile_legacy_num_brothers_len CHECK ((num_brothers IS NULL) OR (char_length(num_brothers) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_legacy_num_sisters_len CHECK ((num_sisters IS NULL) OR (char_length(num_sisters) <= 40)) NOT VALID,
    ADD CONSTRAINT student_profile_legacy_mother_name_len CHECK ((mother_name IS NULL) OR (char_length(mother_name) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_legacy_father_name_len CHECK ((father_name IS NULL) OR (char_length(father_name) <= 120)) NOT VALID,
    ADD CONSTRAINT student_profile_legacy_school_last_attended_len CHECK ((school_last_attended IS NULL) OR (char_length(school_last_attended) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_legacy_priority_course_len CHECK ((priority_course IS NULL) OR (char_length(priority_course) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_legacy_alt_course_1_len CHECK ((alt_course_1 IS NULL) OR (char_length(alt_course_1) <= 160)) NOT VALID,
    ADD CONSTRAINT student_profile_legacy_alt_course_2_len CHECK ((alt_course_2 IS NULL) OR (char_length(alt_course_2) <= 160)) NOT VALID;

-- ============================================================================
-- 3. Dual-Write Sync Trigger on public.students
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
    );

    IF (TG_OP = 'INSERT' AND v_has_legacy) OR (
        TG_OP = 'UPDATE' AND (
            OLD.address, OLD.age, OLD.emergency_contact, OLD.parent_address,
            OLD.num_brothers, OLD.num_sisters, OLD.mother_name, OLD.father_name,
            OLD.school_last_attended, OLD.priority_course, OLD.alt_course_1, OLD.alt_course_2,
            OLD.witnessed_conflict, OLD.is_safe_in_community
        ) IS DISTINCT FROM (
            NEW.address, NEW.age, NEW.emergency_contact, NEW.parent_address,
            NEW.num_brothers, NEW.num_sisters, NEW.mother_name, NEW.father_name,
            NEW.school_last_attended, NEW.priority_course, NEW.alt_course_1, NEW.alt_course_2,
            NEW.witnessed_conflict, NEW.is_safe_in_community
        )
    ) THEN
        INSERT INTO public.student_profile_legacy (
            student_id, address, age, emergency_contact, parent_address,
            num_brothers, num_sisters, mother_name, father_name,
            school_last_attended, priority_course, alt_course_1, alt_course_2,
            witnessed_conflict, is_safe_in_community, updated_at
        ) VALUES (
            NEW.student_id, NEW.address, NEW.age, NEW.emergency_contact, NEW.parent_address,
            NEW.num_brothers, NEW.num_sisters, NEW.mother_name, NEW.father_name,
            NEW.school_last_attended, NEW.priority_course, NEW.alt_course_1, NEW.alt_course_2,
            NEW.witnessed_conflict, NEW.is_safe_in_community, v_now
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
            updated_at = v_now;
    END IF;

    RETURN NEW;
END;
$$;

ALTER FUNCTION public.sync_students_to_profile_tables() OWNER TO postgres;

REVOKE ALL ON FUNCTION public.sync_students_to_profile_tables()
    FROM PUBLIC, anon, authenticated, service_role;

COMMENT ON FUNCTION public.sync_students_to_profile_tables() IS
    'Dual-write sync trigger function mirroring public.students writes into step-aligned student_profile_* tables during Phase 2/3 transition.';

-- Named z_* so Postgres fires it after internal RI_ConstraintTrigger_* ON UPDATE CASCADE triggers.
CREATE OR REPLACE TRIGGER z_sync_students_to_profile_tables
    AFTER INSERT OR UPDATE ON public.students
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_students_to_profile_tables();

-- ============================================================================
-- 4. Phase 2 Parity & Trigger Verification
-- ============================================================================

DO $$
DECLARE
    v_student_count bigint;
    v_tbl_count bigint;
    v_tbl text;
    v_active_tables text[] := ARRAY[
        'student_profile_personal',
        'student_profile_family',
        'student_profile_socio_economic',
        'student_profile_guardian',
        'student_profile_emergency',
        'student_profile_education',
        'student_profile_activities',
        'student_profile_scholarships',
        'student_profile_legal'
    ];
    v_fn_oid oid := to_regprocedure('public.sync_students_to_profile_tables()');
BEGIN
    SELECT count(*) INTO v_student_count FROM public.students;

    FOREACH v_tbl IN ARRAY v_active_tables LOOP
        EXECUTE format('SELECT count(*) FROM public.%I', v_tbl) INTO v_tbl_count;
        IF v_tbl_count <> v_student_count THEN
            RAISE EXCEPTION
                'Backfill row-count mismatch on public.%: expected %, found %.',
                v_tbl, v_student_count, v_tbl_count;
        END IF;
    END LOOP;

    IF v_fn_oid IS NULL
       OR NOT (SELECT p.prosecdef FROM pg_proc AS p WHERE p.oid = v_fn_oid)
       OR has_function_privilege('anon', v_fn_oid, 'EXECUTE')
       OR has_function_privilege('authenticated', v_fn_oid, 'EXECUTE') THEN
        RAISE EXCEPTION 'sync_students_to_profile_tables security contract is not installed.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_trigger AS tg
        JOIN pg_class AS c ON c.oid = tg.tgrelid
        JOIN pg_namespace AS n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relname = 'students'
          AND tg.tgname = 'z_sync_students_to_profile_tables'
          AND NOT tg.tgisinternal
    ) THEN
        RAISE EXCEPTION 'Trigger z_sync_students_to_profile_tables is missing on public.students.';
    END IF;
END;
$$;

