import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const migration = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/20261104100000_peer_facilitator_one_tap_shift.sql'),
    'utf8'
);

describe('peer facilitator one-tap shift migration', () => {
    it('defines the shift windows in Manila time: 7-12 closes at noon, 12-5 closes at 5 PM', () => {
        expect(migration).toMatch(/CREATE OR REPLACE FUNCTION public\.peer_shift_end\(p_at timestamptz\)/i);
        expect(migration).toMatch(/< time '07:00' THEN NULL/i);
        expect(migration).toMatch(/< time '12:00'\s+THEN \(\(p_at AT TIME ZONE 'Asia\/Manila'\)::date \+ time '12:00'\)/i);
        expect(migration).toMatch(/< time '17:00'\s+THEN \(\(p_at AT TIME ZONE 'Asia\/Manila'\)::date \+ time '17:00'\)/i);
    });

    it('closes a student time-in at the shift end the moment it is created', () => {
        expect(migration).toMatch(/TG_OP = 'INSERT'[\s\S]+NEW\.time_in := now\(\);\s+NEW\.time_out := v_shift_end;/i);
        expect(migration).toMatch(/Time-in is only open from 7:00 AM to 5:00 PM\./);
    });

    it('allows only one time-in per shift', () => {
        expect(migration).toMatch(/pg_advisory_xact_lock\(hashtext\('peer_shift:'/i);
        expect(migration).toMatch(/You are already timed in for this shift\./);
    });

    it('retires the student time-out path', () => {
        expect(migration).toMatch(/DROP POLICY IF EXISTS "peer_facilitator_attendance_student_close_own"/i);
        expect(migration).toMatch(/Time out is no longer needed/);
    });

    it('backfills sessions left open under the old flow', () => {
        expect(migration).toMatch(/UPDATE public\.peer_facilitator_attendance[\s\S]+WHERE time_out IS NULL;/i);
    });
});

