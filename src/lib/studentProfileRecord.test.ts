import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    CORE_STUDENT_COLUMNS,
    FULL_STUDENT_PROFILE_SELECT,
    SATELLITE_PROFILE_COLUMNS,
    SATELLITE_PROFILE_TABLE_NAMES,
    STUDENT_BOOTSTRAP_PROFILE_SELECT,
    flattenStudentProfileRow,
    splitStudentProfilePatch,
    unwrapProfileRelation
} from './studentProfileRecord';

const ALL_MOVED_COLUMNS = SATELLITE_PROFILE_TABLE_NAMES.flatMap(
    (table) => [...SATELLITE_PROFILE_COLUMNS[table]]
);
const MOVED_COLUMN_SET = new Set<string>(ALL_MOVED_COLUMNS);

const collectSourceFiles = (dirPath: string): string[] => {
    const files: string[] = [];
    for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
        const fullPath = join(dirPath, entry.name);
        if (entry.isDirectory()) {
            if (entry.name === 'node_modules' || entry.name === 'dist') continue;
            files.push(...collectSourceFiles(fullPath));
            continue;
        }
        if (
            (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))
            && !entry.name.endsWith('.test.ts')
            && !entry.name.endsWith('.test.tsx')
        ) {
            files.push(fullPath);
        }
    }
    return files;
};

const stripEmbeddedRelations = (selectClause: string) => {
    let stripped = selectClause;
    for (const table of SATELLITE_PROFILE_TABLE_NAMES) {
        stripped = stripped.replace(new RegExp(`${table}\\s*\\([^)]*\\)`, 'g'), '');
    }
    return stripped;
};

