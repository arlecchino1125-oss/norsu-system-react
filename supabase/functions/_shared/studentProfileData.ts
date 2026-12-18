export const CORE_STUDENT_COLUMNS = [
    'id',
    'created_at',
    'student_id',
    'auth_user_id',
    'first_name',
    'middle_name',
    'last_name',
    'suffix',
    'email',
    'profile_picture_url',
    'department',
    'course',
    'year_level',
    'year_level_other',
    'status',
    'profile_completed',
    'has_seen_tour',
    'course_year_update_required',
    'course_year_window_start',
    'course_year_window_end',
    'course_year_confirmed_at',
    'course_year_archive',
    'course_year_profile_edited',
    'is_archived',
    'archived_at',
    'archived_reason',
    'archived_by',
    'archive_note'
] as const;

export const SATELLITE_PROFILE_COLUMNS = {
    student_profile_personal: [
        'dob',
        'place_of_birth',
        'nationality',
        'sex',
        'gender_identity',
        'civil_status',
        'religion',
        'mobile',
        'facebook_url',
        'street',
        'city',
        'province',
        'zip_code',
        'region',
        'region_other'
    ],
    student_profile_family: [
        'spouse_name',
        'spouse_occupation',
        'spouse_employer_name',
        'spouse_employer_address',
        'spouse_contact',
        'num_children',
        'children_names_birthdates',
        'currently_pregnant',
        'mother_last_name',
        'mother_given_name',
        'mother_middle_name',
        'mother_occupation',
        'mother_status',
        'mother_contact',
        'mother_address',
        'father_last_name',
        'father_given_name',
        'father_middle_name',
        'father_occupation',
        'father_status',
        'father_contact',
        'father_address',
        'parents_num_children',
        'birth_order',
        'birth_order_other'
    ],
    student_profile_socio_economic: [
        'supporter',
        'supporter_contact',
        'is_working_student',
        'working_student_type',
        'working_student_type_other',
        'employer_name',
        'employer_address',
        'work_experiences',
        'is_pwd',
        'pwd_number',
        'pwd_type',
        'pwd_type_other',
        'disability_cause',
        'pwd_document_url',
        'is_indigenous',
        'indigenous_group',
        'indigenous_group_other',
        'ip_document_url',
        'is_four_ps_member',
        'four_ps_document_url',
        'is_rebel_returnee',
        'is_solo_parent',
        'is_child_of_solo_parent',
        'solo_parent_document_url',
        'is_orphan',
        'orphan_cause',
        'orphan_cause_other',
        'is_homeless_citizen',
        'is_senior_citizen',
        'senior_citizen_document_url'
    ],
    student_profile_guardian: [
        'guardian_name',
        'guardian_address',
        'guardian_contact',
        'guardian_relation'
    ],
    student_profile_emergency: [
        'emergency_name',
        'emergency_address',
        'emergency_relationship',
        'emergency_number'
    ],
    student_profile_education: [
        'elem_school',
        'elem_year_graduated',
        'junior_high_school',
        'junior_high_year_graduated',
        'senior_high_school',
        'senior_high_year_graduated',
        'college_school',
        'college_year_graduated',
        'honors_awards',
        'tesda_nc2_acquired',
        'eligibility_acquired',
        'special_trainings_attended'
    ],
    student_profile_activities: [
        'extracurricular_activities',
        'holds_public_service_position',
        'public_service_position',
        'organizations_memberships',
        'sports_skills',
        'other_talents'
    ],
    student_profile_scholarships: [
        'scholarships_availed'
    ],
    student_profile_legal: [
        'has_been_criminally_charged',
        'criminal_charge_details',
        'has_been_convicted_of_crime',
        'crime_conviction_details'
    ],
    student_profile_legacy: [
        'address',
        'age',
        'emergency_contact',
        'parent_address',
        'num_brothers',
        'num_sisters',
        'mother_name',
        'father_name',
        'school_last_attended',
        'priority_course',
        'alt_course_1',
        'alt_course_2',
        'witnessed_conflict',
        'is_safe_in_community',
        'section'
    ]
} as const;

export type SatelliteProfileTable = keyof typeof SATELLITE_PROFILE_COLUMNS;

export const SATELLITE_PROFILE_TABLE_NAMES = Object.keys(
    SATELLITE_PROFILE_COLUMNS
) as SatelliteProfileTable[];

export const ACTIVE_SATELLITE_TABLES = SATELLITE_PROFILE_TABLE_NAMES.filter(
    (table) => table !== 'student_profile_legacy'
) as Exclude<SatelliteProfileTable, 'student_profile_legacy'>[];

