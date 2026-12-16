import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Download, ListChecks, RefreshCw, Search, Trash2, User, X } from '../../../../../components/icons/solarIcons';
import { usePermissions } from '../../../../../hooks/usePermissions';
import { createDeferredChannelCleanup } from '../../../../../lib/realtime';
import { managedArchiveService } from '../../../../../services/managedArchiveService';
import { supabase } from '../../../../../lib/supabase';
import { exportToExcel } from '../../../../../utils/dashboardUtils';
import { formatDateTime, generateExportFilename, toTitleCase } from '../../../../../utils/formatters';
import type { CareStaffDashboardFunctions } from '../../../types';
import { Button } from '../../../../../components/ui/Button';
import Modal from '../../../../../components/ui/Modal';
import {
    CARE_PAGE_SHELL_CLASS,
    CARE_TOOLBAR_CARD_CLASS,
    CareDetailField,
    CareDetailSection,
    CareUnifiedList,
    CareUnifiedListRow,
    getCareInitials,
    useCareFitPageSize
} from '../../../components/CareUnifiedList';

interface CareStaffLogbookPageProps {
    functions: Pick<CareStaffDashboardFunctions, 'showToast'> & Partial<Pick<CareStaffDashboardFunctions, 'handleViewProfile'>>;
}

const OFFICE_VISITS_PAGE_SIZE = 25;
const OFFICE_VISIT_COLUMNS = 'id, student_id, student_name, reason, time_in, time_out, status';
const OFFICE_VISIT_REASON_COLUMNS = 'id, reason, is_active, created_at';

const sortVisitsByTimeIn = (rows: any[]) =>
    rows.toSorted((a: any, b: any) => new Date(b.time_in || 0).getTime() - new Date(a.time_in || 0).getTime());

