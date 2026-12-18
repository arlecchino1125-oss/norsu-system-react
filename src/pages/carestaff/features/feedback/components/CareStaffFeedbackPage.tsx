import { useMemo, useState } from 'react';
import { BarChart2, CalendarCheck, ClipboardList, Download, Search, Star, X } from '../../../../../components/icons/solarIcons';
import { exportToExcel } from '../../../../../utils/dashboardUtils';
import { formatDate, formatDateTime, generateExportFilename } from '../../../../../utils/formatters';
import { Button } from '../../../../../components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../../../../../components/ui/Card';
import Modal from '../../../../../components/ui/Modal';
import {
    CARE_PAGE_SHELL_CLASS,
    CARE_TOOLBAR_CARD_CLASS,
    CareDetailField,
    CareDetailSection,
    CareUnifiedList,
    CareUnifiedListRow,
    formatShortProgram
} from '../../../components/CareUnifiedList';
import { abbreviateCourseName } from '../../population/utils';
import { useCareStaffFeedback, FEEDBACK_PAGE_SIZE } from '../hooks/useCareStaffFeedback';
import type { CareStaffFeedbackPageProps } from '../hooks/useCareStaffFeedback';

const RATING_VALUES = [1, 2, 3, 4, 5] as const;

const formatEventTime = (value?: string | null) => {
    if (!value) return null;
    const date = new Date(`1970-01-01T${value}`);
    return isNaN(date.getTime()) ? null : date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

const formatEventSchedule = (event?: { event_date?: string | null; event_time?: string | null; end_time?: string | null } | null) => {
    if (!event) return null;
    const datePart = event.event_date ? formatDate(event.event_date) : null;
    const startPart = formatEventTime(event.event_time);
    const endPart = formatEventTime(event.end_time);
    const timePart = startPart && endPart ? `${startPart} – ${endPart}` : startPart;
    return [datePart, timePart].filter(Boolean).join(' · ') || null;
};

const EvaluationFormModal = ({ evaluation, printRef, criteriaLabels, onPrint, onClose }: any) => (
        <div className="fixed inset-x-0 bottom-0 top-[3.15rem] md:bottom-3 md:top-[4.75rem] z-[70] flex items-start justify-center overflow-visible bg-black/30 md:bg-transparent p-1.5 md:px-3">
            <div className="flex h-full md:h-auto max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex-shrink-0 bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0a192f] md:from-blue-600 md:to-blue-800 px-3.5 py-2.5 md:px-6 md:py-4 text-white">
                    <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0">
                            <p className="text-[9px] md:text-[10px] uppercase tracking-widest text-purple-200 md:text-blue-200 mb-0.5 md:mb-1 truncate">Negros Oriental State University — CARE Center</p>
                            <h3 className="text-sm md:text-lg font-extrabold tracking-tight leading-tight">PARTICIPANT'S EVALUATION FORM</h3>
                            <div className="mt-1.5 md:mt-3 inline-flex flex-col gap-0.5 rounded-lg bg-white/10 px-2.5 py-1.5 md:px-3 md:py-2 max-w-full">
                                <p className="text-[8.5px] md:text-[9px] font-black uppercase tracking-wider text-purple-200 md:text-blue-300">Event</p>
                                <p className="text-xs md:text-base font-extrabold text-white truncate">{evaluation.events?.title || 'Untitled event'}</p>
                                {formatEventSchedule(evaluation.events) && (
                                    <p className="text-[10px] md:text-[11px] font-semibold text-purple-200 md:text-blue-200">{formatEventSchedule(evaluation.events)}</p>
                                )}
                            </div>
                        </div>
                        <Button variant="ghost" size="sm" aria-label="Close evaluation modal" onClick={onClose} className="!bg-white/15 hover:!bg-white/25 !text-white !rounded-lg flex-shrink-0"><X size={16} /></Button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3.5 md:p-5 space-y-4 md:space-y-5 lg:p-6" ref={printRef}>
                    <div style={{ display: 'none' }} className="eval-header">
                        <div className="eval-header">
                            <h1>PARTICIPANT'S EVALUATION FORM</h1>
                            <p>Negros Oriental State University — CARE Center</p>
                            <p style={{ fontWeight: 700 }}>{evaluation.events?.title || 'Untitled event'}</p>
                            {formatEventSchedule(evaluation.events) && <p>{formatEventSchedule(evaluation.events)}</p>}
                        </div>
                    </div>
                    <div className="info-grid grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
                                <div className="info-item"><p style={{ display: 'block', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: '#9ca3af', marginBottom: '2px' }}>Sex</p><p style={{ fontSize: '13px', fontWeight: 700, margin: 0 }}>{evaluation.sex || '—'}</p></div>
                                <div className="info-item">
                                    <p style={{ display: 'block', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: '#9ca3af', marginBottom: '2px' }}>College / Course</p>
                                    <p style={{ fontSize: '13px', fontWeight: 700, margin: 0 }}>
                                        <span className="md:hidden">{evaluation.college ? abbreviateCourseName(evaluation.college) : '—'}</span>
                                        <span className="hidden md:inline">{evaluation.college || '—'}</span>
                                    </p>
                                </div>
                                <div className="info-item"><p style={{ display: 'block', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: '#9ca3af', marginBottom: '2px' }}>Date of Activity</p><p style={{ fontSize: '13px', fontWeight: 700, margin: 0 }}>{formatDate(evaluation.date_of_activity)}</p></div>
                    </div>

                    <div>
                        <h4 style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#1e40af', marginBottom: '12px' }}>Evaluation Criteria</h4>
                        <div style={{ border: '1px solid #e5e7eb', borderRadius: '12px', overflow: 'hidden' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 60px', background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                                <div style={{ padding: '10px 16px', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280' }}>Criteria</div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: '#6b7280' }}>Score</div>
                            </div>
                            {criteriaLabels.map((label, idx) => {
                                const score = evaluation[`q${idx + 1}_score`];
                                const scoreColor = score >= 4 ? '#16a34a' : score >= 3 ? '#ca8a04' : '#ef4444';
                                return (
                                    <div key={label} style={{ display: 'grid', gridTemplateColumns: '1fr 60px', background: idx % 2 === 0 ? '#fff' : '#fafafa', borderBottom: idx < 6 ? '1px solid #f3f4f6' : 'none' }}>
                                                <div style={{ padding: '10px 16px', fontSize: '12px', color: '#374151' }}><span style={{ fontWeight: 700, color: '#9ca3af', marginRight: '8px' }}>{idx + 1}.</span>{label}</div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: '15px', fontWeight: 700, color: scoreColor }}>{score || '—'}</span></div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {evaluation.open_best && (
                                <div className="open-section"><p style={{ display: 'block', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>What they liked best about the activity</p><p style={{ background: '#eff6ff', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', margin: 0 }}>{evaluation.open_best}</p></div>
                    )}
                    {evaluation.open_suggestions && (
                                <div className="open-section"><p style={{ display: 'block', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>Suggestions to further improve</p><p style={{ background: '#eff6ff', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', margin: 0 }}>{evaluation.open_suggestions}</p></div>
                    )}
                    {evaluation.open_comments && (
                                <div className="open-section"><p style={{ display: 'block', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>Other comments</p><p style={{ background: '#eff6ff', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', margin: 0 }}>{evaluation.open_comments}</p></div>
                    )}
                </div>

                <div className="flex flex-shrink-0 gap-3 border-t border-gray-100 bg-gray-50/50 px-6 py-3">
                    <Button
                        variant="primary"
                        size="lg"
                        leftIcon={<Download size={16} />}
                        onClick={onPrint}
                        className="flex-1 !bg-gradient-to-r !from-blue-600 !to-blue-700 !shadow-lg !shadow-blue-500/20 hover:!shadow-blue-500/30"
                    >
                        Download PDF
                    </Button>
                    <Button variant="secondary" onClick={onClose}>Close</Button>
                </div>
            </div>
        </div>
);


const SQD_LABELS = [
    'SQD0. I am satisfied with the service that I availed.',
    'SQD1. I spent a reasonable amount of time for my transaction.',
    "SQD2. The office followed the transaction's requirements and steps based on the information provided.",
    "SQD3. The steps (including payment) I needed to do for my transaction were easy and simple.",
    "SQD4. I easily found information about my transaction from the office's website.",
    'SQD5. I paid a reasonable amount of fees for my transaction.',
    "SQD6. I am confident my online transaction was secure.",
    "SQD7. The office's online support was available, and (if asked questions) online support was quick to respond.",
    'SQD8. I got what I needed from the government office, or (if denied) denial of request was sufficiently explained to me.',
];

const CsmFeedbackModal = ({ feedback, ccQuestions, getCcAnswerText, onClose }: any) => (
    <div className="fixed inset-x-0 bottom-0 top-[3.15rem] md:bottom-3 md:top-[4.75rem] z-[70] flex items-start justify-center overflow-visible bg-black/30 md:bg-transparent p-1.5 md:px-3">
        <div className="flex h-full md:h-auto max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex-shrink-0 bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0a192f] md:from-blue-600 md:to-blue-800 px-3.5 py-2.5 md:px-5 md:py-4 text-white sm:px-6">
                <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                        <p className="text-[9px] md:text-[10px] uppercase tracking-widest text-purple-200 md:text-blue-200 mb-0.5 md:mb-1">Client Satisfaction Measurement</p>
                        <h3 className="text-sm md:text-lg font-extrabold leading-tight truncate">{feedback.service_availed || 'General Feedback'}</h3>
                        <p className="text-[11px] md:text-xs text-purple-200 md:text-blue-200 mt-0.5 md:mt-1 truncate">Anonymous Respondent</p>
                    </div>
                    <Button variant="ghost" size="sm" aria-label="Close CSM feedback modal" onClick={onClose} className="!bg-white/15 hover:!bg-white/25 !text-white !rounded-xl shrink-0"><X size={16} /></Button>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6">
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-[0.86fr_1.34fr]">
                    <div className="space-y-4">
                        <div className="rounded-xl border border-gray-200 bg-white p-4">
                            <p className="mb-3 text-[10px] font-bold uppercase tracking-wide text-gray-400">Respondent Details</p>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                                <div><p className="text-[10px] font-bold text-gray-400 uppercase">Client Type</p><p className="text-sm font-bold">{feedback.client_type || '-'}</p></div>
                                <div><p className="text-[10px] font-bold text-gray-400 uppercase">Sex</p><p className="text-sm font-bold">{feedback.sex || '-'}</p></div>
                                <div><p className="text-[10px] font-bold text-gray-400 uppercase">Age</p><p className="text-sm font-bold">{feedback.age || '-'}</p></div>
                                <div><p className="text-[10px] font-bold text-gray-400 uppercase">Date</p><p className="text-sm font-bold">{formatDate(feedback.created_at)}</p></div>
                                <div><p className="text-[10px] font-bold text-gray-400 uppercase">Region</p><p className="text-sm font-bold">{feedback.region || '-'}</p></div>
                                <div><p className="text-[10px] font-bold text-gray-400 uppercase">Service Availed</p><p className="text-sm font-bold">{feedback.service_availed || '-'}</p></div>
                            </div>
                        </div>

                        <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-4">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Citizen's Charter Questions</p>
                            <div className="mt-3 space-y-2">
                                {ccQuestions.map((item: any) => {
                                    const rawValue = feedback[item.key];
                                    const code = Number(rawValue);
                                    return (
                                        <div key={item.key} className="rounded-lg border border-gray-100 bg-white p-2.5">
                                            <p className="text-[11px] font-bold leading-snug text-gray-800">{item.question}</p>
                                            <p className="mt-1 text-[11px] leading-snug text-gray-700">{getCcAnswerText(item, rawValue)}</p>
                                            <p className="mt-1 text-[10px] text-gray-400">Response code: {Number.isFinite(code) && code > 0 ? code : 'N/A'}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-gray-400">Service Quality Dimensions</p>
                            <div className="overflow-hidden rounded-xl border border-gray-200">
                                <div className="grid grid-cols-[1fr_4rem] border-b border-gray-200 bg-gray-50">
                                    <div className="px-3 py-2 text-[10px] font-bold uppercase text-gray-500">Question</div>
                                    <div className="flex items-center justify-center text-[10px] font-bold text-gray-500">Score</div>
                                </div>
                                {SQD_LABELS.map((label, idx) => {
                                    const score = feedback[`sqd${idx}`];
                                    const scoreLabel = score === 0 ? 'N/A' : score;
                                    const scoreColor = score >= 4 ? '#16a34a' : score >= 3 ? '#ca8a04' : score > 0 ? '#ef4444' : '#9ca3af';
                                    return (
                                        <div key={label} className={`grid grid-cols-[1fr_4rem] ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'} border-b border-gray-100 last:border-0`}>
                                                            <div className="px-3 py-2 text-[11px] leading-snug text-gray-700">{label}</div>
                                            <div className="flex items-center justify-center"><span style={{ fontSize: '15px', fontWeight: 700, color: scoreColor }}>{scoreLabel}</span></div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {feedback.suggestions && (
                            <div>
                                <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-gray-400">Suggestions</p>
                                <p className="rounded-lg bg-blue-50 p-3 text-sm leading-relaxed text-gray-700">{feedback.suggestions}</p>
                            </div>
                        )}
                    </div>
                </div>

            </div>
            <div className="flex-shrink-0 border-t border-gray-100 bg-gray-50/50 px-5 py-3 sm:px-6">
                <Button variant="secondary" className="w-full" onClick={onClose}>Close</Button>
            </div>
        </div>
    </div>
);

const CareStaffFeedbackPage = ({ functions }: CareStaffFeedbackPageProps) => {
    const [showInsightsModal, setShowInsightsModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [simpleFeedbackDetail, setSimpleFeedbackDetail] = useState<any>(null);
    const [localViewingCSM, setLocalViewingCSM] = useState<any>(null);

    const {
        currentView,
        setCurrentView,
        eventFilter,
        setEventFilter,
        currentPage,
        setCurrentPage,
        feedbackPageSize,
        onFitFeedbackPageSize,
        feedbackTotal,
        items,
        rawEventData,
        loading,
        stats,
        viewingEval,
        setViewingEval,
        rawGeneralData,
        viewingCSM,
        setViewingCSM,
        printRef,
        criteriaLabels,
        ccQuestions,
        getCcAnswerText,
        getEventName,
        getEventRating,
        handleViewEvaluation,
        eventOptions,
        filteredEventRows,
        eventCriteriaStats,
        eventOpenText,
        handlePrintEval
    } = useCareStaffFeedback({ functions });

    const activeViewingCSM = viewingCSM || localViewingCSM;

    const visibleItems = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return items;
        return items.filter((item: any) =>
            String(item?.client_type || '').toLowerCase().includes(q)
            || String(item?.course || '').toLowerCase().includes(q)
            || String(item?.context || '').toLowerCase().includes(q)
            || String(item?.comment || '').toLowerCase().includes(q)
        );
    }, [items, searchTerm]);

    return (
        <div className={CARE_PAGE_SHELL_CLASS}>
            {/* Sapphire Hero Banner */}
            <div className="care-glass-sapphire bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0f2952] rounded-xl md:rounded-3xl px-3.5 py-2.5 sm:p-5 md:p-6 text-white shadow-sm border border-white/15 flex flex-wrap justify-between items-center gap-2.5 md:gap-4 shrink-0">
                <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-base sm:text-2xl font-extrabold tracking-tight text-white leading-tight truncate">
                            Feedback Center
                        </h1>
                        <span className="hidden md:inline-flex items-center rounded-full bg-white/12 border border-white/20 px-2.5 py-0.5 text-xs font-semibold text-blue-100 shrink-0 tabular-nums">
                            {stats.total} {stats.total === 1 ? 'Review' : 'Reviews'}
                        </span>
                    </div>
                    <p className="text-[11px] md:text-sm text-blue-100/80 mt-0.5 md:mt-1 font-medium truncate">
                        Review student satisfaction and feedback across campus activities and CSM.
                    </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={() => setShowInsightsModal(true)}
                        className="inline-flex items-center gap-1.5 md:gap-2 px-2.5 py-1.5 md:px-4 md:py-2 rounded-lg md:rounded-full bg-white/12 hover:bg-white/20 border border-white/25 text-white text-[10.5px] md:text-xs font-bold backdrop-blur-sm transition-all shadow-2xs shrink-0 whitespace-nowrap cursor-pointer"
                    >
                        <BarChart2 size={14} className="md:w-4 md:h-4" />
                        <span>View Insights</span>
                    </button>
                    <button
                        type="button"
                        disabled={items.length === 0}
                        className="inline-flex items-center gap-1.5 md:gap-2 px-2.5 py-1.5 md:px-4 md:py-2 rounded-lg md:rounded-full bg-white hover:bg-blue-50 border border-white/80 text-[#0a192f] text-[10.5px] md:text-xs font-bold transition-all shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed shrink-0 whitespace-nowrap cursor-pointer"
                        onClick={() => {
                            if (items.length === 0) return;
                            if (currentView === 'Events' && rawEventData.length > 0) {
                                const eventExportRows = filteredEventRows;
                                const headers = ['Sex', 'College', 'Event', 'Date of Activity', 'Avg Rating', 'Q1-Relevance', 'Q2-Quality', 'Q3-Timeliness', 'Q4-Management', 'Q5-Organization', 'Q6-Assessment', 'Q7-Facilitator', 'What They Liked Best', 'Suggestions', 'Other Comments', 'Submitted'];
                                const rows = eventExportRows.map(d => [d.sex || '', d.college || '', getEventName(d), d.date_of_activity || '', getEventRating(d) || '', d.q1_score || '', d.q2_score || '', d.q3_score || '', d.q4_score || '', d.q5_score || '', d.q6_score || '', d.q7_score || '', d.open_best || '', d.open_suggestions || '', d.open_comments || d.feedback || d.comments || '', formatDateTime(d.submitted_at || d.created_at)]);
                                exportToExcel(headers, rows, generateExportFilename('event_evaluations', 'xlsx').replace('.xlsx', ''));
                            } else if (currentView === 'General' && rawGeneralData.length > 0) {
                                const headers = ['Client Type', 'Sex', 'Age', 'Region', 'Service Availed', 'CC1', 'CC2', 'CC3', 'SQD0', 'SQD1', 'SQD2', 'SQD3', 'SQD4', 'SQD5', 'SQD6', 'SQD7', 'SQD8', 'Suggestions', 'Date'];
                                const rows = rawGeneralData.map(d => [d.client_type || '', d.sex || '', d.age || '', d.region || '', d.service_availed || '', d.cc1 || '', d.cc2 || '', d.cc3 || '', d.sqd0 ?? '', d.sqd1 ?? '', d.sqd2 ?? '', d.sqd3 ?? '', d.sqd4 ?? '', d.sqd5 ?? '', d.sqd6 ?? '', d.sqd7 ?? '', d.sqd8 ?? '', d.suggestions || '', formatDateTime(d.created_at)]);
                                exportToExcel(headers, rows, generateExportFilename('general_csm_feedback', 'xlsx').replace('.xlsx', ''));
                            } else {
                                const headers = ['Client Type', 'Sex', 'Age', 'Region', 'Service Availed', 'CC1', 'CC2', 'CC3', 'SQD0', 'SQD1', 'SQD2', 'SQD3', 'SQD4', 'SQD5', 'SQD6', 'SQD7', 'SQD8', 'Suggestions', 'Date'];
                                const rows = rawGeneralData.map(d => [d.client_type || '', d.sex || '', d.age || '', d.region || '', d.service_availed || '', d.cc1 || '', d.cc2 || '', d.cc3 || '', d.sqd0 ?? '', d.sqd1 ?? '', d.sqd2 ?? '', d.sqd3 ?? '', d.sqd4 ?? '', d.sqd5 ?? '', d.sqd6 ?? '', d.sqd7 ?? '', d.sqd8 ?? '', d.suggestions || '', formatDateTime(d.created_at)]);
                                exportToExcel(headers, rows, generateExportFilename('general_csm_feedback', 'xlsx').replace('.xlsx', ''));
                            }
                        }}
                    >
                        <Download size={14} className="md:w-4 md:h-4" />
                        <span>Export Excel</span>
                    </button>
                </div>
            </div>

            {/* Unified Pill-Tab, Search & Filter Toolbar Card */}
            <div className={`flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 ${CARE_TOOLBAR_CARD_CLASS}`}>
                <div className="max-md:grid max-md:grid-cols-2 max-md:gap-1 flex items-center gap-1.5 shrink-0">
                    <button
                        type="button"
                        onClick={() => {
                            setCurrentView('Events');
                            setSearchTerm('');
                        }}
                        className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-3 md:px-4 md:py-2 text-[11px] md:text-xs font-bold rounded-lg md:rounded-full border transition-all cursor-pointer ${
                            currentView === 'Events'
                                ? 'bg-[#0c2348] border-[#0c2348] text-white shadow-xs'
                                : 'border-transparent md:border-slate-200 bg-transparent md:bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                    >
                        <CalendarCheck size={14} className="shrink-0" />
                        <span>Events &amp; Activities</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setCurrentView('General');
                            setSearchTerm('');
                        }}
                        className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-3 md:px-4 md:py-2 text-[11px] md:text-xs font-bold rounded-lg md:rounded-full border transition-all cursor-pointer ${
                            currentView === 'General'
                                ? 'bg-[#0c2348] border-[#0c2348] text-white shadow-xs'
                                : 'border-transparent md:border-slate-200 bg-transparent md:bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                    >
                        <ClipboardList size={14} className="shrink-0" />
                        <span>General (CSM)</span>
                    </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2 min-w-0 flex-1">
                    <div className="relative flex-1 min-w-0 sm:max-w-xs">
                        <Search size={13} className="pointer-events-none absolute left-2.5 md:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={currentView === 'Events' ? 'Search event, program, or comment...' : 'Search client type, service, or feedback...'}
                            aria-label="Search feedback"
                            className="w-full rounded-lg md:rounded-full border border-slate-200 bg-slate-50/70 md:bg-white pl-7 md:pl-9 pr-7 py-1 md:py-1.5 text-[11px] md:text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                aria-label="Clear feedback search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                                <X size={12} />
                            </button>
                        )}
                    </div>

                    {currentView === 'Events' ? (
                        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                            <label htmlFor="event-feedback-filter" className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                                Filter by Event
                            </label>
                            <select
                                id="event-feedback-filter"
                                value={eventFilter}
                                onChange={(e) => setEventFilter(e.target.value)}
                                className="w-full sm:w-64 max-sm:flex-1 max-sm:min-w-0 px-2.5 py-1 md:px-3.5 md:py-1.5 rounded-lg md:rounded-full border border-slate-200 bg-slate-50/70 md:bg-white text-[11px] md:text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                            >
                                {eventOptions.map((name) => (
                                    <option key={name} value={name}>
                                        {name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    ) : (
                        <span className="hidden md:inline-flex items-center rounded-full bg-slate-100/90 border border-slate-200/80 px-3 py-1 text-xs font-bold text-[#0c2348] tabular-nums shrink-0">
                            Avg {stats.avg} ★ · {feedbackTotal} {feedbackTotal === 1 ? 'submission' : 'submissions'}
                        </span>
                    )}
                </div>
            </div>

            {/* Unified Multi-Column Vertically Aligned List */}
            <CareUnifiedList
                ariaLabel="Feedback submissions list"
                onFitPageSize={onFitFeedbackPageSize}
                columns={
                    currentView === 'Events'
                        ? [
                              { key: 'context', label: 'Event / Activity' },
                              { key: 'program', label: 'Program' },
                              { key: 'date', label: 'Submitted' },
                              { key: 'rating', label: 'Rating', align: 'right' }
                          ]
                        : [
                              { key: 'client_type', label: 'Client Type' },
                              { key: 'service', label: 'Service Availed' },
                              { key: 'date', label: 'Submitted' },
                              { key: 'rating', label: 'Rating', align: 'right' }
                          ]
                }
                isLoading={loading}
                loadingText="Loading feedback..."
                isEmpty={visibleItems.length === 0}
                emptyIcon={<Star size={22} />}
                emptyTitle="No feedback found for this category."
                pagination={{
                    page: currentPage,
                    pageSize: feedbackPageSize ?? FEEDBACK_PAGE_SIZE,
                    total: searchTerm.trim() ? visibleItems.length : feedbackTotal,
                    itemLabel: 'reviews',
                    isLoading: loading,
                    onPageChange: setCurrentPage
                }}
            >
                {visibleItems.map((item: any) => {
                    const rawEvent = currentView === 'Events' ? rawEventData.find((d: any) => d.id === item.id) : null;
                    const rawGeneral = currentView === 'General' ? rawGeneralData.find((d: any) => d.id === item.id) : null;
                    const resolvedCourse = item.course || rawEvent?.college || '';
                    const resolvedClientType = item.client_type || rawGeneral?.client_type || 'Student';

                    const ratingCell = {
                        content: (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[10.5px] md:text-[11px] font-bold text-amber-700 tabular-nums">
                                <Star size={11} fill="currentColor" className="text-amber-500 shrink-0" />
                                {Number(item.rating || 0).toFixed(Number.isInteger(Number(item.rating)) ? 0 : 1)} / 5
                            </span>
                        ),
                        isStatus: true,
                        align: 'right' as const
                    };

                    return (
                        <CareUnifiedListRow
                            key={item.id}
                            leading={currentView === 'Events' ? <CalendarCheck size={15} /> : <ClipboardList size={15} />}
                            cells={
                                currentView === 'Events'
                                    ? [
                                          { content: item.context || 'Event' },
                                          {
                                              content: formatShortProgram(resolvedCourse),
                                              title: resolvedCourse || undefined,
                                              mobileLabel: 'Program',
                                              className: 'whitespace-nowrap'
                                          },
                                          { content: formatDate(item.date), mobileLabel: 'Submitted', className: 'whitespace-nowrap tabular-nums' },
                                          ratingCell
                                      ]
                                    : [
                                          { content: resolvedClientType, className: 'whitespace-nowrap' },
                                          { content: item.context || 'General', mobileLabel: 'Service' },
                                          { content: formatDate(item.date), mobileLabel: 'Submitted', className: 'whitespace-nowrap tabular-nums' },
                                          ratingCell
                                      ]
                            }
                            onClick={() => {
                                if (currentView === 'Events') {
                                    if (item.hasEvaluation) {
                                        handleViewEvaluation(item.id);
                                    } else {
                                        setSimpleFeedbackDetail(item);
                                    }
                                    return;
                                }
                                if (rawGeneral) {
                                    setViewingCSM(rawGeneral);
                                    setLocalViewingCSM(rawGeneral);
                                } else {
                                    setSimpleFeedbackDetail(item);
                                }
                            }}
                        />
                    );
                })}
            </CareUnifiedList>

            {/* Tucked Insights & Ratings Breakdown Modal */}
            <Modal
                open={showInsightsModal}
                onClose={() => setShowInsightsModal(false)}
                title={currentView === 'Events' ? 'Event Feedback Ratings & Qualitative Insights' : 'General (CSM) Rating Insights'}
                anchorId="staff-content-region"
                size="xl"
                footer={
                    <div className="flex justify-end">
                        <Button variant="secondary" onClick={() => setShowInsightsModal(false)}>Close</Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 md:gap-4">
                        <Card className="!rounded-2xl !border-slate-200/80 flex flex-col items-center justify-center text-center">
                            <CardContent className="flex flex-col items-center justify-center p-4 md:p-5">
                                <h3 className="text-3xl md:text-5xl font-extrabold text-slate-900 mb-1.5 leading-none tabular-nums">{stats.avg}</h3>
                                <div className="flex items-center gap-0.5 mb-1.5">
                                    {[1, 2, 3, 4, 5].map(n => (
                                        <Star
                                            key={n}
                                            size={14}
                                            fill={n <= Math.round(stats.avg) ? 'currentColor' : 'none'}
                                            className={`w-3.5 h-3.5 md:w-4 md:h-4 ${n <= Math.round(stats.avg) ? 'text-amber-500' : 'text-slate-300'}`}
                                        />
                                    ))}
                                </div>
                                <p className="text-[10px] md:text-xs text-slate-500 uppercase font-bold tracking-wider">Average Rating</p>
                                <span className="text-[11px] font-bold text-slate-500 mt-1 tabular-nums">
                                    {stats.total} {stats.total === 1 ? 'review' : 'reviews'}
                                </span>
                            </CardContent>
                        </Card>

                        <Card className="lg:col-span-3 !rounded-2xl !border-slate-200/80 flex items-end gap-4 h-40">
                            <CardContent className="flex items-end gap-2 md:gap-4 w-full h-full p-4 md:p-6">
                                {RATING_VALUES.map((rating, idx) => {
                                    const count = stats.distribution[idx];
                                    const pct = stats.total ? (count / stats.total) * 100 : 0;
                                    return (
                                        <div key={rating} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                                            <span className="text-[10px] font-bold text-slate-500 leading-none tabular-nums">{count}</span>
                                            <div
                                                className="w-full bg-blue-500/20 hover:bg-blue-500/35 border-t border-blue-400/40 rounded-t-xl relative group transition-all duration-300"
                                                style={{ height: `${pct}%`, minHeight: '6px' }}
                                            />
                                            <span className="inline-flex items-center gap-0.5 text-[10px] md:text-xs font-bold text-slate-700 whitespace-nowrap">
                                                {idx + 1}
                                                <Star size={11} className="text-amber-500" />
                                            </span>
                                        </div>
                                    );
                                })}
                            </CardContent>
                        </Card>
                    </div>

                    {currentView === 'Events' && (
                        <>
                            <Card className="!rounded-2xl !border-slate-200/80 overflow-hidden">
                                <CardHeader className="!border-slate-200/60 bg-slate-50/50 !py-3.5 !px-5">
                                    <CardTitle className="text-xs md:text-sm font-bold text-slate-900">
                                        Likert Criteria Statistics {eventFilter !== 'All Events' ? `(${eventFilter})` : ''}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="!p-0 md:!p-4">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead className="bg-slate-50/80 text-[10px] md:text-[11px] font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200/60">
                                                <tr>
                                                    <th className="text-left px-3 md:px-4 py-2 md:py-3">Criteria</th>
                                                    <th className="text-left px-3 md:px-4 py-2 md:py-3">Mean</th>
                                                    <th className="text-left px-3 md:px-4 py-2 md:py-3">Responses</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {eventCriteriaStats.map((row) => (
                                                    <tr key={row.label}>
                                                        <td className="px-3 py-2 text-[11px] md:text-xs text-gray-700">{row.label}</td>
                                                        <td className="px-3 py-2 text-[11px] md:text-xs font-bold text-gray-900">{row.mean ?? '-'}</td>
                                                        <td className="px-3 py-2 text-[11px] md:text-xs text-gray-600">{row.responses}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardContent>
                            </Card>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4">
                                <Card className="!rounded-2xl !border-slate-200/80">
                                    <CardContent className="space-y-2 max-h-44 overflow-y-auto p-4">
                                        <CardTitle className="text-xs mb-2">What they liked best</CardTitle>
                                        {eventOpenText.best.length === 0 && <p className="text-xs text-gray-400">No responses.</p>}
                                        {eventOpenText.best.slice(0, 8).map((r: any) => (
                                            <div key={r.id} className="text-xs bg-blue-50 rounded-lg p-2 text-gray-700">{r.open_best}</div>
                                        ))}
                                    </CardContent>
                                </Card>
                                <Card className="!rounded-2xl !border-slate-200/80">
                                    <CardContent className="space-y-2 max-h-44 overflow-y-auto p-4">
                                        <CardTitle className="text-xs mb-2">Suggestions</CardTitle>
                                        {eventOpenText.suggestions.length === 0 && <p className="text-xs text-gray-400">No responses.</p>}
                                        {eventOpenText.suggestions.slice(0, 8).map((r: any) => (
                                            <div key={r.id} className="text-xs bg-blue-50 rounded-lg p-2 text-gray-700">{r.open_suggestions}</div>
                                        ))}
                                    </CardContent>
                                </Card>
                                <Card className="!rounded-2xl !border-slate-200/80">
                                    <CardContent className="space-y-2 max-h-44 overflow-y-auto p-4">
                                        <CardTitle className="text-xs mb-2">Other comments</CardTitle>
                                        {eventOpenText.comments.length === 0 && <p className="text-xs text-gray-400">No responses.</p>}
                                        {eventOpenText.comments.slice(0, 8).map((r: any) => (
                                            <div key={r.id} className="text-xs bg-blue-50 rounded-lg p-2 text-gray-700">{r.open_comments || r.feedback || r.comments}</div>
                                        ))}
                                    </CardContent>
                                </Card>
                            </div>
                        </>
                    )}
                </div>
            </Modal>

            {/* Fallback Anchored Detail Modal for Simple Event/Feedback Rows */}
            <Modal
                open={Boolean(simpleFeedbackDetail)}
                onClose={() => setSimpleFeedbackDetail(null)}
                title="Feedback Details"
                anchorId="staff-content-region"
                size="lg"
                footer={
                    <div className="flex justify-end">
                        <Button variant="secondary" onClick={() => setSimpleFeedbackDetail(null)}>Close</Button>
                    </div>
                }
            >
                {simpleFeedbackDetail && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <CareDetailField
                                label={currentView === 'Events' ? 'Program' : 'Client Type'}
                                value={currentView === 'Events' ? (simpleFeedbackDetail.course || '—') : (simpleFeedbackDetail.client_type || 'Student')}
                            />
                            <CareDetailField label="Date Submitted" value={formatDate(simpleFeedbackDetail.date)} />
                            <CareDetailField label="Rating" value={`${simpleFeedbackDetail.rating ?? 0} / 5`} />
                        </div>
                        <CareDetailField label="Activity / Service Context" value={simpleFeedbackDetail.context} />
                        <CareDetailSection title="Feedback & Comments">
                            <p className="whitespace-pre-wrap text-xs md:text-sm text-slate-700">
                                {simpleFeedbackDetail.comment || 'No written comment submitted.'}
                            </p>
                        </CareDetailSection>
                    </div>
                )}
            </Modal>

            {/* View Evaluation Form Modal */}
            {viewingEval && (
                <EvaluationFormModal
                    evaluation={viewingEval}
                    printRef={printRef}
                    criteriaLabels={criteriaLabels}
                    onPrint={handlePrintEval}
                    onClose={() => setViewingEval(null)}
                />
            )}

            {/* View CSM General Feedback Modal */}
            {activeViewingCSM && (
                <CsmFeedbackModal
                    feedback={activeViewingCSM}
                    ccQuestions={ccQuestions}
                    getCcAnswerText={getCcAnswerText}
                    onClose={() => {
                        setViewingCSM(null);
                        setLocalViewingCSM(null);
                    }}
                />
            )}
        </div>
    );
};

export default CareStaffFeedbackPage;





