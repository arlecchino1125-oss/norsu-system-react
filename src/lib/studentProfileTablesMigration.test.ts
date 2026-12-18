import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const remoteSchemaMigration = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/20260705160000_remote_schema.sql'),
    'utf8'
);
const phase1Migration = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/20261217061520_create_student_profile_tables.sql'),
    'utf8'
);
const phase2Migration = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/20261217061621_backfill_and_sync_student_profile_tables.sql'),
    'utf8'
);
const moveSectionMigration = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/20261218000130_move_section_to_student_profile_legacy.sql'),
    'utf8'
);

const CORE_STUDENTS_ONLY_COLUMNS = [
    'id',
    'created_at',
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
    'section',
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

const SATELLITE_TABLES: Record<string, readonly string[]> = {
    student_profile_personal: [
        'dob', 'place_of_birth', 'nationality', 'sex', 'gender_identity',
        'civil_status', 'religion', 'mobile', 'facebook_url',
        'street', 'city', 'province', 'zip_code', 'region', 'region_other'
    ],
    student_profile_family: [
        'spouse_name', 'spouse_occupation', 'spouse_employer_name',
        'spouse_employer_address', 'spouse_contact', 'num_children',
        'children_names_birthdates', 'currently_pregnant',
        'mother_last_name', 'mother_given_name', 'mother_middle_name',
        'mother_occupation', 'mother_status', 'mother_contact', 'mother_address',
        'father_last_name', 'father_given_name', 'father_middle_name',
        'father_occupation', 'father_status', 'father_contact', 'father_address',
        'parents_num_children', 'birth_order', 'birth_order_other'
    ],
    student_profile_socio_economic: [
        'supporter', 'supporter_contact', 'is_working_student',
        'working_student_type', 'working_student_type_other',
        'employer_name', 'employer_address', 'work_experiences',
        'is_pwd', 'pwd_number', 'pwd_type', 'pwd_type_other',
        'disability_cause', 'pwd_document_url',
        'is_indigenous', 'indigenous_group', 'indigenous_group_other', 'ip_document_url',
        'is_four_ps_member', 'four_ps_document_url', 'is_rebel_returnee',
        'is_solo_parent', 'is_child_of_solo_parent', 'solo_parent_document_url',
        'is_orphan', 'orphan_cause', 'orphan_cause_other',
        'is_homeless_citizen', 'is_senior_citizen', 'senior_citizen_document_url'
    ],
    student_profile_guardian: [
        'guardian_name', 'guardian_address', 'guardian_contact', 'guardian_relation'
    ],
    student_profile_emergency: [
        'emergency_name', 'emergency_address', 'emergency_relationship', 'emergency_number'
    ],
    student_profile_education: [
        'elem_school', 'elem_year_graduated',
        'junior_high_school', 'junior_high_year_graduated',
        'senior_high_school', 'senior_high_year_graduated',
        'college_school', 'college_year_graduated',
        'honors_awards', 'tesda_nc2_acquired', 'eligibility_acquired',
        'special_trainings_attended'
    ],
    student_profile_activities: [
        'extracurricular_activities', 'holds_public_service_position',
        'public_service_position', 'organizations_memberships',
        'sports_skills', 'other_talents'
    ],
    student_profile_scholarships: [
        'scholarships_availed'
    ],
    student_profile_legal: [
        'has_been_criminally_charged', 'criminal_charge_details',
        'has_been_convicted_of_crime', 'crime_conviction_details'
    ],
    student_profile_legacy: [
        'address', 'age', 'emergency_contact', 'parent_address',
        'num_brothers', 'num_sisters', 'mother_name', 'father_name',
        'school_last_attended', 'priority_course', 'alt_course_1', 'alt_course_2',
        'witnessed_conflict', 'is_safe_in_community'
    ]
};

const DIRECTORY_SAFE_TABLES = [
    'student_profile_personal',
    'student_profile_education',
    'student_profile_activities',
    'student_profile_scholarships'
] as const;

const SENSITIVE_TABLES = [
    'student_profile_family',
    'student_profile_socio_economic',
    'student_profile_guardian',
    'student_profile_emergency',
    'student_profile_legal',
    'student_profile_legacy'
] as const;

const extractTableBlock = (sql: string, tableName: string) => {
    const pattern = new RegExp(
        `CREATE TABLE IF NOT EXISTS public\\.${tableName}\\s*\\(([\\s\\S]*?)\\);`,
        'i'
    );
    const match = sql.match(pattern);
    return match ? match[1] : '';
};

const extractColumnNames = (tableBody: string) =>
    tableBody
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('--') && !line.startsWith('REFERENCES') && !line.startsWith('ON '))
        .map((line) => line.match(/^([a-z_][a-z0-9_]*)\s+/)?.[1])
        .filter((name): name is string => Boolean(name));