const CareStaffLogbookPage = ({ functions }: CareStaffLogbookPageProps) => {
    const { canPerformAction } = usePermissions();
    const canArchiveRecords = canPerformAction('archive_records');

    const [currentPage, setCurrentPage] = useState(1);
    const { pageSize: visitsPageSize, onFitPageSize: onFitVisitsPageSize } = useCareFitPageSize(OFFICE_VISITS_PAGE_SIZE, currentPage, setCurrentPage);
    const [isRefreshingData, setIsRefreshingData] = useState(false);
    const [showManageModal, setShowManageModal] = useState(false);
    const [selectedVisit, setSelectedVisit] = useState<any>(null);
    const [newReason, setNewReason] = useState('');
    const [showMobileActions, setShowMobileActions] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'All' | 'Ongoing' | 'Completed'>('All');

    // ponytail: cache office visit reasons to prevent redundant reads on tab switch
    const { data: reasonsResult = { active: [], inactive: [] }, refetch: refetchReasons } = useQuery({
        queryKey: ['office-visit-reasons'],
        queryFn: async () => {
            const [activeRes, archivedRes] = await Promise.all([
                supabase.from('office_visit_reasons').select(OFFICE_VISIT_REASON_COLUMNS).eq('is_active', true).order('reason'),
                supabase.from('office_visit_reasons').select(OFFICE_VISIT_REASON_COLUMNS).eq('is_active', false).order('reason')
            ]);
            return {
                active: activeRes.data || [],
                inactive: archivedRes.data || []
            };
        },
        staleTime: 60000
    });

    const reasons = reasonsResult.active;
    const inactiveReasons = reasonsResult.inactive;

    // ponytail: cache office visits by page to avoid component amnesia on tab switches
    const { data: visitsResult = { rows: [], count: 0 }, isLoading: loading, refetch: fetchVisits } = useQuery({
        queryKey: ['care-staff-office-visits', currentPage, visitsPageSize],
        queryFn: async () => {
            // Close visits left "Ongoing" past the 12:30 PM / 5:30 PM cut-off before reading.
            // A failed sweep must not block the logbook, so it is only logged.
            const { error: sweepError } = await (supabase.rpc as any)('staff_run_auto_timeouts');
            if (sweepError) console.warn('Auto time-out sweep failed:', sweepError.message);
            const from = (currentPage - 1) * visitsPageSize;
            const to = from + visitsPageSize - 1;
            const { data, count, error } = await supabase
                .from('office_visits')
                .select(OFFICE_VISIT_COLUMNS, { count: 'exact' })
                .order('time_in', { ascending: false })
                .range(from, to);
            if (error) throw error;
            return {
                rows: sortVisitsByTimeIn(data || []),
                count: count || 0
            };
        },
        staleTime: 60000
    });

    const visits = visitsResult.rows;
    const visitsTotal = visitsResult.count;

    const fetchReasons = async () => {
        await refetchReasons();
    };

    useEffect(() => {
        return createDeferredChannelCleanup(
            () => supabase.channel('visits_realtime')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'office_visits' }, (payload: any) => {
                    fetchVisits().catch((error: any) => functions.showToast(error.message || 'Failed to refresh office visits.', 'error'));
                })
                .subscribe(),
            (channel) => supabase.removeChannel(channel)
        );
    }, [fetchVisits, functions]);

    const handleRefreshData = async () => {
        setIsRefreshingData(true);
        try {
            await Promise.all([
                fetchVisits(),
                refetchReasons()
            ]);
            functions.showToast('Office logbook refreshed.');
        } finally {
            setIsRefreshingData(false);
        }
    };

    const handleAddReason = async (e) => {
        e.preventDefault();
        if (!newReason.trim()) return;
        try {
            const { error } = await supabase.from('office_visit_reasons').insert([{ reason: newReason.trim(), is_active: true }]);
            if (error) throw error;
            functions.showToast("Reason added.");
            setNewReason('');
            fetchReasons();
        } catch (err) { functions.showToast('Something went wrong.', 'error'); }
    };

    const handleDeleteReason = async (id) => {
        if (!confirm("Deactivate this reason?")) return;
        try {
            await managedArchiveService.deactivateOfficeVisitReason(id);
            functions.showToast("Reason deactivated.");
            await fetchReasons();
        } catch (err: any) {
            functions.showToast(err.message || 'Failed to deactivate reason.', 'error');
        }
    };

    const filteredVisits = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return visits.filter((v: any) => {
            if (statusFilter === 'Ongoing' && v.status !== 'Ongoing') return false;
            if (statusFilter === 'Completed' && v.status === 'Ongoing') return false;
            if (!q) return true;
            return (
                String(v.student_name || '').toLowerCase().includes(q)
                || String(v.student_id || '').toLowerCase().includes(q)
                || String(v.reason || '').toLowerCase().includes(q)
            );
        });
    }, [visits, searchQuery, statusFilter]);

    return (
        <div className={CARE_PAGE_SHELL_CLASS}>
            {/* Sapphire Hero Banner */}
            <div className="care-glass-sapphire bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0f2952] rounded-xl md:rounded-3xl px-3.5 py-2.5 sm:p-5 md:p-6 text-white shadow-sm border border-white/15 flex flex-col md:flex-row md:justify-between md:items-center gap-2 md:gap-4 shrink-0">
                <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                            <h1 className="text-sm sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white leading-tight truncate">
                                Office Logbook
                            </h1>
                            <span className="hidden md:inline-flex items-center rounded-full bg-white/12 border border-white/20 px-2.5 py-0.5 text-xs font-semibold text-blue-100 shrink-0 tabular-nums">
                                {visitsTotal} Visits
                            </span>
                        </div>
                        <p className="text-[10px] sm:text-xs md:text-sm text-blue-100/85 mt-0.5 md:mt-1 font-medium truncate">
                            Digital log of student visits and transactions.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowMobileActions((prev) => !prev)}
                        aria-expanded={showMobileActions}
                        className="md:hidden inline-flex items-center gap-1 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 px-2.5 py-1 text-[10px] font-bold text-blue-100 shrink-0"
                    >
                        <span>{visitsTotal} visits</span>
                        {showMobileActions ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                </div>

                <div className={`${showMobileActions ? 'max-md:grid max-md:grid-cols-3 max-md:gap-1.5 max-md:pt-1.5 max-md:border-t max-md:border-white/10' : 'max-md:hidden'} flex items-center gap-2`}>
                    <button
                        type="button"
                        onClick={handleRefreshData}
                        disabled={isRefreshingData}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 md:px-3.5 md:py-2 rounded-lg md:rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white text-[10px] md:text-xs font-semibold backdrop-blur-sm transition-all disabled:opacity-50 cursor-pointer"
                    >
                        <RefreshCw size={14} className={isRefreshingData ? 'animate-spin' : ''} />
                        <span className="max-md:hidden">{isRefreshingData ? 'Refreshing...' : 'Refresh Data'}</span>
                        <span className="md:hidden">Refresh</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (visits.length === 0) return;
                            const headers = ['Student Name', 'Student ID', 'Reason', 'Time In', 'Time Out', 'Status'];
                            const rows = visits.map(v => [v.student_name, v.student_id, v.reason, formatDateTime(v.time_in), v.time_out ? formatDateTime(v.time_out) : '-', v.status]);
                            exportToExcel(headers, rows, generateExportFilename('office_logbook', 'xlsx').replace('.xlsx', ''));
                        }}
                        disabled={visits.length === 0}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 md:px-3.5 md:py-2 rounded-lg md:rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white text-[10px] md:text-xs font-semibold backdrop-blur-sm transition-all disabled:opacity-50 cursor-pointer"
                    >
                        <Download size={14} />
                        <span className="max-md:hidden">Export Excel</span>
                        <span className="md:hidden">Export</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowManageModal(true)}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 md:px-4 md:py-2 rounded-lg md:rounded-xl bg-white text-[#0c2348] hover:bg-blue-50 border border-white/90 text-[10px] md:text-xs font-bold shadow-sm transition-all cursor-pointer"
                    >
                        <ListChecks size={14} />
                        <span className="max-md:hidden">Manage Reasons</span>
                        <span className="md:hidden">Reasons</span>
                    </button>
                </div>
            </div>

            {/* Unified Toolbar Card */}
            <div className={`flex flex-col md:flex-row md:items-center md:justify-between gap-1.5 md:gap-3 ${CARE_TOOLBAR_CARD_CLASS}`}>
                <div className="flex items-center gap-1.5 md:w-80 lg:w-96">
                    <div className="relative flex-1 min-w-0">
                        <Search className="pointer-events-none absolute left-2.5 md:left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                            type="text"
                            aria-label="Search office visits"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search student name, ID, or reason..."
                            className="w-full rounded-lg md:rounded-full border border-slate-200 bg-slate-50/70 md:bg-white py-1 md:py-2 pl-7 md:pl-9 pr-7 text-[11px] md:text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                aria-label="Clear visit search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowManageModal(true)}
                        className="md:hidden inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10.5px] font-bold text-[#0c2348] shrink-0"
                    >
                        <ListChecks size={12} />
                        <span>Reasons</span>
                    </button>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-1.5 md:gap-3">
                    <div className="flex items-center gap-1 md:gap-1.5">
                        {(['All', 'Ongoing', 'Completed'] as const).map((status) => (
                            <button
                                key={status}
                                type="button"
                                onClick={() => setStatusFilter(status)}
                                className={`rounded-full border px-2.5 md:px-3.5 py-0.5 md:py-1.5 text-[10px] md:text-xs font-bold transition-all cursor-pointer ${
                                    statusFilter === status
                                        ? 'border-[#0c2348] bg-[#0c2348] text-white shadow-xs'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                            >
                                {status}
                            </button>
                        ))}
                    </div>
                    <span className="rounded-full bg-slate-100/90 border border-slate-200/80 px-2.5 py-0.5 md:px-3 md:py-1 text-[10px] md:text-xs font-bold text-[#0c2348] tabular-nums shrink-0">
                        {filteredVisits.length} shown
                    </span>
                </div>
            </div>

            <CareUnifiedList
                ariaLabel="Office visits logbook list"
                onFitPageSize={onFitVisitsPageSize}
                columns={[
                    { key: 'student', label: 'Student' },
                    { key: 'student_id', label: 'Student ID' },
                    { key: 'reason', label: 'Purpose / Reason' },
                    { key: 'time_in', label: 'Time In' },
                    { key: 'time_out', label: 'Time Out' },
                    { key: 'status', label: 'Status', align: 'right' }
                ]}
                isLoading={loading}
                loadingText="Loading office visits..."
                isEmpty={filteredVisits.length === 0}
                emptyIcon={<ListChecks size={22} />}
                emptyTitle="No visits recorded."
                pagination={{
                    page: currentPage,
                    pageSize: visitsPageSize,
                    total: searchQuery.trim() || statusFilter !== 'All' ? filteredVisits.length : visitsTotal,
                    itemLabel: 'visits',
                    isLoading: loading || isRefreshingData,
                    onPageChange: setCurrentPage
                }}
            >
                {filteredVisits.map((v: any) => {
                    const displayName = toTitleCase(v.student_name, '—');
                    return (
                        <CareUnifiedListRow
                            key={v.id}
                            leading={getCareInitials(displayName)}
                            cells={[
                                { content: displayName },
                                { content: v.student_id || '—', mono: true, mobileLabel: 'ID', className: 'whitespace-nowrap' },
                                { content: v.reason || '—', mobileLabel: 'Reason' },
                                { content: formatDateTime(v.time_in), mobileLabel: 'In', className: 'whitespace-nowrap tabular-nums' },
                                { content: v.time_out ? formatDateTime(v.time_out) : '—', mobileLabel: 'Out', className: 'whitespace-nowrap tabular-nums' },
                                {
                                    content: (
                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                            v.status === 'Ongoing'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                                                : 'bg-slate-100 text-slate-600 border-slate-200/80'
                                        }`}>
                                            {v.status === 'Ongoing' && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                                            {v.status}
                                        </span>
                                    ),
                                    isStatus: true,
                                    align: 'right'
                                }
                            ]}
                            onClick={() => setSelectedVisit(v)}
                        />
                    );
                })}
            </CareUnifiedList>

            {/* Office Visit Detail Modal */}
            <Modal
                open={Boolean(selectedVisit)}
                onClose={() => setSelectedVisit(null)}
                anchorId="staff-content-region"
                title="Office Visit Details"
                size="lg"
                headerMeta={
                    selectedVisit ? (
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            selectedVisit.status === 'Ongoing'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                                : 'bg-slate-100 text-slate-600 border-slate-200/80'
                        }`}>
                            {selectedVisit.status === 'Ongoing' && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                            {selectedVisit.status}
                        </span>
                    ) : undefined
                }
                footer={
                    <div className="flex w-full items-center justify-between gap-2">
                        <div>
                            {selectedVisit?.student_id && functions.handleViewProfile && (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    className="!rounded-xl !bg-[#0c2348] hover:!bg-[#143263]"
                                    leftIcon={<User size={14} />}
                                    onClick={() => {
                                        const studentId = selectedVisit.student_id;
                                        setSelectedVisit(null);
                                        functions.handleViewProfile?.(studentId);
                                    }}
                                >
                                    View Student Profile
                                </Button>
                            )}
                        </div>
                        <Button variant="secondary" size="sm" onClick={() => setSelectedVisit(null)}>
                            Close
                        </Button>
                    </div>
                }
            >
                {selectedVisit && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <CareDetailField label="Student Name" value={toTitleCase(selectedVisit.student_name, '—')} />
                            <CareDetailField label="Student ID" value={selectedVisit.student_id || '—'} mono />
                            <CareDetailField label="Time In" value={formatDateTime(selectedVisit.time_in)} />
                            <CareDetailField
                                label="Time Out"
                                value={selectedVisit.time_out ? formatDateTime(selectedVisit.time_out) : 'Still in office (Ongoing)'}
                            />
                        </div>
                        <CareDetailSection title="Visit Purpose / Reason">
                            <p className="text-xs md:text-sm font-semibold text-slate-800">
                                {selectedVisit.reason || 'Unspecified visit'}
                            </p>
                        </CareDetailSection>
                    </div>
                )}
            </Modal>

            {/* Manage Reasons Modal */}
            <Modal open={showManageModal} onClose={() => setShowManageModal(false)} title="Manage Visit Reasons" size="md">
                <form onSubmit={handleAddReason} className="flex gap-2 mb-6">
                    <input value={newReason} onChange={e => setNewReason(e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-600" placeholder="Enter new reason..." />
                    <Button type="submit" size="sm">Add</Button>
                </form>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                    {reasons.map(r => (
                        <div key={r.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                            <span className="text-sm text-gray-700">{r.reason}</span>
                            {canArchiveRecords && (
                                <Button variant="ghost" size="sm" onClick={() => handleDeleteReason(r.id)} title="Deactivate Reason">
                                    <Trash2 size={16} />
                                </Button>
                            )}
                        </div>
                    ))}
                </div>
                <div className="mt-6 border-t border-gray-100 pt-4">
                    <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-sm text-gray-800">Inactive Reasons</h4>
                        <span className="text-xs font-bold text-gray-500">{inactiveReasons.length}</span>
                    </div>
                    {inactiveReasons.length === 0 ? (
                        <p className="text-sm text-gray-500">No inactive reasons yet.</p>
                    ) : (
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                            {inactiveReasons.map((reason) => (
                                <div key={`inactive-reason-${reason.id}`} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-100">
                                    <span className="text-sm text-slate-600">{reason.reason}</span>
                                    <span className="rounded-full bg-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700">Inactive</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </Modal>
        </div>
    );
};

export default CareStaffLogbookPage;
