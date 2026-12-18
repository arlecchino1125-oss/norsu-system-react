import { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    ArrowLeft,
    ArrowUpDown,
    Calendar,
    ChevronDown,
    ClipboardCheck,
    FileSpreadsheet,
    FileText,
    Filter,
    MapPin,
    Search,
    Users
} from '../../../../../components/icons/solarIcons';
import { supabase } from '../../../../../lib/supabase';
import { flattenStudentProfileRow } from '../../../../../lib/studentProfileRecord';
import { Button } from '../../../../../components/ui/Button';
import Modal from '../../../../../components/ui/Modal';
import {
    CARE_TOOLBAR_CARD_CLASS,
    CareDetailField,
    CareUnifiedList,
    CareUnifiedListRow,
    useCareFitPageSize,
    formatShortDepartment,
    formatShortProgram,
    getCareInitials
} from '../../../components/CareUnifiedList';
import { formatDate, toTitleCase } from '../../../../../utils/formatters';
import { abbreviateCourseName } from '../../population/utils';
import {
    exportPeerEventEvaluationExcel,
    exportPeerEventEvaluationPdf
} from '../peerEventEvaluationExport';
import type { CareStaffDashboardFunctions } from '../../../types';

interface CareStaffPeerEvaluationsTabProps {
    functions: Pick<CareStaffDashboardFunctions, 'showToast'>;
    refreshSignal?: number;
}

interface PeerEventItem {
    id: number;
    title: string;
    description: string | null;
    event_date: string | null;
    event_time: string | null;
    end_time: string | null;
    location: string | null;
    audience_type: string;
    attendance_count: number;
    evaluation_form: {
        id: number;
        title: string;
        description: string | null;
        is_active: boolean;
        created_at: string;
        response_count: number;
    } | null;
}

const EVENTS_PER_PAGE = 10;
const RESPONDENTS_PER_PAGE = 10;

