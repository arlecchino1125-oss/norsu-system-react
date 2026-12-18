import React, { useState, useRef, useEffect, useCallback } from 'react';
import Modal from '../../../../../components/ui/Modal';
import {
    Filter, GraduationCap, XCircle, Download, Paperclip, RefreshCw,
    ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Search, X, Users,
    Send, CheckCircle
} from '../../../../../components/icons/solarIcons';
import StatusBadge from '../../../../../components/StatusBadge';
import { formatDate, toTitleCase } from '../../../../../utils/formatters';
import { buildStudentAddress } from '../../../../../utils/studentFields';
import {
    getStoredAssetEntries,
    openStoredAsset,
    parseCareNotesPayload
} from '../../../../../utils/storageAssets';
import { SUPPORT_STATUS } from '../../../../../utils/workflow';
import { Button } from '../../../../../components/ui/Button';
import {
    CareUnifiedList,
    CareUnifiedListRow,
    formatShortDepartment
} from '../../../components/CareUnifiedList';
import { useCareStaffSupport } from '../hooks/useCareStaffSupport';
import type { CareStaffSupportPageProps } from '../hooks/useCareStaffSupport';
import { SUPPORT_REQUESTS_PAGE_SIZE } from '../supportData';
import { SUPPORT_DOCUMENT_ACCEPT } from '../../../../../utils/inputSecurity';

