import { useState, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Download, ListChecks, RefreshCw, Search, Trash2 } from 'lucide-react';
import { usePermissions } from '../../../../../hooks/usePermissions';
import { createDeferredChannelCleanup } from '../../../../../lib/realtime';
import { managedArchiveService } from '../../../../../services/managedArchiveService';
import { supabase } from '../../../../../lib/supabase';
import { exportToExcel } from '../../../../../utils/dashboardUtils';
import { formatDateTime, generateExportFilename, toTitleCase } from '../../../../../utils/formatters';
import type { CareStaffDashboardFunctions } from '../../../types';
import PaginationControls from '../../../../../components/PaginationControls';
import { Button } from '../../../../../components/ui/Button';
import { Card } from '../../../../../components/ui/Card';
import Modal from '../../../../../components/ui/Modal';

interface CareStaffLogbookPageProps {
    functions: Pick<CareStaffDashboardFunctions, 'showToast'>;
}

const OFFICE_VISITS_PAGE_SIZE = 25;
const OFFICE_VISIT_COLUMNS = 'id, student_id, student_name, reason, time_in, time_out, status';
const OFFICE_VISIT_REASON_COLUMNS = 'id, reason, is_active, created_at';

const sortVisitsByTimeIn = (rows: any[]) =>
    rows.toSorted((a: any, b: any) => new Date(b.time_in || 0).getTime() - new Date(a.time_in || 0).getTime());

