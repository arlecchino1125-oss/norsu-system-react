import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Search } from 'lucide-react';
import { createDeferredChannelCleanup } from '../../../../../lib/realtime';
import { formatAuditDetails, isTrackedStaffAuditRole } from '../../../../../lib/staffAudit';
import { supabase } from '../../../../../lib/supabase';
import { exportToExcel } from '../../../../../utils/dashboardUtils';
import DataTable, { DataTableColumn } from '../../../../../components/shared/tables/DataTable';

const AUDIT_LOG_COLUMNS = 'id, created_at, user_name, actor_role, action, details';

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

const columns: DataTableColumn<AuditLog>[] = [
    {
        key: 'created_at',
        header: 'Timestamp',
        sortable: true,
        tdClassName: 'max-md:order-3 max-md:block max-md:p-0 max-md:mt-0.5',
        sortValue: (row) => new Date(row.created_at).getTime(),
        accessor: (row) => (
            <span className="text-gray-500 font-mono text-[10.5px] md:text-xs">{new Date(row.created_at).toLocaleString()}</span>
        ),
    },
    {
        key: 'user_name',
        header: 'User',
        sortable: true,
        tdClassName: 'max-md:order-1 max-md:block max-md:p-0 max-md:pr-24',
        sortValue: (row) => row.user_name,
        accessor: (row) => (
            <span className="font-bold text-gray-900 md:text-gray-700 text-xs md:text-sm">{row.user_name}</span>
        ),
    },
    {
        key: 'actor_role',
        header: 'Role',
        sortable: true,
        tdClassName: 'max-md:order-2 max-md:block max-md:p-0 max-md:absolute max-md:right-3 max-md:top-3',
        sortValue: (row) => row.actor_role || '',
        accessor: (row) => (
            <span className="max-md:inline-flex max-md:items-center max-md:rounded-full max-md:border max-md:border-purple-200 max-md:bg-purple-50 max-md:px-2 max-md:py-0.5 max-md:text-[9.5px] max-md:font-bold max-md:uppercase max-md:text-purple-700 text-gray-600">{row.actor_role || '-'}</span>
        ),
    },
    {
        key: 'action',
        header: 'Action',
        sortable: true,
        tdClassName: 'max-md:order-4 max-md:block max-md:p-0 max-md:mt-2',
        sortValue: (row) => row.action,
        accessor: (row) => (
            <span className="inline-block bg-gray-100 text-gray-700 px-2 py-0.5 md:py-1 rounded text-[11px] md:text-xs font-bold border border-gray-200">{row.action}</span>
        ),
    },
    {
        key: 'details',
        header: 'Details',
        tdClassName: 'max-md:order-5 max-md:block max-md:mt-1.5 max-md:rounded-lg max-md:bg-slate-50/90 max-md:border max-md:border-slate-100 max-md:px-2.5 max-md:py-1.5 max-md:text-[11px] max-md:leading-snug',
        accessor: (row) => (
            <span className="text-gray-600 break-words">{formatAuditDetails(row.details)}</span>
        ),
    },
];

const CareStaffAuditLogsPage = ({ refreshSignal = 0 }: CareStaffAuditLogsPageProps) => {
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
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

    return (
        <div className="space-y-2 md:space-y-6">
            <div className="md:mb-6 flex justify-between items-center gap-2 max-md:bg-gradient-to-r max-md:from-[#0a192f] max-md:via-[#112a5c] max-md:to-[#0a192f] max-md:rounded-xl max-md:px-3 max-md:py-2 max-md:text-white max-md:shadow-sm max-md:border max-md:border-purple-900/40">
                <div className="min-w-0">
                    <h1 className="text-sm md:text-2xl font-extrabold md:font-bold text-white md:text-gray-900 tracking-tight leading-tight">System Audit Logs</h1>
                    <p className="text-[10px] md:text-sm text-purple-200/80 md:text-gray-500 mt-0.5 md:mt-1 truncate">Track system activity and staff actions for accountability.</p>
                </div>
                <button type="button" onClick={() => {
                    if (filteredLogs.length === 0) return;
                    const headers = ['Timestamp', 'User', 'Role', 'Action', 'Details'];
                    const rows = filteredLogs.map(l => [new Date(l.created_at).toLocaleString(), l.user_name, l.actor_role || '', l.action, formatAuditDetails(l.details)]);
                    exportToExcel(headers, rows, 'audit_logs');
                }} disabled={filteredLogs.length === 0} className="flex items-center gap-1.5 md:gap-2 px-2.5 py-1 md:px-4 md:py-2 bg-white/10 hover:bg-white/20 md:bg-white border border-white/20 md:border-gray-200 text-white md:text-gray-700 text-[10.5px] md:text-sm font-bold rounded-lg md:hover:bg-gray-50 transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed shrink-0 whitespace-nowrap">
                    <Download size={14} className="md:w-4 md:h-4" /> Export Excel
                </button>
            </div>

            <div className="md:hidden flex flex-col gap-1.5 rounded-xl border border-slate-200/85 bg-white p-2 shadow-2xs">
                <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                        type="text"
                        aria-label="Search audit logs"
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                        placeholder="Search by user, action, or details..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1 pl-7 pr-2.5 text-[11px] font-medium text-slate-700 focus:bg-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/10"
                    />
                </div>
                <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                        {(['All', 'Care Staff', 'Department Head'] as const).map((role) => (
                            <button
                                key={role}
                                type="button"
                                onClick={() => { setRoleFilter(role); setPage(1); }}
                                className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold transition-all ${
                                    roleFilter === role
                                        ? 'border-purple-600 bg-purple-600 text-white shadow-2xs'
                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                {role === 'Department Head' ? 'Dept Head' : role}
                            </button>
                        ))}
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 tabular-nums shrink-0">
                        {filteredLogs.length} {filteredLogs.length === 1 ? 'log' : 'logs'}
                    </span>
                </div>
            </div>

            {loading ? (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 text-center text-gray-500">Loading logs...</div>
            ) : (
                <DataTable<AuditLog>
                    columns={columns}
                    rows={filteredLogs}
                    rowKey="id"
                    emptyMessage="No logs found."
                    pagination={{
                        page,
                        pageSize,
                        pageSizeOptions: [5, 10, 30],
                        onPageChange: setPage,
                        onPageSizeChange: (nextPageSize) => {
                            setPageSize(nextPageSize);
                            setPage(1);
                        }
                    }}
                />
            )}
        </div>
    );
};

export default CareStaffAuditLogsPage;
