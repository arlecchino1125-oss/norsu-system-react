import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, FileText, Loader2, Printer } from '../../components/icons/solarIcons';
import { supabase } from '../../lib/supabase';
import { getDepartmentInterviewQueue } from '../../services/deptService';
import { generateExportFilename, toTitleCase } from '../../utils/formatters';
import { exportTablePdf, exportToCsv, printTableDocument } from '../../utils/dashboardUtils';

type StaffExportScope = 'department' | 'care';

interface StaffExportCenterPageProps {
    scope: StaffExportScope;
    departmentName?: string;
    accent?: 'emerald' | 'purple' | 'blue';
    showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

interface ExportPayload {
    title: string;
    fileBase: string;
    headers: string[];
    rows: any[][];
}

const ACCENT_STYLES = {
    emerald: {
        icon: 'text-emerald-600',
        card: 'border-emerald-100',
        button: 'border-emerald-200 hover:border-emerald-300 hover:text-emerald-700',
        active: 'bg-emerald-600 text-white border-emerald-600'
    },
    purple: {
        icon: 'text-[#0c2348]',
        card: 'border-slate-200/80 hover:border-slate-300 transition-colors',
        button: 'border-slate-200 hover:border-slate-300 hover:text-slate-900',
        active: 'bg-[#0c2348] hover:bg-[#163263] text-white border-[#0c2348]'
    },
    blue: {
        icon: 'text-[#0c2348]',
        card: 'border-slate-200/80 hover:border-slate-300 transition-colors',
        button: 'border-slate-200 hover:border-slate-300 hover:text-slate-900',
        active: 'bg-[#0c2348] hover:bg-[#163263] text-white border-[#0c2348]'
    }
} as const;

const normalizeDateText = (value: unknown) => {
    const raw = String(value || '').trim();
    if (!raw) return '';
    return raw.replace('T', ' ');
};

const getApplicantName = (application: any) =>
    toTitleCase(
        [
            application?.first_name,
            application?.middle_name,
            application?.last_name,
            application?.suffix
        ]
            .map((value) => String(value || '').trim())
            .filter(Boolean)
            .join(' ')
    )
    || 'Applicant';

const getActiveCourseName = (application: any) => {
    const currentChoice = Number(application?.current_choice || 1);
    if (currentChoice === 2) return String(application?.alt_course_1 || '').trim() || '';
    if (currentChoice === 3) return String(application?.alt_course_2 || '').trim() || '';
    return String(application?.priority_course || '').trim() || '';
};

const normalizeInterviewPanel = (value: unknown) =>
    String(value || '').trim().replace(/\s+/g, ' ');

const buildInterviewPanelOptions = (values: unknown[]) => {
    const unique = new Map<string, string>();
    values.forEach((value) => {
        const normalized = normalizeInterviewPanel(value);
        if (!normalized) return;
        const key = normalized.toLowerCase();
        if (!unique.has(key)) {
            unique.set(key, normalized);
        }
    });

    return Array.from(unique.values()).sort((left, right) => left.localeCompare(right));
};

const applyInterviewDateFilter = (rows: any[], interviewDateFilter?: string) => {
    const normalizedDate = String(interviewDateFilter || '').trim();
    if (!normalizedDate) return rows;
    return rows.filter((row: any) => String(row?.interview_date || '').startsWith(normalizedDate));
};

const getDepartmentAdmissionsPayload = async (
    departmentName: unknown,
    status: 'Interview Scheduled' | 'Approved for Enrollment',
    interviewDateFilter?: string
): Promise<ExportPayload> => {
    const normalizedDepartment = String(departmentName || '').trim();
    if (!normalizedDepartment) {
        throw new Error('College name is required for admissions exports.');
    }

    const queueRows = await getDepartmentInterviewQueue(normalizedDepartment, interviewDateFilter);
    const filteredRows = applyInterviewDateFilter(queueRows, interviewDateFilter)
        .filter((row: any) => String(row?.status || '').trim() === status);

    return {
        title: status === 'Interview Scheduled' ? 'Scheduled Interviews' : 'Approved for Enrollment',
        fileBase: status === 'Interview Scheduled' ? 'department_scheduled_interviews' : 'department_approved_for_enrollment',
        headers: ['Applicant', 'Reference ID', 'Course', 'Email', 'Interview Date', 'Venue', 'Panel', 'Status'],
        rows: filteredRows.map((row: any) => [
            getApplicantName(row),
            String(row?.reference_id || '').trim(),
            getActiveCourseName(row),
            String(row?.email || '').trim(),
            normalizeDateText(row?.interview_date),
            String(row?.interview_venue || '').trim(),
            String(row?.interview_panel || '').trim(),
            String(row?.status || '').trim()
        ])
    };
};

const getPrintableMasterListPayload = async (departmentName: unknown, printableMasterListDate: string, masterListPanelFilter: string): Promise<ExportPayload> => {
    const normalizedDepartment = String(departmentName || '').trim();
    if (!normalizedDepartment) {
        throw new Error('College name is required for the printable master list.');
    }
    const interviewDateFilter = String(printableMasterListDate || '').trim();
    if (!interviewDateFilter) {
        throw new Error('Select an interview date first for the printable master list.');
    }

    const queueRows = await getDepartmentInterviewQueue(normalizedDepartment, interviewDateFilter);
    const normalizedPanelFilter = normalizeInterviewPanel(masterListPanelFilter).toLowerCase();
    const filteredRows = queueRows.filter((row: any) => (
        String(row?.status || '').trim() === 'Interview Scheduled'
        && (
            !normalizedPanelFilter
            || normalizeInterviewPanel(row?.interview_panel).toLowerCase() === normalizedPanelFilter
        )
    ));

    return {
        title: 'Interview Master List',
        fileBase: masterListPanelFilter
            ? `interview_master_list_${interviewDateFilter}_${masterListPanelFilter.replace(/\s+/g, '_').toLowerCase()}`
            : `interview_master_list_${interviewDateFilter}`,
        headers: ['#', 'Applicant', 'Reference ID', 'Course', 'Schedule', 'Venue', 'Panel', 'Signature'],
        rows: filteredRows.map((row: any, index: number) => [
            index + 1,
            getApplicantName(row),
            String(row?.reference_id || '').trim(),
            getActiveCourseName(row),
            normalizeDateText(row?.interview_date),
            String(row?.interview_venue || '').trim(),
            String(row?.interview_panel || '').trim(),
            ''
        ])
    };
};

const getDepartmentCounselingPayload = async (departmentName: unknown): Promise<ExportPayload> => {
    const normalizedDepartment = String(departmentName || '').trim();
    if (!normalizedDepartment) {
        throw new Error('College name is required for counseling exports.');
    }

    const { data, error } = await supabase
        .from('counseling_requests')
        .select('student_name, student_id, request_type, status, scheduled_date, follow_up_of, created_at')
        .eq('department', normalizedDepartment)
        .order('created_at', { ascending: false });

    if (error) throw error;

    return {
        title: 'College Counseling Requests',
        fileBase: 'department_counseling_requests',
        headers: ['Student', 'Student ID', 'Request Type', 'Status', 'Scheduled Date', 'Follow-up Of ID', 'Created At'],
        rows: (data || []).map((row: any) => [
            toTitleCase(String(row?.student_name || '').trim()),
            String(row?.student_id || '').trim(),
            String(row?.request_type || '').trim(),
            String(row?.status || '').trim(),
            normalizeDateText(row?.scheduled_date),
            row?.follow_up_of ? String(row.follow_up_of) : '',
            normalizeDateText(row?.created_at)
        ])
    };
};

const getDepartmentSupportPayload = async (departmentName: unknown): Promise<ExportPayload> => {
    const normalizedDepartment = String(departmentName || '').trim();
    if (!normalizedDepartment) {
        throw new Error('College name is required for support exports.');
    }

    const { data, error } = await supabase
        .from('support_requests')
        .select('student_name, student_id, support_type, status, created_at, resolution_notes')
        .eq('department', normalizedDepartment)
        .order('created_at', { ascending: false });

    if (error) throw error;

    return {
        title: 'College Support Requests',
        fileBase: 'department_support_requests',
        headers: ['Student', 'Student ID', 'Support Type', 'Status', 'Created At', 'Resolution Notes'],
        rows: (data || []).map((row: any) => [
            toTitleCase(String(row?.student_name || '').trim()),
            String(row?.student_id || '').trim(),
            String(row?.support_type || '').trim(),
            String(row?.status || '').trim(),
            normalizeDateText(row?.created_at),
            String(row?.resolution_notes || '').trim()
        ])
    };
};

const getEventsPayload = async (scope: string): Promise<ExportPayload> => {
    const { data, error } = await supabase
        .from('events')
        .select('title, type, location, event_date, event_time, created_at')
        .eq('is_archived', false)
        .order('event_date', { ascending: true });

    if (error) throw error;

    return {
        title: scope === 'department' ? 'College Events' : 'CARE Staff Events',
        fileBase: scope === 'department' ? 'department_events' : 'care_events',
        headers: ['Title', 'Type', 'Location', 'Event Date', 'Event Time', 'Created At'],
        rows: (data || []).map((row: any) => [
            String(row?.title || '').trim(),
            String(row?.type || '').trim(),
            String(row?.location || '').trim(),
            String(row?.event_date || '').trim(),
            String(row?.event_time || '').trim(),
            normalizeDateText(row?.created_at)
        ])
    };
};

const getCareNatPayload = async (): Promise<ExportPayload> => {
    const { data, error } = await supabase
        .from('applications')
        .select('reference_id, first_name, middle_name, last_name, suffix, email, priority_course, alt_course_1, alt_course_2, current_choice, status, created_at, test_date, test_time, interview_date')
        .order('created_at', { ascending: false });

    if (error) throw error;

    return {
        title: 'NAT Applications',
        fileBase: 'nat_applications',
        headers: ['Applicant', 'Reference ID', 'Email', 'Current Course', 'Status', 'Test Date', 'Test Time', 'Interview Date', 'Applied At'],
        rows: (data || []).map((row: any) => [
            getApplicantName(row),
            String(row?.reference_id || '').trim(),
            String(row?.email || '').trim(),
            getActiveCourseName(row),
            String(row?.status || '').trim(),
            String(row?.test_date || '').trim(),
            String(row?.test_time || '').trim(),
            normalizeDateText(row?.interview_date),
            normalizeDateText(row?.created_at)
        ])
    };
};

const getCareCounselingPayload = async (): Promise<ExportPayload> => {
    const { data, error } = await supabase
        .from('counseling_requests')
        .select('student_name, student_id, department, request_type, status, scheduled_date, follow_up_of, created_at')
        .order('created_at', { ascending: false });

    if (error) throw error;

    return {
        title: 'CARE Counseling Requests',
        fileBase: 'care_counseling_requests',
        headers: ['Student', 'Student ID', 'College', 'Request Type', 'Status', 'Scheduled Date', 'Follow-up Of ID', 'Created At'],
        rows: (data || []).map((row: any) => [
            toTitleCase(String(row?.student_name || '').trim()),
            String(row?.student_id || '').trim(),
            String(row?.department || '').trim(),
            String(row?.request_type || '').trim(),
            String(row?.status || '').trim(),
            normalizeDateText(row?.scheduled_date),
            row?.follow_up_of ? String(row.follow_up_of) : '',
            normalizeDateText(row?.created_at)
        ])
    };
};

const getCareSupportPayload = async (): Promise<ExportPayload> => {
    const { data, error } = await supabase
        .from('support_requests')
        .select('student_name, student_id, department, support_type, status, created_at, resolution_notes')
        .order('created_at', { ascending: false });

    if (error) throw error;

    return {
        title: 'CARE Support Requests',
        fileBase: 'care_support_requests',
        headers: ['Student', 'Student ID', 'College', 'Support Type', 'Status', 'Created At', 'Resolution Notes'],
        rows: (data || []).map((row: any) => [
            toTitleCase(String(row?.student_name || '').trim()),
            String(row?.student_id || '').trim(),
            String(row?.department || '').trim(),
            String(row?.support_type || '').trim(),
            String(row?.status || '').trim(),
            normalizeDateText(row?.created_at),
            String(row?.resolution_notes || '').trim()
        ])
    };
};

/** Interview-day master list card with its own date and panel filters. */
const PrintableMasterListCard = ({
    styles, dateValue, onDateChange, panelValue, onPanelChange, panelOptions, exportingKey, onPrint, onExportPdf
}: any) => (
    <div className={`rounded-2xl border bg-white p-5 shadow-sm ${styles.card}`}>
        <div className="flex items-start gap-3">
            <div className={`rounded-xl bg-gray-50 p-3 ${styles.icon}`}>
                <Printer size={18} />
            </div>
            <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold text-gray-900">Printable Master List</h2>
                <p className="mt-1 text-sm text-gray-600">
                    Interview-day attendance list for scheduled applicants only.
                </p>
                <p className="mt-2 text-xs text-gray-500">
                    Uses its own interview date and panel filters and includes a blank signature column for check-in.
                </p>
            </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-3">
                <label htmlFor="master-list-date" className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Interview Date
                </label>
                <input
                    id="master-list-date"
                    type="date"
                    value={dateValue}
                    onChange={(event) => onDateChange(event.target.value)}
                    className="mt-2 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-gray-300"
                />
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-3">
                <label htmlFor="master-list-panel" className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Panel
                </label>
                <select
                    id="master-list-panel"
                    value={panelValue}
                    onChange={(event) => onPanelChange(event.target.value)}
                    className="mt-2 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-gray-300"
                >
                    <option value="">All Panels</option>
                    {panelOptions.map((panel: string) => (
                        <option key={panel} value={panel}>{panel}</option>
                    ))}
                </select>
            </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
            <button
                type="button"
                onClick={onPrint}
                disabled={exportingKey !== null}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-60 ${styles.button}`}
            >
                {exportingKey === 'printable-master-list-print'
                    ? <Loader2 size={16} className="animate-spin" />
                    : <Printer size={16} />}
                <span>Print List</span>
            </button>
            <button
                type="button"
                onClick={onExportPdf}
                disabled={exportingKey !== null}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-60 ${styles.active}`}
            >
                {exportingKey === 'printable-master-list-pdf'
                    ? <Loader2 size={16} className="animate-spin" />
                    : <FileText size={16} />}
                <span>Export PDF</span>
            </button>
        </div>
    </div>
);

