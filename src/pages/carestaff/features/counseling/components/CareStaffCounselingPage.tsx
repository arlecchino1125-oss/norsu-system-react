import React, { useState, useEffect, useCallback, useRef } from 'react';
import { m } from 'framer-motion';
import {
    Calendar,
    CheckCircle,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    ClipboardList,
    Clock,
    Eye,
    FileText,
    Filter,
    MoreHorizontal,
    MoreVertical,
    Search,
    Send,
    User,
    Users,
    X,
    XCircle
} from 'lucide-react';

import {
    COUNSELING_STATUS,
    getCounselingScheduledDate,
    isCareStaffCounselingApprovable,
    isCareStaffCounselingSchedulable,
    isCounselingAwaitingCare,
    isCounselingAwaitingDept,
    isCounselingCalendarVisible,
    isCounselingReturnedToCare,
    isCounselingSessionDone,
    isCounselingReschedulable
} from '../../../../../utils/workflow';
import {
    getCounselingStatusLabel,
    getCounselingStatusTone
} from '../../../../../utils/counselingStatusMeta';
import { toTitleCase } from '../../../../../utils/formatters';
import { Button } from '../../../../../components/ui/Button';
import CalendarView from '../../../../../components/CalendarView';
import CounselingEvaluationsList from './CounselingEvaluationsList';
import CounselingEvaluationFormModal from './CounselingEvaluationFormModal';
import CounselingScheduleModal from './CounselingScheduleModal';
import CounselingCompleteModal from './CounselingCompleteModal';
import CounselingOutcomeMenu from './CounselingOutcomeMenu';
import { usePermissions } from '../../../../../hooks/usePermissions';
import {
    getCounselingEvaluations,
    getGlobalEvaluationForm,
    type CounselingEvaluationQuestion,
    type CounselingEvaluationResponse
} from '../counselingEvaluationService';
import { useCareStaffCounseling } from '../hooks/useCareStaffCounseling';
import { COUNSELING_REQUESTS_PAGE_SIZE } from '../counselingData';
import { abbreviateCourseName } from '../../population/utils';

interface CareStaffCounselingPageProps {
    functions: any;
    refreshSignal?: number;
}

const getInitials = (name?: string | null) => {
    if (!name) return 'ST';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'ST';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const parseMobileCourseYear = (courseYear?: string | null): { shortCourse: string; yearLabel: string } => {
    const raw = String(courseYear || '').trim();
    if (!raw || raw === '—' || raw === '-') return { shortCourse: '', yearLabel: '' };
    const match = raw.match(/^(.*?)\s*[-–·]\s*((?:1st|2nd|3rd|4th|5th|6th|\d+)\s*(?:Year|Yr)?.*)$/i);
    if (match) {
        return {
            shortCourse: abbreviateCourseName(match[1].trim()),
            yearLabel: match[2].trim()
        };
    }
    return { shortCourse: abbreviateCourseName(raw), yearLabel: '' };
};

const COUNSELING_TAB_ACTIVE_STYLES: Record<string, { pill: string; badge: string }> = {
    [COUNSELING_STATUS.SUBMITTED]: {
        pill: 'bg-amber-50 text-amber-700 border-amber-200 shadow-xs',
        badge: 'bg-amber-100 text-amber-800'
    },
    [COUNSELING_STATUS.APPROVED]: {
        pill: 'bg-blue-50 text-blue-700 border-blue-200 shadow-xs',
        badge: 'bg-blue-100 text-blue-800'
    },
    [COUNSELING_STATUS.RETURNED_TO_CARE]: {
        pill: 'bg-orange-50 text-orange-700 border-orange-200 shadow-xs',
        badge: 'bg-orange-100 text-orange-800'
    },
    [COUNSELING_STATUS.REFERRED]: {
        pill: 'bg-purple-600 text-white border-purple-600 shadow-xs',
        badge: 'bg-purple-800 text-white'
    },
    [COUNSELING_STATUS.STAFF_SCHEDULED]: {
        pill: 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-xs',
        badge: 'bg-indigo-100 text-indigo-800'
    },
    [COUNSELING_STATUS.SCHEDULED]: {
        pill: 'bg-sky-50 text-sky-700 border-sky-200 shadow-xs',
        badge: 'bg-sky-100 text-sky-800'
    },
    [COUNSELING_STATUS.COMPLETED]: {
        pill: 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-xs',
        badge: 'bg-emerald-100 text-emerald-800'
    },
    [COUNSELING_STATUS.COUNSELED]: {
        pill: 'bg-teal-50 text-teal-700 border-teal-200 shadow-xs',
        badge: 'bg-teal-100 text-teal-800'
    },
    [COUNSELING_STATUS.MONITORING]: {
        pill: 'bg-violet-50 text-violet-700 border-violet-200 shadow-xs',
        badge: 'bg-violet-100 text-violet-800'
    },
    [COUNSELING_STATUS.SUBJECT_FOR_2ND_COUNSELING]: {
        pill: 'bg-rose-50 text-rose-700 border-rose-200 shadow-xs',
        badge: 'bg-rose-100 text-rose-800'
    },
    [COUNSELING_STATUS.RESCHEDULED]: {
        pill: 'bg-cyan-50 text-cyan-700 border-cyan-200 shadow-xs',
        badge: 'bg-cyan-100 text-cyan-800'
    }
};

const staggerContainer = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: { staggerChildren: 0.04 }
    }
};

const itemReveal = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { duration: 0.2 } }
};

const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
    });
};

const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString(undefined, {
        dateStyle: 'medium'
    });
};