const splitTopLevelCommaList = (sqlList: string): string[] => {
    const items: string[] = [];
    let current = '';
    let depth = 0;

    for (const ch of sqlList) {
        if (ch === '(') depth += 1;
        else if (ch === ')' && depth > 0) depth -= 1;

        if (ch === ',' && depth === 0) {
            const trimmed = current.trim();
            if (trimmed) items.push(trimmed);
            current = '';
        } else {
            current += ch;
        }
    }

    const tail = current.trim();
    if (tail) items.push(tail);
    return items;
};

const parseRemoteStudentsColumns = () => {
    const blockMatch = remoteSchemaMigration.match(
        /CREATE TABLE IF NOT EXISTS "public"\."students"\s*\(([\s\S]*?)\n\);/
    );
    expect(blockMatch, 'Could not locate CREATE TABLE public.students in remote_schema.sql').not.toBeNull();

    const cols = new Map<string, { dataType: string; hasDefaultFalse: boolean }>();
    for (const rawLine of blockMatch![1].split('\n')) {
        const line = rawLine.trim();
        if (!line || line.startsWith('CONSTRAINT')) continue;
        const match = line.match(/^"([a-z0-9_]+)"\s+(?:"([a-z]+)"|([a-z][a-z0-9_ ]*?))(?:\s+DEFAULT|\s+NOT\s+NULL|,|$)/i);
        if (!match) continue;
        const name = match[1];
        const rawType = (match[2] || match[3]).replace(/\s+DEFAULT.*$/i, '').replace(/\s+NOT\s+NULL.*$/i, '').trim().toLowerCase();
        cols.set(name, {
            dataType: rawType,
            hasDefaultFalse: /\bDEFAULT\s+false\b/i.test(line)
        });
    }
    return cols;
};

const parsePhase1ColumnSpecs = (tableName: string) => {
    const block = extractTableBlock(phase1Migration, tableName);
    const specs = new Map<string, { dataType: string; hasDefaultFalse: boolean }>();
    for (const rawLine of block.split('\n')) {
        const line = rawLine.trim();
        if (!line || line.startsWith('--') || line.startsWith('REFERENCES') || line.startsWith('ON ')) continue;
        const match = line.match(/^([a-z_][a-z0-9_]*)\s+([a-z]+(?:\s+with\s+time\s+zone)?)(.*)$/i);
        if (!match) continue;
        specs.set(match[1], {
            dataType: match[2].toLowerCase(),
            hasDefaultFalse: /\bDEFAULT\s+false\b/i.test(match[3])
        });
    }
    return specs;
};

