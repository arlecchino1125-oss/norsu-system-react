import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, UserPlus, Users } from 'lucide-react';
import { supabase } from '../../../../../lib/supabase';
import { Button } from '../../../../../components/ui/Button';
import { Card } from '../../../../../components/ui/Card';
import Modal from '../../../../../components/ui/Modal';
import PaginationControls from '../../../../../components/PaginationControls';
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

    const totalPages = Math.max(1, Math.ceil(filtered.length / ACTIVE_PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const pagedFacilitators = filtered.slice((safePage - 1) * ACTIVE_PAGE_SIZE, safePage * ACTIVE_PAGE_SIZE);

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 md:gap-6">
            <div className="flex flex-row items-center justify-between gap-2 md:gap-4 rounded-xl border border-slate-200/80 md:border-slate-100 bg-white md:bg-slate-50 px-2.5 py-1.5 md:p-4 shadow-2xs md:shadow-none shrink-0">
                <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
                    <span className="text-[10.5px] md:text-xs font-bold text-slate-600 md:text-gray-500 whitespace-nowrap">
                        <span className="hidden sm:inline">Student hours logging</span>
                        <span className="sm:hidden">Hours:</span>
                    </span>
                    <button
                        type="button"
                        onClick={() => toggleTimeInMutation.mutate(!timeInEnabled)}
                        disabled={toggleTimeInMutation.isPending}
                        className={`inline-flex items-center gap-1.5 md:gap-2 rounded-lg border px-2 md:px-3 py-0.5 md:py-2 text-[10.5px] md:text-xs font-bold transition disabled:opacity-60 ${timeInEnabled ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}
                    >
                        <span className={`h-1.5 w-1.5 md:h-2 md:w-2 rounded-full ${timeInEnabled ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                        {timeInEnabled ? 'Enabled' : 'Paused'}
                    </button>
                </div>
                <Button variant="primary" size="sm" className="max-md:px-2.5 max-md:py-1 max-md:text-[10.5px] max-md:rounded-lg shrink-0" leftIcon={<UserPlus size={13} className="md:w-4 md:h-4" />} onClick={() => setShowAdd(true)}>
                    Add Facilitator
                </Button>
            </div>

            <div className="flex flex-row sm:flex-row items-center justify-between gap-1.5 md:gap-4 max-md:bg-white max-md:px-2 max-md:py-1.5 max-md:rounded-xl max-md:border max-md:border-slate-200/80 max-md:shadow-2xs shrink-0">
                <div className="relative flex-1 min-w-0 max-w-md">
                    <label htmlFor="active-facilitator-search" className="sr-only">Search active facilitators by name or ID</label>
                    <Search className="absolute left-2.5 md:left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 md:h-4 md:w-4 text-gray-400" />
                    <input
                        id="active-facilitator-search"
                        type="text"
                        placeholder="Search by name or ID..."
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                        className="w-full pl-7 md:pl-10 pr-2 md:pr-4 py-1 md:py-2 border border-slate-200 md:border-gray-300 bg-slate-50/70 md:bg-white rounded-lg text-[11px] md:text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                </div>
                <div className="flex gap-1 md:gap-2 shrink-0">
                    {([['all', 'All'], ['application', 'Applied'], ['manual', 'Added by staff']] as const).map(([value, label]) => (
                        <button
                            type="button"
                            key={value}
                            onClick={() => { setSourceFilter(value); setPage(1); }}
                            className={`px-2 md:px-4 py-1 md:py-2 text-[10px] md:text-xs font-bold rounded-lg border transition-all text-center whitespace-nowrap ${sourceFilter === value
                                ? 'bg-purple-600 md:bg-blue-600 text-white border-purple-600 md:border-blue-600 shadow-2xs'
                                : 'bg-white text-gray-600 border-gray-200 md:border-gray-300 hover:bg-gray-50'}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <div className="min-h-0 flex-1 overflow-auto">
                    <table role="table" className="w-full text-sm text-left max-md:block">
                        <thead className="max-md:hidden bg-gray-50 text-gray-500 uppercase text-xs border-b">
                            <tr>
                                <th className="px-6 py-4 font-bold">Facilitator</th>
                                <th className="px-6 py-4 font-bold">Course &amp; Year</th>
                                <th className="px-6 py-4 font-bold">Peer Year</th>
                                <th className="px-6 py-4 font-bold">Source</th>
                            </tr>
                        </thead>
                        <tbody className="max-md:block max-md:p-2 max-md:space-y-2 md:divide-y md:divide-gray-100">
                            {isLoading ? (
                                <tr className="max-md:block"><td colSpan={4} className="max-md:block px-6 py-8 text-center text-gray-500">Loading facilitators...</td></tr>
                            ) : filtered.length === 0 ? (
                                <tr className="max-md:block"><td colSpan={4} className="max-md:block px-6 py-8 text-center text-gray-500">
                                    <div className="flex flex-col items-center gap-2">
                                        <Users className="h-6 w-6 text-slate-300" />
                                        No active facilitators yet.
                                    </div>
                                </td></tr>
                            ) : (
                                pagedFacilitators.map((f: any) => (
                                    <tr key={f.id} className="max-md:block max-md:relative max-md:rounded-xl max-md:border max-md:border-slate-200/85 max-md:bg-white max-md:p-3 max-md:shadow-2xs hover:bg-gray-50/50 transition-colors">
                                        <td className="max-md:block max-md:p-0 max-md:pr-24 px-6 py-4">
                                            <button
                                                type="button"
                                                onClick={() => setOpenFacilitator(f)}
                                                className="text-left font-bold text-gray-900 text-xs md:text-sm transition hover:text-blue-700 hover:underline"
                                            >
                                                {fullName(f.students)}
                                            </button>
                                            <div className="text-[11px] md:text-xs font-mono md:font-sans text-gray-500">{f.student_id}</div>
                                            {awaitingReview.has(f.student_id) && (
                                                <span className="mt-1 inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700">
                                                    Logbook submitted
                                                </span>
                                            )}
                                        </td>
                                        <td className="max-md:block max-md:mt-1.5 max-md:rounded-lg max-md:bg-slate-50/90 max-md:border max-md:border-slate-100 max-md:px-2.5 max-md:py-1 max-md:text-[11px] max-md:leading-snug px-6 py-4 text-gray-600">
                                            <span className="md:hidden">{shortCourseYear(f.students)}</span>
                                            <span className="hidden md:inline">{courseYear(f.students)}</span>
                                        </td>
                                        <td className="max-md:block max-md:p-0 max-md:mt-2 max-md:pt-1.5 max-md:border-t max-md:border-slate-100 max-md:text-[11px] max-md:font-semibold px-6 py-4 text-gray-600">
                                            <span className="md:hidden text-slate-400 font-medium mr-1">Peer Year:</span>
                                            {f.peer_year || '—'}
                                        </td>
                                        <td className="max-md:block max-md:p-0 max-md:absolute max-md:right-3 max-md:top-3 px-6 py-4">
                                            <span className={`inline-flex items-center px-2 md:px-2.5 py-0.5 md:py-1 rounded-full text-[10px] font-bold uppercase border ${f.source === 'manual'
                                                ? 'bg-purple-100 text-purple-700 border-purple-200'
                                                : 'bg-blue-100 text-blue-700 border-blue-200'}`}>
                                                {f.source === 'manual' ? 'Added by staff' : 'Applied'}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {filtered.length > 0 && (
                    <div className="max-md:pr-14">
                        <PaginationControls
                            page={safePage}
                            pageSize={ACTIVE_PAGE_SIZE}
                            total={filtered.length}
                            onPageChange={setPage}
                        />
                    </div>
                )}
            </Card>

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