/** Detail modal for viewing Referral or Self-Referral form */
const CounselingDetailModal = ({
    request,
    view,
    setFormModalView,
    onClose,
    onSchedule,
    onReschedule,
    onComplete,
    onDownloadReferral
}: any) => (
    <m.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto"
        onClick={onClose}
    >
        <m.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white rounded-2xl md:rounded-[2.5rem] shadow-2xl border border-slate-100 max-w-2xl w-full my-4 md:my-8 overflow-hidden relative text-left"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="p-4 sm:p-6 md:p-8 max-h-[82vh] md:max-h-[80vh] overflow-y-auto custom-scrollbar">
                {view === 'referral' && request.referred_by ? (
                    /* Department Referral Form view */
                    <>
                        <div className="flex justify-between items-start gap-2 mb-4 md:mb-6">
                            <div>
                                <h3 className="font-extrabold text-base sm:text-xl md:text-2xl text-slate-900 tracking-tight">REFERRAL FORM</h3>
                                <p className="text-xs md:text-sm font-medium text-purple-600 mt-0.5 md:mt-1">College/Department Referral for Counseling</p>
                                <p className="text-[10.5px] md:text-xs text-slate-400 mt-0.5 md:mt-1 font-medium">Forwarded: {formatDateTime(request.created_at)}</p>
                            </div>
                            <div className="flex items-center gap-2 md:gap-3 shrink-0">
                                <span className={`px-2.5 py-1 md:px-4 md:py-1.5 rounded-full text-[9.5px] md:text-xs font-black uppercase tracking-wider ${getCounselingStatusTone(request.status)}`}>{getCounselingStatusLabel(request.status)}</span>
                                <Button variant="ghost" size="sm" onClick={onClose} className="text-xl w-8 h-8 md:w-10 md:h-10 rounded-full hover:bg-slate-100/50 text-slate-400 shrink-0"><XCircle size={20} /></Button>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 md:gap-5 mb-4 md:mb-8 bg-slate-50/50 p-3.5 md:p-6 rounded-xl md:rounded-[2rem] border border-slate-100/60">
                            <div><p className="block text-[9.5px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 md:mb-1.5">Student</p><p className="text-xs md:text-base text-slate-800 font-bold">{toTitleCase(request.student_name, '—')}</p></div>
                            <div><p className="block text-[9.5px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 md:mb-1.5">Course & Year</p><p className="text-xs md:text-base text-slate-800 font-bold">{request.course_year || '—'}</p></div>
                            <div><p className="block text-[9.5px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 md:mb-1.5">Referred By</p><p className="text-xs md:text-base text-slate-800 font-bold">{request.referred_by || '—'}</p></div>
                            <div><p className="block text-[9.5px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 md:mb-1.5">Contact</p><p className="text-xs md:text-base text-slate-800 font-bold">{request.contact_number || 'N/A'}</p></div>
                        </div>
                        <div className="mb-4 md:mb-6">
                            <p className="block text-[10px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 md:mb-2">Reason for Referral</p>
                            <div className="w-full bg-slate-50 border border-slate-200/60 rounded-xl md:rounded-[1.5rem] p-3.5 md:p-5 text-xs md:text-sm font-medium text-slate-700 shadow-inner">{request.reason_for_referral || 'No reasons specified.'}</div>
                        </div>
                        <div className="mb-4 md:mb-6">
                            <p className="block text-[10px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 md:mb-2">Initial Actions Taken by Department</p>
                            <div className="w-full bg-slate-50 border border-slate-200/60 rounded-xl md:rounded-[1.5rem] p-3.5 md:p-5 text-xs md:text-sm font-medium text-slate-700 shadow-inner">{request.personal_actions_taken || 'None reported.'}</div>
                        </div>
                        {getCounselingScheduledDate(request) && (
                            <div className="bg-indigo-50 p-3.5 md:p-5 rounded-xl md:rounded-[1.5rem] border border-indigo-100 flex gap-3 md:gap-4 items-center mb-4 md:mb-6">
                                <Calendar size={20} className="text-indigo-600 shrink-0" />
                                <div><p className="text-[10px] md:text-xs font-bold text-indigo-400 uppercase tracking-widest mb-0.5">Scheduled Session</p><p className="text-xs md:text-base font-bold text-indigo-900">{new Date(getCounselingScheduledDate(request) as string).toLocaleString()}</p></div>
                            </div>
                        )}
                        {request.resolution_notes && (
                            <div className="bg-emerald-50 p-3.5 md:p-5 rounded-xl md:rounded-[1.5rem] border border-emerald-100 mb-4 md:mb-6">
                                <p className="text-[10px] md:text-xs font-bold text-emerald-600 uppercase tracking-widest mb-1.5 md:mb-2">Resolution Notes</p>
                                <p className="text-xs md:text-sm font-medium text-emerald-900 leading-relaxed">{request.resolution_notes}</p>
                            </div>
                        )}
                        <div className="flex flex-col sm:flex-row gap-2 md:gap-3">
                            <Button variant="secondary" size="md" onClick={() => onDownloadReferral(request)} leftIcon={<FileText size={15} />} className="flex-1 rounded-xl md:rounded-2xl text-xs md:text-sm">
                                Download Referral PDF
                            </Button>
                            <Button variant="secondary" size="md" onClick={() => setFormModalView('student')} leftIcon={<FileText size={15} />} className="flex-1 rounded-xl md:rounded-2xl bg-purple-50 text-purple-700 hover:bg-purple-100 hover:text-purple-800 text-xs md:text-sm">
                                View Student Form
                            </Button>
                        </div>
                    </>
                ) : (
                    /* Student Self-Referral Form view */
                    <>
                        <div className="flex justify-between items-start gap-2 mb-4 md:mb-6">
                            <div>
                                <h3 className="font-extrabold text-base sm:text-xl md:text-2xl text-slate-900 tracking-tight">SELF-REFERRAL FORM</h3>
                                <p className="text-xs md:text-sm font-medium text-purple-600 mt-0.5 md:mt-1">Student Request for Counseling</p>
                                <p className="text-[10.5px] md:text-xs text-slate-400 mt-0.5 md:mt-1 font-medium">Submitted: {formatDateTime(request.created_at)}</p>
                            </div>
                            <div className="flex items-center gap-2 md:gap-3 shrink-0">
                                <span className={`px-2.5 py-1 md:px-4 md:py-1.5 rounded-full text-[9.5px] md:text-xs font-black uppercase tracking-wider ${getCounselingStatusTone(request.status)}`}>{getCounselingStatusLabel(request.status)}</span>
                                <Button variant="ghost" size="sm" onClick={onClose} className="text-xl w-8 h-8 md:w-10 md:h-10 rounded-full hover:bg-slate-100/50 text-slate-400 shrink-0"><XCircle size={20} /></Button>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 md:gap-5 mb-4 md:mb-8 bg-slate-50/50 p-3.5 md:p-6 rounded-xl md:rounded-[2rem] border border-slate-100/60">
                            <div><p className="block text-[9.5px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 md:mb-1.5">Student</p><p className="text-xs md:text-base text-slate-800 font-bold">{toTitleCase(request.student_name, '—')}</p></div>
                            <div><p className="block text-[9.5px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 md:mb-1.5">Course & Year</p><p className="text-xs md:text-base text-slate-800 font-bold">{request.course_year || '—'}</p></div>
                            <div className="col-span-full"><p className="block text-[9.5px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 md:mb-1.5">Contact</p><p className="text-xs md:text-base text-slate-800 font-bold">{request.contact_number || 'N/A'}</p></div>
                        </div>
                        <div className="mb-4 md:mb-6">
                            <p className="block text-[10px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 md:mb-2">Reason</p>
                            <div className="w-full bg-slate-50 border border-slate-200/60 rounded-xl md:rounded-[1.5rem] p-3.5 md:p-5 text-xs md:text-sm font-medium text-slate-700 shadow-inner">{request.reason_for_referral || request.description || 'No reasons specified.'}</div>
                        </div>
                        <div className="mb-4 md:mb-6">
                            <p className="block text-[10px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 md:mb-2">Personal Actions Taken</p>
                            <div className="w-full bg-slate-50 border border-slate-200/60 rounded-xl md:rounded-[1.5rem] p-3.5 md:p-5 text-xs md:text-sm font-medium text-slate-700 shadow-inner">{request.personal_actions_taken || 'None reported.'}</div>
                        </div>
                        <div className="mb-4 md:mb-8">
                            <p className="block text-[10px] md:text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 md:mb-2">Duration of Concern</p>
                            <div className="w-full bg-slate-50 border border-slate-200/60 rounded-xl md:rounded-[1.5rem] p-3.5 md:p-5 text-xs md:text-sm font-medium text-slate-700 shadow-inner">{request.date_duration_of_concern || 'Not specified.'}</div>
                        </div>
                        {getCounselingScheduledDate(request) && (
                            <div className="bg-indigo-50 p-3.5 md:p-5 rounded-xl md:rounded-[1.5rem] border border-indigo-100 flex gap-3 md:gap-4 items-center mb-4 md:mb-6">
                                <Calendar size={20} className="text-indigo-600 shrink-0" />
                                <div><p className="text-[10px] md:text-xs font-bold text-indigo-400 uppercase tracking-widest mb-0.5">Scheduled Session</p><p className="text-xs md:text-base font-bold text-indigo-900">{new Date(getCounselingScheduledDate(request) as string).toLocaleString()}</p></div>
                            </div>
                        )}
                        {request.resolution_notes && (
                            <div className="bg-emerald-50 p-3.5 md:p-5 rounded-xl md:rounded-[1.5rem] border border-emerald-100 mb-4 md:mb-6">
                                <p className="text-[10px] md:text-xs font-bold text-emerald-600 uppercase tracking-widest mb-1.5 md:mb-2">Resolution Notes</p>
                                <p className="text-xs md:text-sm font-medium text-emerald-900 leading-relaxed">{request.resolution_notes}</p>
                            </div>
                        )}
                        {request.referred_by && (
                            <Button variant="secondary" size="md" onClick={() => setFormModalView('referral')} leftIcon={<FileText size={15} />} className="w-full mt-1 md:mt-2 rounded-xl md:rounded-2xl bg-purple-50 text-purple-700 hover:bg-purple-100 text-xs md:text-sm">
                                View Referral Form
                            </Button>
                        )}
                    </>
                )}
            </div>
            {/* Action buttons */}
            <div className="p-3.5 sm:p-5 md:p-6 border-t border-slate-200/60 flex flex-wrap gap-2.5 md:gap-4 bg-slate-50/80 rounded-b-2xl md:rounded-b-[2.5rem]">
                {isCareStaffCounselingSchedulable(request.status) && (
                    <Button variant="primary" size="md" onClick={() => onSchedule(request)} className="flex-1 rounded-xl md:rounded-[1.5rem] shadow-md shadow-purple-500/20 text-xs md:text-sm">Schedule Session</Button>
                )}
                {isCounselingReschedulable(request.status) && (
                    <Button variant="secondary" size="md" onClick={() => onReschedule(request)} className="flex-1 rounded-xl md:rounded-[1.5rem] bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 text-xs md:text-sm">Reschedule Session</Button>
                )}
                {(request.status === COUNSELING_STATUS.SCHEDULED || request.status === COUNSELING_STATUS.STAFF_SCHEDULED || request.status === COUNSELING_STATUS.RESCHEDULED) && (
                    <Button variant="primary" size="md" onClick={() => onComplete(request)} className="flex-1 rounded-xl md:rounded-[1.5rem] bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-500/20 text-xs md:text-sm">Mark as Complete</Button>
                )}
                <Button variant="secondary" size="md" onClick={onClose} className="flex-1 rounded-xl md:rounded-[1.5rem] bg-white border-slate-200 hover:bg-slate-100 text-xs md:text-sm">Close Form</Button>
            </div>
        </m.div>
    </m.div>
);

