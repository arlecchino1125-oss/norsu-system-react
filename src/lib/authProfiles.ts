import { supabase } from './supabase';
import {
    FULL_STUDENT_PROFILE_SELECT,
    STUDENT_BOOTSTRAP_PROFILE_SELECT,
    flattenStudentProfileRow
} from './studentProfileRecord';

export type StaffProfileRecord = {
    id?: string | number | null;
    username?: string | null;
    full_name?: string | null;
    role?: string | null;
    department?: string | null;
    email?: string | null;
    created_at?: string | null;
    auth_user_id?: string | null;
    is_archived?: boolean | null;
    archived_at?: string | null;
    archive_note?: string | null;
    [key: string]: unknown;
};
const isStaffProfileRecord = (value: unknown): value is StaffProfileRecord =>
    Boolean(value) && typeof value === 'object' && 'role' in value;
const STAFF_PROFILE_SELECT = '*';
const STUDENT_BOOTSTRAP_SELECT = STUDENT_BOOTSTRAP_PROFILE_SELECT;
const STUDENT_PROFILE_SELECT = FULL_STUDENT_PROFILE_SELECT;

export const getStudentProfileByAuthUser = async (authUser: any) => {
    if (!authUser?.id) return null;

    const { data: linkedStudent, error: linkedError } = await supabase
        .from('students')
        .select(STUDENT_PROFILE_SELECT)
        .eq('auth_user_id', authUser.id)
        .maybeSingle();

    if (linkedError) throw linkedError;
    return flattenStudentProfileRow(linkedStudent);
};

export const getStudentBootstrapByAuthUser = async (authUser: any) => {
    if (!authUser?.id) return null;

    const { data: linkedStudent, error: linkedError } = await supabase
        .from('students')
        .select(STUDENT_BOOTSTRAP_SELECT)
        .eq('auth_user_id', authUser.id)
        .maybeSingle();

    if (linkedError) throw linkedError;
    return flattenStudentProfileRow(linkedStudent);
};

export const getStaffProfileByAuthUser = async (authUser: any): Promise<StaffProfileRecord | null> => {
    if (!authUser?.id) return null;

    const { data: linkedStaff, error: linkedError } = await supabase
        .from('staff_accounts')
        .select(STAFF_PROFILE_SELECT)
        .eq('auth_user_id', authUser.id)
        .maybeSingle();

    if (linkedError) throw linkedError;
    if (isStaffProfileRecord(linkedStaff) && !linkedStaff.is_archived) return linkedStaff;
    return null;
};
