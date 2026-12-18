import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Download, Search, X } from '../../../../../components/icons/solarIcons';
import { createDeferredChannelCleanup } from '../../../../../lib/realtime';
import { formatAuditDetails, isTrackedStaffAuditRole } from '../../../../../lib/staffAudit';
import { supabase } from '../../../../../lib/supabase';
import { exportToExcel } from '../../../../../utils/dashboardUtils';
import { Button } from '../../../../../components/ui/Button';
import Modal from '../../../../../components/ui/Modal';
import {
    CARE_PAGE_SHELL_CLASS,
    CARE_TOOLBAR_CARD_CLASS,
    CareDetailField,
    CareDetailSection,
    CareUnifiedList,
    CareUnifiedListRow,
    useCareFitPageSize,
    getCareInitials
} from '../../../components/CareUnifiedList';

const AUDIT_LOG_COLUMNS = 'id, created_at, user_name, actor_role, action, details';
const AUDIT_LOGS_PAGE_SIZE = 10;

interface AuditLog {
    id: number;
    created_at: string;
    user_name: string;
    actor_role: string;
    action: string;
    details: any;
}

interface CareStaffAuditLogsPageProps {
    refreshSignal?: number;
}

const CareStaffAuditLogsPage = ({ refreshSignal = 0 }: CareStaffAuditLogsPageProps) => {
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);
    const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState<'All' | 'Care Staff' | 'Department Head'>('All');

    // ponytail: cache audit logs to prevent redundant fetch on tab navigation
    const { data: logs = [], isLoading: loading } = useQuery({
        queryKey: ['care-staff-audit-logs', refreshSignal],
        queryFn: async () => {
            const { data } = await supabase
                .from('audit_logs')
                .select(AUDIT_LOG_COLUMNS)
                .in('actor_role', ['Care Staff', 'Department Head'])
                .order('created_at', { ascending: false })
                .limit(100);
            return (data || []) as AuditLog[];
        },
        staleTime: 60000
    });

    useEffect(() => {
        return createDeferredChannelCleanup(
            () => supabase.channel('audit_realtime')
                .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'audit_logs' }, (payload) => {
                    if (!isTrackedStaffAuditRole(payload?.new?.actor_role)) return;
                    queryClient.setQueryData(['care-staff-audit-logs'], (old: AuditLog[] | undefined) => {
                        const newLog = payload.new as AuditLog;
                        if (!old) return [newLog];
                        if (old.some(l => l.id === newLog.id)) return old;
                        return [newLog, ...old].slice(0, 100);
                    });
                }).subscribe(),
            (channel) => supabase.removeChannel(channel)
        );
    }, [queryClient]);

    const filteredLogs = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return logs.filter((log) => {
            if (roleFilter !== 'All' && log.actor_role !== roleFilter) return false;
            if (!q) return true;
            const detailsText = formatAuditDetails(log.details).toLowerCase();
            return (
                String(log.user_name || '').toLowerCase().includes(q)
                || String(log.action || '').toLowerCase().includes(q)
                || detailsText.includes(q)
            );
        });
    }, [logs, roleFilter, searchQuery]);

    const { pageSize: auditPageSize, onFitPageSize: onFitAuditPageSize } = useCareFitPageSize(AUDIT_LOGS_PAGE_SIZE, page, setPage);
    const totalPages = Math.max(1, Math.ceil(filteredLogs.length / auditPageSize));
    const safePage = Math.min(page, totalPages);
    const pagedLogs = useMemo(
        () => filteredLogs.slice((safePage - 1) * auditPageSize, safePage * auditPageSize),
        [filteredLogs, safePage, auditPageSize]
    );

    return (
        <div className={CARE_PAGE_SHELL_CLASS}>
            {/* Sapphire Hero Banner */}
            <div className="care-glass-sapphire bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0f2952] rounded-xl md:rounded-3xl px-3.5 py-2.5 sm:p-5 md:p-6 text-white shadow-sm border border-white/15 flex items-center justify-between gap-2 md:gap-4 shrink-0">
                <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-base sm:text-2xl font-extrabold tracking-tight text-white leading-tight truncate">
                            System Audit Logs
                        </h1>
                        <span className="hidden md:inline-flex items-center rounded-full bg-white/12 border border-white/20 px-2.5 py-0.5 text-xs font-semibold text-blue-100 shrink-0 tabular-nums">
                            {logs.length} Recorded
                        </span>
                    </div>
                    <p className="text-[11px] md:text-sm text-blue-100/80 mt-0.5 md:mt-1 font-medium truncate">
                        Track system activity and staff actions for accountability.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        if (filteredLogs.length === 0) return;
                        const headers = ['Timestamp', 'User', 'Role', 'Action', 'Details'];
                        const rows = filteredLogs.map(l => [new Date(l.created_at).toLocaleString(), l.user_name, l.actor_role || '', l.action, formatAuditDetails(l.details)]);
                        exportToExcel(headers, rows, 'audit_logs');
                    }}
                    disabled={filteredLogs.length === 0}
                    className="inline-flex items-center gap-1.5 md:gap-2 px-2.5 py-1.5 md:px-4 md:py-2 rounded-lg md:rounded-full bg-white hover:bg-blue-50 border border-white/80 text-[#0a192f] text-[10.5px] md:text-xs font-bold transition-all shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed shrink-0 whitespace-nowrap cursor-pointer"
                >
                    <Download size={14} className="md:w-4 md:h-4" />
                    <span>Export Excel</span>
                </button>
            </div>

            {/* Unified Toolbar Card */}
            <div className={`flex flex-col md:flex-row md:items-center md:justify-between gap-1.5 md:gap-3 ${CARE_TOOLBAR_CARD_CLASS}`}>
                <div className="relative w-full md:w-80 lg:w-96">
                    <Search className="pointer-events-none absolute left-2.5 md:left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                        type="text"
                        aria-label="Search audit logs"
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                        placeholder="Search by user, action, or details..."
                        className="w-full rounded-lg md:rounded-full border border-slate-200 bg-slate-50/70 md:bg-white py-1 md:py-2 pl-7 md:pl-9 pr-7 text-[11px] md:text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => { setSearchQuery(''); setPage(1); }}
                            aria-label="Clear audit search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            <X size={13} />
                        </button>
                    )}
                </div>

                <div className="flex items-center justify-between md:justify-end gap-1.5 md:gap-3">
                    <div className="flex items-center gap-1 md:gap-1.5">
                        {(['All', 'Care Staff', 'Department Head'] as const).map((role) => (
                            <button
                                key={role}
                                type="button"
                                onClick={() => { setRoleFilter(role); setPage(1); }}
                                className={`rounded-full border px-2.5 md:px-3.5 py-0.5 md:py-1.5 text-[10px] md:text-xs font-bold transition-all cursor-pointer ${roleFilter === role
                                        ? 'border-[#0c2348] bg-[#0c2348] text-white shadow-xs'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                    }`}
                            >
                                {role === 'Department Head' ? 'Dept Head' : role}
                            </button>
                        ))}
                    </div>
                    <span className="rounded-full bg-slate-100/90 border border-slate-200/80 px-2.5 py-0.5 md:px-3 md:py-1 text-[10px] md:text-xs font-bold text-[#0c2348] tabular-nums shrink-0">
                        {filteredLogs.length} {filteredLogs.length === 1 ? 'log' : 'logs'}
                    </span>
                </div>
            </div>

            <CareUnifiedList
                ariaLabel="System audit logs list"
                onFitPageSize={onFitAuditPageSize}
                columns={[
                    { key: 'user', label: 'Staff / Actor' },
                    { key: 'action', label: 'Action Performed' },
                    { key: 'timestamp', label: 'Timestamp' },
                    { key: 'role', label: 'Role', align: 'right' }
                ]}
                isLoading={loading}
                loadingText="Loading logs..."
                isEmpty={filteredLogs.length === 0}
                emptyIcon={<ClipboardList size={22} />}
                emptyTitle="No logs found."
                pagination={{
                    page: safePage,
                    pageSize: auditPageSize,
                    total: filteredLogs.length,
                    itemLabel: 'logs',
                    isLoading: loading,
                    onPageChange: setPage
                }}
            >
                {pagedLogs.map((log) => (
                    <CareUnifiedListRow
                        key={log.id}
                        leading={getCareInitials(log.user_name)}
                        cells={[
                            { content: log.user_name },
                            { content: log.action, mobileLabel: 'Action' },
                            {
                                content: new Date(log.created_at).toLocaleString(),
                                mono: true,
                                mobileLabel: 'Time',
                                className: 'whitespace-nowrap'
                            },
                            {
                                content: (
                                    <span className="inline-flex items-center rounded-full border border-blue-200/70 bg-blue-50/80 px-2.5 py-0.5 text-[10px] font-bold text-[#0c2348]">
                                        {log.actor_role || '—'}
                                    </span>
                                ),
                                isStatus: true,
                                align: 'right'
                            }
                        ]}
                        onClick={() => setSelectedLog(log)}
                    />
                ))}
            </CareUnifiedList>

            {/* Audit Log Entry Detail Modal */}
            <Modal
                open={Boolean(selectedLog)}
                onClose={() => setSelectedLog(null)}
                anchorId="staff-content-region"
                title="Audit Log Details"
                size="lg"
                headerMeta={
                    selectedLog ? (
                        <span className="inline-flex items-center rounded-full border border-blue-200/70 bg-blue-50/80 px-2.5 py-0.5 text-[10px] font-bold text-[#0c2348]">
                            {selectedLog.actor_role || '—'}
                        </span>
                    ) : undefined
                }
                footer={
                    <div className="flex justify-end">
                        <Button variant="secondary" size="sm" onClick={() => setSelectedLog(null)}>
                            Close
                        </Button>
                    </div>
                }
            >
                {selectedLog && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <CareDetailField label="Actor / Staff Member" value={selectedLog.user_name} />
                            <CareDetailField label="Role" value={selectedLog.actor_role || '—'} />
                            <CareDetailField label="Timestamp" value={new Date(selectedLog.created_at).toLocaleString()} mono />
                        </div>
                        <CareDetailField label="Action Performed" value={selectedLog.action} />
                        <CareDetailSection title="Activity Summary & Details">
                            <p className="whitespace-pre-wrap break-words text-xs md:text-sm text-slate-700">
                                {formatAuditDetails(selectedLog.details) || 'No additional details recorded.'}
                            </p>
                        </CareDetailSection>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default CareStaffAuditLogsPage;