const ExportModuleCard = ({ mod, scope, styles, exportingKey, onExport }: any) => (
    <div className={`rounded-2xl border bg-white p-5 shadow-sm ${styles.card}`}>
        <div className="flex items-start gap-3">
            <div className={`rounded-xl bg-gray-50 p-3 ${styles.icon}`}>
                <FileText size={18} />
            </div>
            <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold text-gray-900">{mod.title}</h2>
                <p className="mt-1 text-sm text-gray-600">{mod.description}</p>
                <p className="mt-2 text-xs text-gray-500">{mod.note}</p>
            </div>
        </div>

        {scope === 'department' && typeof mod.onDateFilterChange === 'function' && (
            <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3">
                <label htmlFor={`${mod.id}-date-filter`} className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Interview Date
                </label>
                <input
                    id={`${mod.id}-date-filter`}
                    type="date"
                    value={mod.dateFilterValue || ''}
                    onChange={(event) => mod.onDateFilterChange(event.target.value)}
                    className="mt-2 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-gray-300"
                />
            </div>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
            <button
                type="button"
                onClick={() => void onExport(mod.id, 'csv', mod.getPayload)}
                disabled={exportingKey !== null}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-60 ${styles.button}`}
            >
                {exportingKey === `${mod.id}-csv`
                    ? <Loader2 size={16} className="animate-spin" />
                    : <Download size={16} />}
                <span>Export CSV</span>
            </button>
            <button
                type="button"
                onClick={() => void onExport(mod.id, 'pdf', mod.getPayload)}
                disabled={exportingKey !== null}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-60 ${styles.active}`}
            >
                {exportingKey === `${mod.id}-pdf`
                    ? <Loader2 size={16} className="animate-spin" />
                    : <FileText size={16} />}
                <span>Export PDF</span>
            </button>
        </div>
    </div>
);

const StaffExportCenterPage = ({
    scope,
    departmentName,
    accent = 'emerald',
    showToast
}: StaffExportCenterPageProps) => {
    const [departmentDateFilters, setDepartmentDateFilters] = useState({
        scheduledInterviews: '',
        approvedApplicants: '',
        printableMasterList: ''
    });
    const [masterListPanelFilter, setMasterListPanelFilter] = useState('');
    const [masterListPanelOptions, setMasterListPanelOptions] = useState<string[]>([]);
    const [exportingKey, setExportingKey] = useState<string | null>(null);
    const [pageError, setPageError] = useState<string | null>(null);
    const styles = ACCENT_STYLES[accent];

    const notify = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'info') => {
        if (typeof showToast === 'function') {
            showToast(msg, type);
        }
    }, [showToast]);

    useEffect(() => {
        let ignore = false;

        if (scope !== 'department' || !String(departmentName || '').trim()) {
            setMasterListPanelOptions([]);
            setMasterListPanelFilter('');
            return undefined;
        }

        const loadPanelOptions = async () => {
            try {
                if (ignore) return;
                const rows = await getDepartmentInterviewQueue(String(departmentName || '').trim());
                if (!ignore) {
                    const nextOptions = buildInterviewPanelOptions(rows.map((row: any) => row?.interview_panel));
                    setMasterListPanelOptions(nextOptions);
                    setMasterListPanelFilter((current) => (
                        nextOptions.some((option) => option.toLowerCase() === current.toLowerCase()) ? current : ''
                    ));
                }
            } catch (error) {
                console.error('Failed to load master list panel options:', error);
            }
        };

        void loadPanelOptions();

        return () => {
            ignore = true;
        };
    }, [departmentName, scope]);

    const setDepartmentDateFilter = useCallback((
        key: 'scheduledInterviews' | 'approvedApplicants' | 'printableMasterList',
        value: string
    ) => {
        setDepartmentDateFilters((prev) => ({ ...prev, [key]: value }));
    }, []);


    const handleExport = useCallback(async (
        moduleKey: string,
        format: 'csv' | 'pdf',
        getPayload: () => Promise<ExportPayload>
    ) => {
        const busyKey = `${moduleKey}-${format}`;
        setExportingKey(busyKey);
        setPageError(null);

        try {
            const payload = await getPayload();
            if (!payload.rows.length) {
                notify('No records available for that export.', 'info');
                return;
            }

            if (format === 'csv') {
                await exportToCsv(payload.headers, payload.rows, generateExportFilename(payload.fileBase, 'csv'));
            } else {
                await exportTablePdf(payload.title, payload.headers, payload.rows, generateExportFilename(payload.fileBase, 'pdf'));
            }

            notify(`${payload.title} exported successfully.`, 'success');
        } catch (error: any) {
            const message = 'Failed to export records.';
            setPageError(message);
            notify(message, 'error');
        } finally {
            setExportingKey(null);
        }
    }, [notify]);

    const handlePrintMasterList = useCallback(async () => {
        const busyKey = 'printable-master-list-print';
        setExportingKey(busyKey);
        setPageError(null);

        try {
            const payload = await getPrintableMasterListPayload(departmentName, departmentDateFilters.printableMasterList, masterListPanelFilter);
            if (!payload.rows.length) {
                notify('No scheduled interview applicants found for that date.', 'info');
                return;
            }

            printTableDocument(
                payload.title,
                payload.headers,
                payload.rows,
                [
                    `Interview date: ${departmentDateFilters.printableMasterList}`,
                    masterListPanelFilter ? `Panel: ${masterListPanelFilter}` : null
                ].filter(Boolean).join(' | ')
            );
            notify('Printable master list opened.', 'success');
        } catch (error: any) {
            const message = 'Failed to open printable master list.';
            setPageError(message);
            notify(message, 'error');
        } finally {
            setExportingKey(null);
        }
    }, [departmentDateFilters.printableMasterList, departmentName, masterListPanelFilter, notify]);

    const modules = useMemo(() => {
        if (scope === 'department') {
            return [
                {
                    id: 'scheduled-interviews',
                    title: 'Scheduled Interviews',
                    description: 'Export scheduled interview applicants for your college.',
                    note: 'Optional date filter for this export only.',
                    getPayload: () => getDepartmentAdmissionsPayload(departmentName, 'Interview Scheduled', departmentDateFilters.scheduledInterviews),
                    dateFilterValue: departmentDateFilters.scheduledInterviews,
                    onDateFilterChange: (value: string) => setDepartmentDateFilter('scheduledInterviews', value)
                },
                {
                    id: 'approved-applicants',
                    title: 'Approved for Enrollment',
                    description: 'Export approved interview applicants for your college.',
                    note: 'Optional date filter for this export only.',
                    getPayload: () => getDepartmentAdmissionsPayload(departmentName, 'Approved for Enrollment', departmentDateFilters.approvedApplicants),
                    dateFilterValue: departmentDateFilters.approvedApplicants,
                    onDateFilterChange: (value: string) => setDepartmentDateFilter('approvedApplicants', value)
                },
                {
                    id: 'department-counseling',
                    title: 'Counseling Requests',
                    description: 'Export college counseling request records.',
                    note: 'Includes student, status, and schedule details.',
                    getPayload: () => getDepartmentCounselingPayload(departmentName)
                },
                {
                    id: 'department-support',
                    title: 'Support Requests',
                    description: 'Export college support request records.',
                    note: 'Includes support type, status, and resolution notes.',
                    getPayload: () => getDepartmentSupportPayload(departmentName)
                },
                {
                    id: 'department-events',
                    title: 'Events',
                    description: 'Export event records visible to the college.',
                    note: 'Simple event list export.',
                    getPayload: () => getEventsPayload(scope)
                }
            ];
        }

        return [
            {
                id: 'nat-applications',
                title: 'NAT Applications',
                description: 'Export NAT application records.',
                note: 'Includes applicant, course, and status details.',
                getPayload: getCareNatPayload
            },
            {
                id: 'care-counseling',
                title: 'Counseling Requests',
                description: 'Export counseling request records across colleges including approval gates, outcomes, and follow-up links.',
                note: 'Includes college, schedule, outcome, and follow-up details.',
                getPayload: getCareCounselingPayload
            },
            {
                id: 'care-support',
                title: 'Support Requests',
                description: 'Export support request records across colleges.',
                note: 'Includes college and resolution details.',
                getPayload: getCareSupportPayload
            },
            {
                id: 'care-events',
                title: 'Events',
                description: 'Export institution event records.',
                note: 'Simple event list export.',
                getPayload: () => getEventsPayload(scope)
            }
        ];
    }, [
        departmentDateFilters.approvedApplicants,
        departmentDateFilters.scheduledInterviews,
        departmentName,
        setDepartmentDateFilter,
        scope
    ]);

    return (
        <div className="space-y-4 md:space-y-6 animate-fade-in">
            {scope === 'care' ? (
                <div className="care-glass-sapphire relative overflow-hidden rounded-xl md:rounded-3xl bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0f2952] px-3.5 py-3 sm:p-5 md:p-6 text-white shadow-sm border border-white/15">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <div className="flex items-center gap-2.5">
                                <h1 className="text-base sm:text-2xl font-extrabold tracking-tight text-white">Export Center</h1>
                                <span className="inline-flex items-center rounded-full bg-white/12 border border-white/20 px-2.5 py-0.5 text-xs font-bold text-blue-100 tabular-nums">
                                    {modules.length} modules
                                </span>
                            </div>
                            <p className="mt-0.5 md:mt-1 text-[11px] md:text-sm text-blue-100/80">
                                Export standardized CSV and PDF reports across CARE portal modules.
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Export Center</h1>
                        <p className="mt-1 text-sm text-gray-500">
                            Simple CSV and PDF exports by module.
                        </p>
                    </div>
                </div>
            )}

            {pageError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {pageError}
                </div>
            )}

            {scope === 'department' && (
                <PrintableMasterListCard
                    styles={styles}
                    dateValue={departmentDateFilters.printableMasterList}
                    onDateChange={(value: string) => setDepartmentDateFilter('printableMasterList', value)}
                    panelValue={masterListPanelFilter}
                    onPanelChange={setMasterListPanelFilter}
                    panelOptions={masterListPanelOptions}
                    exportingKey={exportingKey}
                    onPrint={() => void handlePrintMasterList()}
                    onExportPdf={() => void handleExport('printable-master-list', 'pdf', () => getPrintableMasterListPayload(departmentName, departmentDateFilters.printableMasterList, masterListPanelFilter))}
                />
            )}

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {modules.map((module) => (
                    <ExportModuleCard
                        key={module.id}
                        mod={module}
                        scope={scope}
                        styles={styles}
                        exportingKey={exportingKey}
                        onExport={handleExport}
                    />
                ))}
            </div>
        </div>
    );
};

export default StaffExportCenterPage;
