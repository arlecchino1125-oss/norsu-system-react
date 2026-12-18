import React from 'react';
import { createPortal } from 'react-dom';
import { Archive, XCircle } from '../../../../../components/icons/solarIcons';
import { m, AnimatePresence } from 'framer-motion';
import { formatDate, formatDateTime, formatTime, toTitleCase } from '../../../../../utils/formatters';
import StatusBadge from '../../../../../components/StatusBadge';

import { PASS_STATUS, FAIL_STATUS } from '../constants';
import { canMarkNatPassed, isNatFinalizedStatus } from '../utils';

const NatApplicationDetailsModal = ({
    archiveApplication,
    canArchiveRecords = false,
    closeSelectedAppModal,
    formatAssignedSlot,
    isLoadingSelectedApp,
    selectedApp,
    showModal,
    supportsAttendance,
    updateStatus
}: any) => {
    const anchorTarget = typeof document !== 'undefined'
        ? document.getElementById('staff-content-region')
        : null;

    const modalNode = (
        <AnimatePresence>
            {showModal && selectedApp && (
                <m.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={
                        anchorTarget
                            ? 'absolute max-md:fixed inset-x-0 bottom-0 top-[4.25rem] max-md:top-[3.15rem] z-20 max-md:z-[70] flex bg-slate-950/35 p-1.5 sm:p-3 backdrop-blur-[2px]'
                            : 'fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4 md:p-6 backdrop-blur-sm overflow-y-auto'
                    }
                >
                    <m.div
                        initial={{ opacity: 0, scale: 0.98, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98, y: 10 }}
                        transition={{ type: 'spring', duration: 0.4, bounce: 0.1 }}
                        className={`bg-white rounded-2xl border border-slate-200/80 shadow-2xl w-full overflow-hidden flex flex-col ${
                            anchorTarget ? 'h-full' : 'max-w-3xl my-auto max-h-[85vh]'
                        }`}
                    >
                        {/* Header */}
                        <div className="px-5 py-4 md:px-7 md:py-5 bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0f2952] text-white flex-shrink-0 relative overflow-hidden">
                            <div className="flex justify-between items-start relative z-10 gap-4">
                                <div>
                                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-200/80 mb-0.5">Negros Oriental State University — CARE Center</p>
                                    <h3 className="font-extrabold text-lg md:text-xl tracking-tight text-white leading-tight">NAT APPLICATION FORM</h3>
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-[11px] text-blue-100/80 font-medium">
                                        <span>Submitted: {formatDateTime(selectedApp.created_at)}</span>
                                        {selectedApp.isArchivedRecord && (
                                            <span className="text-amber-300 font-semibold">
                                                Finalized: {formatDateTime(selectedApp.archived_at || selectedApp.completed_at)}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2.5 shrink-0">
                                    <StatusBadge status={selectedApp.status} />
                                    <button
                                        type="button"
                                        aria-label="Close NAT application details"
                                        onClick={closeSelectedAppModal}
                                        className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/20 text-white flex items-center justify-center transition-all focus:outline-none focus:ring-2 focus:ring-white/40 cursor-pointer"
                                    >
                                        <XCircle size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>

                    {/* Content Section */}
                    <div className="flex-1 overflow-y-auto p-8 space-y-6">
                        {isLoadingSelectedApp ? (
                            <div className="flex flex-col items-center justify-center py-20 space-y-4">
                                <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
                                <p className="text-sm font-semibold text-slate-500">Loading applicant details...</p>
                            </div>
                        ) : (
                            <>
                                {/* Reference ID Bento */}
                                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-extrabold text-slate-600 uppercase tracking-wider">Reference ID</span>
                                        <span className="font-mono font-black text-slate-900 text-base">{selectedApp.reference_id}</span>
                                    </div>
                                    {!isNatFinalizedStatus(selectedApp.status) && (
                                        <span className="text-xs text-slate-600 font-semibold">Pending Decision</span>
                                    )}
                                </div>

                                {/* Personal Info Bento */}
                                <div className="bg-slate-50/50 rounded-2xl border border-slate-100/80 p-5">
                                    <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">Personal Information</h4>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">First Name</p><p className="text-sm font-extrabold text-slate-800">{toTitleCase(selectedApp.first_name, '—')}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Last Name</p><p className="text-sm font-extrabold text-slate-800">{toTitleCase(selectedApp.last_name, '—')}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Middle Name</p><p className="text-sm font-semibold text-slate-700">{toTitleCase(selectedApp.middle_name, '—')}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Suffix</p><p className="text-sm font-semibold text-slate-700">{selectedApp.suffix || '—'}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Date of Birth</p><p className="text-sm font-semibold text-slate-700">{selectedApp.dob || '—'}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Age</p><p className="text-sm font-semibold text-slate-700">{selectedApp.age || '—'}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Place of Birth</p><p className="text-sm font-semibold text-slate-700">{toTitleCase(selectedApp.place_of_birth, '—')}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Nationality</p><p className="text-sm font-semibold text-slate-700">{selectedApp.nationality || '—'}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Sex</p><p className="text-sm font-semibold text-slate-700">{selectedApp.sex || '—'}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Gender Identity</p><p className="text-sm font-semibold text-slate-700">{selectedApp.gender_identity || '—'}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Civil Status</p><p className="text-sm font-semibold text-slate-700">{selectedApp.civil_status || '—'}</p></div>
                                    </div>
                                </div>

                                {/* Address Bento */}
                                <div className="bg-slate-50/50 rounded-2xl border border-slate-100/80 p-5">
                                    <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">Address</h4>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Street</p><p className="text-sm font-semibold text-slate-700">{toTitleCase(selectedApp.street, '—')}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">City/Municipality</p><p className="text-sm font-semibold text-slate-700">{toTitleCase(selectedApp.city, '—')}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Province</p><p className="text-sm font-semibold text-slate-700">{toTitleCase(selectedApp.province, '—')}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Zip Code</p><p className="text-sm font-semibold text-slate-700">{selectedApp.zip_code || '—'}</p></div>
                                    </div>
                                </div>

                                {/* Contact Bento */}
                                <div className="bg-slate-50/50 rounded-2xl border border-slate-100/80 p-5">
                                    <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">Contact Information</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Mobile</p><p className="text-sm font-semibold text-slate-700">{selectedApp.mobile || '—'}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Email</p><p className="text-sm font-semibold text-slate-700 break-all">{selectedApp.email || '—'}</p></div>
                                        <div><p className="block text-[10px] font-bold text-slate-450 uppercase mb-0.5">Facebook URL</p><p className="text-sm font-semibold text-slate-700 break-all">{selectedApp.facebook_url || '—'}</p></div>
                                    </div>
                                </div>

                                {/* Education Bento */}
                                <div className="bg-slate-50/50 rounded-2xl border border-slate-100/80 p-5">
                                    <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">Educational Background</h4>
                                    <div>
                                        <p className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Reason for Applying</p>
                                        <p className="text-sm font-semibold text-slate-700 leading-relaxed">{selectedApp.reason || '—'}</p>
                                    </div>
                                </div>

                                {/* Course Preferences Bento */}
                                <div className="bg-slate-50/60 rounded-2xl border border-slate-200/80 p-5">
                                    <h4 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest mb-4 border-b border-slate-200/60 pb-2">Course Preferences</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="md:col-span-2">
                                            <p className="block text-[10px] font-bold text-slate-450 uppercase mb-1.5">Priority Course</p>
                                            <span className="text-sm font-black text-slate-900 bg-white border border-slate-200/80 px-3 py-2 rounded-xl inline-block">{selectedApp.priority_course || '—'}</span>
                                        </div>
                                        <div>
                                            <p className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Alternative Course 1</p>
                                            <p className="text-sm font-bold text-slate-700">{selectedApp.alt_course_1 || '—'}</p>
                                        </div>
                                        <div>
                                            <p className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Alternative Course 2</p>
                                            <p className="text-sm font-bold text-slate-700">{selectedApp.alt_course_2 || '—'}</p>
                                        </div>
                                        {selectedApp.isArchivedRecord && (
                                            <div className="md:col-span-2 mt-2">
                                                <p className="block text-[10px] font-bold text-slate-450 uppercase mb-1.5">Activated Course</p>
                                                <span className="text-sm font-black text-emerald-950 bg-emerald-100/40 px-3 py-2 rounded-xl inline-block">{selectedApp.activated_course || '—'}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Test Schedule Bento */}
                                <div className="bg-slate-50/60 rounded-2xl border border-slate-200/80 p-5">
                                    <h4 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest mb-4 border-b border-slate-200/60 pb-2">Test Schedule</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <p className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Test Date</p>
                                            <p className="text-sm font-extrabold text-slate-900">{formatDate(selectedApp.test_date)}</p>
                                        </div>
                                        {supportsAttendance ? (
                                            <>
                                                <div>
                                                    <p className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Time In</p>
                                                    <p className="text-sm font-bold text-emerald-600 font-mono">{formatTime(selectedApp.time_in, '-')}</p>
                                                </div>
                                                <div>
                                                    <p className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Time Out</p>
                                                    <p className="text-sm font-bold text-rose-500 font-mono">{formatTime(selectedApp.time_out, '-')}</p>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <div>
                                                    <p className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Test Slot</p>
                                                    <p className="text-sm font-bold text-slate-800">{formatAssignedSlot(selectedApp.test_time)}</p>
                                                </div>
                                                <div>
                                                    <p className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Current Status</p>
                                                    <p className="text-sm font-bold text-slate-800">{selectedApp.status || 'Submitted'}</p>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-5 py-3.5 md:px-6 md:py-4 border-t border-slate-100 bg-slate-50/60 flex-shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 max-md:pr-14">
                        <div className="flex flex-wrap items-center gap-2 flex-1">
                            {!isNatFinalizedStatus(selectedApp.status) && !isLoadingSelectedApp && (
                                <>
                                    <button
                                        type="button"
                                        disabled={!canMarkNatPassed(selectedApp)}
                                        onClick={() => updateStatus(selectedApp, PASS_STATUS)}
                                        className={`px-5 py-2.5 rounded-xl font-bold text-xs md:text-sm transition-all focus:outline-none focus:ring-2 ${canMarkNatPassed(selectedApp) ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-sm hover:from-emerald-600 hover:to-green-700 cursor-pointer focus:ring-emerald-500/50' : 'cursor-not-allowed bg-slate-200 text-slate-400 focus:ring-slate-300'}`}
                                        title={canMarkNatPassed(selectedApp) ? 'Mark as passed' : 'Time In and Time Out are required before passing'}
                                    >
                                        Pass
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => updateStatus(selectedApp, FAIL_STATUS)}
                                        className="px-5 py-2.5 bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white rounded-xl font-bold text-xs md:text-sm shadow-sm transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500/50"
                                    >
                                        Fail
                                    </button>
                                </>
                            )}
                            {canArchiveRecords && archiveApplication && !selectedApp.isArchivedRecord && !isLoadingSelectedApp && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        archiveApplication(selectedApp.id);
                                        closeSelectedAppModal();
                                    }}
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold text-xs md:text-sm transition-all cursor-pointer"
                                >
                                    <Archive size={14} />
                                    <span>Archive</span>
                                </button>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={closeSelectedAppModal}
                            className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300/80 text-slate-700 rounded-xl font-bold text-xs md:text-sm transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-slate-300"
                        >
                            Close
                        </button>
                    </div>
                </m.div>
            </m.div>
        )}
        </AnimatePresence>
    );

    if (typeof document !== 'undefined') {
        return createPortal(modalNode, anchorTarget || document.body);
    }
    return modalNode;
};

export default NatApplicationDetailsModal;