const CareStaffLogbookPage = ({ functions }: CareStaffLogbookPageProps) => {
    const { canPerformAction } = usePermissions();
    const canArchiveRecords = canPerformAction('archive_records');

    const queryClient = useQueryClient();
    const [currentPage, setCurrentPage] = useState(1);
    const [isRefreshingData, setIsRefreshingData] = useState(false);
    const [showManageModal, setShowManageModal] = useState(false);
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
        queryKey: ['care-staff-office-visits', currentPage],
        queryFn: async () => {
            // Close visits left "Ongoing" past the 12:30 PM / 5:30 PM cut-off before reading.
            // A failed sweep must not block the logbook, so it is only logged.
            const { error: sweepError } = await (supabase.rpc as any)('staff_run_auto_timeouts');
            if (sweepError) console.warn('Auto time-out sweep failed:', sweepError.message);
            const from = (currentPage - 1) * OFFICE_VISITS_PAGE_SIZE;
            const to = from + OFFICE_VISITS_PAGE_SIZE - 1;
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
        <div className="space-y-2 md:space-y-6">
            <div className="md:mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-2 max-md:bg-gradient-to-r max-md:from-[#0a192f] max-md:via-[#112a5c] max-md:to-[#0a192f] max-md:rounded-xl max-md:px-3 max-md:py-2.5 max-md:text-white max-md:shadow-sm max-md:border max-md:border-purple-900/40">
                <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                        <h1 className="text-sm md:text-2xl font-extrabold md:font-bold text-white md:text-gray-900 tracking-tight leading-tight">Office Logbook</h1>
                        <p className="text-[10px] md:text-sm text-purple-200/80 md:text-gray-500 mt-0.5 md:mt-1 truncate">Digital log of student visits and transactions.</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowMobileActions((prev) => !prev)}
                        aria-expanded={showMobileActions}
                        className="md:hidden inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 px-2.5 py-1 text-[10px] font-bold text-purple-100 shrink-0"
                    >
                        <span>{visitsTotal} visits</span>
                        {showMobileActions ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                </div>
                <div className={`${showMobileActions ? 'max-md:grid max-md:grid-cols-3 max-md:gap-1.5 max-md:pt-1.5 max-md:border-t max-md:border-white/10' : 'max-md:hidden'} flex gap-3`}>
                    <Button variant="secondary" onClick={handleRefreshData} isLoading={isRefreshingData} leftIcon={<RefreshCw size={14} className="md:w-4 md:h-4" />} className="max-md:!bg-white/10 max-md:hover:!bg-white/20 max-md:!text-white max-md:!border-white/20 max-md:!px-2 max-md:!py-1.5 max-md:!text-[10px] max-md:!rounded-lg">
                        <span className="max-md:hidden">Refresh Data</span>
                        <span className="md:hidden">Refresh</span>
                    </Button>
                    <Button variant="secondary" onClick={() => {
                        if (visits.length === 0) return;
                        const headers = ['Student Name', 'Student ID', 'Reason', 'Time In', 'Time Out', 'Status'];
                        const rows = visits.map(v => [v.student_name, v.student_id, v.reason, formatDateTime(v.time_in), v.time_out ? formatDateTime(v.time_out) : '-', v.status]);
                        exportToExcel(headers, rows, generateExportFilename('office_logbook', 'xlsx').replace('.xlsx', ''));
                    }} disabled={visits.length === 0} leftIcon={<Download size={14} className="md:w-4 md:h-4" />} className="max-md:!bg-white/10 max-md:hover:!bg-white/20 max-md:!text-white max-md:!border-white/20 max-md:!px-2 max-md:!py-1.5 max-md:!text-[10px] max-md:!rounded-lg">
                        <span className="max-md:hidden">Export Excel</span>
                        <span className="md:hidden">Export</span>
                    </Button>
                    <Button variant="secondary" onClick={() => setShowManageModal(true)} leftIcon={<ListChecks size={14} className="md:w-4 md:h-4" />} className="max-md:!bg-purple-600 max-md:hover:!bg-purple-500 max-md:!text-white max-md:!border-purple-500 max-md:!px-2 max-md:!py-1.5 max-md:!text-[10px] max-md:!rounded-lg">
                        <span className="max-md:hidden">Manage Reasons</span>
                        <span className="md:hidden">Reasons</span>
                    </Button>
                </div>
            </div>

            <div className="md:hidden flex flex-col gap-1.5 rounded-xl border border-slate-200/85 bg-white p-2 shadow-2xs">
                <div className="flex items-center gap-1.5">
                    <div className="relative flex-1 min-w-0">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                            type="text"
                            aria-label="Search office visits"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search student name, ID, or reason..."
                            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1 pl-7 pr-2.5 text-[11px] font-medium text-slate-700 focus:bg-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/10"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowManageModal(true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1 text-[10.5px] font-bold text-purple-700 shrink-0"
                    >
                        <ListChecks size={12} />
                        <span>Reasons</span>
                    </button>
                </div>
                <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                        {(['All', 'Ongoing', 'Completed'] as const).map((status) => (
                            <button
                                key={status}
                                type="button"
                                onClick={() => setStatusFilter(status)}
                                className={`rounded-lg border px-2.5 py-0.5 text-[10px] font-bold transition-all ${
                                    statusFilter === status
                                        ? 'border-purple-600 bg-purple-600 text-white shadow-2xs'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                {status}
                            </button>
                        ))}
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 tabular-nums shrink-0">
                        {filteredVisits.length} shown
                    </span>
                </div>
            </div>

            <Card className="overflow-hidden max-md:!p-0 max-md:!rounded-xl">
                <table className="w-full text-left text-sm max-md:block">
                    <thead className="max-md:hidden bg-gray-50 border-b border-gray-100 text-xs uppercase text-gray-500">
                        <tr>
                            <th className="px-6 py-3">Student</th>
                            <th className="px-6 py-3">Reason</th>
                            <th className="px-6 py-3">Time In</th>
                            <th className="px-6 py-3">Time Out</th>
                            <th className="px-6 py-3">Status</th>
                        </tr>
                    </thead>
                    <tbody className="max-md:block max-md:p-2 max-md:space-y-2 max-md:divide-y-0 divide-y divide-gray-100 max-md:bg-slate-50/40">
                        {loading ? <tr className="max-md:block"><td colSpan={5} className="max-md:block p-6 text-center">Loading...</td></tr> :
                            filteredVisits.length === 0 ? <tr className="max-md:block"><td colSpan={5} className="max-md:block p-6 text-center text-gray-500">No visits recorded.</td></tr> :
                                filteredVisits.map(v => (
                                    <tr key={v.id} className="max-md:block max-md:relative max-md:rounded-xl max-md:border max-md:border-slate-200/85 max-md:bg-white max-md:p-3 max-md:shadow-2xs hover:bg-gray-50">
                                        <td className="max-md:block max-md:p-0 max-md:pr-20 px-6 py-3 font-bold text-gray-900 text-xs md:text-sm">
                                            {toTitleCase(v.student_name, '—')}
                                            <div className="text-[11px] md:text-xs font-mono md:font-sans text-gray-400 font-normal">{v.student_id}</div>
                                        </td>
                                        <td className="max-md:block max-md:p-0 max-md:mt-1.5 px-6 py-3 text-gray-600">
                                            <span className="max-md:inline-block max-md:rounded-md max-md:bg-purple-50 max-md:border max-md:border-purple-100/80 max-md:px-2 max-md:py-0.5 max-md:text-[10.5px] max-md:font-bold max-md:text-purple-700">
                                                {v.reason}
                                            </span>
                                        </td>
                                        <td className="max-md:inline-block max-md:w-1/2 max-md:p-0 max-md:pr-1 max-md:mt-2 max-md:pt-1.5 max-md:border-t max-md:border-slate-100 max-md:text-[10.5px] px-6 py-3 text-gray-500">
                                            <span className="md:hidden block text-[9px] font-bold uppercase tracking-wider text-slate-400">Time In</span>
                                            {formatDateTime(v.time_in)}
                                        </td>
                                        <td className="max-md:inline-block max-md:w-1/2 max-md:p-0 max-md:pl-1 max-md:mt-2 max-md:pt-1.5 max-md:border-t max-md:border-slate-100 max-md:text-[10.5px] px-6 py-3 text-gray-500">
                                            <span className="md:hidden block text-[9px] font-bold uppercase tracking-wider text-slate-400">Time Out</span>
                                            {v.time_out ? formatDateTime(v.time_out) : '-'}
                                        </td>
                                        <td className="max-md:block max-md:p-0 max-md:absolute max-md:right-3 max-md:top-3 px-6 py-3">
                                            <span className={`px-2 py-0.5 md:py-1 rounded-full md:rounded text-[10px] md:text-xs font-bold ${v.status === 'Ongoing' ? 'bg-green-100 text-green-700 animate-pulse' : 'bg-gray-100 text-gray-600'}`}>{v.status}</span>
                                        </td>
                                    </tr>
                                ))}
                    </tbody>
                </table>
                <div className="max-md:pr-14">
                    <PaginationControls
                        page={currentPage}
                        pageSize={OFFICE_VISITS_PAGE_SIZE}
                        total={visitsTotal}
                        isLoading={loading || isRefreshingData}
                        onPageChange={setCurrentPage}
                    />
                </div>
            </Card>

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