const CareStaffCounselingPage = ({ functions, refreshSignal = 0 }: CareStaffCounselingPageProps) => {
    const {
        handleViewProfile,
        showToastMessage,
        counselingReqs,
        counselingTotal,
        counselingCounts,
        currentPage,
        setCurrentPage,
        loading,
        counselingTab,
        setCounselingTab,
        isRefreshingData,
        viewFormReq,
        setViewFormReq,
        showCounselingFormModal,
        setShowCounselingFormModal,
        formModalView,
        setFormModalView,
        showScheduleModal,
        setShowScheduleModal,
        scheduleData,
        setScheduleData,
        selectedApp,
        setSelectedApp,
        isSchedulingSession,
        showCompleteModal,
        setShowCompleteModal,
        completionForm,
        setCompletionForm,
        isCompletingSession,
        handleApproveRequest,
        handleSetOutcome,
        handleRescheduleSession,
        handleScheduleFollowUp,
        handleScheduleSubmit,
        handleCompleteSession,
        handleDownloadReferralForm,
        totalRequestCount,
        visibleCounselingReqs
    } = useCareStaffCounseling({ functions, refreshSignal });

    const permissionsHook = usePermissions();
    const canManageOutcome = typeof permissionsHook.canPerformAction === 'function'
        ? permissionsHook.canPerformAction('manage_counseling_outcome')
        : Boolean(permissionsHook.getPermissionAccessState?.('action', 'manage_counseling_outcome')?.isAllowed);
    const canManageCounseling = typeof permissionsHook.canAccessFeature === 'function'
        ? permissionsHook.canAccessFeature('counseling')
        : Boolean(permissionsHook.getPermissionAccessState?.('feature', 'counseling')?.isAllowed);

    // Evaluations State
    const [evaluations, setEvaluations] = useState<CounselingEvaluationResponse[]>([]);
    const [evaluationQuestions, setEvaluationQuestions] = useState<CounselingEvaluationQuestion[]>([]);
    const [hasEvaluationForm, setHasEvaluationForm] = useState(false);
    const [evaluationsLoading, setEvaluationsLoading] = useState(false);
    const [evaluationsError, setEvaluationsError] = useState(false);
    const [showEvaluationBuilder, setShowEvaluationBuilder] = useState(false);

    // Schedule modal mode (new session vs reschedule vs follow-up)
    const [scheduleModalMode, setScheduleModalMode] = useState<'schedule' | 'reschedule' | 'follow_up'>('schedule');

    // Context / Outcome Menu state
    const [outcomeMenuTarget, setOutcomeMenuTarget] = useState<any>(null);
    const [outcomeMenuPosition, setOutcomeMenuPosition] = useState<{ x: number; y: number } | null>(null);
    const longPressTimerRef = useRef<any>(null);

    // Mobile UX state (collapsible pipeline summary & quick search)
    const [isMobileHeroSummaryOpen, setIsMobileHeroSummaryOpen] = useState(false);
    const [mobileSearchTerm, setMobileSearchTerm] = useState('');

    // Horizontal Scroll & Drag state for Counseling Tabs
    const tabsContainerRef = useRef<HTMLDivElement | null>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [isPointerDown, setIsPointerDown] = useState(false);
    const pointerStartX = useRef(0);
    const pointerStartScrollLeft = useRef(0);
    const hasDragged = useRef(false);

    const updateScrollButtons = useCallback(() => {
        const el = tabsContainerRef.current;
        if (!el) return;
        const { scrollLeft, scrollWidth, clientWidth } = el;
        setCanScrollLeft(scrollLeft > 6);
        setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 6);
    }, []);

    useEffect(() => {
        updateScrollButtons();
        const el = tabsContainerRef.current;
        if (!el) return;

        const handleResize = () => updateScrollButtons();
        window.addEventListener('resize', handleResize);
        el.addEventListener('scroll', updateScrollButtons, { passive: true });

        // Check on layout settle
        const timeout = setTimeout(updateScrollButtons, 150);

        return () => {
            clearTimeout(timeout);
            window.removeEventListener('resize', handleResize);
            el.removeEventListener('scroll', updateScrollButtons);
        };
    }, [updateScrollButtons, counselingTab]);

    // Auto-scroll active tab into view smoothly when counselingTab changes
    useEffect(() => {
        const el = tabsContainerRef.current;
        if (!el) return;
        const activeTabEl = el.querySelector<HTMLElement>('[data-active="true"]');
        if (activeTabEl && typeof activeTabEl.scrollIntoView === 'function') {
            activeTabEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
    }, [counselingTab]);

    const handleScrollTabs = (direction: 'left' | 'right') => {
        const el = tabsContainerRef.current;
        if (!el) return;
        const scrollAmount = Math.max(180, el.clientWidth * 0.65);
        if (typeof el.scrollBy === 'function') {
            el.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth'
            });
        } else {
            el.scrollLeft += direction === 'left' ? -scrollAmount : scrollAmount;
        }
    };

    const handleTabsWheel = (e: React.WheelEvent<HTMLDivElement>) => {
        const el = tabsContainerRef.current;
        if (!el) return;
        if (e.deltaY !== 0) {
            el.scrollLeft += e.deltaY;
            updateScrollButtons();
        }
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return;
        const el = tabsContainerRef.current;
        if (!el) return;
        setIsPointerDown(true);
        hasDragged.current = false;
        pointerStartX.current = e.clientX;
        pointerStartScrollLeft.current = el.scrollLeft;
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isPointerDown) return;
        const el = tabsContainerRef.current;
        if (!el) return;
        const delta = e.clientX - pointerStartX.current;
        if (Math.abs(delta) > 5) {
            hasDragged.current = true;
            el.scrollLeft = pointerStartScrollLeft.current - delta;
            updateScrollButtons();
        }
    };

    const handlePointerUpOrCancel = () => {
        setIsPointerDown(false);
    };

    const openOutcomeMenu = (req: any, pos: { x: number; y: number }) => {
        setOutcomeMenuTarget(req);
        setOutcomeMenuPosition(pos);
    };

    const startLongPress = (req: any, e: React.TouchEvent) => {
        if (!isCounselingSessionDone(req.status) && !isCounselingReschedulable(req.status)) return;
        const touch = e.touches[0];
        longPressTimerRef.current = setTimeout(() => {
            openOutcomeMenu(req, { x: touch.clientX, y: touch.clientY });
        }, 500);
    };

    const cancelLongPress = () => {
        if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
        }
    };

    const handleCustomScheduleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedApp) return;

        if (scheduleModalMode === 'reschedule') {
            try {
                await handleRescheduleSession(selectedApp, scheduleData.date, scheduleData.time, scheduleData.notes);
                setShowScheduleModal(false);
                setSelectedApp(null);
                setScheduleData({ date: '', time: '', notes: '' });
            } catch {
                // Handled in hook
            }
        } else if (scheduleModalMode === 'follow_up') {
            try {
                await handleScheduleFollowUp(selectedApp, scheduleData.date, scheduleData.time, scheduleData.notes);
                setShowScheduleModal(false);
                setSelectedApp(null);
                setScheduleData({ date: '', time: '', notes: '' });
            } catch {
                // Handled in hook
            }
        } else {
            await handleScheduleSubmit(e);
        }
    };

    const loadEvaluations = useCallback(async () => {
        setEvaluationsLoading(true);
        setEvaluationsError(false);
        try {
            const [evals, formResult] = await Promise.all([
                getCounselingEvaluations(),
                getGlobalEvaluationForm()
            ]);
            setEvaluations(evals);
            setHasEvaluationForm(Boolean(formResult.form));
            setEvaluationQuestions(formResult.questions);
        } catch {
            setEvaluationsError(true);
        } finally {
            setEvaluationsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (counselingTab === 'Evaluations') {
            void loadEvaluations();
        }
    }, [counselingTab, loadEvaluations, refreshSignal]);

    const counselingTabs = [
        {
            id: COUNSELING_STATUS.SUBMITTED,
            label: 'Needs Review',
            count: counselingCounts.awaitingCare || 0
        },
        {
            id: COUNSELING_STATUS.APPROVED,
            label: 'College Review',
            count: counselingCounts.awaitingDept || 0
        },
        {
            id: COUNSELING_STATUS.RETURNED_TO_CARE,
            label: 'Returned to CARE',
            count: counselingCounts[COUNSELING_STATUS.RETURNED_TO_CARE] || 0
        },
        {
            id: COUNSELING_STATUS.REFERRED,
            label: 'Forwarded',
            count: counselingCounts[COUNSELING_STATUS.REFERRED] || 0
        },
        {
            id: COUNSELING_STATUS.STAFF_SCHEDULED,
            label: 'Staff Scheduled',
            count: counselingCounts[COUNSELING_STATUS.STAFF_SCHEDULED] || 0
        },
        {
            id: COUNSELING_STATUS.SCHEDULED,
            label: 'College Scheduled',
            count: counselingCounts[COUNSELING_STATUS.SCHEDULED] || 0
        },
        {
            id: COUNSELING_STATUS.COMPLETED,
            label: 'Completed',
            count: counselingCounts[COUNSELING_STATUS.COMPLETED] || 0
        },
        {
            id: COUNSELING_STATUS.COUNSELED,
            label: 'Counseled',
            count: counselingCounts[COUNSELING_STATUS.COUNSELED] || 0
        },
        {
            id: COUNSELING_STATUS.MONITORING,
            label: 'Monitoring',
            count: counselingCounts[COUNSELING_STATUS.MONITORING] || 0
        },
        {
            id: COUNSELING_STATUS.SUBJECT_FOR_2ND_COUNSELING,
            label: 'Subject for 2nd',
            count: counselingCounts[COUNSELING_STATUS.SUBJECT_FOR_2ND_COUNSELING] || 0
        },
        {
            id: COUNSELING_STATUS.RESCHEDULED,
            label: 'Rescheduled',
            count: counselingCounts[COUNSELING_STATUS.RESCHEDULED] || 0
        }
    ];

    const totalPages = Math.max(1, Math.ceil(counselingTotal / COUNSELING_REQUESTS_PAGE_SIZE));
    const startItem = counselingTotal === 0 ? 0 : (currentPage - 1) * COUNSELING_REQUESTS_PAGE_SIZE + 1;
    const endItem = Math.min(currentPage * COUNSELING_REQUESTS_PAGE_SIZE, counselingTotal);

    const needsActionCount =
        (counselingCounts.awaitingCare || counselingCounts[COUNSELING_STATUS.SUBMITTED] || 0) +
        (counselingCounts[COUNSELING_STATUS.RETURNED_TO_CARE] || 0);
    const inCollegeCount =
        (counselingCounts.awaitingDept || 0) +
        (counselingCounts[COUNSELING_STATUS.REFERRED] || 0);
    const scheduledCount =
        (counselingCounts[COUNSELING_STATUS.STAFF_SCHEDULED] || 0) +
        (counselingCounts[COUNSELING_STATUS.SCHEDULED] || 0) +
        (counselingCounts[COUNSELING_STATUS.RESCHEDULED] || 0);
    const completedCount =
        (counselingCounts[COUNSELING_STATUS.COMPLETED] || 0) +
        (counselingCounts[COUNSELING_STATUS.COUNSELED] || 0) +
        (counselingCounts[COUNSELING_STATUS.MONITORING] || 0);

    const activeTabObj = counselingTabs.find((tab) => tab.id === counselingTab);

    const filteredCounselingReqs = mobileSearchTerm.trim()
        ? visibleCounselingReqs.filter((req) => {
              const q = mobileSearchTerm.trim().toLowerCase();
              return (
                  String(req.student_name || '').toLowerCase().includes(q) ||
                  String(req.student_id || '').toLowerCase().includes(q) ||
                  String(req.course_year || '').toLowerCase().includes(q) ||
                  String(req.referred_by || '').toLowerCase().includes(q) ||
                  String(req.reason_for_referral || req.description || '').toLowerCase().includes(q)
              );
          })
        : visibleCounselingReqs;

    return (
        <>
            <div className="flex h-full min-h-0 w-full min-w-0 flex-col gap-2 md:gap-4">
                {/* Hero Banner: Dark-Royal Gradient on Mobile (matching Student Population & Analytics), Original Purple on Desktop */}
                <div className="bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0a192f] md:from-[#0b1d3a] md:via-[#1e3a8a] md:to-[#1d4ed8] rounded-xl md:rounded-3xl px-3 py-2.5 sm:p-5 md:p-6 text-white shadow-sm border border-purple-900/40 md:border-0 flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-4 shrink-0">
                    <div className="flex items-center justify-between md:block gap-2">
                        <div className="min-w-0">
                            <div className="hidden md:flex items-center gap-2 mb-1">
                                <span className="text-[11px] font-bold uppercase tracking-widest text-[#DBEAFE]">
                                    Guidance & Counseling
                                </span>
                                <span className="text-white/40">•</span>
                                <span className="text-[11px] font-medium text-white/70">
                                    Total: {totalRequestCount}
                                </span>
                            </div>
                            <h1 className="text-base sm:text-2xl md:text-3xl font-extrabold tracking-tight leading-tight">
                                Counseling Services
                            </h1>
                            <p className="md:hidden text-[11px] text-purple-200/80 truncate mt-0.5">
                                Guidance referrals, scheduling, and session outcomes.
                            </p>
                        </div>

                        {/* Mobile Collapsible Pipeline Summary Pill */}
                        <button
                            type="button"
                            onClick={() => setIsMobileHeroSummaryOpen((prev) => !prev)}
                            aria-expanded={isMobileHeroSummaryOpen}
                            aria-label="Toggle counseling pipeline summary"
                            className="inline-flex md:hidden items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-purple-100 hover:bg-white/15 transition shrink-0 cursor-pointer"
                        >
                            <span>{totalRequestCount} Total</span>
                            {isMobileHeroSummaryOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                    </div>

                    {/* Mobile Collapsible Pipeline Breakdown Drawer (Default Minimized) */}
                    {isMobileHeroSummaryOpen && (
                        <div className="grid grid-cols-4 gap-1.5 pt-1.5 border-t border-white/10 md:hidden animate-fade-in">
                            <button
                                type="button"
                                onClick={() => {
                                    setCounselingTab(COUNSELING_STATUS.SUBMITTED);
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-amber-300 truncate">Review</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{needsActionCount}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setCounselingTab(COUNSELING_STATUS.REFERRED);
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-sky-300 truncate">Forwarded</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{inCollegeCount}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setCounselingTab(COUNSELING_STATUS.STAFF_SCHEDULED);
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-purple-200 truncate">Scheduled</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{scheduledCount}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setCounselingTab(COUNSELING_STATUS.COMPLETED);
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-300 truncate">Completed</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{completedCount}</p>
                            </button>
                        </div>
                    )}

                    <div className="flex items-center gap-2.5">
                        {/* Right Header Navigation Pills: Requests, Calendar, Evaluations only */}
                        <div className="grid grid-cols-3 md:flex items-center rounded-lg md:rounded-xl bg-white/10 md:bg-black/20 p-0.5 md:p-1 backdrop-blur-sm border border-white/10 w-full md:w-auto gap-0.5 md:gap-0">
                            <button
                                type="button"
                                onClick={() => {
                                    setCounselingTab(COUNSELING_STATUS.SUBMITTED);
                                    setCurrentPage(1);
                                }}
                                className={`inline-flex flex-1 sm:flex-initial justify-center items-center gap-1 md:gap-1.5 rounded-md md:rounded-lg px-2 py-1 md:px-3 md:py-1.5 text-[10.5px] md:text-xs transition-colors cursor-pointer ${
                                    counselingTab !== 'Calendar' && counselingTab !== 'Evaluations'
                                        ? 'bg-purple-600/85 md:bg-[#2563EB] text-white shadow-sm font-bold'
                                        : 'text-white/80 hover:text-white hover:bg-white/10 font-semibold'
                                }`}
                            >
                                <Users size={13} className="shrink-0" />
                                <span className="truncate">Requests</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setCounselingTab('Calendar');
                                    setCurrentPage(1);
                                }}
                                className={`inline-flex flex-1 sm:flex-initial justify-center items-center gap-1 md:gap-1.5 rounded-md md:rounded-lg px-2 py-1 md:px-3 md:py-1.5 text-[10.5px] md:text-xs transition-colors cursor-pointer ${
                                    counselingTab === 'Calendar'
                                        ? 'bg-purple-600/85 md:bg-[#2563EB] text-white shadow-sm font-bold'
                                        : 'text-white/80 hover:text-white hover:bg-white/10 font-semibold'
                                }`}
                            >
                                <Calendar size={13} className="shrink-0" />
                                <span className="truncate">Calendar</span>
                                {counselingCounts.Calendar > 0 && (
                                    <span className="ml-0.5 md:ml-1 rounded-full bg-white/20 px-1.5 py-0.2 text-[9px] md:text-[10px] font-bold text-white">
                                        {counselingCounts.Calendar}
                                    </span>
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setCounselingTab('Evaluations');
                                    setCurrentPage(1);
                                }}
                                className={`inline-flex flex-1 sm:flex-initial justify-center items-center gap-1 md:gap-1.5 rounded-md md:rounded-lg px-2 py-1 md:px-3 md:py-1.5 text-[10.5px] md:text-xs transition-colors cursor-pointer ${
                                    counselingTab === 'Evaluations'
                                        ? 'bg-purple-600/85 md:bg-[#2563EB] text-white shadow-sm font-bold'
                                        : 'text-white/80 hover:text-white hover:bg-white/10 font-semibold'
                                }`}
                            >
                                <ClipboardList size={13} className="shrink-0" />
                                <span className="truncate">Evaluations</span>
                                {evaluations.length > 0 && (
                                    <span className="ml-0.5 md:ml-1 rounded-full bg-white/20 px-1.5 py-0.2 text-[9px] md:text-[10px] font-bold text-white">
                                        {evaluations.length}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* White Toolbar - Mobile Search + Status Quick-Jump & Scrollable Status Tabs */}
                {counselingTab !== 'Calendar' && counselingTab !== 'Evaluations' && (
                    <div className="flex flex-col gap-1.5 bg-white rounded-xl md:rounded-3xl border border-slate-200/80 p-2 md:px-3 md:py-2.5 shadow-xs shrink-0 w-full min-w-0 overflow-hidden">
                        {/* Mobile Search + Direct Status Jumper Row (Matches Student Population & Analytics filter bar) */}
                        <div className="flex md:hidden items-center gap-1.5">
                            <div className="relative flex-1 min-w-0">
                                <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={mobileSearchTerm}
                                    onChange={(e) => setMobileSearchTerm(e.target.value)}
                                    placeholder="Search name, ID, or referrer..."
                                    aria-label="Search counseling requests"
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-7 pr-6 py-1 text-[11px] font-medium text-slate-800 placeholder:text-slate-400 focus:border-purple-400 focus:bg-white focus:outline-none"
                                />
                                {mobileSearchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => setMobileSearchTerm('')}
                                        aria-label="Clear search"
                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        <X size={12} />
                                    </button>
                                )}
                            </div>
                            <div className="relative shrink-0">
                                <Filter size={11} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-purple-600" />
                                <select
                                    aria-label="Filter counseling status"
                                    value={counselingTab}
                                    onChange={(e) => {
                                        setCounselingTab(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="rounded-lg border border-slate-200 bg-slate-50/80 pl-6 pr-5 py-1 text-[11px] font-bold text-slate-700 focus:border-purple-400 focus:bg-white focus:outline-none max-w-[148px] truncate"
                                >
                                    {counselingTabs.map((tab) => (
                                        <option key={tab.id} value={tab.id}>
                                            {tab.label} ({tab.count})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Horizontal Scrollable Status Pills Strip */}
                        <div className="relative flex items-center w-full min-w-0">
                            {/* Scroll Left Button */}
                            {canScrollLeft && (
                                <button
                                    type="button"
                                    onClick={() => handleScrollTabs('left')}
                                    aria-label="Scroll tabs left"
                                    className="absolute left-0.5 md:left-1.5 z-10 flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-md border border-slate-200 hover:bg-slate-50 hover:text-purple-600 transition-all shrink-0 cursor-pointer"
                                >
                                    <ChevronLeft size={14} />
                                </button>
                            )}

                            {/* Status pills (horizontal scrollable strip) */}
                            <div
                                ref={tabsContainerRef}
                                onWheel={handleTabsWheel}
                                onPointerDown={handlePointerDown}
                                onPointerMove={handlePointerMove}
                                onPointerUp={handlePointerUpOrCancel}
                                onPointerCancel={handlePointerUpOrCancel}
                                className={`flex items-center gap-1.5 md:gap-2 overflow-x-auto overflow-y-hidden py-0.5 md:py-1 px-0.5 md:px-1.5 w-full min-w-0 touch-pan-x overscroll-x-contain select-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
                                    isPointerDown ? 'cursor-grabbing' : 'cursor-grab'
                                }`}
                                style={{ WebkitOverflowScrolling: 'touch' }}
                            >
                                {counselingTabs.map((tab) => {
                                    const isActive = counselingTab === tab.id;
                                    const activeStyle = COUNSELING_TAB_ACTIVE_STYLES[tab.id] || {
                                        pill: 'bg-purple-600 text-white border-purple-600 shadow-xs',
                                        badge: 'bg-purple-800 text-white'
                                    };
                                    return (
                                        <button
                                            type="button"
                                            key={tab.id}
                                            data-active={isActive ? 'true' : 'false'}
                                            onClick={() => {
                                                if (hasDragged.current) return;
                                                setCounselingTab(tab.id);
                                                setCurrentPage(1);
                                            }}
                                            className={`inline-flex items-center gap-1.5 md:gap-2 rounded-full px-2.5 py-1 md:px-3.5 md:py-1.5 text-[10.5px] md:text-xs font-semibold border transition-all duration-150 shrink-0 select-none whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                                                isActive
                                                    ? activeStyle.pill
                                                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                                            }`}
                                        >
                                            <span>{tab.label}</span>
                                            <span
                                                className={`inline-flex items-center justify-center min-w-[1.1rem] md:min-w-[1.25rem] h-4 md:h-5 px-1 md:px-1.5 rounded-full text-[9.5px] md:text-[11px] font-bold ${
                                                    isActive
                                                        ? activeStyle.badge
                                                        : 'bg-gray-100 text-gray-500'
                                                }`}
                                            >
                                                {tab.count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Scroll Right Button */}
                            {canScrollRight && (
                                <button
                                    type="button"
                                    onClick={() => handleScrollTabs('right')}
                                    aria-label="Scroll tabs right"
                                    className="absolute right-0.5 md:right-1.5 z-10 flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-md border border-slate-200 hover:bg-slate-50 hover:text-purple-600 transition-all shrink-0 cursor-pointer"
                                >
                                    <ChevronRight size={14} />
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Main Content Area */}
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl md:rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                    {counselingTab === 'Evaluations' ? (
                        <CounselingEvaluationsList
                            evaluations={evaluations}
                            questions={evaluationQuestions}
                            hasForm={hasEvaluationForm}
                            isLoading={evaluationsLoading}
                            isError={evaluationsError}
                            onRetry={loadEvaluations}
                            onManageForm={() => setShowEvaluationBuilder(true)}
                        />
                    ) : counselingTab === 'Calendar' ? (
                        <div className="min-h-0 flex-1 overflow-auto p-2.5 sm:p-4">
                            <CalendarView requests={counselingReqs} />
                        </div>
                    ) : (
                        <>
                            {/* Mobile Section Header with Active Stage & Quick Counters (Matches Student Population) */}
                            <div className="flex md:hidden items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 bg-slate-50/40 shrink-0">
                                <div className="min-w-0">
                                    <h2 className="text-xs font-extrabold text-slate-900 truncate">
                                        {activeTabObj?.label || 'Counseling Requests'}
                                    </h2>
                                    <p className="text-[10px] font-medium text-slate-500">
                                        {filteredCounselingReqs.length} {filteredCounselingReqs.length === 1 ? 'record' : 'records'} shown
                                    </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <div className="rounded-lg border border-amber-200/80 bg-[#fffbeb] px-2 py-0.5 text-center min-w-[54px]">
                                        <span className="block text-[8px] font-extrabold uppercase tracking-wider text-amber-600">Pending</span>
                                        <span className="block text-[11px] font-black text-amber-800 leading-tight">{needsActionCount}</span>
                                    </div>
                                    <div className="rounded-lg border border-sky-200/80 bg-[#eff6ff] px-2 py-0.5 text-center min-w-[54px]">
                                        <span className="block text-[8px] font-extrabold uppercase tracking-wider text-sky-600">Scheduled</span>
                                        <span className="block text-[11px] font-black text-sky-800 leading-tight">{scheduledCount}</span>
                                    </div>
                                </div>
                            </div>

                            {loading ? (
                                <div className="flex min-h-0 flex-1 items-center justify-center p-6 md:p-8 text-xs md:text-sm font-medium text-slate-500">
                                    Loading counseling requests...
                                </div>
                            ) : filteredCounselingReqs.length === 0 ? (
                                <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6 md:p-8 text-center">
                                    <div className="flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                                        <Users size={24} />
                                    </div>
                                    <p className="mt-2.5 md:mt-3 text-sm md:text-base font-bold text-slate-800">No requests found</p>
                                    <p className="mt-1 text-xs text-slate-400 max-w-[240px] md:max-w-none">
                                        {mobileSearchTerm.trim()
                                            ? `No requests match "${mobileSearchTerm.trim()}".`
                                            : 'No records currently match this filter.'}
                                    </p>
                                    {mobileSearchTerm.trim() && (
                                        <button
                                            type="button"
                                            onClick={() => setMobileSearchTerm('')}
                                            className="mt-2.5 md:hidden rounded-lg border border-purple-200 bg-purple-50 px-3 py-1 text-[11px] font-bold text-purple-700 hover:bg-purple-100"
                                        >
                                            Clear search
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="min-h-0 flex-1 overflow-auto" style={{ scrollbarWidth: 'thin' }}>
                                    <m.table
                                        variants={staggerContainer}
                                        initial="hidden"
                                        animate="show"
                                        aria-label="Counseling requests"
                                        className="w-full text-left border-collapse block md:table"
                                    >
                                        <thead className="hidden md:table-header-group sticky top-0 z-10 border-b border-slate-100 bg-slate-50/95 text-[11px] font-bold uppercase tracking-widest text-slate-400 backdrop-blur-sm">
                                            <tr>
                                                <th scope="col" className="px-6 py-3.5 w-[26%]">Student</th>
                                                <th scope="col" className="px-6 py-3.5 w-[22%]">Referral Info</th>
                                                <th scope="col" className="px-6 py-3.5 w-[14%]">Date Filed</th>
                                                <th scope="col" className="px-6 py-3.5 w-[14%]">Scheduled Date</th>
                                                <th scope="col" className="px-6 py-3.5 w-[12%]">Status</th>
                                                <th scope="col" className="px-6 py-3.5 text-right w-[12%] min-w-[160px]">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="block md:table-row-group p-2 md:p-0 space-y-2 md:space-y-0 md:divide-y md:divide-slate-100 text-sm font-medium text-slate-700">
                                            {filteredCounselingReqs.map((req) => {
                                                const isDone = isCounselingSessionDone(req.status);
                                                const hasRowMenu = isDone || isCounselingReschedulable(req.status);
                                                const { shortCourse } = parseMobileCourseYear(req.course_year);
                                                return (
                                                    <m.tr
                                                        variants={itemReveal}
                                                        key={req.id}
                                                        onContextMenu={(e) => {
                                                            if (hasRowMenu) {
                                                                e.preventDefault();
                                                                openOutcomeMenu(req, { x: e.clientX, y: e.clientY });
                                                            }
                                                        }}
                                                        onTouchStart={(e) => {
                                                            if (hasRowMenu) startLongPress(req, e);
                                                        }}
                                                        onTouchEnd={cancelLongPress}
                                                        onTouchMove={cancelLongPress}
                                                        className={`block md:table-row relative rounded-xl md:rounded-none border border-slate-200/85 md:border-0 bg-white p-2.5 md:p-0 shadow-2xs md:shadow-none transition-colors ${
                                                            hasRowMenu ? 'cursor-context-menu hover:bg-slate-50/80' : 'hover:bg-purple-50/30'
                                                        }`}
                                                    >
                                                        {/* Student Info (Card Top on Mobile, Column 1 on Desktop) */}
                                                        <td className="block md:table-cell p-0 pr-24 md:pr-6 md:px-6 md:py-4 min-w-0">
                                                            <div className="flex items-center gap-2.5 md:gap-3">
                                                                <div className="flex h-8 w-8 md:h-9 md:w-9 shrink-0 items-center justify-center rounded-full bg-purple-100 font-bold text-[11px] md:text-xs text-purple-600">
                                                                    {getInitials(req.student_name)}
                                                                </div>
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex items-center gap-1.5">
                                                                        <p className="font-bold text-xs md:text-sm text-slate-900 leading-snug truncate">
                                                                            {toTitleCase(req.student_name, '—')}
                                                                        </p>
                                                                        <span className="md:hidden shrink-0 rounded-md bg-purple-50 border border-purple-200/60 px-1.5 py-0.5 text-[9px] font-extrabold text-purple-700">
                                                                            {shortCourse}
                                                                        </span>
                                                                    </div>
                                                                    <p className="text-[11px] md:text-xs text-slate-400 truncate">
                                                                        {req.course_year || '—'} · ID: {req.student_id}
                                                                        {req.follow_up_of && (
                                                                            <span className="ml-1.5 text-[10px] bg-indigo-50 text-indigo-700 font-bold px-1.5 py-0.5 rounded-full">
                                                                                Follow-up
                                                                            </span>
                                                                        )}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* Referral Info (Tinted Slate Box on Mobile, Column 2 on Desktop) */}
                                                        <td className="block md:table-cell mt-2 md:mt-0 rounded-lg md:rounded-none bg-slate-50/90 md:bg-transparent border border-slate-100 md:border-0 px-2.5 py-1.5 md:px-6 md:py-4 min-w-0">
                                                            <div className="text-[11px] md:text-sm font-bold text-purple-700 truncate">
                                                                {req.referred_by || 'Student Self-Referral'}
                                                            </div>
                                                            <div className="text-[11px] md:text-xs text-slate-500 md:text-slate-400 truncate max-w-xs">
                                                                {req.reason_for_referral || req.description || '—'}
                                                            </div>
                                                        </td>

                                                        {/* Date Filed (Inline Meta Badge on Mobile, Column 3 on Desktop) */}
                                                        <td className="inline-flex md:table-cell items-center gap-1 mt-1.5 mr-3 md:mt-0 md:mr-0 p-0 md:px-6 md:py-4 text-slate-500 whitespace-nowrap text-[10px] md:text-sm">
                                                            <span className="md:hidden font-bold uppercase tracking-wider text-slate-400">Filed:</span>
                                                            {formatDate(req.created_at)}
                                                        </td>

                                                        {/* Scheduled Date (Inline Meta Badge on Mobile, Column 4 on Desktop) */}
                                                        <td className="inline-flex md:table-cell items-center gap-1 mt-1.5 md:mt-0 p-0 md:px-6 md:py-4 whitespace-nowrap text-[10px] md:text-sm">
                                                            <span className="md:hidden font-bold uppercase tracking-wider text-slate-400">Session:</span>
                                                            {getCounselingScheduledDate(req) ? (
                                                                <span className="inline-flex items-center gap-1 font-bold text-indigo-700">
                                                                    <Calendar size={12} className="md:w-[13px] md:h-[13px]" /> {new Date(getCounselingScheduledDate(req) as string).toLocaleDateString()}
                                                                </span>
                                                            ) : (
                                                                <span className="text-slate-400 italic">Not scheduled</span>
                                                            )}
                                                        </td>

                                                        {/* Status Pill (Pinned Top-Right of Card on Mobile, Column 5 on Desktop) */}
                                                        <td className="absolute right-2.5 top-2.5 md:static md:table-cell p-0 md:px-6 md:py-4 whitespace-nowrap">
                                                            <span className={`px-2 py-0.5 md:px-2.5 md:py-1 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-wider ${getCounselingStatusTone(req.status)}`}>
                                                                {getCounselingStatusLabel(req.status)}
                                                            </span>
                                                        </td>

                                                        {/* Actions (Card Bottom Bar on Mobile, Column 6 on Desktop) */}
                                                        <td className="block md:table-cell mt-2 pt-2 border-t border-slate-100 md:border-0 md:mt-0 md:pt-0 p-0 md:px-6 md:py-4 text-right whitespace-nowrap">
                                                            <div className="flex items-center justify-end gap-1.5 flex-wrap md:flex-nowrap">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => handleViewProfile(req.student_id)}
                                                                    leftIcon={<User size={13} />}
                                                                    className="rounded-lg md:rounded-xl border border-slate-200 text-[11px] md:text-xs font-semibold px-2 py-1 md:px-2.5 md:py-1 text-slate-600 hover:bg-slate-50 hover:text-purple-600"
                                                                >
                                                                    Profile
                                                                </Button>
                                                                <Button
                                                                    variant="secondary"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        setViewFormReq(req);
                                                                        setShowCounselingFormModal(true);
                                                                        setFormModalView('referral');
                                                                    }}
                                                                    leftIcon={<Eye size={13} />}
                                                                    className="rounded-lg md:rounded-xl border border-slate-200 bg-white text-[11px] md:text-xs font-semibold px-2 py-1 md:px-2.5 md:py-1 text-slate-700 hover:bg-slate-50"
                                                                >
                                                                    View Form
                                                                </Button>

                                                                {/* Approval actions for Needs Review */}
                                                                {isCareStaffCounselingApprovable(req.status) && (
                                                                    <Button
                                                                        variant="primary"
                                                                        size="sm"
                                                                        onClick={() => handleApproveRequest(req)}
                                                                        className="rounded-lg md:rounded-xl bg-emerald-600 px-2 py-1 md:px-2.5 md:py-1 text-[11px] md:text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                                                                    >
                                                                        Approve
                                                                    </Button>
                                                                )}

                                                                {/* Actions for Returned to CARE */}
                                                                {isCounselingReturnedToCare(req.status) && (
                                                                    <Button
                                                                        variant="primary"
                                                                        size="sm"
                                                                        onClick={() => {
                                                                            setSelectedApp(req);
                                                                            setScheduleModalMode('schedule');
                                                                            setScheduleData({ date: '', time: '', notes: '' });
                                                                            setShowScheduleModal(true);
                                                                        }}
                                                                        leftIcon={<Calendar size={13} />}
                                                                        className="rounded-lg md:rounded-xl bg-purple-600 px-2 py-1 md:px-2.5 md:py-1 text-[11px] md:text-xs font-bold text-white shadow-sm hover:bg-purple-700"
                                                                    >
                                                                        Schedule
                                                                    </Button>
                                                                )}

                                                                {/* Scheduling for Forwarded */}
                                                                {req.status === COUNSELING_STATUS.REFERRED && (
                                                                    <Button
                                                                        variant="primary"
                                                                        size="sm"
                                                                        onClick={() => {
                                                                            setSelectedApp(req);
                                                                            setScheduleModalMode('schedule');
                                                                            setScheduleData({ date: '', time: '', notes: '' });
                                                                            setShowScheduleModal(true);
                                                                        }}
                                                                        leftIcon={<Calendar size={13} />}
                                                                        className="rounded-lg md:rounded-xl bg-purple-600 px-2 py-1 md:px-2.5 md:py-1 text-[11px] md:text-xs font-bold text-white shadow-sm hover:bg-purple-700"
                                                                    >
                                                                        Schedule
                                                                    </Button>
                                                                )}

                                                                {/* Completion actions for scheduled / rescheduled */}
                                                                {(req.status === COUNSELING_STATUS.STAFF_SCHEDULED ||
                                                                    req.status === COUNSELING_STATUS.SCHEDULED ||
                                                                    req.status === COUNSELING_STATUS.RESCHEDULED) && (
                                                                    <Button
                                                                        variant="primary"
                                                                        size="sm"
                                                                        onClick={() => {
                                                                            setSelectedApp(req);
                                                                            setCompletionForm({ id: req.id, student_id: req.student_id, publicNotes: '', privateNotes: '' });
                                                                            setShowCompleteModal(true);
                                                                        }}
                                                                        leftIcon={<CheckCircle2 size={13} />}
                                                                        className="rounded-lg md:rounded-xl bg-emerald-600 px-2 py-1 md:px-2.5 md:py-1 text-[11px] md:text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                                                                    >
                                                                        Complete
                                                                    </Button>
                                                                )}

                                                                {/* Outcome / Actions Menu trigger */}
                                                                {hasRowMenu && (
                                                                    <button
                                                                        type="button"
                                                                        aria-label="Counseling action menu"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            const rect = e.currentTarget.getBoundingClientRect();
                                                                            openOutcomeMenu(req, {
                                                                                x: Math.max(12, rect.right - 280),
                                                                                y: rect.bottom + 4
                                                                            });
                                                                        }}
                                                                        className="inline-flex items-center justify-center h-7 w-7 md:h-8 md:w-8 rounded-lg md:rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
                                                                    >
                                                                        <MoreVertical size={15} />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </m.tr>
                                                );
                                            })}
                                        </tbody>
                                    </m.table>
                                </div>
                            )}

                            {/* Sticky Pagination Footer (FAB-safe pr-14 on mobile, unchanged on desktop) */}
                            <div className="sticky bottom-0 z-10 mt-auto bg-white/95 md:bg-gray-50/50 backdrop-blur-md border-t border-slate-100 md:border-gray-100 rounded-b-xl md:rounded-b-3xl px-3 py-2 pr-14 md:px-6 md:py-3 flex items-center justify-between text-[11px] md:text-xs text-slate-500 md:text-gray-500 shrink-0">
                                <div>
                                    Showing <span className="font-bold text-gray-900">{counselingTotal === 0 ? 0 : `${startItem}–${endItem}`}</span> of <span className="font-bold text-gray-900">{counselingTotal}</span>
                                </div>
                                <div className="flex items-center gap-1.5 md:gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                        disabled={loading || isRefreshingData || currentPage <= 1}
                                        className="inline-flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-40 transition-colors shadow-2xs cursor-pointer"
                                        aria-label="Previous page"
                                    >
                                        <ChevronLeft size={14} />
                                    </button>
                                    <span className="text-[11px] md:text-xs font-semibold text-gray-700 px-1">
                                        {currentPage} / {totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                        disabled={loading || isRefreshingData || currentPage >= totalPages}
                                        className="inline-flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-40 transition-colors shadow-2xs cursor-pointer"
                                        aria-label="Next page"
                                    >
                                        <ChevronRight size={14} />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Evaluation Builder Modal */}
            {showEvaluationBuilder && (
                <CounselingEvaluationFormModal
                    open={showEvaluationBuilder}
                    onClose={() => setShowEvaluationBuilder(false)}
                    showToast={showToastMessage}
                    onSaved={loadEvaluations}
                />
            )}

            {/* Read-only Form Modal */}
            {showCounselingFormModal && viewFormReq && (
                <CounselingDetailModal
                    request={viewFormReq}
                    view={formModalView}
                    setFormModalView={setFormModalView}
                    onClose={() => { setShowCounselingFormModal(false); setViewFormReq(null); }}
                    onSchedule={(req: any) => {
                        setShowCounselingFormModal(false);
                        setSelectedApp(req);
                        setScheduleModalMode('schedule');
                        setScheduleData({ date: '', time: '', notes: '' });
                        setShowScheduleModal(true);
                    }}
                    onComplete={(req: any) => {
                        setShowCounselingFormModal(false);
                        setSelectedApp(req);
                        setCompletionForm({ id: req.id, student_id: req.student_id, publicNotes: '', privateNotes: '' });
                        setShowCompleteModal(true);
                    }}
                    onReschedule={(req: any) => {
                        setShowCounselingFormModal(false);
                        setSelectedApp(req);
                        setScheduleModalMode('reschedule');
                        const scheduled = getCounselingScheduledDate(req);
                        let d = '', t = '';
                        if (scheduled) {
                            const parts = String(scheduled).split(' ');
                            d = parts[0] || '';
                            t = parts[1] || '';
                        }
                        setScheduleData({ date: d, time: t, notes: req.resolution_notes || '' });
                        setShowScheduleModal(true);
                    }}
                    onDownloadReferral={handleDownloadReferralForm}
                />
            )}

            {/* Schedule Modal (fixes pre-existing bug: now rendered!) */}
            <CounselingScheduleModal
                open={showScheduleModal}
                onClose={() => {
                    setShowScheduleModal(false);
                    setSelectedApp(null);
                }}
                onSubmit={handleCustomScheduleSubmit}
                request={selectedApp}
                scheduleData={scheduleData}
                setScheduleData={setScheduleData}
                isSubmitting={isSchedulingSession}
                title={
                    scheduleModalMode === 'reschedule'
                        ? 'Reschedule Counseling Session'
                        : scheduleModalMode === 'follow_up'
                        ? 'Schedule Follow-up Counseling'
                        : 'Schedule Counseling Session'
                }
            />

            {/* Completion Modal (fixes pre-existing bug: now rendered!) */}
            <CounselingCompleteModal
                open={showCompleteModal}
                onClose={() => {
                    setShowCompleteModal(false);
                    setSelectedApp(null);
                    setCompletionForm({ id: null, student_id: null, publicNotes: '', privateNotes: '' });
                }}
                onSubmit={handleCompleteSession}
                request={completionForm?.id ? visibleCounselingReqs.find((r) => r.id === completionForm.id) || selectedApp : selectedApp}
                completionForm={completionForm}
                setCompletionForm={setCompletionForm}
                isSubmitting={isCompletingSession}
            />



            {/* Outcome & Re-counseling Menu */}
            <CounselingOutcomeMenu
                request={outcomeMenuTarget}
                open={Boolean(outcomeMenuTarget && outcomeMenuPosition)}
                position={outcomeMenuPosition}
                onClose={() => {
                    setOutcomeMenuTarget(null);
                    setOutcomeMenuPosition(null);
                }}
                onSelectOutcome={async (req, outcome, notes) => {
                    await handleSetOutcome(req, outcome, notes);
                }}
                onReschedule={(req) => {
                    setSelectedApp(req);
                    setScheduleModalMode('reschedule');
                    const scheduled = getCounselingScheduledDate(req);
                    let d = '', t = '';
                    if (scheduled) {
                        const parts = String(scheduled).split(' ');
                        d = parts[0] || '';
                        t = parts[1] || '';
                    }
                    setScheduleData({ date: d, time: t, notes: req.resolution_notes || '' });
                    setShowScheduleModal(true);
                }}
                onScheduleFollowUp={(req) => {
                    setSelectedApp(req);
                    setScheduleModalMode('follow_up');
                    setScheduleData({ date: '', time: '', notes: '' });
                    setShowScheduleModal(true);
                }}
                canManageOutcome={canManageOutcome}
                canManageCounseling={canManageCounseling}
            />
        </>
    );
};

export default CareStaffCounselingPage;
