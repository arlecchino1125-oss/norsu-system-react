import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, UserPlus, Users } from '../../../../../components/icons/solarIcons';
import { supabase } from '../../../../../lib/supabase';
import { Button } from '../../../../../components/ui/Button';
import Modal from '../../../../../components/ui/Modal';
import {
    CareUnifiedList,
    CareUnifiedListRow,
    useCareFitPageSize,
    formatShortDepartment,
    formatShortProgram,
    getCareInitials
} from '../../../components/CareUnifiedList';
import CareStaffPeerSupportModal from './CareStaffPeerSupportModal';
import { facilitatorName, sanitizeSearchTerm } from '../../../../../utils/peerLogbook';
import { abbreviateCourseName } from '../../population/utils';

interface CareStaffActiveFacilitatorsTableProps {
    functions: { showToast: (msg: string, type?: any) => void };
    refreshSignal?: number;
}

const SETTINGS_KEY = 'peer-facilitator-settings';
const ROSTER_KEY = 'care-staff-active-facilitators';
const ACTIVE_PAGE_SIZE = 10;

const fullName = facilitatorName;

const courseYear = (s: any) =>
    [s?.course, s?.year_level].filter(Boolean).join(' - ') || s?.department || 'N/A';

const shortCourseYear = (s: any) =>
    [s?.course ? abbreviateCourseName(s.course) : null, s?.year_level].filter(Boolean).join(' - ') || s?.department || 'N/A';