export default function CareStaffPeerEvaluationsTab({
    functions,
    refreshSignal = 0
}: CareStaffPeerEvaluationsTabProps) {
    const { showToast } = functions;

    const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
    const [viewingStudent, setViewingStudent] = useState<any | null>(null);
    const [eventSearch, setEventSearch] = useState('');
    const [eventsPage, setEventsPage] = useState(1);
    const [search, setSearch] = useState('');
    const [courseFilter, setCourseFilter] = useState('All');
    const [page, setPage] = useState(1);
    const [sortConfig, setSortConfig] = useState<{ key: 'name' | 'date'; direction: 'asc' | 'desc' }>({
        key: 'date',
        direction: 'desc'
    });
    const [isExportingExcel, setIsExportingExcel] = useState(false);
    const [isExportingPdf, setIsExportingPdf] = useState(false);

    const tableRef = useRef<HTMLDivElement>(null);

    // ── 1. Fetch Peer Facilitator Events ──
    const {
        data: peerEvents = [],
        isLoading: isLoadingEvents
    } = useQuery<PeerEventItem[]>({
        queryKey: ['peer-facilitator-events', refreshSignal],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('events')
                .select(`
                    id,
                    title,
                    description,
                    event_date,
                    event_time,
                    end_time,
                    location,
                    audience_type,
                    event_attendance(count),
                    event_evaluation_forms(
                        id,
                        title,
                        description,
                        is_active,
                        created_at,
                        event_evaluation_responses(count)
                    )
                `)
                .eq('audience_type', 'peer_facilitators')
                .order('event_date', { ascending: false });

            if (error) throw error;

            return (data ?? []).map((row: any) => {
                const forms = row.event_evaluation_forms ?? [];
                const latestForm = forms.length > 0 ? forms[0] : null;
                return {
                    id: row.id,
                    title: row.title,
                    description: row.description,
                    event_date: row.event_date,
                    event_time: row.event_time,
                    end_time: row.end_time,
                    location: row.location,
                    audience_type: row.audience_type,
                    attendance_count: row.event_attendance?.[0]?.count ?? 0,
                    evaluation_form: latestForm
                        ? {
                            id: latestForm.id,
                            title: latestForm.title,
                            description: latestForm.description,
                            is_active: Boolean(latestForm.is_active),
                            created_at: latestForm.created_at,
                            response_count: latestForm.event_evaluation_responses?.[0]?.count ?? 0
                        }
                        : null
                };
            });
        }
    });

    const activeSelectedEvent = useMemo(
        () => peerEvents.find(e => e.id === selectedEventId) || null,
        [peerEvents, selectedEventId]
    );

    // ── 2. Fetch Selected Event's Evaluation Results ──
    const selectedFormId = activeSelectedEvent?.evaluation_form?.id ?? null;

    const {
        data: evaluationDetails,
        isLoading: isLoadingDetails
    } = useQuery({
        queryKey: ['peer-event-evaluation-details', selectedFormId],
        enabled: Boolean(selectedFormId),
        queryFn: async () => {
            if (!selectedFormId) return null;

            const [questionsRes, responsesRes] = await Promise.all([
                supabase
                    .from('event_evaluation_questions')
                    .select('id, form_id, question_text, question_type, scale_max, order_index')
                    .eq('form_id', selectedFormId)
                    .order('order_index'),
                supabase
                    .from('event_evaluation_responses')
                    .select(`
                        id,
                        student_id,
                        student_name,
                        department,
                        course,
                        year_level,
                        submitted_at,
                        students (
                            student_id,
                            first_name,
                            last_name,
                            department,
                            course,
                            year_level,
                            student_profile_personal (
                                sex,
                                gender_identity
                            )
                        ),
                        event_evaluation_answers (
                            response_id,
                            question_id,
                            answer_value,
                            answer_text
                        )
                    `)
                    .eq('form_id', selectedFormId)
                    .order('submitted_at', { ascending: false })
                    .limit(5000)
            ]);

            if (questionsRes.error) throw questionsRes.error;
            if (responsesRes.error) throw responsesRes.error;

            const questions = questionsRes.data ?? [];
            const rawResponses = (responsesRes.data ?? []) as any[];

            const responses = rawResponses.map(r => ({
                id: r.id,
                student_id: r.student_id,
                student_name:
                    r.student_name ||
                    [r.students?.first_name, r.students?.last_name].filter(Boolean).join(' ') ||
                    'Student',
                department: r.department || r.students?.department || null,
                course: r.course || r.students?.course || null,
                year_level: r.year_level || r.students?.year_level || null,
                submitted_at: r.submitted_at,
                students: flattenStudentProfileRow(r.students) || null
            }));

            const answers = rawResponses.flatMap(r =>
                ((r.event_evaluation_answers ?? []) as any[]).map((a: any) => ({
                    response_id: r.id,
                    question_id: a.question_id,
                    answer_value: a.answer_value,
                    answer_text: a.answer_text
                }))
            );

            return { questions, responses, answers };
        }
    });

    const questions = evaluationDetails?.questions ?? [];
    const responses = evaluationDetails?.responses ?? [];
    const answers = evaluationDetails?.answers ?? [];

    const answersByResponse = useMemo(() => {
        const map = new Map<number, Map<number, any>>();
        for (const ans of answers) {
            let respMap = map.get(ans.response_id);
            if (!respMap) {
                respMap = new Map();
                map.set(ans.response_id, respMap);
            }
            respMap.set(ans.question_id, ans);
        }
        return map;
    }, [answers]);

    // ── Filter and Sort Respondents ──
    const courseOptions = useMemo(() => {
        const counts = new Map<string, number>();
        for (const r of responses) {
            const course = r.course || 'Unspecified Course';
            counts.set(course, (counts.get(course) ?? 0) + 1);
        }
        return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    }, [responses]);

    const filteredRespondents = useMemo(() => {
        const term = search.trim().toLowerCase();
        return responses.filter(r => {
            if (courseFilter !== 'All' && (r.course || 'Unspecified Course') !== courseFilter) {
                return false;
            }
            if (!term) return true;
            return (
                `${r.student_name ?? ''} ${r.student_id ?? ''} ${r.course ?? ''}`
                    .toLowerCase()
                    .includes(term)
            );
        });
    }, [responses, search, courseFilter]);

    const sortedRespondents = useMemo(() => {
        const list = [...filteredRespondents];
        list.sort((a, b) => {
            if (sortConfig.key === 'name') {
                const nameA = a.student_name || '';
                const nameB = b.student_name || '';
                return sortConfig.direction === 'asc'
                    ? nameA.localeCompare(nameB)
                    : nameB.localeCompare(nameA);
            }
            const timeA = new Date(a.submitted_at).getTime();
            const timeB = new Date(b.submitted_at).getTime();
            return sortConfig.direction === 'asc' ? timeA - timeB : timeB - timeA;
        });
        return list;
    }, [filteredRespondents, sortConfig]);

    const { pageSize: respondentsPageSize, onFitPageSize: onFitRespondentsPageSize } = useCareFitPageSize(RESPONDENTS_PER_PAGE, page, setPage);
    const totalPages = Math.max(1, Math.ceil(sortedRespondents.length / respondentsPageSize));
    const currentPage = Math.min(page, totalPages);
    const pageStart = (currentPage - 1) * respondentsPageSize;
    const visibleRespondents = sortedRespondents.slice(pageStart, pageStart + respondentsPageSize);

    const handleSort = (key: 'name' | 'date') => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    // ── Export Handlers ──
    const handleExportExcel = async () => {
        if (!activeSelectedEvent || !activeSelectedEvent.evaluation_form) return;
        setIsExportingExcel(true);
        try {
            await exportPeerEventEvaluationExcel({
                eventTitle: activeSelectedEvent.title,
                eventDate: activeSelectedEvent.event_date,
                formTitle: activeSelectedEvent.evaluation_form.title,
                questions,
                responses,
                answers
            });
            showToast('Excel report generated successfully.', 'success');
        } catch (err: any) {
            showToast(err.message || 'Failed to export Excel report.', 'error');
        } finally {
            setIsExportingExcel(false);
        }
    };

    const handleExportPdf = async () => {
        if (!activeSelectedEvent || !activeSelectedEvent.evaluation_form) return;
        setIsExportingPdf(true);
        try {
            await exportPeerEventEvaluationPdf({
                eventTitle: activeSelectedEvent.title,
                eventDate: activeSelectedEvent.event_date,
                formTitle: activeSelectedEvent.evaluation_form.title,
                questions,
                responses,
                answers
            });
            showToast('PDF report generated successfully.', 'success');
        } catch (err: any) {
            showToast(err.message || 'Failed to export PDF report.', 'error');
        } finally {
            setIsExportingPdf(false);
        }
    };

    const filteredPeerEvents = useMemo(() => {
        const q = eventSearch.trim().toLowerCase();
        if (!q) return peerEvents;
        return peerEvents.filter((event) =>
            `${event.title || ''} ${event.location || ''} ${event.evaluation_form?.title || ''}`
                .toLowerCase()
                .includes(q)
        );
    }, [peerEvents, eventSearch]);

    const { pageSize: peerEventsPageSize, onFitPageSize: onFitPeerEventsPageSize } = useCareFitPageSize(EVENTS_PER_PAGE, eventsPage, setEventsPage);
    const totalEventPages = Math.max(1, Math.ceil(filteredPeerEvents.length / peerEventsPageSize));
    const safeEventsPage = Math.min(eventsPage, totalEventPages);
    const pagedPeerEvents = useMemo(
        () => filteredPeerEvents.slice((safeEventsPage - 1) * peerEventsPageSize, safeEventsPage * peerEventsPageSize),
        [filteredPeerEvents, safeEventsPage, peerEventsPageSize]
    );

    // ── SELECTED EVENT RESPONDENTS LIST + ANCHORED RESPONDENT MODAL ──
    if (activeSelectedEvent) {
        const form = activeSelectedEvent.evaluation_form;
        const studentAnswers = viewingStudent ? (answersByResponse.get(viewingStudent.id) || new Map()) : new Map();

        return (
            <div className="flex-1 flex flex-col min-h-0 gap-2.5 md:gap-4">
                {/* Event Header & Controls */}
                <div className="bg-white rounded-xl md:rounded-3xl border border-slate-200/85 p-3.5 md:p-5 shadow-2xs shrink-0">
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
                        <div className="space-y-1">
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedEventId(null);
                                    setViewingStudent(null);
                                    setSearch('');
                                    setCourseFilter('All');
                                }}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#0c2348] transition-colors mb-1 cursor-pointer"
                            >
                                <ArrowLeft size={13} /> Back to Peer Events
                            </button>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h2 className="text-base md:text-lg font-extrabold text-slate-900">{activeSelectedEvent.title}</h2>
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                    Peer Facilitators Only
                                </span>
                                {form && (
                                    <span
                                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${form.is_active
                                                ? 'bg-emerald-100 text-emerald-800'
                                                : 'bg-amber-100 text-amber-800'
                                            }`}
                                    >
                                        {form.is_active ? 'Evaluations Active' : 'Evaluations Inactive'}
                                    </span>
                                )}
                            </div>
                            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-medium">
                                <span className="inline-flex items-center gap-1">
                                    <Calendar size={13} className="text-slate-400" />
                                    {formatDate(activeSelectedEvent.event_date)}
                                </span>
                                {activeSelectedEvent.location && (
                                    <span className="inline-flex items-center gap-1">
                                        <MapPin size={13} className="text-slate-400" />
                                        {activeSelectedEvent.location}
                                    </span>
                                )}
                                <span className="inline-flex items-center gap-1">
                                    <Users size={13} className="text-blue-600" />
                                    <strong>{activeSelectedEvent.attendance_count}</strong> attended
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <ClipboardCheck size={13} className="text-emerald-600" />
                                    <strong>{responses.length}</strong> evaluations submitted
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 self-stretch lg:self-auto">
                            <button
                                type="button"
                                onClick={handleExportExcel}
                                disabled={isExportingExcel || responses.length === 0}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700 shadow-2xs hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
                            >
                                <FileSpreadsheet size={14} className="text-emerald-600" />
                                <span>{isExportingExcel ? 'Exporting...' : 'Export Excel'}</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleExportPdf}
                                disabled={isExportingPdf || responses.length === 0}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700 shadow-2xs hover:border-blue-300 hover:text-[#0c2348] disabled:opacity-50 transition-colors cursor-pointer"
                            >
                                <FileText size={14} className="text-blue-600" />
                                <span>{isExportingPdf ? 'Exporting...' : 'Export PDF'}</span>
                            </button>
                        </div>
                    </div>
                </div>

                {!form ? (
                    <CareUnifiedList
                        isEmpty
                        emptyIcon={<ClipboardCheck size={24} />}
                        emptyTitle="No Evaluation Form Attached"
                        emptyHint="This peer event does not have an attached evaluation form yet. You can attach or build an evaluation form in the Events tab."
                    >
                        {null}
                    </CareUnifiedList>
                ) : (
                    <>
                        {/* Toolbar */}
                        <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 ${CARE_TOOLBAR_CARD_CLASS}`}>
                            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                                <div className="relative w-full sm:w-64">
                                    <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        value={search}
                                        onChange={e => {
                                            setSearch(e.target.value);
                                            setPage(1);
                                        }}
                                        placeholder="Search name or ID..."
                                        aria-label="Search peer respondents"
                                        className="w-full rounded-full border border-slate-200 bg-white py-1.5 md:py-2 pl-9 pr-3.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 transition-all placeholder:text-slate-400"
                                    />
                                </div>

                                <div className="relative flex items-center bg-white border border-slate-200 rounded-full px-3.5 py-1.5 md:py-2">
                                    <Filter size={13} className="text-[#0c2348] mr-2 shrink-0" />
                                    <select
                                        aria-label="Filter respondents by course"
                                        value={courseFilter}
                                        onChange={e => {
                                            setCourseFilter(e.target.value);
                                            setPage(1);
                                        }}
                                        className="appearance-none pr-6 text-xs font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer max-w-[15rem] truncate"
                                    >
                                        <option value="All">All Courses</option>
                                        {courseOptions.map(([course, count]) => (
                                            <option key={course} value={course}>
                                                {course} ({count})
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleSort(sortConfig.key === 'date' ? 'name' : 'date')}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 md:py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 hover:text-[#0c2348] transition-colors cursor-pointer"
                                >
                                    <ArrowUpDown size={12} />
                                    <span>Sort: {sortConfig.key === 'name' ? 'Name' : 'Recent'}</span>
                                </button>
                            </div>

                            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100/90 border border-slate-200/80 px-3 py-1 text-xs font-bold text-[#0c2348] shrink-0 tabular-nums">
                                <Users size={13} className="text-blue-600" />
                                <span>
                                    {filteredRespondents.length === responses.length
                                        ? `${filteredRespondents.length} students`
                                        : `${filteredRespondents.length} of ${responses.length} students`}
                                </span>
                            </div>
                        </div>

                        <CareUnifiedList
                            containerRef={tableRef}
                            ariaLabel="Peer event evaluation respondents list"
                            onFitPageSize={onFitRespondentsPageSize}
                            columns={[
                                {
                                    key: 'student',
                                    label: 'Student',
                                    onSort: () => handleSort('name'),
                                    sortActive: sortConfig.key === 'name'
                                },
                                { key: 'student_id', label: 'Student ID' },
                                { key: 'department', label: 'Department' },
                                { key: 'program', label: 'Program' },
                                { key: 'year', label: 'Year' },
                                {
                                    key: 'submitted',
                                    label: 'Submitted',
                                    onSort: () => handleSort('date'),
                                    sortActive: sortConfig.key === 'date'
                                },
                                { key: 'status', label: 'Status', align: 'right' }
                            ]}
                            isLoading={isLoadingDetails}
                            loadingText="Loading evaluation responses..."
                            isEmpty={filteredRespondents.length === 0}
                            emptyIcon={<Users size={22} />}
                            emptyTitle="No peer responses found matching your search or filters."
                            pagination={{
                                page: currentPage,
                                pageSize: respondentsPageSize,
                                total: filteredRespondents.length,
                                itemLabel: 'students',
                                isLoading: isLoadingDetails,
                                onPageChange: (next) => {
                                    setPage(next);
                                    tableRef.current?.scrollIntoView({ block: 'start' });
                                }
                            }}
                        >
                            {visibleRespondents.map((sub: any) => (
                                <CareUnifiedListRow
                                    key={sub.id}
                                    leading={getCareInitials(sub.student_name)}
                                    cells={[
                                        { content: toTitleCase(sub.student_name, 'Student') },
                                        { content: sub.student_id || 'ID Unknown', mono: true, mobileLabel: 'ID', className: 'whitespace-nowrap' },
                                        {
                                            content: formatShortDepartment(sub.department),
                                            title: sub.department || undefined,
                                            mobileLabel: 'Dept',
                                            className: 'whitespace-nowrap'
                                        },
                                        {
                                            content: formatShortProgram(sub.course),
                                            title: sub.course || undefined,
                                            mobileLabel: 'Program',
                                            className: 'whitespace-nowrap'
                                        },
                                        {
                                            content: sub.year_level || '—',
                                            mobileLabel: 'Year',
                                            className: 'whitespace-nowrap'
                                        },
                                        {
                                            content: new Date(sub.submitted_at).toLocaleDateString(),
                                            mobileLabel: 'Submitted',
                                            className: 'whitespace-nowrap tabular-nums'
                                        },
                                        {
                                            content: (
                                                <span className="inline-flex items-center rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                                    Submitted
                                                </span>
                                            ),
                                            isStatus: true,
                                            align: 'right'
                                        }
                                    ]}
                                    onClick={() => setViewingStudent(sub)}
                                />
                            ))}
                        </CareUnifiedList>
                    </>
                )}

                <Modal
                    open={Boolean(viewingStudent)}
                    onClose={() => setViewingStudent(null)}
                    title={viewingStudent ? toTitleCase(viewingStudent.student_name, 'Respondent') : 'Respondent Answers'}
                    subtitle={viewingStudent ? `Submitted ${new Date(viewingStudent.submitted_at).toLocaleString()}` : undefined}
                    anchorId="staff-content-region"
                    size="xl"
                    headerMeta={
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 text-[10px] font-bold text-emerald-700 border border-emerald-200/80">
                            Peer Facilitator
                        </span>
                    }
                    footer={
                        <div className="flex justify-between items-center w-full">
                            <Button
                                variant="secondary"
                                size="sm"
                                leftIcon={<ArrowLeft size={13} />}
                                onClick={() => setViewingStudent(null)}
                            >
                                Back to respondents
                            </Button>
                        </div>
                    }
                >
                    {viewingStudent && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                                <CareDetailField label="Student ID" value={viewingStudent.student_id || '—'} mono />
                                <CareDetailField label="College" value={viewingStudent.department || '—'} />
                                <CareDetailField
                                    label="Course"
                                    value={
                                        <>
                                            <span className="md:hidden">{viewingStudent.course ? abbreviateCourseName(viewingStudent.course) : '—'}</span>
                                            <span className="hidden md:inline">{viewingStudent.course || '—'}</span>
                                        </>
                                    }
                                />
                                <CareDetailField label="Year Level" value={viewingStudent.year_level || '—'} />
                                <CareDetailField label="Sex Assigned" value={viewingStudent.students?.sex || '—'} />
                                <CareDetailField label="Gender Identity" value={viewingStudent.students?.gender_identity || '—'} />
                            </div>

                            <div className="space-y-2.5">
                                {questions.map((q: any, idx: number) => {
                                    const answerRecord = studentAnswers.get(q.id);
                                    const val = answerRecord?.answer_value ?? answerRecord?.answer_text ?? '';
                                    const isScale = q.question_type !== 'text' && q.question_type !== 'open_ended';

                                    return (
                                        <div key={q.id} className="rounded-2xl border border-slate-200/80 p-4 bg-white">
                                            <p className="font-bold text-slate-800 text-xs leading-relaxed">
                                                <span className="mr-2 text-slate-400 font-semibold">{idx + 1}.</span>
                                                {q.question_text}
                                            </p>
                                            {val === '' ? (
                                                <p className="mt-1.5 text-xs italic text-slate-400">Not answered</p>
                                            ) : isScale ? (
                                                <div className="mt-2 flex items-center gap-2">
                                                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-700 font-bold text-xs">
                                                        Score: {val} / {q.scale_max ?? 5}
                                                    </span>
                                                </div>
                                            ) : (
                                                <p className="mt-1.5 whitespace-pre-wrap text-xs text-slate-700 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                                    {val}
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </Modal>
            </div>
        );
    }

    // ── VIEW 3: PEER EVENTS UNIFIED LIST ──
    return (
        <div className="flex-1 flex flex-col min-h-0 gap-2.5 md:gap-4">
            <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${CARE_TOOLBAR_CARD_CLASS}`}>
                <div className="min-w-0">
                    <h2 className="text-xs md:text-sm font-extrabold text-slate-900">Peer Facilitator Event Evaluations</h2>
                    <p className="text-[11px] text-slate-500 truncate">
                        Select a peer event row to inspect respondent evaluations and export reports.
                    </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <div className="relative flex-1 sm:w-60">
                        <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={eventSearch}
                            onChange={(e) => {
                                setEventSearch(e.target.value);
                                setEventsPage(1);
                            }}
                            placeholder="Search peer events..."
                            aria-label="Search peer events"
                            className="w-full rounded-full border border-slate-200 bg-slate-50/70 md:bg-white py-1.5 pl-8 pr-3 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                    </div>
                    <span className="rounded-full bg-slate-100/90 border border-slate-200/80 px-3 py-1 text-xs font-bold text-[#0c2348] shrink-0 tabular-nums">
                        {filteredPeerEvents.length} event{filteredPeerEvents.length === 1 ? '' : 's'}
                    </span>
                </div>
            </div>

            <CareUnifiedList
                ariaLabel="Peer facilitator events list"
                onFitPageSize={onFitPeerEventsPageSize}
                columns={[
                    { key: 'title', label: 'Event Title' },
                    { key: 'venue', label: 'Venue' },
                    { key: 'date', label: 'Event Date' },
                    { key: 'attendance', label: 'Attendance', align: 'center' },
                    { key: 'evaluations', label: 'Evaluations', align: 'center' },
                    { key: 'status', label: 'Form Status', align: 'right' }
                ]}
                isLoading={isLoadingEvents}
                loadingText="Loading peer facilitator events..."
                isEmpty={filteredPeerEvents.length === 0}
                emptyIcon={<ClipboardCheck size={22} />}
                emptyTitle="No Peer Events Found"
                emptyHint="To create a peer evaluation, go to the Events page, create an event, and select Peer Facilitators as the audience choice."
                pagination={{
                    page: safeEventsPage,
                    pageSize: peerEventsPageSize,
                    total: filteredPeerEvents.length,
                    itemLabel: 'events',
                    isLoading: isLoadingEvents,
                    onPageChange: setEventsPage
                }}
            >
                {pagedPeerEvents.map((event) => {
                    const form = event.evaluation_form;
                    return (
                        <CareUnifiedListRow
                            key={event.id}
                            leading={<ClipboardCheck size={16} />}
                            cells={[
                                { content: event.title },
                                { content: event.location || 'TBA', mobileLabel: 'Venue' },
                                { content: formatDate(event.event_date), mobileLabel: 'Date', className: 'whitespace-nowrap tabular-nums' },
                                {
                                    content: `${event.attendance_count} attended`,
                                    mobileLabel: 'Attendance',
                                    align: 'center',
                                    className: 'whitespace-nowrap tabular-nums'
                                },
                                {
                                    content: `${form?.response_count ?? 0} evals`,
                                    mobileLabel: 'Evals',
                                    align: 'center',
                                    className: 'whitespace-nowrap tabular-nums'
                                },
                                {
                                    content: form ? (
                                        <span
                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${form.is_active
                                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                    : 'border-amber-200 bg-amber-50 text-amber-700'
                                                }`}
                                        >
                                            {form.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border border-slate-200 bg-slate-100 text-slate-500">
                                            No Form
                                        </span>
                                    ),
                                    isStatus: true,
                                    align: 'right'
                                }
                            ]}
                            onClick={() => setSelectedEventId(event.id)}
                        />
                    );
                })}
            </CareUnifiedList>
        </div>
    );
}