const CORE_COLUMN_SET = new Set<string>(CORE_STUDENT_COLUMNS);
const SATELLITE_COLUMN_OWNER = new Map<string, SatelliteProfileTable>();
for (const table of SATELLITE_PROFILE_TABLE_NAMES) {
    for (const column of SATELLITE_PROFILE_COLUMNS[table]) {
        SATELLITE_COLUMN_OWNER.set(column, table);
    }
}

export const FULL_STUDENT_PROFILE_SELECT = [
    ...CORE_STUDENT_COLUMNS,
    ...SATELLITE_PROFILE_TABLE_NAMES.map(
        (table) => `${table}(${SATELLITE_PROFILE_COLUMNS[table].join(', ')})`
    )
].join(', ');

const unwrapProfileRelation = <T>(val: T | T[] | null | undefined): T | null => {
    if (Array.isArray(val)) {
        return val[0] ?? null;
    }
    return val ?? null;
};

export const flattenStudentProfileRow = <T = Record<string, any>>(row: any): T | null => {
    if (!row || typeof row !== 'object') {
        return null;
    }

    const flattened: Record<string, any> = {};

    for (const table of SATELLITE_PROFILE_TABLE_NAMES) {
        if (!Object.prototype.hasOwnProperty.call(row, table)) continue;
        const relation = unwrapProfileRelation<Record<string, any>>(row[table]);
        if (!relation || typeof relation !== 'object') continue;

        for (const [key, value] of Object.entries(relation)) {
            if (key === 'student_id' || key === 'updated_at') continue;
            flattened[key] = value;
        }
    }

    for (const [key, value] of Object.entries(row)) {
        if (Object.prototype.hasOwnProperty.call(SATELLITE_PROFILE_COLUMNS, key)) {
            continue;
        }
        flattened[key] = value;
    }

    return flattened as T;
};

export const splitStudentProfilePatch = (patch: Record<string, unknown>) => {
    const corePatch: Record<string, unknown> = {};
    const satellitePatches: Record<SatelliteProfileTable, Record<string, unknown>> = {
        student_profile_personal: {},
        student_profile_family: {},
        student_profile_socio_economic: {},
        student_profile_guardian: {},
        student_profile_emergency: {},
        student_profile_education: {},
        student_profile_activities: {},
        student_profile_scholarships: {},
        student_profile_legal: {},
        student_profile_legacy: {}
    };

    for (const [key, value] of Object.entries(patch || {})) {
        if (CORE_COLUMN_SET.has(key)) {
            corePatch[key] = value;
            continue;
        }

        const ownerTable = SATELLITE_COLUMN_OWNER.get(key);
        if (ownerTable) {
            satellitePatches[ownerTable][key] = value;
        }
    }

    return { corePatch, satellitePatches };
};

export const fetchFullStudentByStudentId = async (adminClient: any, studentId: string) => {
    const { data, error } = await adminClient
        .from('students')
        .select(FULL_STUDENT_PROFILE_SELECT)
        .eq('student_id', studentId)
        .maybeSingle();

    if (error) throw error;
    return flattenStudentProfileRow(data);
};

const hasAnyNonEmptyLegacyValue = (patch: Record<string, unknown>) =>
    Object.values(patch).some((value) => {
        if (typeof value === 'boolean') return value === true;
        if (typeof value === 'number') return !Number.isNaN(value);
        return String(value ?? '').trim() !== '';
    });

export const upsertSatelliteTablesForStudent = async (
    adminClient: any,
    studentId: string,
    satellitePatches: Record<string, Record<string, unknown>>,
    options: { ensureAllActiveTables?: boolean } = {}
) => {
    const nowIso = new Date().toISOString();
    const tablesToUpsert: Array<{ table: SatelliteProfileTable; patch: Record<string, unknown> }> = [];

    for (const table of SATELLITE_PROFILE_TABLE_NAMES) {
        const tablePatch = satellitePatches[table] || {};
        const hasFields = Object.keys(tablePatch).length > 0;

        if (table === 'student_profile_legacy') {
            if (!hasFields) continue;
            if (options.ensureAllActiveTables && !hasAnyNonEmptyLegacyValue(tablePatch)) {
                continue;
            }
            tablesToUpsert.push({ table, patch: tablePatch });
            continue;
        }

        if (hasFields || options.ensureAllActiveTables) {
            tablesToUpsert.push({ table, patch: tablePatch });
        }
    }

    if (tablesToUpsert.length === 0) return;

    const results = await Promise.all(
        tablesToUpsert.map(({ table, patch }) =>
            adminClient
                .from(table)
                .upsert(
                    {
                        student_id: studentId,
                        ...patch,
                        updated_at: nowIso
                    },
                    { onConflict: 'student_id' }
                )
        )
    );

    const firstError = results.find((result) => result?.error)?.error;
    if (firstError) throw firstError;
};