const AddFacilitatorModal = ({
    existingIds, defaultYear, isSaving, onClose, onAdd
}: {
    existingIds: Set<string>;
    defaultYear: string;
    isSaving: boolean;
    onClose: () => void;
    onAdd: (studentId: string, peerYear: string) => void;
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selected, setSelected] = useState<any>(null);
    const [year, setYear] = useState(defaultYear);

    const term = sanitizeSearchTerm(searchTerm);
    const { data: results = [], isFetching } = useQuery({
        queryKey: ['facilitator-student-search', term],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('students')
                .select('student_id, first_name, middle_name, last_name, suffix, course, year_level, department')
                .eq('is_archived', false)
                .or(`first_name.ilike.%${term}%,last_name.ilike.%${term}%,student_id.ilike.%${term}%`)
                .limit(8);
            if (error) throw error;
            return data || [];
        },
        enabled: term.length >= 2
    });

    const available = results.filter((s: any) => !existingIds.has(s.student_id));

    return (
        <Modal
            open
            anchorId="staff-content-region"
            title="Add Peer Facilitator"
            subtitle="Find a student and add them directly to the active roster."
            onClose={onClose}
            footer={(
                <>
                    <Button variant="secondary" onClick={onClose} disabled={isSaving}>Cancel</Button>
                    <Button
                        variant="primary"
                        leftIcon={<UserPlus size={16} />}
                        isLoading={isSaving}
                        disabled={!selected || !year.trim()}
                        onClick={() => selected && year.trim() && onAdd(selected.student_id, year.trim())}
                    >
                        Add to Active
                    </Button>
                </>
            )}
        >
            <div className="mx-auto w-full max-w-2xl space-y-4">
                {selected ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 p-3">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-black text-slate-900">{fullName(selected)}</p>
                            <p className="text-xs text-slate-500">
                                {selected.student_id} · <span className="md:hidden">{shortCourseYear(selected)}</span><span className="hidden md:inline">{courseYear(selected)}</span>
                            </p>
                        </div>
                        <Button variant="secondary" size="sm" onClick={() => setSelected(null)}>Change</Button>
                    </div>
                ) : (
                    <div>
                        <label htmlFor="facilitator-add-search" className="block text-xs font-bold text-gray-700 mb-1">Find student</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input
                                id="facilitator-add-search"
                                type="text"
                                autoFocus
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search by name or student ID..."
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                        <div className="mt-2 max-h-60 overflow-y-auto rounded-lg border border-slate-100 divide-y divide-slate-100">
                            {term.length < 2 ? (
                                <p className="px-3 py-4 text-center text-xs text-slate-400">Type at least 2 characters to search.</p>
                            ) : isFetching ? (
                                <p className="px-3 py-4 text-center text-xs text-slate-400">Searching...</p>
                            ) : available.length === 0 ? (
                                <p className="px-3 py-4 text-center text-xs text-slate-400">No matching students (already-active ones are hidden).</p>
                            ) : (
                                available.map((s: any) => (
                                    <button
                                        type="button"
                                        key={s.student_id}
                                        onClick={() => setSelected(s)}
                                        className="w-full px-3 py-2 text-left hover:bg-blue-50 transition-colors"
                                    >
                                        <p className="text-sm font-bold text-slate-900">{fullName(s)}</p>
                                        <p className="text-xs text-slate-500">
                                            {s.student_id} · <span className="md:hidden">{shortCourseYear(s)}</span><span className="hidden md:inline">{courseYear(s)}</span>
                                        </p>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                )}

                <div>
                    <label htmlFor="facilitator-add-year" className="block text-xs font-bold text-gray-700 mb-1">Peer year</label>
                    <input
                        id="facilitator-add-year"
                        type="text"
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        placeholder="e.g., 2025"
                        className="w-40 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <p className="mt-1 text-[11px] text-slate-400">A label for which year they served — it does not limit their access.</p>
                </div>
            </div>
        </Modal>
    );
};

export default function CareStaffActiveFacilitatorsTable({ functions, refreshSignal = 0 }: CareStaffActiveFacilitatorsTableProps) {
    const queryClient = useQueryClient();
    const [sourceFilter, setSourceFilter] = useState<'all' | 'application' | 'manual'>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [showAdd, setShowAdd] = useState(false);
    const [openFacilitator, setOpenFacilitator] = useState<any>(null);
    const [page, setPage] = useState(1);

    const { data: settings } = useQuery({
        queryKey: [SETTINGS_KEY, refreshSignal],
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
    const timeInEnabled = settings?.time_in_enabled ?? true;
    const defaultYear = settings?.school_year || '';

    const { data: facilitators = [], isLoading } = useQuery({
        queryKey: [ROSTER_KEY, refreshSignal],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('peer_facilitators')
                .select(`
                    id, student_id, peer_year, source, created_at,
                    students:student_id ( first_name, middle_name, last_name, suffix, course, year_level, department )
                `)
                .is('archived_at', null)
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data || [];
        }
    });

    // peer_facilitators and peer_facilitator_logbooks share no FK path, so
    // PostgREST cannot embed one in the other -- fetch the submitted set and map
    // it here instead.
    const { data: submittedLogbooks = [] } = useQuery({
        queryKey: ['care-staff-submitted-logbooks', refreshSignal],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('peer_facilitator_logbooks')
                .select('student_id')
                .eq('status', 'submitted');
            if (error) throw error;
            return data || [];
        }
    });

    const awaitingReview = new Set(submittedLogbooks.map((row: any) => row.student_id));

    const existingIds = new Set(facilitators.map((f: any) => f.student_id));

    const toggleTimeInMutation = useMutation({
        mutationFn: async (next: boolean) => {
            const { error } = await supabase
                .from('peer_facilitator_settings')
                .update({ time_in_enabled: next })
                .eq('id', 1);
            if (error) throw error;
        },
        onSuccess: (_data, next) => {
            queryClient.invalidateQueries({ queryKey: [SETTINGS_KEY] });
            functions.showToast(next ? 'Hours logging enabled for facilitators.' : 'Hours logging paused.', 'success');
        },
        onError: () => functions.showToast('Failed to update hours logging.', 'error')
    });

    const addMutation = useMutation({
        mutationFn: async ({ studentId, peerYear }: { studentId: string; peerYear: string }) => {
            const { data: userData } = await supabase.auth.getUser();
            // Upsert (not insert) so re-adding a previously archived student
            // reactivates their existing row instead of hitting the unique index.
            const { error } = await supabase
                .from('peer_facilitators')
                .upsert({ student_id: studentId, peer_year: peerYear, source: 'manual', added_by: userData.user?.id ?? null, archived_at: null }, { onConflict: 'student_id' });
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [ROSTER_KEY] });
            functions.showToast('Added to active facilitators.', 'success');
            setShowAdd(false);
        },
        onError: () => functions.showToast('Failed to add facilitator.', 'error')
    });

    const filtered = facilitators.filter((f: any) => {
        const matchesSource = sourceFilter === 'all' || f.source === sourceFilter;
        const name = fullName(f.students).toLowerCase();
        const q = searchQuery.toLowerCase();
        const matchesSearch = name.includes(q) || String(f.student_id).toLowerCase().includes(q);
        return matchesSource && matchesSearch;
    });

    const { pageSize: activePageSize, onFitPageSize: onFitActivePageSize } = useCareFitPageSize(ACTIVE_PAGE_SIZE, page, setPage);
    const totalPages = Math.max(1, Math.ceil(filtered.length / activePageSize));
    const safePage = Math.min(page, totalPages);
    const pagedFacilitators = filtered.slice((safePage - 1) * activePageSize, safePage * activePageSize);

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:gap-4">
            <div className="max-md:contents md:flex md:flex-wrap xl:flex-nowrap md:items-center md:justify-between md:gap-3 md:rounded-3xl md:border md:border-slate-200/85 md:bg-white md:px-4 md:py-2.5 md:shadow-2xs shrink-0">
                <div className="max-md:order-1 md:order-2 flex flex-row items-center justify-between md:justify-end gap-2 md:gap-3 max-md:rounded-xl max-md:border max-md:border-slate-200/80 max-md:bg-white max-md:px-2.5 max-md:py-1.5 max-md:shadow-2xs shrink-0">
                    <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
                        <span className="text-[10.5px] md:text-xs font-bold text-slate-600 whitespace-nowrap md:border-l md:border-slate-200 md:pl-3 xl:border-l">
                            <span className="hidden sm:inline">Student hours logging</span>
                            <span className="sm:hidden">Hours:</span>
                        </span>
                        <button
                            type="button"
                            onClick={() => toggleTimeInMutation.mutate(!timeInEnabled)}
                            disabled={toggleTimeInMutation.isPending}
                            className={`inline-flex items-center gap-1.5 md:gap-2 rounded-lg md:rounded-full border px-2 md:px-3 py-0.5 md:py-1.5 text-[10.5px] md:text-xs font-bold transition disabled:opacity-60 cursor-pointer ${timeInEnabled ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}
                        >
                            <span className={`h-1.5 w-1.5 md:h-2 md:w-2 rounded-full ${timeInEnabled ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                            {timeInEnabled ? 'Enabled' : 'Paused'}
                        </button>
                    </div>
                    <Button variant="primary" size="sm" className="!rounded-lg md:!rounded-full !bg-[#0c2348] hover:!bg-[#143263] max-md:px-2.5 max-md:py-1 max-md:text-[10.5px] shrink-0" leftIcon={<UserPlus size={13} className="md:w-4 md:h-4" />} onClick={() => setShowAdd(true)}>
                        Add Facilitator
                    </Button>
                </div>

                <div className="max-md:order-2 md:order-1 flex flex-row items-center justify-between md:justify-start gap-1.5 md:gap-3 flex-1 min-w-0 max-md:bg-white max-md:px-2 max-md:py-1.5 max-md:rounded-xl max-md:border max-md:border-slate-200/80 max-md:shadow-2xs shrink-0">
                    <div className="relative flex-1 min-w-0 max-w-sm">
                        <label htmlFor="active-facilitator-search" className="sr-only">Search active facilitators by name or ID</label>
                        <Search className="absolute left-2.5 md:left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                            id="active-facilitator-search"
                            type="text"
                            placeholder="Search by name or ID..."
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                            className="w-full pl-7 md:pl-9 pr-2 md:pr-4 py-1 md:py-2 border border-slate-200 bg-slate-50/70 md:bg-white rounded-lg md:rounded-full text-[11px] md:text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition-all"
                        />
                    </div>
                    <div className="flex gap-1 md:gap-1.5 shrink-0">
                        {([['all', 'All'], ['application', 'Applied'], ['manual', 'Added by staff']] as const).map(([value, label]) => (
                            <button
                                type="button"
                                key={value}
                                onClick={() => { setSourceFilter(value); setPage(1); }}
                                className={`px-2 md:px-3.5 py-1 md:py-1.5 text-[10px] md:text-xs font-bold rounded-full border transition-all text-center whitespace-nowrap cursor-pointer ${sourceFilter === value
                                    ? 'bg-[#0c2348] text-white border-[#0c2348] shadow-2xs'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'}`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <CareUnifiedList
                ariaLabel="Active peer facilitators list"
                onFitPageSize={onFitActivePageSize}
                columns={[
                    { key: 'facilitator', label: 'Facilitator' },
                    { key: 'student_id', label: 'Student ID' },
                    { key: 'department', label: 'Department' },
                    { key: 'program', label: 'Program' },
                    { key: 'year', label: 'Year' },
                    { key: 'peer_year', label: 'Peer SY' },
                    { key: 'source', label: 'Source', align: 'right' }
                ]}
                isLoading={isLoading}
                loadingText="Loading facilitators..."
                isEmpty={filtered.length === 0}
                emptyIcon={<Users size={22} />}
                emptyTitle="No active facilitators yet."
                pagination={{
                    page: safePage,
                    pageSize: activePageSize,
                    total: filtered.length,
                    itemLabel: 'facilitators',
                    isLoading,
                    onPageChange: setPage
                }}
            >
                {pagedFacilitators.map((f: any) => {
                    const displayName = fullName(f.students);
                    return (
                        <CareUnifiedListRow
                            key={f.id}
                            leading={getCareInitials(displayName)}
                            badges={
                                awaitingReview.has(f.student_id) ? (
                                    <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700">
                                        Logbook submitted
                                    </span>
                                ) : undefined
                            }
                            cells={[
                                { content: displayName },
                                { content: f.student_id || '—', mono: true, mobileLabel: 'ID', className: 'whitespace-nowrap' },
                                {
                                    content: formatShortDepartment(f.students?.department),
                                    title: f.students?.department || undefined,
                                    mobileLabel: 'Dept',
                                    className: 'whitespace-nowrap'
                                },
                                {
                                    content: formatShortProgram(f.students?.course),
                                    title: f.students?.course || undefined,
                                    mobileLabel: 'Program',
                                    className: 'whitespace-nowrap'
                                },
                                {
                                    content: f.students?.year_level || '—',
                                    mobileLabel: 'Year',
                                    className: 'whitespace-nowrap'
                                },
                                {
                                    content: f.peer_year || '—',
                                    mobileLabel: 'SY',
                                    className: 'whitespace-nowrap tabular-nums'
                                },
                                {
                                    content: (
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${f.source === 'manual'
                                            ? 'bg-slate-100 text-[#0c2348] border-slate-200/90'
                                            : 'bg-blue-50 text-blue-700 border-blue-200/80'}`}>
                                            {f.source === 'manual' ? 'Added by staff' : 'Applied'}
                                        </span>
                                    ),
                                    isStatus: true,
                                    align: 'right'
                                }
                            ]}
                            onClick={() => setOpenFacilitator(f)}
                        />
                    );
                })}
            </CareUnifiedList>

            {openFacilitator && (
                <CareStaffPeerSupportModal
                    facilitator={openFacilitator}
                    onClose={() => setOpenFacilitator(null)}
                    showToast={functions.showToast}
                />
            )}

            {showAdd && (
                <AddFacilitatorModal
                    existingIds={existingIds}
                    defaultYear={defaultYear}
                    isSaving={addMutation.isPending}
                    onClose={() => setShowAdd(false)}
                    onAdd={(studentId, peerYear) => addMutation.mutate({ studentId, peerYear })}
                />
            )}
        </div>
    );
}