describe('student profile tables migrations (Phase 1 & Phase 2)', () => {
    it('creates all 10 satellite tables anchored on students(student_id) with ON UPDATE/DELETE CASCADE', () => {
        const tableNames = Object.keys(SATELLITE_TABLES);
        expect(tableNames).toHaveLength(10);

        for (const tableName of tableNames) {
            const block = extractTableBlock(phase1Migration, tableName);
            expect(block, `Missing CREATE TABLE for ${tableName}`).not.toBe('');
            expect(block).toMatch(/student_id\s+text\s+PRIMARY KEY[\s\S]*REFERENCES\s+public\.students\(student_id\)/i);
            expect(block).toMatch(/ON UPDATE CASCADE[\s\S]*ON DELETE CASCADE/i);
            expect(block).toMatch(/updated_at\s+timestamp with time zone/i);
        }
    });

    it('accounts for all 115 moved columns exactly once and keeps all 28 non-PK core columns out of satellite tables', () => {
        const seenMovedColumns = new Map<string, string>();
        let totalMovedColumns = 0;

        for (const [tableName, expectedColumns] of Object.entries(SATELLITE_TABLES)) {
            totalMovedColumns += expectedColumns.length;
            const block = extractTableBlock(phase1Migration, tableName);
            const actualColumns = extractColumnNames(block);

            expect(actualColumns, `${tableName} columns mismatch`).toEqual([
                'student_id',
                ...expectedColumns,
                'updated_at'
            ]);

            for (const col of expectedColumns) {
                expect(
                    seenMovedColumns.has(col),
                    `Duplicate column ${col} in ${tableName} and ${seenMovedColumns.get(col)}`
                ).toBe(false);
                seenMovedColumns.set(col, tableName);
            }

            for (const coreCol of CORE_STUDENTS_ONLY_COLUMNS) {
                expect(actualColumns, `Core column ${coreCol} must not appear in ${tableName}`).not.toContain(coreCol);
            }
        }

        expect(totalMovedColumns).toBe(115);
        expect(CORE_STUDENTS_ONLY_COLUMNS.length + 1 /* student_id */ + totalMovedColumns).toBe(144);
    });

    it('enforces RLS, revokes anon, uses InitPlan policies, and restricts sensitive tables from Registrar/Dept Head', () => {
        for (const tableName of Object.keys(SATELLITE_TABLES)) {
            expect(phase1Migration).toContain(`'${tableName}'`);
        }

        expect(phase1Migration).toMatch(/ENABLE ROW LEVEL SECURITY/i);
        expect(phase1Migration).toMatch(/REVOKE ALL ON TABLE public\.%I FROM PUBLIC, anon/i);
        expect(phase1Migration).toMatch(/student_id = \(SELECT public\.current_student_id\(\)\)/i);
        expect(phase1Migration).toMatch(/\(SELECT public\.is_admin\(\)\)/i);
        expect(phase1Migration).toMatch(/\(SELECT public\.current_staff_role\(\)\)/i);
        expect(phase1Migration).toMatch(/public\.student_text_id_in_current_staff_department\(student_id\)/i);

        for (const tableName of DIRECTORY_SAFE_TABLES) {
            expect(phase1Migration).toMatch(new RegExp(`v_directory_tables[\\s\\S]*'${tableName}'`));
        }

        for (const tableName of SENSITIVE_TABLES) {
            expect(phase1Migration).toMatch(new RegExp(`v_sensitive_tables[\\s\\S]*'${tableName}'`));
            expect(phase1Migration).not.toMatch(new RegExp(`v_directory_tables[^;]*'${tableName}'`));
        }
    });

    it('backfills all 10 tables before adding NOT VALID length checks and omits any student_id length check', () => {
        const firstConstraintIndex = phase2Migration.indexOf('ADD CONSTRAINT student_profile_');

        expect(firstConstraintIndex).toBeGreaterThan(-1);

        for (const tableName of Object.keys(SATELLITE_TABLES)) {
            const backfillInsertIndex = phase2Migration.indexOf(`INSERT INTO public.${tableName}`);
            expect(backfillInsertIndex, `Missing backfill INSERT for ${tableName}`).toBeGreaterThan(-1);
            expect(
                backfillInsertIndex,
                `Backfill INSERT for ${tableName} must precede ADD CONSTRAINT`
            ).toBeLessThan(firstConstraintIndex);
        }

        expect(phase2Migration).toMatch(/NOT VALID;/i);
        expect(phase2Migration).not.toMatch(/student_profile_[a-z_]+_student_id_len/i);
    });

    it('installs a SECURITY DEFINER sync trigger named z_sync_students_to_profile_tables with IS DISTINCT FROM guards', () => {
        expect(phase2Migration).toMatch(/CREATE OR REPLACE FUNCTION public\.sync_students_to_profile_tables\(\)/i);
        expect(phase2Migration).toMatch(/SECURITY DEFINER[\s\S]*SET search_path TO ''/i);
        expect(phase2Migration).toMatch(/REVOKE ALL ON FUNCTION public\.sync_students_to_profile_tables\(\)\s+FROM PUBLIC, anon, authenticated, service_role/i);
        expect(phase2Migration).toMatch(/CREATE (?:OR REPLACE )?TRIGGER z_sync_students_to_profile_tables[\s\S]*AFTER INSERT OR UPDATE ON public\.students/i);
        expect(phase2Migration).toMatch(/IS DISTINCT FROM/i);
    });

    it('matches remote_schema.sql column types and DEFAULT false clauses for every moved column', () => {
        const remoteCols = parseRemoteStudentsColumns();
        expect(remoteCols.size).toBe(144);

        const expectedAll = new Set<string>([
            'student_id',
            ...CORE_STUDENTS_ONLY_COLUMNS,
            ...Object.values(SATELLITE_TABLES).flat()
        ]);
        expect(new Set(remoteCols.keys())).toEqual(expectedAll);

        for (const [tableName, movedCols] of Object.entries(SATELLITE_TABLES)) {
            const phase1Specs = parsePhase1ColumnSpecs(tableName);
            for (const col of movedCols) {
                const remoteSpec = remoteCols.get(col);
                const phase1Spec = phase1Specs.get(col);
                expect(remoteSpec, `Missing ${col} in remote_schema.sql`).toBeDefined();
                expect(phase1Spec, `Missing ${col} in Phase 1 ${tableName}`).toBeDefined();
                expect(phase1Spec!.dataType, `Type mismatch for ${tableName}.${col}`).toBe(remoteSpec!.dataType);
                expect(phase1Spec!.hasDefaultFalse, `DEFAULT false mismatch for ${tableName}.${col}`).toBe(
                    remoteSpec!.hasDefaultFalse
                );
            }
        }
    });

    it('carries over every moved column length CHECK constraint from remote_schema.sql with matching caps', () => {
        const coreSet = new Set<string>(['student_id', ...CORE_STUDENTS_ONLY_COLUMNS]);
        const colToTable = new Map<string, string>();
        for (const [tableName, cols] of Object.entries(SATELLITE_TABLES)) {
            for (const col of cols) colToTable.set(col, tableName);
        }

        const constraintPattern = /ADD CONSTRAINT "students_([a-z0-9_]+)_len" CHECK \(\(\("\1" IS NULL\) OR \("char_length"\("\1"\) <= (\d+)\)\)\) NOT VALID;/g;
        const remoteLengthCaps: Array<{ col: string; maxLen: string }> = [];
        for (const match of remoteSchemaMigration.matchAll(constraintPattern)) {
            remoteLengthCaps.push({ col: match[1], maxLen: match[2] });
        }

        const movedLengthCaps = remoteLengthCaps.filter(({ col }) => !coreSet.has(col));
        expect(movedLengthCaps.length).toBeGreaterThan(80);

        for (const { col, maxLen } of movedLengthCaps) {
            const ownerTable = colToTable.get(col);
            expect(ownerTable, `No satellite table found for constrained column ${col}`).toBeDefined();
            const expectedConstraint = `ADD CONSTRAINT ${ownerTable}_${col}_len CHECK ((${col} IS NULL) OR (char_length(${col}) <= ${maxLen})) NOT VALID`;
            expect(phase2Migration, `Missing or mismatched constraint for ${ownerTable}.${col}`).toContain(expectedConstraint);
        }
    });

    it('keeps exact positional column parity in every Phase 2 backfill INSERT ... SELECT ... ON CONFLICT', () => {
        const backfillSection = phase2Migration.split('-- 2. Carry Over Length CHECK Constraints')[0];
        expect(backfillSection).not.toBe('');

        for (const [tableName, expectedCols] of Object.entries(SATELLITE_TABLES)) {
            const pattern = new RegExp(
                `INSERT INTO public\\.${tableName}\\s*\\(([\\s\\S]*?)\\)\\s*SELECT\\s+([\\s\\S]*?)\\s+FROM public\\.students AS s(?:\\s+WHERE[\\s\\S]*?)?\\s+ON CONFLICT \\(student_id\\) DO UPDATE SET\\s+([\\s\\S]*?);`
            );
            const match = backfillSection.match(pattern);
            expect(match, `Could not parse backfill INSERT for ${tableName}`).not.toBeNull();

            const insertCols = splitTopLevelCommaList(match![1]);
            const selectExprs = splitTopLevelCommaList(match![2]);
            const updateClauses = splitTopLevelCommaList(match![3]);

            expect(insertCols, `${tableName} backfill INSERT columns`).toEqual([
                'student_id',
                ...expectedCols,
                'updated_at'
            ]);
            expect(selectExprs, `${tableName} backfill SELECT expressions`).toEqual([
                's.student_id',
                ...expectedCols.map((col) => `s.${col}`),
                "timezone('utc'::text, now())"
            ]);
            expect(updateClauses, `${tableName} backfill ON CONFLICT SET clauses`).toEqual([
                ...expectedCols.map((col) => `${col} = EXCLUDED.${col}`),
                "updated_at = timezone('utc'::text, now())"
            ]);
        }
    });

    it('keeps exact positional column parity and IS DISTINCT FROM guards in sync_students_to_profile_tables()', () => {
        const fnMatch = phase2Migration.match(
            /CREATE OR REPLACE FUNCTION public\.sync_students_to_profile_tables\(\)[\s\S]*?AS \$\$([\s\S]*?)\n\$\$;/
        );
        expect(fnMatch, 'Could not parse sync_students_to_profile_tables() body').not.toBeNull();
        const fnBody = fnMatch![1];

        for (const [tableName, expectedCols] of Object.entries(SATELLITE_TABLES)) {
            const insertPattern = new RegExp(
                `INSERT INTO public\\.${tableName}\\s*\\(([\\s\\S]*?)\\)\\s*VALUES\\s*\\(([\\s\\S]*?)\\)\\s*ON CONFLICT \\(student_id\\) DO UPDATE SET\\s+([\\s\\S]*?);`
            );
            const match = fnBody.match(insertPattern);
            expect(match, `Could not parse trigger INSERT for ${tableName}`).not.toBeNull();

            const insertCols = splitTopLevelCommaList(match![1]);
            const valueExprs = splitTopLevelCommaList(match![2]);
            const updateClauses = splitTopLevelCommaList(match![3]);

            expect(insertCols, `${tableName} trigger INSERT columns`).toEqual([
                'student_id',
                ...expectedCols,
                'updated_at'
            ]);
            expect(valueExprs, `${tableName} trigger VALUES expressions`).toEqual([
                'NEW.student_id',
                ...expectedCols.map((col) => `NEW.${col}`),
                'v_now'
            ]);
            expect(updateClauses, `${tableName} trigger ON CONFLICT SET clauses`).toEqual([
                ...expectedCols.map((col) => `${col} = EXCLUDED.${col}`),
                'updated_at = v_now'
            ]);

            const insertIndex = fnBody.indexOf(`INSERT INTO public.${tableName}`);
            const prevEndIfIndex = fnBody.lastIndexOf('END IF;', insertIndex);
            const guardSnippet = fnBody.slice(prevEndIfIndex === -1 ? 0 : prevEndIfIndex, insertIndex);

            for (const col of expectedCols) {
                expect(guardSnippet, `Trigger guard for ${tableName} missing OLD.${col}`).toContain(`OLD.${col}`);
                expect(guardSnippet, `Trigger guard for ${tableName} missing NEW.${col}`).toContain(`NEW.${col}`);
            }
        }
    });
});

