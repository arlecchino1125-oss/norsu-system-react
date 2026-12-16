import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, ClipboardList, Search } from '../../../../../components/icons/solarIcons';
import { supabase } from '../../../../../lib/supabase';
import { Button } from '../../../../../components/ui/Button';
import Modal from '../../../../../components/ui/Modal';
import {
    CARE_TOOLBAR_CARD_CLASS,
    CareUnifiedList,
    CareUnifiedListRow,
    useCareFitPageSize,
    formatShortDepartment,
    formatShortProgram,
    getCareInitials
} from '../../../components/CareUnifiedList';
import { toTitleCase } from '../../../../../utils/formatters';
import { abbreviateCourseName } from '../../population/utils';

const APPLICATIONS_PAGE_SIZE = 10;

interface CareStaffVolunteerFormsTableProps {
    functions: { showToast: (msg: string, type?: any) => void };
    refreshSignal?: number;
    toolbarHost?: HTMLElement | null;
}

const getStatusStyle = (status: string) => {
    if (status === 'approved') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    if (status === 'rejected') return 'bg-rose-100 text-rose-700 border-rose-200';
    return 'bg-amber-100 text-amber-700 border-amber-200';
};

// Read-only by request of the staff: an application is approved or rejected by
// the student's own college designate, in the department portal. This view is
// here so CARE staff can still see what was submitted.
const ApplicationReviewModal = ({ application, onClose }: any) => (
    <Modal
        open
        anchorId="staff-content-region"
        title="Application Details"
        headerMeta={(
            <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase ${getStatusStyle(application.status)}`}>
                {application.status}
            </span>
        )}
        onClose={onClose}
        footer={(
            <div className="flex w-full items-center justify-between gap-3">
                <Button variant="secondary" onClick={onClose}>Close</Button>
                <span className="text-xs text-slate-500">Approved or rejected by the college designate.</span>
            </div>
        )}
    >
        <div className="space-y-6">
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <h4 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2 mb-3">Applicant Details</h4>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {([
                        ['Name', toTitleCase([application.students?.first_name, application.students?.middle_name ? `${String(application.students.middle_name).charAt(0)}.` : '', application.students?.last_name, application.students?.suffix].filter(Boolean).join(' '))],
                        ['Student ID No.', application.student_id],
                        ['Email', application.students?.email],
                        ['Age', application.students?.age],
                        ['Sex', application.students?.sex],
                        ['College/Department', application.students?.department],
                        ['Program & Year', (
                            <>
                                <span className="md:hidden">
                                    {[application.students?.course ? abbreviateCourseName(application.students.course) : null, application.students?.year_level].filter(Boolean).join(' - ') || 'N/A'}
                                </span>
                                <span className="hidden md:inline">
                                    {[application.students?.course, application.students?.year_level].filter(Boolean).join(' - ') || 'N/A'}
                                </span>
                            </>
                        )],
                        ['Mobile', application.students?.mobile],
                        ['Form Year', application.school_year]
                    ] as [string, any][]).map(([label, value]) => (
                        <div key={label}>
                            <p className="text-[10px] uppercase font-bold text-slate-400">{label}</p>
                            <p className="mt-1 text-sm font-bold text-slate-900 break-words">{value || 'N/A'}</p>
                        </div>
                    ))}
                </div>
            </div>

            <div>
                <h4 className="text-sm font-bold text-slate-900 border-b pb-2 mb-3">Submission Information</h4>
                <div className="space-y-4">
                    <div>
                        <p className="text-[10px] font-black uppercase text-slate-400">Organizations</p>
                        <p className="mt-1 text-sm text-slate-700">{application.organizations || 'None provided'}</p>
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase text-slate-400">Motivation</p>
                        <p className="mt-1 text-sm text-slate-700 whitespace-pre-wrap">{application.motivation}</p>
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase text-slate-400">Skills</p>
                        <p className="mt-1 text-sm text-slate-700 whitespace-pre-wrap">{application.skills || 'None provided'}</p>
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase text-slate-400">Commitment</p>
                        <p className="mt-1 text-sm text-slate-700">{application.commitment}</p>
                    </div>
                </div>
            </div>
        </div>
    </Modal>
);

export default function CareStaffVolunteerFormsTable({ functions, refreshSignal = 0, toolbarHost }: CareStaffVolunteerFormsTableProps) {
    const queryClient = useQueryClient();
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedApplication, setSelectedApplication] = useState<any>(null);
    const [showModal, setShowModal] = useState(false);
    const [yearFilter, setYearFilter] = useState<string | null>(null);
    const [yearDraft, setYearDraft] = useState('');
    const [page, setPage] = useState(1);
    const [showMobileControls, setShowMobileControls] = useState(false);

    const { data: settings } = useQuery({
        queryKey: ['peer-facilitator-settings', refreshSignal],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('peer_facilitator_settings')
                .select('*')
                .eq('id', 1)
                .maybeSingle();
            if (error) throw error;
            return data;
        }
    });
    const activeYear = settings?.school_year || '';
    const applicationsOpen = settings?.applications_open ?? true;
    const selectedYear = yearFilter ?? activeYear;

    const toggleApplicationsMutation = useMutation({
        mutationFn: async (next: boolean) => {
            const { error } = await supabase
                .from('peer_facilitator_settings')
                .update({ applications_open: next })
                .eq('id', 1);
            if (error) throw error;
        },
        onSuccess: (_data, next) => {
            queryClient.invalidateQueries({ queryKey: ['peer-facilitator-settings'] });
            functions.showToast(next ? 'Application form opened to students.' : 'Application form closed.', 'success');
        },
        onError: () => functions.showToast('Failed to update the application form.', 'error')
    });

    const saveYearMutation = useMutation({
        mutationFn: async (school_year: string) => {
            const { error } = await supabase
                .from('peer_facilitator_settings')
                .update({ school_year })
                .eq('id', 1);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['peer-facilitator-settings'] });
            setYearFilter(null);
            setYearDraft('');
            functions.showToast('Form year updated. New applications will be tagged with it.', 'success');
        },
        onError: () => {
            functions.showToast('Failed to update form year.', 'error');
        }
    });

    const { data: applications = [], isLoading } = useQuery({
        queryKey: ['care-staff-volunteer-apps', refreshSignal],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('peer_facilitator_applications')
                .select(`
                    *,
                    students:student_id (
                        first_name,
                        middle_name,
                        last_name,
                        suffix,
                        age,
                        sex,
                        course,
                        department,
                        year_level,
                        email,
                        mobile
                    )
                `)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data || [];
        }
    });

    const yearOptions = Array.from(new Set(
        [activeYear, ...applications.map((app: any) => app.school_year)].filter(Boolean)
    ));

    const filteredApplications = applications.filter(app => {
        // Approved applicants are promoted to the Active Facilitators roster, so
        // their application drops out of this review list (the record is kept).
        if (app.status === 'approved') return false;
        const studentName = `${app.students?.first_name || ''} ${app.students?.last_name || ''}`.toLowerCase();
        const matchesSearch = studentName.includes(searchQuery.toLowerCase()) ||
            app.student_id.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
        const matchesYear = !selectedYear || app.school_year === selectedYear;
        return matchesSearch && matchesStatus && matchesYear;
    });

    const { pageSize: applicationsPageSize, onFitPageSize: onFitApplicationsPageSize } = useCareFitPageSize(APPLICATIONS_PAGE_SIZE, page, setPage);
    const totalPages = Math.max(1, Math.ceil(filteredApplications.length / applicationsPageSize));
    const safePage = Math.min(page, totalPages);
    const pagedApplications = filteredApplications.slice((safePage - 1) * applicationsPageSize, safePage * applicationsPageSize);

    const openApplication = (app: any) => {
        setSelectedApplication(app);
        setShowModal(true);
    };

    const applicationControls = (
        <div className="flex flex-wrap items-center justify-end gap-2 2xl:flex-nowrap max-md:grid max-md:grid-cols-2 max-md:gap-1.5 max-md:pt-1 max-md:border-t max-md:border-slate-100">
            {/* Compact 1-line Mobile Summary & Settings Drawer Toggle */}
            <div className="md:hidden col-span-2 flex items-center justify-between gap-2 rounded-lg bg-slate-50/90 border border-slate-200/70 px-2.5 py-1 text-[10.5px]">
                <div className="flex items-center gap-2 min-w-0 truncate">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                        <span className={`h-1.5 w-1.5 rounded-full ${applicationsOpen ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        <span>Form:</span>
                        <span className={applicationsOpen ? 'text-emerald-700' : 'text-slate-500'}>
                            {applicationsOpen ? 'Open' : 'Closed'}
                        </span>
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="font-semibold text-slate-600 truncate">
                        Year: <strong className="font-bold text-slate-800">{selectedYear || activeYear || '—'}</strong>
                    </span>
                </div>
                <button
                    type="button"
                    onClick={() => setShowMobileControls((prev) => !prev)}
                    aria-expanded={showMobileControls}
                    className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-[#0c2348] shadow-2xs shrink-0"
                >
                    <span>{showMobileControls ? 'Hide' : 'Settings'}</span>
                    {showMobileControls ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                </button>
            </div>

            <div className={`${showMobileControls ? 'flex' : 'max-md:hidden flex'} items-center gap-1.5 md:gap-2 max-md:col-span-2 max-md:bg-slate-50/90 max-md:border max-md:border-slate-200/70 max-md:rounded-lg max-md:px-2.5 max-md:py-1.5 max-md:justify-between`}>
                <label htmlFor="care-volunteer-form-year" className="whitespace-nowrap text-[11px] md:text-xs font-bold text-slate-600">Application year</label>
                <div className="flex items-center gap-1.5 md:gap-2">
                    <input
                        id="care-volunteer-form-year"
                        aria-label="Current application year"
                        type="text"
                        value={yearDraft}
                        onChange={(e) => setYearDraft(e.target.value)}
                        placeholder={activeYear || 'e.g., 2026-2027'}
                        className="w-24 md:w-28 rounded-lg md:rounded-xl border border-slate-200 bg-white px-2 md:px-2.5 py-1 md:py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    />
                    <Button
                        variant="primary"
                        size="sm"
                        className="!rounded-lg md:!rounded-xl !bg-[#0c2348] hover:!bg-[#143263]"
                        onClick={() => yearDraft.trim() && saveYearMutation.mutate(yearDraft.trim())}
                        isLoading={saveYearMutation.isPending}
                        disabled={!yearDraft.trim() || yearDraft.trim() === activeYear}
                    >
                        Save
                    </Button>
                </div>
            </div>
            <div className={`${showMobileControls ? 'flex' : 'max-md:hidden flex'} items-center gap-1.5 md:gap-2 max-md:bg-slate-50/90 max-md:border max-md:border-slate-200/70 max-md:rounded-lg max-md:px-2.5 max-md:py-1.5 max-md:justify-between`}>
                <span className="whitespace-nowrap md:border-l md:border-slate-200 md:pl-3 text-[11px] md:text-xs font-bold text-slate-600">
                    <span className="hidden sm:inline">Application form</span>
                    <span className="sm:hidden">Form</span>
                </span>
                <button
                    type="button"
                    onClick={() => toggleApplicationsMutation.mutate(!applicationsOpen)}
                    disabled={toggleApplicationsMutation.isPending}
                    className={`inline-flex items-center gap-1.5 md:gap-2 rounded-lg md:rounded-full border px-2.5 md:px-3 py-1 md:py-1.5 text-[11px] md:text-xs font-bold transition-colors disabled:opacity-60 ${applicationsOpen ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}
                >
                    <span className={`h-2 w-2 rounded-full ${applicationsOpen ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                    {applicationsOpen ? 'Open' : 'Closed'}
                </button>
            </div>
            {yearOptions.length > 0 && (
                <div className={`${showMobileControls ? 'flex' : 'max-md:hidden flex'} items-center gap-1.5 md:gap-2 max-md:bg-slate-50/90 max-md:border max-md:border-slate-200/70 max-md:rounded-lg max-md:px-2.5 max-md:py-1.5 max-md:justify-between`}>
                    <label htmlFor="care-volunteer-viewing-year" className="whitespace-nowrap text-[11px] md:text-xs font-bold text-slate-600">
                        <span className="hidden sm:inline">Viewing window</span>
                        <span className="sm:hidden">Year</span>
                    </label>
                    <select
                        id="care-volunteer-viewing-year"
                        value={selectedYear}
                        onChange={(e) => { setYearFilter(e.target.value); setPage(1); }}
                        className="rounded-lg md:rounded-xl border border-slate-200 bg-white px-2 md:px-2.5 py-1 md:py-1.5 text-[11px] md:text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    >
                        {yearOptions.map((year) => (
                            <option key={year} value={year}>{year}{year === activeYear ? ' (active)' : ''}</option>
                        ))}
                    </select>
                </div>
            )}
        </div>
    );

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:gap-4">
            {toolbarHost && createPortal(applicationControls, toolbarHost)}

            <div className={`flex flex-row items-center justify-between gap-2 md:gap-4 ${CARE_TOOLBAR_CARD_CLASS}`}>
                <div className="relative flex-1 min-w-0 max-w-md">
                    <label htmlFor="peer-application-search" className="sr-only">Search applications by student name or ID</label>
                    <Search className="absolute left-2.5 md:left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                        id="peer-application-search"
                        type="text"
                        placeholder="Search by student name or ID..."
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                        className="w-full pl-7 md:pl-9 pr-2.5 md:pr-4 py-1 md:py-2 border border-slate-200 bg-slate-50/70 md:bg-white rounded-lg md:rounded-full text-[11px] md:text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition-all"
                    />
                </div>
                <div className="flex gap-1 md:gap-1.5 shrink-0">
                    {['all', 'pending', 'rejected'].map(status => (
                        <button type="button"
                            key={status}
                            onClick={() => { setStatusFilter(status); setPage(1); }}
                            className={`px-2.5 md:px-4 py-1 md:py-1.5 text-[10.5px] md:text-xs font-bold rounded-full border capitalize transition-all text-center cursor-pointer ${statusFilter === status
                                ? 'bg-[#0c2348] text-white border-[#0c2348] shadow-2xs'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            <CareUnifiedList
                ariaLabel="Peer facilitator applications list"
                onFitPageSize={onFitApplicationsPageSize}
                columns={[
                    { key: 'applicant', label: 'Applicant' },
                    { key: 'student_id', label: 'Student ID' },
                    { key: 'department', label: 'Department' },
                    { key: 'program', label: 'Program' },
                    { key: 'year', label: 'Year' },
                    { key: 'date', label: 'Date Applied' },
                    { key: 'status', label: 'Status', align: 'right' }
                ]}
                isLoading={isLoading}
                loadingText="Loading applications..."
                isEmpty={filteredApplications.length === 0}
                emptyIcon={<ClipboardList size={22} />}
                emptyTitle="No applications found."
                pagination={{
                    page: safePage,
                    pageSize: applicationsPageSize,
                    total: filteredApplications.length,
                    itemLabel: 'applications',
                    isLoading,
                    onPageChange: setPage
                }}
            >
                {pagedApplications.map((app: any) => {
                    const displayName = toTitleCase(`${app.students?.first_name || ''} ${app.students?.last_name || ''}`) || '—';
                    return (
                        <CareUnifiedListRow
                            key={app.id}
                            leading={getCareInitials(displayName)}
                            cells={[
                                { content: displayName },
                                { content: app.student_id || '—', mono: true, mobileLabel: 'ID', className: 'whitespace-nowrap' },
                                {
                                    content: formatShortDepartment(app.students?.department),
                                    title: app.students?.department || undefined,
                                    mobileLabel: 'Dept',
                                    className: 'whitespace-nowrap'
                                },
                                {
                                    content: formatShortProgram(app.students?.course),
                                    title: app.students?.course || undefined,
                                    mobileLabel: 'Program',
                                    className: 'whitespace-nowrap'
                                },
                                {
                                    content: app.students?.year_level || '—',
                                    mobileLabel: 'Year',
                                    className: 'whitespace-nowrap'
                                },
                                {
                                    content: new Date(app.created_at).toLocaleDateString(),
                                    mobileLabel: 'Applied',
                                    className: 'whitespace-nowrap tabular-nums'
                                },
                                {
                                    content: (
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${getStatusStyle(app.status)}`}>
                                            {app.status}
                                        </span>
                                    ),
                                    isStatus: true,
                                    align: 'right'
                                }
                            ]}
                            onClick={() => openApplication(app)}
                        />
                    );
                })}
            </CareUnifiedList>

            {showModal && selectedApplication && createPortal(
                <ApplicationReviewModal
                    application={selectedApplication}
                    onClose={() => setShowModal(false)}
                />,
                document.body
            )}
        </div>
    );
}