describe('studentProfileRecord', () => {
    it('partitions all 144 student columns with zero overlap', () => {
        expect(CORE_STUDENT_COLUMNS).toHaveLength(28);
        expect(SATELLITE_PROFILE_TABLE_NAMES).toHaveLength(10);
        expect(ALL_MOVED_COLUMNS).toHaveLength(116);
        expect(SATELLITE_PROFILE_COLUMNS.student_profile_legacy).toContain('section');
        expect(STUDENT_BOOTSTRAP_PROFILE_SELECT).not.toContain('section');

        const allColumns = new Set<string>([...CORE_STUDENT_COLUMNS, ...ALL_MOVED_COLUMNS]);
        expect(allColumns.size).toBe(144);

        for (const table of SATELLITE_PROFILE_TABLE_NAMES) {
            expect(FULL_STUDENT_PROFILE_SELECT).toContain(`${table}(`);
        }
        expect(STUDENT_BOOTSTRAP_PROFILE_SELECT).toContain('student_profile_personal(mobile, region)');
    });

    it('unwraps object and array relations safely', () => {
        expect(unwrapProfileRelation(null)).toBeNull();
        expect(unwrapProfileRelation(undefined)).toBeNull();
        expect(unwrapProfileRelation([])).toBeNull();
        expect(unwrapProfileRelation([{ sex: 'Female' }])).toEqual({ sex: 'Female' });
        expect(unwrapProfileRelation({ sex: 'Male' })).toEqual({ sex: 'Male' });
    });

    it('flattens object and array satellite relations while giving core fields precedence', () => {
        expect(flattenStudentProfileRow(null)).toBeNull();
        expect(flattenStudentProfileRow(undefined)).toBeNull();

        const flattened = flattenStudentProfileRow({
            id: 42,
            student_id: '2024-0001',
            first_name: 'Maria',
            last_name: 'Santos',
            email: 'maria@norsu.edu.ph',
            student_profile_personal: {
                student_id: 'STALE-ID',
                updated_at: '2026-12-17T00:00:00Z',
                sex: 'Female',
                gender_identity: 'Woman',
                mobile: '09171234567'
            },
            student_profile_family: [
                {
                    student_id: '2024-0001',
                    mother_last_name: 'Santos',
                    father_last_name: 'Reyes'
                }
            ],
            student_profile_legal: [],
            student_profile_education: null
        });

        expect(flattened).toEqual({
            id: 42,
            student_id: '2024-0001',
            first_name: 'Maria',
            last_name: 'Santos',
            email: 'maria@norsu.edu.ph',
            sex: 'Female',
            gender_identity: 'Woman',
            mobile: '09171234567',
            mother_last_name: 'Santos',
            father_last_name: 'Reyes'
        });
        expect(flattened).not.toHaveProperty('updated_at');
        expect(flattened).not.toHaveProperty('student_profile_personal');
        expect(flattened).not.toHaveProperty('student_profile_family');
        expect(flattened).not.toHaveProperty('student_profile_legal');
    });

    it('splits every core and satellite column into its exact target bucket', () => {
        const fullPatch: Record<string, unknown> = { unknown_extra_column: 'ignored' };
        for (const col of CORE_STUDENT_COLUMNS) {
            fullPatch[col] = `core:${col}`;
        }
        for (const table of SATELLITE_PROFILE_TABLE_NAMES) {
            for (const col of SATELLITE_PROFILE_COLUMNS[table]) {
                fullPatch[col] = `${table}:${col}`;
            }
        }

        const { corePatch, satellitePatches } = splitStudentProfilePatch(fullPatch);

        expect(Object.keys(corePatch).sort()).toEqual([...CORE_STUDENT_COLUMNS].sort());
        expect(corePatch).not.toHaveProperty('unknown_extra_column');

        for (const table of SATELLITE_PROFILE_TABLE_NAMES) {
            const expectedCols = [...SATELLITE_PROFILE_COLUMNS[table]].sort();
            expect(Object.keys(satellitePatches[table]).sort()).toEqual(expectedCols);
            for (const col of expectedCols) {
                expect(corePatch).not.toHaveProperty(col);
                expect(satellitePatches[table][col]).toBe(`${table}:${col}`);
            }
        }
    });

    it('has no remaining direct selects or writes of moved columns on students in app or edge code', () => {
        const roots = [
            resolve(process.cwd(), 'src'),
            resolve(process.cwd(), 'supabase/functions')
        ];
        const violations: string[] = [];

        for (const root of roots) {
            for (const filePath of collectSourceFiles(root)) {
                const normalizedPath = filePath.replace(/\\/g, '/');
                if (
                    normalizedPath.endsWith('/src/types/database.ts')
                    || normalizedPath.endsWith('/src/lib/studentProfileRecord.ts')
                    || normalizedPath.endsWith('/supabase/functions/_shared/studentProfileData.ts')
                ) {
                    continue;
                }

                const content = readFileSync(filePath, 'utf8');

                const fromStudentsSelectRegex = /\.from\(\s*['"]students['"]\s*\)\s*\.select\(\s*(['"`])([\s\S]*?)\1\s*\)/g;
                for (const match of content.matchAll(fromStudentsSelectRegex)) {
                    const selectBody = stripEmbeddedRelations(match[2]);
                    if (selectBody.trim() === '*') {
                        violations.push(`${normalizedPath}: direct .from('students').select('*')`);
                        continue;
                    }
                    const tokens = selectBody.split(/[\s,]+/).filter(Boolean);
                    for (const token of tokens) {
                        if (MOVED_COLUMN_SET.has(token)) {
                            violations.push(`${normalizedPath}: direct select of moved column "${token}" on students`);
                        }
                    }
                }

                const strippedContent = stripEmbeddedRelations(content);
                const embeddedStudentsRegex = /students\s*\(([\s\S]*?)\)/g;
                for (const match of strippedContent.matchAll(embeddedStudentsRegex)) {
                    if (!content.includes('.select(')) continue;
                    const tokens = match[1].split(/[\s,()]+/).filter(Boolean);
                    for (const token of tokens) {
                        if (MOVED_COLUMN_SET.has(token)) {
                            violations.push(`${normalizedPath}: direct embedded students(...) column "${token}"`);
                        }
                    }
                }

                const fromStudentsUpdateRegex = /\.from\(\s*['"]students['"]\s*\)\s*\.(?:update|insert)\(\s*\{([\s\S]*?)\}\s*\)/g;
                for (const match of content.matchAll(fromStudentsUpdateRegex)) {
                    const objectBody = match[1];
                    for (const keyMatch of objectBody.matchAll(/([a-zA-Z0-9_]+)\s*:/g)) {
                        const key = keyMatch[1];
                        if (MOVED_COLUMN_SET.has(key)) {
                            violations.push(`${normalizedPath}: direct write of moved column "${key}" on students`);
                        }
                    }
                }
            }
        }

        expect(violations).toEqual([]);
    });
});