const getInitials = (name?: string | null) => {
    if (!name) return 'ST';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'ST';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const TAB_ACTIVE_STYLES: Record<string, { pill: string; badge: string }> = {
    [SUPPORT_STATUS.SUBMITTED]: {
        pill: 'bg-purple-600 text-white border-purple-600 shadow-xs',
        badge: 'bg-purple-800 text-white'
    },
    [SUPPORT_STATUS.FORWARDED_TO_DEPT]: {
        pill: 'bg-blue-50 text-blue-700 border-blue-200 shadow-xs',
        badge: 'bg-blue-100 text-blue-800'
    },
    [SUPPORT_STATUS.VISIT_SCHEDULED]: {
        pill: 'bg-teal-50 text-teal-700 border-teal-200 shadow-xs',
        badge: 'bg-teal-100 text-teal-800'
    },
    'dept_updates': {
        pill: 'bg-orange-50 text-orange-700 border-orange-200 shadow-xs',
        badge: 'bg-orange-100 text-orange-800'
    },
    [SUPPORT_STATUS.COMPLETED]: {
        pill: 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-xs',
        badge: 'bg-emerald-100 text-emerald-800'
    }
};

const getStatusBadgeClass = (status: string) => {
    switch (status) {
        case SUPPORT_STATUS.SUBMITTED:
            return 'bg-purple-50 text-purple-700 border-purple-200';
        case SUPPORT_STATUS.FORWARDED_TO_DEPT:
            return 'bg-blue-50 text-blue-700 border-blue-200';
        case SUPPORT_STATUS.VISIT_SCHEDULED:
            return 'bg-teal-50 text-teal-700 border-teal-200';
        case SUPPORT_STATUS.RESOLVED_BY_DEPT:
            return 'bg-teal-50 text-teal-700 border-teal-200';
        case SUPPORT_STATUS.REFERRED_TO_CARE:
            return 'bg-orange-50 text-orange-700 border-orange-200';
        case SUPPORT_STATUS.APPROVED:
            return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        case SUPPORT_STATUS.REJECTED:
            return 'bg-rose-50 text-rose-700 border-rose-200';
        case SUPPORT_STATUS.COMPLETED:
            return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        default:
            return 'bg-gray-50 text-gray-700 border-gray-200';
    }
};


/** Full-screen review modal for one support request, with status-dependent staff actions. */
const SupportRequestModal = ({
    request, student, supportForm, setSupportForm, letterFile, setLetterFile,
    isForwardingSupport, isFinalizingSupport, showToast, parseDeptNotes, renderDetailedDescription,
    onClose, onPrint, onForward, onLetterFileChange, onFinalize
}: any) => {
    const carePayload = parseCareNotesPayload(request.care_notes);
    const hasCarePayload = Boolean(carePayload?.notes?.trim()) || Boolean(carePayload?.letterReference);
    return (
        <Modal
            open
            onClose={onClose}
            anchorId="staff-content-region"
            size="full"
            title="Support Application"
            subtitle={`${toTitleCase(request.student_name, 'Student')} · Filed ${formatDate(request.created_at)}`}
            headerMeta={(
                <div className="flex items-center gap-3">
                    <StatusBadge status={request.status} />
                    <Button variant="secondary" onClick={onPrint} className="!rounded-xl !p-2.5 !bg-gray-50 hover:!bg-gray-100 hover:text-blue-600 shadow-sm border-gray-200 transition-colors" title="Print Application"><Download size={18} /></Button>
                </div>
            )}
        >
            <div className="space-y-4 sm:space-y-6">
                {/* Student Information Section */}
                        <section className="bg-gray-50/80 p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-gray-100/80 shadow-sm relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl"></div>
                            <h4 className="font-bold text-xs sm:text-sm text-purple-600 mb-3 sm:mb-5 uppercase tracking-widest flex items-center gap-2 relative z-10">
                                <GraduationCap size={16} /> Student Information
                            </h4>
                            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 text-sm relative z-10">
                                <div><p className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5 sm:mb-1">Full Name</p><div className="font-semibold text-gray-900 text-xs sm:text-base">{toTitleCase(request.student_name, '—')}</div></div>
                                <div><p className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5 sm:mb-1">Date Filed</p><div className="font-semibold text-gray-900 text-xs sm:text-base">{formatDate(request.created_at)}</div></div>
                                <div><p className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5 sm:mb-1">Date of Birth</p><div className="font-semibold text-gray-900 text-xs sm:text-base">{student?.dob || '-'}</div></div>
                                <div><p className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5 sm:mb-1">Program — Year</p><div className="font-semibold text-gray-900 text-xs sm:text-base">{request.course_year || `${student?.course || '-'} - ${student?.year_level || '-'}`}</div></div>
                                <div><p className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5 sm:mb-1">Mobile</p><div className="font-semibold text-gray-900 text-xs sm:text-base">{student?.mobile || '-'}</div></div>
                                <div><p className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5 sm:mb-1">Email</p><div className="font-semibold text-gray-900 text-xs sm:text-base truncate">{student?.email || '-'}</div></div>
                                <div className="col-span-2 sm:col-span-2 lg:col-span-3"><p className="block text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5 sm:mb-1">Home Address</p><div className="font-semibold text-gray-900 text-xs sm:text-base">{buildStudentAddress(student) || '-'}</div></div>
                            </div>
                        </section>

                        {/* Section A: Studies */}
                        <section>
                            <h4 className="font-bold text-sm text-purple-600 mb-3 uppercase tracking-wider border-b pb-1">A. Your Studies</h4>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between border-b border-gray-50 pb-1"><span className="text-gray-500">1st Priority:</span><span className="font-medium text-gray-900">{student?.priority_course || 'N/A'}</span></div>
                                <div className="flex justify-between border-b border-gray-50 pb-1"><span className="text-gray-500">2nd Priority:</span><span className="font-medium text-gray-900">{student?.alt_course_1 || 'N/A'}</span></div>
                                <div className="flex justify-between"><span className="text-gray-500">3rd Priority:</span><span className="font-medium text-gray-900">{student?.alt_course_2 || 'N/A'}</span></div>
                            </div>
                        </section>

                        {/* Categories & Particulars */}
                        <section>
                            <h4 className="font-bold text-sm text-purple-600 mb-3 uppercase tracking-wider border-b pb-1">B. Particulars of Need</h4>
                            <div className="mb-4">
                                <p className="text-xs font-bold text-gray-600 mb-1">Categories:</p>
                                <div className="flex flex-wrap gap-1">
                                    {request.support_type ? request.support_type.split(', ').map((cat: string) => (
                                        <span key={cat} className="bg-white border border-gray-200 px-2 py-1 rounded text-xs text-gray-700">{cat}</span>
                                    )) : <span className="text-xs text-gray-400">None</span>}
                                </div>
                            </div>
                            {renderDetailedDescription(request.description)}
                            {request.documents_url && (() => {
                                const urls = getStoredAssetEntries(request.documents_url);
                                return urls.length > 0 ? (
                                    <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-lg space-y-2">
                                        <p className="text-xs font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1"><Paperclip size={12} /> Supporting Documents ({urls.length})</p>
                                        {urls.map((url: string, idx: number) => (
                                            <Button
                                                key={url}
                                                variant="ghost"
                                                type="button"
                                                onClick={async () => {
                                                    try {
                                                        await openStoredAsset('support_documents', url, 300, {
                                                            category: 'support-student',
                                                            requestId: Number(request.id),
                                                            index: idx
                                                        });
                                                    } catch (error: any) {
                                                        showToast?.(error.message || 'Unable to open the selected document.', 'error');
                                                    }
                                                }}
                                                leftIcon={<Download size={14} className="flex-shrink-0" />}
                                                className="w-full !justify-start !py-1 !text-left text-sm font-medium !text-blue-700 hover:!text-blue-900 hover:underline !rounded-none !bg-transparent"
                                            >
                                                <span className="truncate">Document {idx + 1} — {decodeURIComponent(url.split('/').pop() || 'file')}</span>
                                            </Button>
                                        ))}
                                    </div>
                                ) : null;
                            })()}
                        </section>


                        {/* CARE Staff Endorsement (read-only) */}
                        {hasCarePayload && (
                            <section className="bg-slate-50/90 p-5 rounded-xl border border-slate-200/80">
                                <h4 className="font-bold text-sm text-slate-800 mb-4 uppercase tracking-widest flex items-center gap-2">
                                    <Paperclip size={16} /> CARE Staff Endorsement
                                </h4>
                                <div className="text-sm text-gray-800 space-y-3">
                                    {carePayload.notes ? (
                                        <div>
                                            <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">Notes Sent to the College Designate</p>
                                            <p className="whitespace-pre-wrap bg-white border border-slate-200/80 p-3 rounded-lg">{carePayload.notes}</p>
                                        </div>
                                    ) : (
                                        <p className="text-sm italic text-gray-500">No notes were added for this endorsement.</p>
                                    )}
                                    {carePayload.letterReference && (
                                        <div>
                                            <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">Uploaded Endorsement Letter</p>
                                            <Button
                                                variant="secondary"
                                                type="button"
                                                onClick={async () => {
                                                    try {
                                                        await openStoredAsset('support_documents', carePayload.letterReference, 300, {
                                                            category: 'support-endorsement',
                                                            requestId: Number(request.id)
                                                        });
                                                    } catch (error) {
                                                        showToast?.(error.message || 'Unable to open the endorsement letter.', 'error');
                                                    }
                                                }}
                                                leftIcon={<Download size={14} />}
                                                className="w-full sm:w-auto !justify-center !bg-white border-gray-200"
                                            >
                                                View Endorsement Letter
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}


                        {/* Action Section */}
                        <section className="bg-gray-50 p-5 rounded-xl border border-gray-200">
                            <h4 className="font-bold text-sm text-gray-700 mb-4 uppercase tracking-wider">Staff Actions</h4>

                            {request.status === SUPPORT_STATUS.SUBMITTED && (
                                <div>
                                    <label htmlFor="care-support-dean-notes" className="block text-xs font-bold text-gray-700 mb-1">CARE Staff Notes (For College Designate)</label>
                                    <textarea id="care-support-dean-notes" rows={3} value={supportForm.care_notes} onChange={e => setSupportForm({ ...supportForm, care_notes: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Add endorsement notes..."></textarea>
                                    <div className="mt-3">
                                        <label htmlFor="care-support-endorsement-letter" className="block text-xs font-bold text-gray-700 mb-1">Attach Endorsement Letter (Optional)</label>
                                        <input id="care-support-endorsement-letter" type="file" accept={SUPPORT_DOCUMENT_ACCEPT} onChange={onLetterFileChange} className="w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-yellow-50 file:text-yellow-700 hover:file:bg-yellow-100" />
                                        {letterFile && (
                                            <div className="flex items-center gap-2 mt-1.5 bg-yellow-50 border border-yellow-100 rounded-lg px-3 py-1.5">
                                                <Paperclip size={12} className="text-yellow-600" />
                                                <span className="text-xs text-gray-700 truncate flex-1">{letterFile.name}</span>
                                                <Button variant="ghost" size="sm" type="button" onClick={() => setLetterFile(null)} className="!text-red-400 hover:!text-red-600 !p-0"><XCircle size={14} /></Button>
                                            </div>
                                        )}
                                    </div>
                                    <Button variant="primary" disabled={isForwardingSupport} isLoading={isForwardingSupport} onClick={onForward} className="w-full mt-3 !bg-yellow-500 hover:!bg-yellow-600 !py-2 !rounded-lg !shadow-none">{isForwardingSupport ? 'Forwarding...' : 'Forward to College Designate'}</Button>
                                </div>
                            )}

                            {request.status === SUPPORT_STATUS.FORWARDED_TO_DEPT && (
                                <div className="text-center text-sm text-gray-500 italic py-4">Waiting for College Designate review...</div>
                            )}

                            {request.status === SUPPORT_STATUS.VISIT_SCHEDULED && (() => {
                                const deptUpdate = parseDeptNotes(request.dept_notes);
                                return (
                                    <div className="space-y-4">
                                        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
                                            <p className="text-xs font-bold text-slate-700 uppercase mb-1">Department Visit Scheduled</p>
                                            <p className="text-sm text-slate-900">
                                                {deptUpdate?.scheduled_date || 'Schedule pending'}
                                            </p>
                                            {deptUpdate?.approval_notes && (
                                                <p className="text-sm text-slate-700 mt-2 whitespace-pre-wrap">{deptUpdate.approval_notes}</p>
                                            )}
                                        </div>
                                        <div className="text-center text-sm text-gray-500 italic py-2">
                                            Waiting for the department visit outcome before CARE Staff completes the case.
                                        </div>
                                    </div>
                                );
                            })()}

                            {(request.status === SUPPORT_STATUS.APPROVED || request.status === SUPPORT_STATUS.REJECTED) && (
                                <div>
                                    <div className={`p-3 rounded-lg mb-3 ${request.status === SUPPORT_STATUS.APPROVED ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                                        <p className="text-xs font-bold uppercase">College Designate's Decision: {request.status}</p>
                                        <p className="text-sm mt-1">{request.dept_notes || 'No notes provided.'}</p>
                                    </div>
                                    <label htmlFor="care-support-resolution" className="block text-xs font-bold text-gray-700 mb-1">Final Resolution / Ideas for Student</label>
                                    <textarea id="care-support-resolution" rows={3} value={supportForm.resolution_notes} onChange={e => setSupportForm({ ...supportForm, resolution_notes: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Provide solution or next steps..."></textarea>
                                    <Button variant="primary" disabled={isFinalizingSupport} isLoading={isFinalizingSupport} onClick={onFinalize} className="w-full mt-2 !bg-green-600 hover:!bg-green-700 !py-2 !rounded-lg !shadow-none">{isFinalizingSupport ? 'Completing...' : 'Notify Student & Complete'}</Button>
                                </div>
                            )}

                            {(request.status === SUPPORT_STATUS.REFERRED_TO_CARE || request.status === SUPPORT_STATUS.RESOLVED_BY_DEPT) && (() => {
                                let referral: any = null;
                                try { referral = JSON.parse(request.dept_notes); } catch { /* not JSON */ }
                                return (
                                    <div>
                                        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-5 mb-4">
                                            <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                                                <Send size={14} /> Department Referral Report
                                            </h5>
                                            {referral ? (
                                                <div className="space-y-3">
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div>
                                                            <p className="text-[10px] font-bold text-gray-500 uppercase">Referred By</p>
                                                            <p className="text-sm font-semibold text-gray-900">{referral.referred_by || '-'}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] font-bold text-gray-500 uppercase">Date Acted / Visit Date</p>
                                                            <p className="text-sm font-semibold text-gray-900">{referral.date_acted || '-'}</p>
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">Actions Taken During Visit</p>
                                                        <p className="text-sm text-gray-800 bg-white p-3 rounded-lg border border-gray-100 whitespace-pre-wrap">{referral.actions_taken || 'None provided'}</p>
                                                    </div>
                                                    {referral.comments && (
                                                        <div>
                                                            <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">Other Comments / Observations</p>
                                                            <p className="text-sm text-gray-800 bg-white p-3 rounded-lg border border-gray-100 whitespace-pre-wrap">{referral.comments}</p>
                                                        </div>
                                                    )}
                                                    {referral.signature && (
                                                        <div>
                                                            <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">Signature</p>
                                                            <div className="bg-white p-2 rounded-lg border border-gray-200 inline-block">
                                                                <img src={referral.signature} alt="Referrer Signature" className="max-h-20" />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <p className="text-sm text-gray-600">{request.dept_notes || 'No referral details provided.'}</p>
                                            )}
                                        </div>
                                        <label htmlFor="care-support-referral-resolution" className="block text-xs font-bold text-gray-700 mb-1">Final Resolution / Ideas for Student</label>
                                        <textarea id="care-support-referral-resolution" rows={3} value={supportForm.resolution_notes} onChange={e => setSupportForm({ ...supportForm, resolution_notes: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Provide solution or next steps..."></textarea>
                                        <Button variant="primary" disabled={isFinalizingSupport} isLoading={isFinalizingSupport} onClick={onFinalize} className="w-full mt-2 !bg-green-600 hover:!bg-green-700 !py-2 !rounded-lg !shadow-none">{isFinalizingSupport ? 'Completing...' : 'Notify Student & Complete'}</Button>
                                    </div>
                                );
                            })()}

                            {request.status === SUPPORT_STATUS.COMPLETED && (
                                <p className="text-xs text-green-600 font-bold bg-green-50 p-2 rounded"><CheckCircle size={12} className="inline mr-1" /> Request Resolved</p>
                            )}
                        </section>
                </div>
            </Modal>
        );
    };

const CareStaffSupportPage = ({ functions, refreshSignal = 0 }: CareStaffSupportPageProps) => {
    const {
        showToast,
        supportTotal,
        currentPage,
        setCurrentPage,
        supportPageSize,
        onFitSupportPageSize,
        supportLoading,
        supportTab,
        setSupportTab,
        supportCategory,
        setSupportCategory,
        isRefreshingData,
        showSupportModal,
        setShowSupportModal,
        selectedSupportReq,
        selectedStudent,
        supportForm,
        setSupportForm,
        letterFile,
        setLetterFile,
        isForwardingSupport,
        isFinalizingSupport,
        parseDeptNotes,
        supportTabs,
        visibleSupportReqs,
        handleRefreshData,
        openSupportModal,
        handleForwardSupport,
        handleLetterFileChange,
        handleFinalizeSupport,
        handlePrintSupport,
        renderDetailedDescription
    } = useCareStaffSupport({ functions, refreshSignal });

    const [isMobileHeroSummaryOpen, setIsMobileHeroSummaryOpen] = useState(false);
    const [mobileSearchTerm, setMobileSearchTerm] = useState('');

    // Horizontal scroll state for status tabs strip
    const tabsContainerRef = useRef<HTMLDivElement | null>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [isPointerDown, setIsPointerDown] = useState(false);
    const dragStartX = useRef(0);
    const dragStartScrollLeft = useRef(0);
    const hasDragged = useRef(false);

    const updateTabScrollIndicators = useCallback(() => {
        const el = tabsContainerRef.current;
        if (!el) return;
        const maxScrollLeft = el.scrollWidth - el.clientWidth;
        setCanScrollLeft(el.scrollLeft > 4);
        setCanScrollRight(maxScrollLeft - el.scrollLeft > 4);
    }, []);

    useEffect(() => {
        updateTabScrollIndicators();
        const el = tabsContainerRef.current;
        if (!el) return;

        el.addEventListener('scroll', updateTabScrollIndicators, { passive: true });
        window.addEventListener('resize', updateTabScrollIndicators);
        return () => {
            el.removeEventListener('scroll', updateTabScrollIndicators);
            window.removeEventListener('resize', updateTabScrollIndicators);
        };
    }, [updateTabScrollIndicators, supportTabs.length]);

    useEffect(() => {
        const el = tabsContainerRef.current;
        if (!el) return;
        const activeTabEl = el.querySelector<HTMLButtonElement>('[data-active="true"]');
        if (activeTabEl && typeof activeTabEl.scrollIntoView === 'function') {
            activeTabEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        }
    }, [supportTab]);

    const handleScrollTabs = (direction: 'left' | 'right') => {
        const el = tabsContainerRef.current;
        if (!el) return;
        const delta = Math.max(180, Math.round(el.clientWidth * 0.65));
        if (typeof el.scrollBy === 'function') {
            el.scrollBy({
                left: direction === 'left' ? -delta : delta,
                behavior: 'smooth'
            });
        }
    };

    const handleTabsWheel = (e: React.WheelEvent<HTMLDivElement>) => {
        const el = tabsContainerRef.current;
        if (!el) return;
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) {
            el.scrollLeft += e.deltaY;
        }
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === 'touch') return;
        const el = tabsContainerRef.current;
        if (!el) return;
        setIsPointerDown(true);
        hasDragged.current = false;
        dragStartX.current = e.clientX;
        dragStartScrollLeft.current = el.scrollLeft;
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isPointerDown) return;
        const el = tabsContainerRef.current;
        if (!el) return;
        const dx = e.clientX - dragStartX.current;
        if (Math.abs(dx) > 5) {
            hasDragged.current = true;
            el.scrollLeft = dragStartScrollLeft.current - dx;
        }
    };

    const handlePointerUpOrCancel = () => {
        if (isPointerDown) {
            setIsPointerDown(false);
        }
    };

    // Pipeline stage counts from supportTabs
    const submittedCount = supportTabs.find((t) => t.id === SUPPORT_STATUS.SUBMITTED)?.count || 0;
    const forwardedCount = supportTabs.find((t) => t.id === SUPPORT_STATUS.FORWARDED_TO_DEPT)?.count || 0;
    const visitScheduledCount = supportTabs.find((t) => t.id === SUPPORT_STATUS.VISIT_SCHEDULED)?.count || 0;
    const deptUpdatesCount = supportTabs.find((t) => t.id === 'dept_updates')?.count || 0;
    const completedCount = supportTabs.find((t) => t.id === SUPPORT_STATUS.COMPLETED)?.count || 0;

    const actionNeededCount = submittedCount + deptUpdatesCount;
    const inCollegeCount = forwardedCount + visitScheduledCount;
    const activeTabObj = supportTabs.find((t) => t.id === supportTab);

    const filteredSupportReqs = mobileSearchTerm.trim()
        ? visibleSupportReqs.filter((req) => {
              const q = mobileSearchTerm.trim().toLowerCase();
              return (
                  String(req.student_name || '').toLowerCase().includes(q) ||
                  String(req.student_id || '').toLowerCase().includes(q) ||
                  String(req.support_type || '').toLowerCase().includes(q) ||
                  String(req.status || '').toLowerCase().includes(q)
              );
          })
        : visibleSupportReqs;

    return (
        <>
            <div className="flex h-full min-h-0 w-full min-w-0 flex-col gap-2 md:gap-4">
                {/* Header Toolbar (Dark Gradient: Compact on Mobile, Unchanged on Desktop) */}
                <div
                    style={{ background: 'linear-gradient(135deg, #0b1d3a 0%, #1e3a8a 100%)' }}
                    className="bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0a192f] rounded-xl md:rounded-3xl px-3 py-2.5 sm:p-5 md:p-6 text-white shadow-md border border-white/10 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 md:gap-4 shrink-0"
                >
                    <div className="flex items-center justify-between md:block gap-2">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 md:gap-3">
                                <h1 className="text-base sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white leading-tight truncate">
                                    Additional Support Management
                                </h1>
                                <span className="hidden md:inline-flex rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-xs font-semibold text-purple-200 shrink-0">
                                    {supportTotal} Total
                                </span>
                            </div>
                            <p className="mt-0.5 md:mt-1 text-[11px] md:text-sm font-medium text-purple-200/80 line-clamp-1 md:line-clamp-none">
                                Manage and respond to student support requests across all categories.
                            </p>
                        </div>

                        {/* Mobile Collapsible Pipeline Summary Pill */}
                        <button
                            type="button"
                            onClick={() => setIsMobileHeroSummaryOpen((prev) => !prev)}
                            aria-expanded={isMobileHeroSummaryOpen}
                            aria-label="Toggle support pipeline summary"
                            className="inline-flex md:hidden items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-purple-100 hover:bg-white/15 transition shrink-0 cursor-pointer"
                        >
                            <span>{supportTotal} Total</span>
                            {isMobileHeroSummaryOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                    </div>

                    {/* Mobile Collapsible Pipeline Breakdown Drawer (Default Minimized) */}
                    {isMobileHeroSummaryOpen && (
                        <div className="grid grid-cols-4 gap-1.5 pt-1.5 border-t border-white/10 md:hidden animate-fade-in">
                            <button
                                type="button"
                                onClick={() => {
                                    setSupportTab(SUPPORT_STATUS.SUBMITTED);
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-purple-200 truncate">Submitted</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{submittedCount}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setSupportTab(SUPPORT_STATUS.FORWARDED_TO_DEPT);
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-sky-300 truncate">In College</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{inCollegeCount}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setSupportTab('dept_updates');
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-amber-300 truncate">Updates</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{deptUpdatesCount}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setSupportTab(SUPPORT_STATUS.COMPLETED);
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-300 truncate">Completed</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{completedCount}</p>
                            </button>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={handleRefreshData}
                        disabled={isRefreshingData}
                        className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur-sm transition-all duration-200 hover:shadow-sm disabled:opacity-50 self-start xl:self-auto cursor-pointer"
                    >
                        <RefreshCw size={14} className={isRefreshingData ? 'animate-spin' : ''} />
                        <span>{isRefreshingData ? 'Refreshing...' : 'Refresh Data'}</span>
                    </button>
                </div>

                {/* White Toolbar: Unified Search + Category Filter Row & Horizontally Scrollable Status Tabs */}
                <div className="bg-white rounded-xl md:rounded-3xl border border-slate-200/85 p-2 md:px-4 md:py-2.5 shadow-2xs flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 shrink-0 w-full min-w-0 overflow-hidden">
                    {/* Search + Shared Category Filter (Top row on Mobile, Far-right on Desktop) */}
                    <div className="order-1 xl:order-2 flex items-center gap-1.5 md:gap-2 w-full xl:w-auto shrink-0">
                        <div className="relative flex-1 xl:w-56 min-w-0">
                            <Search size={13} className="pointer-events-none absolute left-2.5 md:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={mobileSearchTerm}
                                onChange={(e) => setMobileSearchTerm(e.target.value)}
                                placeholder="Search student, ID, or category..."
                                aria-label="Search support requests"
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

                        {/* Category filter dropdown */}
                        <label className="inline-flex items-center gap-1.5 md:gap-2 rounded-lg md:rounded-full border border-slate-200 bg-slate-50/80 md:bg-white px-2 py-1 md:px-3.5 md:py-1.5 hover:border-slate-300 transition-colors shrink-0 max-w-[152px] md:max-w-[220px]">
                            <Filter size={12} className="text-[#0c2348] shrink-0 md:w-[13px] md:h-[13px]" />
                            <span className="sr-only">Support category</span>
                            <select
                                aria-label="Filter support requests by category"
                                value={supportCategory}
                                onChange={(e) => {
                                    setSupportCategory(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="cursor-pointer bg-transparent text-[11px] md:text-xs font-bold text-slate-700 focus:outline-none pr-1 truncate w-full"
                            >
                                {['All', 'Working Student Support', 'Indigenous Persons Support', 'Orphan Support', 'Financial Hardship'].map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {/* Status pills (Horizontally Scrollable Strip with Chevrons, Drag & Touch Momentum) */}
                    <div className="order-2 xl:order-1 relative flex items-center w-full xl:w-auto min-w-0 flex-1">
                        {canScrollLeft && (
                            <button
                                type="button"
                                onClick={() => handleScrollTabs('left')}
                                aria-label="Scroll tabs left"
                                className="absolute left-0.5 md:left-1 z-10 flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-md border border-slate-200 hover:bg-slate-50 hover:text-[#0c2348] transition-all shrink-0 cursor-pointer"
                            >
                                <ChevronLeft size={14} />
                            </button>
                        )}

                        <div
                            ref={tabsContainerRef}
                            onWheel={handleTabsWheel}
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUpOrCancel}
                            onPointerCancel={handlePointerUpOrCancel}
                            className={`flex items-center gap-1.5 md:gap-2 overflow-x-auto overflow-y-hidden py-0.5 px-0.5 w-full min-w-0 touch-pan-x overscroll-x-contain select-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
                                isPointerDown ? 'cursor-grabbing' : 'cursor-grab'
                            }`}
                            style={{ WebkitOverflowScrolling: 'touch' }}
                        >
                            {supportTabs.map((tab) => {
                                const isActive = supportTab === tab.id;
                                const activeStyle = TAB_ACTIVE_STYLES[tab.id] || {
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
                                            setSupportTab(tab.id);
                                            setCurrentPage(1);
                                        }}
                                        className={`inline-flex items-center gap-1.5 md:gap-2 rounded-full px-2.5 py-1 md:px-4 md:py-1.5 text-[10.5px] md:text-xs font-semibold border transition-all duration-150 shrink-0 select-none whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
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

                        {canScrollRight && (
                            <button
                                type="button"
                                onClick={() => handleScrollTabs('right')}
                                aria-label="Scroll tabs right"
                                className="absolute right-0.5 md:right-1 z-10 flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-md border border-slate-200 hover:bg-slate-50 hover:text-[#0c2348] transition-all shrink-0 cursor-pointer"
                            >
                                <ChevronRight size={14} />
                            </button>
                        )}
                    </div>
                </div>

                {/* Unified Headerless Stacked Row List Card */}
                <CareUnifiedList
                    ariaLabel="Support requests"
                    onFitPageSize={onFitSupportPageSize}
                    columns={[
                        { key: 'student', label: 'Student' },
                        { key: 'student_id', label: 'Student ID' },
                        { key: 'department', label: 'Department' },
                        { key: 'category', label: 'Support Category' },
                        { key: 'date', label: 'Date Filed' },
                        { key: 'status', label: 'Status', align: 'right' }
                    ]}
                    isLoading={supportLoading}
                    loadingText="Loading support requests..."
                    isEmpty={filteredSupportReqs.length === 0}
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
                                <div className="flex items-center gap-1.5">
                                    <h2 className="text-xs font-extrabold text-slate-900 truncate">
                                        {activeTabObj?.label || 'Support Requests'}
                                    </h2>
                                    {supportCategory !== 'All' && (
                                        <span className="shrink-0 rounded-md bg-blue-50 border border-blue-200/70 px-1.5 py-0.5 text-[9px] font-bold text-[#0c2348] truncate max-w-[110px]">
                                            {supportCategory}
                                        </span>
                                    )}
                                </div>
                                <p className="text-[10px] font-medium text-slate-500">
                                    {filteredSupportReqs.length} {filteredSupportReqs.length === 1 ? 'record' : 'records'} shown
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                                <div className="rounded-lg border border-amber-200/80 bg-[#fffbeb] px-2 py-0.5 text-center min-w-[54px]">
                                    <span className="block text-[8px] font-extrabold uppercase tracking-wider text-amber-600">Action</span>
                                    <span className="block text-[11px] font-black text-amber-800 leading-tight">{actionNeededCount}</span>
                                </div>
                                <div className="rounded-lg border border-sky-200/80 bg-[#eff6ff] px-2 py-0.5 text-center min-w-[54px]">
                                    <span className="block text-[8px] font-extrabold uppercase tracking-wider text-sky-600">College</span>
                                    <span className="block text-[11px] font-black text-sky-800 leading-tight">{inCollegeCount}</span>
                                </div>
                            </div>
                        </div>
                    )}
                    pagination={{
                        page: currentPage,
                        pageSize: supportPageSize ?? SUPPORT_REQUESTS_PAGE_SIZE,
                        total: supportTotal,
                        itemLabel: 'requests',
                        isLoading: supportLoading,
                        disabled: isRefreshingData,
                        onPageChange: setCurrentPage
                    }}
                >
                    {filteredSupportReqs.map((req) => (
                        <CareUnifiedListRow
                            key={req.id}
                            onClick={() => openSupportModal(req)}
                            leading={getInitials(req.student_name)}
                            cells={[
                                { content: toTitleCase(req.student_name, '—') },
                                { content: req.student_id || '—', mono: true, mobileLabel: 'ID', className: 'whitespace-nowrap' },
                                {
                                    content: formatShortDepartment(req.department),
                                    title: req.department || undefined,
                                    mobileLabel: 'Dept',
                                    className: 'whitespace-nowrap'
                                },
                                { content: req.support_type || 'General Support', mobileLabel: 'Category' },
                                { content: formatDate(req.created_at), mobileLabel: 'Filed', className: 'whitespace-nowrap tabular-nums' },
                                {
                                    content: (
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusBadgeClass(req.status)}`}>
                                            {req.status}
                                        </span>
                                    ),
                                    isStatus: true,
                                    align: 'right'
                                }
                            ]}
                        />
                    ))}
                </CareUnifiedList>
            </div>

            {/* Support Modal - Anchored full-region overlay (matches attendees list) */}
            {showSupportModal && selectedSupportReq && (
                <SupportRequestModal
                    request={selectedSupportReq}
                    student={selectedStudent}
                    supportForm={supportForm}
                    setSupportForm={setSupportForm}
                    letterFile={letterFile}
                    setLetterFile={setLetterFile}
                    isForwardingSupport={isForwardingSupport}
                    isFinalizingSupport={isFinalizingSupport}
                    showToast={showToast}
                    parseDeptNotes={parseDeptNotes}
                    renderDetailedDescription={renderDetailedDescription}
                    onClose={() => setShowSupportModal(false)}
                    onPrint={handlePrintSupport}
                    onForward={handleForwardSupport}
                    onLetterFileChange={handleLetterFileChange}
                    onFinalize={handleFinalizeSupport}
                />
            )}
        </>
    );
};

export default CareStaffSupportPage;

