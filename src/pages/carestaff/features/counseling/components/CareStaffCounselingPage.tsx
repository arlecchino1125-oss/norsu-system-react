import React, { useState, useEffect, useCallback, useRef } from 'react';
import { m } from 'framer-motion';
import {
    Calendar,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    ClipboardList,
    FileText,
    Filter,
    MoreHorizontal,
    Search,
    User,
    Users,
    X
} from '../../../../../components/icons/solarIcons';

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
import Modal from '../../../../../components/ui/Modal';
import { Button } from '../../../../../components/ui/Button';
import {
    CareDetailField,
    CareDetailSection,
    CareUnifiedList,
    CareUnifiedListRow,
    formatShortDepartment,
    splitCourseAndYear
} from '../../../components/CareUnifiedList';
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

/** Anchored Student-Profile-style detail modal for Counseling Requests */
const CounselingDetailModal = ({
    request,
    view,
    setFormModalView,
    onClose,
    onViewProfile,
    onApprove,
    onSchedule,
    onReschedule,
    onComplete,
    onOpenOutcomeMenu,
    onDownloadReferral
}: any) => {
    const isReferralView = view === 'referral' && Boolean(request.referred_by);
    const scheduledDate = getCounselingScheduledDate(request);
    const hasOutcomeActions = isCounselingSessionDone(request.status) || isCounselingReschedulable(request.status);
    const canScheduleNow =
        isCareStaffCounselingSchedulable(request.status) ||
        isCounselingReturnedToCare(request.status) ||
        request.status === COUNSELING_STATUS.REFERRED;
    const canCompleteNow =
        request.status === COUNSELING_STATUS.SCHEDULED ||
        request.status === COUNSELING_STATUS.STAFF_SCHEDULED ||
        request.status === COUNSELING_STATUS.RESCHEDULED;

    return (
        <Modal
            open
            onClose={onClose}
            anchorId="staff-content-region"
            size="xl"
            title={toTitleCase(request.student_name, 'Counseling Request')}
            subtitle={`${request.student_id || 'No ID'} · ${request.course_year || 'Course & Year not set'}`}
            headerMeta={(
                <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-[10.5px] font-black uppercase tracking-wider ${getCounselingStatusTone(request.status)}`}>
                        {getCounselingStatusLabel(request.status)}
                    </span>
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onViewProfile(request.student_id)}
                        leftIcon={<User size={13} />}
                        className="!rounded-xl"
                    >
                        Profile
                    </Button>
                </div>
            )}
            footer={(
                <div className="flex w-full flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                        {request.referred_by && (
                            <>
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => onDownloadReferral(request)}
                                    leftIcon={<FileText size={14} />}
                                    className="!rounded-xl"
                                >
                                    Download Referral PDF
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setFormModalView(isReferralView ? 'student' : 'referral')}
                                    leftIcon={<ClipboardList size={14} />}
                                    className="!rounded-xl border border-slate-200"
                                >
                                    {isReferralView ? 'View Student Form' : 'View Referral Form'}
                                </Button>
                            </>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 ml-auto">
                        {isCareStaffCounselingApprovable(request.status) && (
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                    onApprove(request);
                                    onClose();
                                }}
                                className="!rounded-xl !bg-emerald-600 hover:!bg-emerald-700"
                            >
                                Approve
                            </Button>
                        )}
                        {canScheduleNow && (
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => onSchedule(request)}
                                leftIcon={<Calendar size={14} />}
                                className="!rounded-xl !bg-[#0c2348] hover:!bg-[#143263]"
                            >
                                Schedule Session
                            </Button>
                        )}
                        {isCounselingReschedulable(request.status) && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => onReschedule(request)}
                                className="!rounded-xl"
                            >
                                Reschedule
                            </Button>
                        )}
                        {canCompleteNow && (
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => onComplete(request)}
                                leftIcon={<CheckCircle2 size={14} />}
                                className="!rounded-xl !bg-emerald-600 hover:!bg-emerald-700"
                            >
                                Complete
                            </Button>
                        )}
                        {hasOutcomeActions && (
                            <Button
                                variant="secondary"
                                size="sm"
                                aria-label="Counseling action menu"
                                onClick={(e) => onOpenOutcomeMenu(request, e)}
                                leftIcon={<MoreHorizontal size={14} />}
                                className="!rounded-xl"
                            >
                                Outcomes &amp; Follow-up
                            </Button>
                        )}
                        <Button variant="secondary" size="sm" onClick={onClose} className="!rounded-xl">
                            Close
                        </Button>
                    </div>
                </div>
            )}
        >
            <div className="mx-auto max-w-4xl space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <CareDetailField label="Student ID" value={request.student_id || '—'} mono />
                    <CareDetailField
                        label="Request Type"
                        value={request.referred_by ? `Referred by ${request.referred_by}` : (request.request_type || 'Student Self-Referral')}
                    />
                    <CareDetailField label="Date Filed" value={formatDateTime(request.created_at)} />
                    <CareDetailField
                        label="Scheduled Session"
                        value={scheduledDate ? new Date(scheduledDate as string).toLocaleString() : 'Not scheduled'}
                    />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <CareDetailField label="Course & Year" value={request.course_year || '—'} />
                    <CareDetailField label="Contact Number" value={request.contact_number || 'N/A'} />
                </div>

                {isReferralView ? (
                    <>
                        <CareDetailSection title="Reason for Referral">
                            <p className="whitespace-pre-wrap">{request.reason_for_referral || 'No reasons specified.'}</p>
                        </CareDetailSection>
                        <CareDetailSection title="Initial Actions Taken by Department">
                            <p className="whitespace-pre-wrap">{request.personal_actions_taken || 'None reported.'}</p>
                        </CareDetailSection>
                    </>
                ) : (
                    <>
                        <CareDetailSection title="Reason / Description of Concern">
                            <p className="whitespace-pre-wrap">{request.reason_for_referral || request.description || 'No reasons specified.'}</p>
                        </CareDetailSection>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <CareDetailSection title="Personal Actions Taken">
                                <p className="whitespace-pre-wrap">{request.personal_actions_taken || 'None reported.'}</p>
                            </CareDetailSection>
                            <CareDetailSection title="Duration of Concern">
                                <p className="whitespace-pre-wrap">{request.date_duration_of_concern || 'Not specified.'}</p>
                            </CareDetailSection>
                        </div>
                    </>
                )}

                {request.resolution_notes && (
                    <CareDetailSection title="Session & Resolution Notes">
                        <p className="whitespace-pre-wrap">{request.resolution_notes}</p>
                    </CareDetailSection>
                )}
            </div>
        </Modal>
    );
};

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
        visibleCounselingReqs,
        counselingPageSize,
        onFitCounselingPageSize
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
    const [localDetailReq, setLocalDetailReq] = useState<any>(null);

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
    const activeDetailReq = localDetailReq || (showCounselingFormModal ? viewFormReq : null);

    const openRequestDetail = (req: any) => {
        setLocalDetailReq(req);
        setViewFormReq(req);
        setFormModalView(req.referred_by ? 'referral' : 'student');
        setShowCounselingFormModal(true);
    };

    const closeRequestDetail = () => {
        setLocalDetailReq(null);
        setShowCounselingFormModal(false);
        setViewFormReq(null);
    };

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
                <div className="bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0a192f] md:from-[#0b1d3a] md:via-[#1e3a8a] md:to-[#1d4ed8] rounded-xl md:rounded-3xl px-3 py-2.5 sm:p-5 md:p-6 text-white shadow-sm border border-white/10 md:border-0 flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-4 shrink-0">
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

                {/* White Toolbar - Unified Search + Status Quick-Jump & Scrollable Status Tabs */}
                {counselingTab !== 'Calendar' && counselingTab !== 'Evaluations' && (
                    <div className="flex flex-col xl:flex-row xl:items-center gap-2 bg-white rounded-xl md:rounded-3xl border border-slate-200/85 p-2 md:px-4 md:py-2.5 shadow-2xs shrink-0 w-full min-w-0 overflow-hidden">
                        {/* Search + Mobile Direct Status Jumper */}
                        <div className="flex items-center gap-1.5 xl:order-2 xl:w-72 shrink-0">
                            <div className="relative flex-1 min-w-0">
                                <Search size={13} className="pointer-events-none absolute left-2.5 md:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={mobileSearchTerm}
                                    onChange={(e) => setMobileSearchTerm(e.target.value)}
                                    placeholder="Search name, ID, or referrer..."
                                    aria-label="Search counseling requests"
                                    className="w-full rounded-lg md:rounded-full border border-slate-200 bg-slate-50/70 md:bg-white pl-7 md:pl-9 pr-6 md:pr-8 py-1 md:py-1.5 text-[11px] md:text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                                />
                                {mobileSearchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => setMobileSearchTerm('')}
                                        aria-label="Clear search"
                                        className="absolute right-2 md:right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        <X size={12} />
                                    </button>
                                )}
                            </div>
                            <div className="relative md:hidden shrink-0">
                                <Filter size={11} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[#0c2348]" />
                                <select
                                    aria-label="Filter counseling status"
                                    value={counselingTab}
                                    onChange={(e) => {
                                        setCounselingTab(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="rounded-lg border border-slate-200 bg-slate-50/80 pl-6 pr-5 py-1 text-[11px] font-bold text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none max-w-[148px] truncate"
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
                        <div className="relative flex items-center flex-1 w-full min-w-0 xl:order-1">
                            {/* Scroll Left Button */}
                            {canScrollLeft && (
                                <button
                                    type="button"
                                    onClick={() => handleScrollTabs('left')}
                                    aria-label="Scroll tabs left"
                                    className="absolute left-0.5 md:left-1.5 z-10 flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-md border border-slate-200 hover:bg-slate-50 hover:text-[#0c2348] transition-all shrink-0 cursor-pointer"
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
                                        pill: 'bg-[#0c2348] text-white border-[#0c2348] shadow-xs',
                                        badge: 'bg-white/20 text-white'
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
                                            className={`inline-flex items-center gap-1.5 md:gap-2 rounded-full px-2.5 py-1 md:px-3.5 md:py-1.5 text-[10.5px] md:text-xs font-semibold border transition-all duration-150 shrink-0 select-none whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                                                isActive
                                                    ? activeStyle.pill
                                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                                            }`}
                                        >
                                            <span>{tab.label}</span>
                                            <span
                                                className={`inline-flex items-center justify-center min-w-[1.1rem] md:min-w-[1.25rem] h-4 md:h-5 px-1 md:px-1.5 rounded-full text-[9.5px] md:text-[11px] font-bold ${
                                                    isActive
                                                        ? activeStyle.badge
                                                        : 'bg-slate-100 text-slate-500'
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
                                    className="absolute right-0.5 md:right-1.5 z-10 flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-md border border-slate-200 hover:bg-slate-50 hover:text-[#0c2348] transition-all shrink-0 cursor-pointer"
                                >
                                    <ChevronRight size={14} />
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Main Content Area */}
                {counselingTab === 'Evaluations' ? (
                    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl md:rounded-3xl border border-slate-200/80 bg-white shadow-xs">
                        <CounselingEvaluationsList
                            evaluations={evaluations}
                            questions={evaluationQuestions}
                            hasForm={hasEvaluationForm}
                            isLoading={evaluationsLoading}
                            isError={evaluationsError}
                            onRetry={loadEvaluations}
                            onManageForm={() => setShowEvaluationBuilder(true)}
                        />
                    </div>
                ) : counselingTab === 'Calendar' ? (
                    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl md:rounded-3xl border border-slate-200/80 bg-white shadow-xs">
                        <div className="min-h-0 flex-1 overflow-auto p-2.5 sm:p-4">
                            <CalendarView requests={counselingReqs} />
                        </div>
                    </div>
                ) : (
                    <CareUnifiedList
                        ariaLabel="Counseling requests"
                        onFitPageSize={onFitCounselingPageSize}
                        columns={[
                            { key: 'student', label: 'Student' },
                            { key: 'student_id', label: 'Student ID' },
                            { key: 'department', label: 'Department' },
                            { key: 'program', label: 'Program' },
                            { key: 'year', label: 'Year' },
                            { key: 'type', label: 'Request Type' },
                            { key: 'date', label: 'Date' },
                            { key: 'status', label: 'Status', align: 'right' }
                        ]}
                        isLoading={loading}
                        loadingText="Loading counseling requests..."
                        isEmpty={filteredCounselingReqs.length === 0}
                        emptyIcon={<Users size={24} />}
                        emptyTitle="No requests found"
                        emptyHint={
                            mobileSearchTerm.trim()
                                ? `No requests match "${mobileSearchTerm.trim()}".`
                                : 'No records currently match this filter.'
                        }
                        emptyAction={
                            mobileSearchTerm.trim() ? (
                                <button
                                    type="button"
                                    onClick={() => setMobileSearchTerm('')}
                                    className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-[#0c2348] hover:bg-slate-100 cursor-pointer"
                                >
                                    Clear search
                                </button>
                            ) : undefined
                        }
                        mobileHeader={(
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
                        )}
                        pagination={{
                            page: currentPage,
                            pageSize: counselingPageSize ?? COUNSELING_REQUESTS_PAGE_SIZE,
                            total: counselingTotal,
                            itemLabel: 'requests',
                            isLoading: loading,
                            disabled: isRefreshingData,
                            onPageChange: setCurrentPage
                        }}
                    >
                        {filteredCounselingReqs.map((req) => {
                            const isDone = isCounselingSessionDone(req.status);
                            const hasRowMenu = isDone || isCounselingReschedulable(req.status);
                            const scheduled = getCounselingScheduledDate(req);
                            const parsedCourseYear = splitCourseAndYear(req.course_year);
                            return (
                                <CareUnifiedListRow
                                    key={req.id}
                                    onClick={() => openRequestDetail(req)}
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
                                    leading={getInitials(req.student_name)}
                                    badges={
                                        req.follow_up_of ? (
                                            <span className="rounded-full bg-indigo-50 border border-indigo-200/70 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                                                Follow-up
                                            </span>
                                        ) : undefined
                                    }
                                    cells={[
                                        { content: toTitleCase(req.student_name, '—') },
                                        { content: req.student_id || '—', mono: true, mobileLabel: 'ID', className: 'whitespace-nowrap' },
                                        {
                                            content: formatShortDepartment(req.department),
                                            title: req.department || undefined,
                                            mobileLabel: 'Dept',
                                            className: 'whitespace-nowrap'
                                        },
                                        {
                                            content: parsedCourseYear.course,
                                            title: parsedCourseYear.rawCourse || undefined,
                                            mobileLabel: 'Program',
                                            className: 'whitespace-nowrap'
                                        },
                                        {
                                            content: parsedCourseYear.year,
                                            mobileLabel: 'Year',
                                            className: 'whitespace-nowrap'
                                        },
                                        {
                                            content: req.referred_by
                                                ? `Referred (${req.referred_by})`
                                                : (req.request_type || 'Self-Referral'),
                                            mobileLabel: 'Type',
                                            className: 'max-w-[13rem] truncate'
                                        },
                                        {
                                            content: scheduled
                                                ? `Session ${new Date(scheduled as string).toLocaleDateString()}`
                                                : formatDate(req.created_at),
                                            mobileLabel: 'Date',
                                            className: 'whitespace-nowrap tabular-nums'
                                        },
                                        {
                                            content: (
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${getCounselingStatusTone(req.status)}`}>
                                                    {getCounselingStatusLabel(req.status)}
                                                </span>
                                            ),
                                            isStatus: true,
                                            align: 'right'
                                        }
                                    ]}
                                />
                            );
                        })}
                    </CareUnifiedList>
                )}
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

            {/* Anchored Request Detail & Action Modal */}
            {activeDetailReq && (
                <CounselingDetailModal
                    request={activeDetailReq}
                    view={formModalView}
                    setFormModalView={setFormModalView}
                    onClose={closeRequestDetail}
                    onViewProfile={handleViewProfile}
                    onApprove={handleApproveRequest}
                    onSchedule={(req: any) => {
                        closeRequestDetail();
                        setSelectedApp(req);
                        setScheduleModalMode('schedule');
                        setScheduleData({ date: '', time: '', notes: '' });
                        setShowScheduleModal(true);
                    }}
                    onComplete={(req: any) => {
                        closeRequestDetail();
                        setSelectedApp(req);
                        setCompletionForm({ id: req.id, student_id: req.student_id, publicNotes: '', privateNotes: '' });
                        setShowCompleteModal(true);
                    }}
                    onReschedule={(req: any) => {
                        closeRequestDetail();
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
                    onOpenOutcomeMenu={(req: any, e: React.MouseEvent<HTMLButtonElement>) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        openOutcomeMenu(req, {
                            x: Math.max(12, rect.right - 280),
                            y: Math.max(80, rect.top - 120)
                        });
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