describe('move_section_to_student_profile_legacy migration', () => {
    it('stays purely additive without dropping or deleting anything', () => {
        expect(moveSectionMigration).not.toMatch(/\bDROP\s+(TABLE|COLUMN|INDEX|CONSTRAINT|TRIGGER|FUNCTION|POLICY)\b/i);
        expect(moveSectionMigration).not.toMatch(/\bDELETE\s+FROM\b/i);
    });

    it('adds section + length constraint, backfills from students, and mirrors section in sync_students_to_profile_tables()', () => {
        expect(moveSectionMigration).toContain('ALTER TABLE public.student_profile_legacy');
        expect(moveSectionMigration).toContain('ADD COLUMN IF NOT EXISTS section text;');
        expect(moveSectionMigration).toContain(
            'ADD CONSTRAINT student_profile_legacy_section_len'
        );
        expect(moveSectionMigration).toContain('char_length(section) <= 32');
        expect(moveSectionMigration).toContain('OLD.section');
        expect(moveSectionMigration).toContain('NEW.section');
        expect(moveSectionMigration).toContain('section = EXCLUDED.section');
    });

    it('cuts over all 7 Postgres functions so none of them read students.section directly', () => {
        const cutoverSection = moveSectionMigration.split(
            '-- 3. Cut over the 7 SQL functions from students.section to student_profile_legacy.section'
        )[1];
        expect(cutoverSection).toBeDefined();

        const fnOnlySection = cutoverSection!.split('-- 4. Parity & Privilege Verification')[0];
        const expectedFunctions = [
            'get_students_directory_rows',
            'search_care_students_impl',
            'public_get_active_events',
            'public_event_time_in',
            'public_get_peer_attendance',
            'record_student_event_attendance',
            'register_student_for_event'
        ];

        for (const fnName of expectedFunctions) {
            expect(fnOnlySection).toContain(`CREATE OR REPLACE FUNCTION public.${fnName}`);
        }

        expect(fnOnlySection).not.toMatch(/\bs\.section\b/i);
        expect(fnOnlySection).not.toMatch(/\bv_student\.section\b/i);
        expect(fnOnlySection).not.toMatch(/\bstudents\.section\b/i);
    });
});

