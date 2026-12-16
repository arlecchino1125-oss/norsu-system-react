import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'framer-motion';
import {
    Plus, Bell, Calendar, Clock, MapPin, Users, UserX, Star, XCircle, Download, CheckCircle, Edit, Archive, RefreshCw, ClipboardList, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Search, X
} from '../../../../../components/icons/solarIcons';
import { usePermissions } from '../../../../../hooks/usePermissions';
import { managedArchiveService } from '../../../../../services/managedArchiveService';
import { supabase } from '../../../../../lib/supabase';
import { exportToExcel } from '../../../../../utils/dashboardUtils';
import { formatDate, toTitleCase } from '../../../../../utils/formatters';
import { computeGenderDemographics } from '../../analytics/utils/needsAssessmentExport';
import { Button } from '../../../../../components/ui/Button';
import PaginationControls from '../../../../../components/PaginationControls';
import Modal from '../../../../../components/ui/Modal';
import { Card, CardContent, CardHeader } from '../../../../../components/ui/Card';
import { AttendanceProofButton } from '../../../../../components/AttendanceProofButton';
import { useEventsData } from '../../../../../hooks/useEventsData';
import { SystemEvent } from '../../../../../types/models';
import { getCoursesWithDepartments, getDepartments } from '../../../../../services/careStaffService';
import {
    EVENT_ACTIVITY_TYPES,
    SECTION_OPTIONS,
    YEAR_LEVEL_OPTIONS,
    applyEventAudienceQuery,
    cleanAudienceValues,
    getAudienceValues,
    getAudienceLabel,
    getEventAudienceType,
    isAttendanceActivityType
} from '../../../../../utils/eventAudience';
import type { CareStaffDashboardFunctions } from '../../../types';
import EventEvaluationBuilderModal from './EventEvaluationBuilderModal';
import EventEvaluationResultsModal from './EventEvaluationResultsModal';
import EventEvaluationTemplatesModal from './EventEvaluationTemplatesModal';
import EventEvaluationPreviewModal from './EventEvaluationPreviewModal';
import { getEvaluationsForEvents, listTemplates, type EvaluationForm } from '../eventEvaluationService';
import { getEventWindows } from '../../../../../utils/eventWindows';
import { useCareStaffEvents, getEventScheduleProblem, suggestExtendDate, nowCloseDate, getEventTypeBadgeClass, getArchivedEventTypeBadgeClass, isVisibleForStaffFilter, getAudienceModeLabel, getAudienceBulletItems, isRegistrationEvent, formatRegistrationDeadline, getRegistrationStatusClass } from '../hooks/useCareStaffEvents';
import { CareUnifiedList, CareUnifiedListRow, useCareFitPageSize } from '../../../components/CareUnifiedList';
import type { CareStaffEventsPageProps } from '../hooks/useCareStaffEvents';

const REGISTRANT_STATUS_OPTIONS = ['All', 'Registered', 'Attended', 'Absent', 'Cancelled'];
const ITEMS_PER_PAGE = 20;
const EVENTS_PAGE_SIZE = 10;

const ListPager = ({ page, totalPages, totalItems, onPageChange, itemLabel = 'students' }: { page: number; totalPages: number; totalItems: number; onPageChange: (page: number) => void; itemLabel?: string }) => (
    totalPages > 1 ? (
        <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50/70 px-4 py-2 text-xs text-gray-500">
            <span>{totalItems} {itemLabel} · Page {page} of {totalPages}</span>
            <div className="flex items-center gap-1">
                <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-white"><ChevronLeft size={14} /></button>
                <button type="button" aria-label="Next page" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-white"><ChevronRight size={14} /></button>
            </div>
        </div>
    ) : null
);
const getStudentName = (student: any) => [student.first_name, student.middle_name, student.last_name, student.suffix]
    .map((part) => String(part || '').trim())
    .filter(Boolean)
    .join(' ');

const EventFormModal = ({
    newEvent, setNewEvent, editingEventId, setEditingEventId, createEvent, isSavingEvent, departmentOptions, courseOptions, getCurrentLocation, setShowEventModal, renderAudienceCheckboxGroup, applyScheduleField
}: any) => {
    const isActivity = isAttendanceActivityType(newEvent.type);
    const isRegistration = isRegistrationEvent(newEvent);
    const hasFilteredAudience = newEvent.audience_type !== 'all_students' && newEvent.audience_type !== 'peer_facilitators';
    const [templates, setTemplates] = useState<EvaluationForm[] | null>(null);
    const [templateId, setTemplateId] = useState('');
    const [templateError, setTemplateError] = useState(false);
    const [previewTemplate, setPreviewTemplate] = useState<EvaluationForm | null>(null);
    const [showScheduleErrors, setShowScheduleErrors] = useState(false);
    const selectedTemplate = templates?.find(template => String(template.id) === templateId) ?? templates?.[0];
    const scheduleProblem = showScheduleErrors ? getEventScheduleProblem(newEvent) : null;
    const defaultDeadline = getEventWindows({ ...newEvent, attendance_closes_at: null }).closesAt;
    const deadlineLabel = defaultDeadline?.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    const formTitle = `${editingEventId ? 'Edit' : 'Create'} ${isActivity ? 'Event' : 'Announcement'}`;

    useEffect(() => {
        if (editingEventId || !isActivity) return;
        let active = true;
        void listTemplates().then(available => {
            if (active) {
                setTemplates(available);
                setTemplateError(false);
            }
        }).catch(() => {
            if (active) setTemplateError(true);
        });
        return () => { active = false; };
    }, [editingEventId, isActivity]);

    const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base sm:text-sm font-medium text-slate-700 shadow-2xs transition-all placeholder:font-normal placeholder:text-slate-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/10';
    const regInputClass = 'w-full rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-base sm:text-sm font-medium text-slate-700 shadow-2xs transition-all placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/10';
    const labelClass = 'mb-1.5 block text-sm font-semibold text-slate-700';
    const helpClass = 'mt-1.5 text-xs leading-5 text-slate-600';
    const sectionTitleClass = 'text-xs font-bold uppercase tracking-wider text-slate-600';
    const checkboxRowClass = 'flex min-h-[44px] cursor-pointer select-none items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base sm:text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:border-slate-300';
    const closeModal = () => { setShowEventModal(false); setEditingEventId(null); };

    return (
        <>
            {createPortal(
                // Anchored to #staff-content-region like the other staff modals: fills the page area
                // below the header and right of the sidebar, so it never slides under either.
                <div className="absolute inset-x-0 bottom-0 top-[4.25rem] z-20 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs animate-fade-in sm:p-6">
                    <div role="dialog" aria-modal="true" aria-labelledby="event-form-title" inert={Boolean(previewTemplate)} aria-hidden={previewTemplate ? true : undefined} className={`flex max-h-full w-full ${isActivity ? 'max-w-5xl' : 'max-w-xl'} flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl animate-scale-in`}>
                        {/* Header */}
                        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
                            <div className="flex min-w-0 items-center gap-3">
                                <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                                    <Calendar size={20} />
                                </span>
                                <div className="min-w-0">
                                    <h3 id="event-form-title" className="text-lg font-bold text-slate-900">{formTitle}</h3>
                                    <p className="text-sm text-slate-600">
                                        {isActivity ? 'Fill in event schedule, audience, and attendance settings.' : 'Configure details for this campus announcement.'}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                aria-label="Close event form"
                                disabled={isSavingEvent}
                                onClick={closeModal}
                                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Body - scrollable; two columns on desktop for events */}
                        <form id="event-form" onSubmit={e => {
                            if (isSavingEvent || (isActivity && !editingEventId && (templates === null || templateError))) {
                                e.preventDefault();
                                return;
                            }
                            const problem = getEventScheduleProblem(newEvent);
                            setShowScheduleErrors(true);
                            if (problem) {
                                e.preventDefault();
                                const fieldIds = { event_date: 'event-date', event_time: 'event-start-time', end_time: 'event-end-time', attendance_closes_at: 'event-attendance-closes' };
                                document.getElementById(fieldIds[problem.field])?.focus();
                                return;
                            }
                            void createEvent(e, isActivity && !editingEventId ? selectedTemplate : undefined);
                        }} className="custom-scrollbar flex-1 overflow-y-auto">
                            <div className={isActivity ? 'grid lg:grid-cols-2 lg:divide-x lg:divide-slate-100' : ''}>
                                {/* Left column: details */}
                                <section aria-labelledby="event-details-heading" className="space-y-4 p-6">
                                    <h4 id="event-details-heading" className={sectionTitleClass}>Details</h4>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div>
                                            <label htmlFor="event-category" className={labelClass}>Category</label>
                                            <select
                                                id="event-category"
                                                className={`${inputClass} cursor-pointer`}
                                                value={newEvent.type}
                                                onChange={e => {
                                                    const nextType = e.target.value as SystemEvent['type'];
                                                    const nextIsActivity = isAttendanceActivityType(nextType);
                                                    setNewEvent({
                                                        ...newEvent,
                                                        type: nextType,
                                                        participation_mode: nextIsActivity ? (newEvent.participation_mode || 'general_attendance') : 'general_attendance',
                                                        audience_type: nextIsActivity ? (newEvent.audience_type || 'all_students') : 'all_students',
                                                        attendance_required: nextIsActivity ? Boolean(newEvent.attendance_required) : false,
                                                        capacity: nextIsActivity ? (newEvent.capacity || null) : null,
                                                        registration_deadline: nextIsActivity ? (newEvent.registration_deadline || '') : ''
                                                    });
                                                }}
                                            >
                                                {EVENT_ACTIVITY_TYPES.map((type) => (
                                                    <option key={type} value={type}>{type}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label htmlFor="event-title" className={labelClass}>
                                                Title <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                id="event-title"
                                                required
                                                className={inputClass}
                                                value={newEvent.title}
                                                onChange={e => setNewEvent({ ...newEvent, title: e.target.value })}
                                                placeholder="e.g., Campus Fair 2026"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="event-description" className={labelClass}>
                                            Description <span className="text-rose-500">*</span>
                                        </label>
                                        <textarea
                                            id="event-description"
                                            required
                                            rows={4}
                                            className={`${inputClass} resize-y leading-relaxed`}
                                            value={newEvent.description}
                                            onChange={e => setNewEvent({ ...newEvent, description: e.target.value })}
                                            placeholder="Briefly describe the purpose, agenda, or highlights..."
                                        />
                                    </div>

                                    {isActivity ? (
                                        <>
                                            <div>
                                                <label htmlFor="event-location" className={labelClass}>Location / venue</label>
                                                <input
                                                    id="event-location"
                                                    className={inputClass}
                                                    value={newEvent.location}
                                                    onChange={e => setNewEvent({ ...newEvent, location: e.target.value })}
                                                    placeholder="e.g., Main Gym, Audio-Visual Room"
                                                />
                                            </div>

                                            {!editingEventId && (
                                                <div>
                                                    <div className="mb-1.5 flex items-center justify-between gap-3">
                                                        <label htmlFor="event-evaluation-template" className="text-sm font-semibold text-slate-700">Evaluation form</label>
                                                        {selectedTemplate && !templateError && (
                                                            <button type="button" onClick={() => setPreviewTemplate(selectedTemplate)} className="-my-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-purple-700 hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500">Preview form</button>
                                                        )}
                                                    </div>
                                                    {templateError ? (
                                                        <p role="alert" className="text-sm text-rose-700">Could not load saved templates. Close and reopen this form to retry.</p>
                                                    ) : templates === null ? (
                                                        <p role="status" className="text-sm text-slate-600">Loading saved templates…</p>
                                                    ) : templates.length === 0 ? (
                                                        <p className="text-sm text-slate-600">No saved evaluation templates. Add one in Evaluation Templates to include it with new events.</p>
                                                    ) : (
                                                        <select id="event-evaluation-template" value={String(selectedTemplate?.id ?? '')} onChange={e => setTemplateId(e.target.value)} disabled={isSavingEvent} className={`${inputClass} cursor-pointer`}>
                                                            {templates.map(template => <option key={template.id} value={template.id}>{template.title}</option>)}
                                                        </select>
                                                    )}
                                                    <p className={helpClass}>
                                                        {templates?.length ? 'This saved form is included when you create the event. ' : ''}Students can evaluate after the event ends, until the attendance &amp; evaluation deadline.
                                                    </p>
                                                </div>
                                            )}

                                            {/* Advanced Verification Accordion */}
                                            <details className="group rounded-xl border border-slate-200/80 bg-slate-50/60">
                                                <summary className="flex cursor-pointer select-none items-center justify-between rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100/60">
                                                    <span>Advanced</span>
                                                    <span className="flex items-center gap-1 text-xs font-medium text-slate-600">
                                                        Photo &amp; location checks
                                                        <ChevronDown size={14} className="transition-transform group-open:rotate-180" />
                                                    </span>
                                                </summary>
                                                <div className="space-y-3 border-t border-slate-200/80 p-4">
                                                    <p className="text-sm leading-5 text-slate-600">
                                                        Proof-of-presence checks apply only while the event is running.
                                                    </p>
                                                    <label htmlFor="event-require-photo" className={checkboxRowClass}>
                                                        <input
                                                            id="event-require-photo"
                                                            type="checkbox"
                                                            checked={Boolean(newEvent.require_photo)}
                                                            onChange={e => setNewEvent({ ...newEvent, require_photo: e.target.checked })}
                                                            className="h-4 w-4 cursor-pointer rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                                        />
                                                        <span>Require photo on time in</span>
                                                    </label>
                                                    <div className="space-y-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5">
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <label htmlFor="event-require-geolocation" className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-blue-900">
                                                                <input
                                                                    id="event-require-geolocation"
                                                                    type="checkbox"
                                                                    checked={Boolean(newEvent.require_geolocation)}
                                                                    onChange={e => setNewEvent({ ...newEvent, require_geolocation: e.target.checked })}
                                                                    className="h-4 w-4 cursor-pointer rounded border-blue-300 text-blue-600 focus:ring-blue-500"
                                                                />
                                                                <span>Require geolocation (within 200m of venue)</span>
                                                            </label>
                                                            {newEvent.require_geolocation && <div className="flex flex-wrap gap-2">
                                                                <button type="button" onClick={getCurrentLocation} className="flex cursor-pointer items-center gap-1 py-2 text-sm font-semibold text-blue-700 hover:text-blue-900 hover:underline"><MapPin size={14} /> My location</button>
                                                                <span className="text-slate-300">·</span>
                                                                <button type="button" onClick={() => setNewEvent({ ...newEvent, latitude: '9.306', longitude: '123.306' })} className="flex cursor-pointer items-center gap-1 py-2 text-sm text-slate-600 hover:text-slate-800 hover:underline"><MapPin size={14} /> Reset campus</button>
                                                            </div>}
                                                        </div>
                                                        {newEvent.require_geolocation && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                            <input type="number" step="any" aria-label="Latitude" placeholder="Latitude (e.g. 9.306)" className="w-full rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 font-mono text-base text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-400 sm:text-sm" value={newEvent.latitude} onChange={e => setNewEvent({ ...newEvent, latitude: e.target.value })} />
                                                            <input type="number" step="any" aria-label="Longitude" placeholder="Longitude (e.g. 123.306)" className="w-full rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 font-mono text-base text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-400 sm:text-sm" value={newEvent.longitude} onChange={e => setNewEvent({ ...newEvent, longitude: e.target.value })} />
                                                        </div>}
                                                    </div>
                                                </div>
                                            </details>
                                        </>
                                    ) : (
                                        /* Simple Announcement Date */
                                        <div className="sm:w-1/2">
                                            <label htmlFor="event-date" className={labelClass}>
                                                Date <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                id="event-date"
                                                type="date"
                                                required
                                                className={inputClass}
                                                value={newEvent.event_date}
                                                onChange={e => applyScheduleField('event_date', e.target.value)}
                                            />
                                        </div>
                                    )}

                                    {!editingEventId && (
                                        <label htmlFor="event-send-push-notification" className={checkboxRowClass}>
                                            <input
                                                id="event-send-push-notification"
                                                type="checkbox"
                                                checked={newEvent.send_push_notification !== false}
                                                onChange={e => setNewEvent({ ...newEvent, send_push_notification: e.target.checked })}
                                                className="h-4 w-4 cursor-pointer rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                            />
                                            <span>Send push notification to Public Hub subscribers</span>
                                        </label>
                                    )}
                                </section>

                                {/* Right column: schedule & attendance */}
                                {isActivity && (
                                    <div className="space-y-6 border-t border-slate-100 bg-slate-50/60 p-6 lg:border-t-0">
                                        <section aria-labelledby="event-schedule-heading" className="space-y-4">
                                            <h4 id="event-schedule-heading" className={sectionTitleClass}>Schedule</h4>
                                            <div>
                                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                                    <div>
                                                        <label htmlFor="event-date" className={labelClass}>
                                                            Date <span className="text-rose-500">*</span>
                                                        </label>
                                                        <input
                                                            id="event-date"
                                                            type="date"
                                                            required
                                                            aria-invalid={scheduleProblem?.field === 'event_date' || undefined}
                                                            aria-describedby={scheduleProblem?.field === 'event_date' ? 'event-schedule-error' : undefined}
                                                            className={inputClass}
                                                            value={newEvent.event_date}
                                                            onChange={e => applyScheduleField('event_date', e.target.value)}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label htmlFor="event-start-time" className={labelClass}>
                                                            Start time <span className="text-rose-500">*</span>
                                                        </label>
                                                        <input
                                                            id="event-start-time"
                                                            type="time"
                                                            required
                                                            aria-invalid={scheduleProblem?.field === 'event_time' || undefined}
                                                            aria-describedby={scheduleProblem?.field === 'event_time' ? 'event-schedule-error' : undefined}
                                                            className={inputClass}
                                                            value={newEvent.event_time}
                                                            onChange={e => applyScheduleField('event_time', e.target.value)}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label htmlFor="event-end-time" className={labelClass}>End time</label>
                                                        <input
                                                            id="event-end-time"
                                                            type="time"
                                                            aria-invalid={scheduleProblem?.field === 'end_time' || undefined}
                                                            aria-describedby={scheduleProblem?.field === 'end_time' ? 'event-schedule-error' : 'event-end-help'}
                                                            className={inputClass}
                                                            value={newEvent.end_time}
                                                            onChange={e => applyScheduleField('end_time', e.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                                <p id="event-end-help" className={helpClass}>Leave end time blank for 3 hours after the start.</p>
                                            </div>
                                            <div>
                                                <label htmlFor="event-attendance-closes" className={labelClass}>
                                                    Attendance &amp; evaluation deadline
                                                </label>
                                                <input
                                                    id="event-attendance-closes"
                                                    type="datetime-local"
                                                    aria-invalid={scheduleProblem?.field === 'attendance_closes_at' || undefined}
                                                    aria-describedby={scheduleProblem?.field === 'attendance_closes_at' ? 'event-schedule-error' : 'event-deadline-help'}
                                                    className={inputClass}
                                                    value={newEvent.attendance_closes_at}
                                                    onChange={e => setNewEvent({ ...newEvent, attendance_closes_at: e.target.value })}
                                                />
                                                <p id="event-deadline-help" className={helpClass}>
                                                    {newEvent.attendance_closes_at ? 'Attendance and evaluation close, and the event archives, at this deadline.' : deadlineLabel ? `Default: ${deadlineLabel} (3 days after the event ends). Attendance and evaluation close, and the event archives, then.` : 'Leave blank for 3 days after the event ends. Set a date and start time to see the default deadline.'}
                                                </p>
                                            </div>
                                            {scheduleProblem && <p id="event-schedule-error" role="alert" className="text-sm text-rose-700">{scheduleProblem.message}</p>}
                                        </section>

                                        <section aria-labelledby="event-attendance-heading" className="space-y-4 border-t border-slate-200/70 pt-6">
                                            <h4 id="event-attendance-heading" className={sectionTitleClass}>Attendance &amp; audience</h4>
                                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                <div>
                                                    <label htmlFor="event-mode" className={labelClass}>Mode</label>
                                                    <select
                                                        id="event-mode"
                                                        className={`${inputClass} cursor-pointer`}
                                                        value={newEvent.participation_mode || 'general_attendance'}
                                                        onChange={e => {
                                                            const nextMode = e.target.value as SystemEvent['participation_mode'];
                                                            setNewEvent({
                                                                ...newEvent,
                                                                participation_mode: nextMode,
                                                                attendance_required: nextMode === 'registration_required' ? true : Boolean(newEvent.attendance_required),
                                                                allow_walk_ins: nextMode === 'registration_required' ? Boolean(newEvent.allow_walk_ins) : true
                                                            });
                                                        }}
                                                    >
                                                        <option value="general_attendance">General attendance</option>
                                                        <option value="registration_required">Student registration</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label htmlFor="event-audience" className={labelClass}>Audience</label>
                                                    <select
                                                        id="event-audience"
                                                        className={`${inputClass} cursor-pointer`}
                                                        value={newEvent.audience_type || 'all_students'}
                                                        onChange={e => setNewEvent({
                                                            ...newEvent,
                                                            audience_type: e.target.value as SystemEvent['audience_type']
                                                        })}
                                                    >
                                                        <option value="all_students">All students</option>
                                                        <option value="filtered_students">Selected students</option>
                                                        <option value="graduating_students">Graduating students</option>
                                                        <option value="peer_facilitators">Peer Facilitators</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <label className={checkboxRowClass}>
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(newEvent.attendance_required)}
                                                    onChange={e => setNewEvent({ ...newEvent, attendance_required: e.target.checked })}
                                                    className="h-4 w-4 cursor-pointer rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                                />
                                                <span>Required attendance</span>
                                            </label>

                                            {/* Registration Details Subpanel */}
                                            {isRegistration && (
                                                <div className="grid grid-cols-1 gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 animate-fade-in sm:grid-cols-2">
                                                    <div>
                                                        <label htmlFor="event-capacity" className="mb-1.5 block text-sm font-semibold text-emerald-800">Capacity</label>
                                                        <input
                                                            id="event-capacity"
                                                            type="number"
                                                            min="1"
                                                            className={regInputClass}
                                                            value={newEvent.capacity ?? ''}
                                                            onChange={e => {
                                                                const nextValue = e.target.value;
                                                                setNewEvent({ ...newEvent, capacity: nextValue ? Number(nextValue) : null });
                                                            }}
                                                            placeholder="Unlimited"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label htmlFor="event-registration-deadline" className="mb-1.5 block text-sm font-semibold text-emerald-800">Registration deadline</label>
                                                        <input
                                                            id="event-registration-deadline"
                                                            type="datetime-local"
                                                            className={regInputClass}
                                                            value={newEvent.registration_deadline || ''}
                                                            onChange={e => setNewEvent({ ...newEvent, registration_deadline: e.target.value })}
                                                        />
                                                    </div>
                                                    <label className={`${checkboxRowClass} border-emerald-200 hover:border-emerald-300 sm:col-span-2`}>
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(newEvent.allow_walk_ins)}
                                                            onChange={e => setNewEvent({ ...newEvent, allow_walk_ins: e.target.checked })}
                                                            className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                                        />
                                                        <span>Allow walk-ins</span>
                                                    </label>
                                                </div>
                                            )}

                                            {/* Selected Cohort Filter Checkboxes */}
                                            {hasFilteredAudience && (
                                                <div className="space-y-3 animate-fade-in">
                                                    {renderAudienceCheckboxGroup('Colleges', 'audience_departments', departmentOptions)}
                                                    {renderAudienceCheckboxGroup('Courses', 'audience_courses', courseOptions)}
                                                    {renderAudienceCheckboxGroup('Year levels', 'audience_year_levels', YEAR_LEVEL_OPTIONS)}
                                                    {renderAudienceCheckboxGroup('Sections', 'audience_sections', SECTION_OPTIONS, value => `Section ${value}`)}
                                                </div>
                                            )}
                                        </section>
                                    </div>
                                )}
                            </div>
                        </form>

                        {/* Footer */}
                        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
                            <p className="hidden text-xs text-slate-600 sm:block"><span className="text-rose-500">*</span> Required field</p>
                            <div className="ml-auto flex items-center gap-2.5">
                                <button
                                    type="button"
                                    disabled={isSavingEvent}
                                    onClick={closeModal}
                                    className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-base font-medium text-slate-600 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-800 sm:text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    form="event-form"
                                    disabled={isSavingEvent || (isActivity && !editingEventId && (templates === null || templateError))}
                                    className="cursor-pointer rounded-xl bg-purple-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition-all hover:bg-purple-700 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isSavingEvent ? 'Saving…' : editingEventId ? 'Save changes' : isActivity ? 'Create Event' : 'Create Announcement'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.getElementById('staff-content-region') || document.body
            )}
            {previewTemplate && <EventEvaluationPreviewModal template={previewTemplate} onClose={() => setPreviewTemplate(null)} />}
        </>
    );
};

const AttendeesModal = ({
    showToast, isLoading, attendees, expectedStudents, selectedAttendanceEvent, attendeeFilter, setAttendeeFilter, yearLevelFilter, setYearLevelFilter, attendeeCourseFilter, setAttendeeCourseFilter, attendeeSectionFilter, setAttendeeSectionFilter, setShowAttendeesModal, selectedEventTitle, setExpectedStudents, setSelectedAttendanceEvent, handleVoidAttendance
}: any) => {
    const [attendeeSearch, setAttendeeSearch] = useState('');
    const [attendeeGenderFilter, setAttendeeGenderFilter] = useState('All');
    const [showAttendeeDemographics, setShowAttendeeDemographics] = useState(false);
    const [page, setPage] = useState(1);
    const [confirmVoid, setConfirmVoid] = useState(false);
    const depts = [...new Set(attendees.flatMap((a: any) => a.department ? [a.department] : []))].sort() as string[];
    const yearLevels = [...new Set(attendees.flatMap((a: any) => a.year_level ? [a.year_level] : []))].sort() as string[];
    const courses = [...new Set(attendees.flatMap((a: any) => a.course ? [a.course] : []))].sort() as string[];
    const sections = [...new Set(attendees.flatMap((a: any) => a.section ? [a.section] : []))].sort() as string[];
    const demographics = useMemo(() => computeGenderDemographics(attendees), [attendees]);
    let filtered = attendeeFilter === 'All' ? attendees : attendees.filter(a => a.department === attendeeFilter);
    if (attendeeCourseFilter !== 'All') filtered = filtered.filter(a => a.course === attendeeCourseFilter);
    if (yearLevelFilter !== 'All') filtered = filtered.filter(a => a.year_level === yearLevelFilter);
    if (attendeeSectionFilter !== 'All') filtered = filtered.filter(a => a.section === attendeeSectionFilter);
    if (attendeeGenderFilter !== 'All') {
        const target = attendeeGenderFilter.toLowerCase();
        filtered = filtered.filter((a: any) => {
            const rowSex = String(a.sex || '').trim().toLowerCase();
            const rowGender = String(a.gender_identity || '').trim().toLowerCase();
            if (target === 'female') return rowSex === 'female' || rowSex === 'f';
            if (target === 'male') return rowSex === 'male' || rowSex === 'm';
            if (target === 'other') return rowSex !== 'female' && rowSex !== 'f' && rowSex !== 'male' && rowSex !== 'm';
            return rowGender.includes(target) || rowSex.includes(target);
        });
    }
    const attendeeQuery = attendeeSearch.trim().toLowerCase();
    if (attendeeQuery) filtered = filtered.filter(a => `${a.student_name || ''} ${a.student_id || ''}`.toLowerCase().includes(attendeeQuery));
    const completedCount = attendees.filter(a => a.time_out).length;
    const attendeeByStudentId = new Map<string, any>(attendees.map((att: any) => [String(att.student_id || ''), att]));
    const absentStudents = expectedStudents.filter((student: any) => !attendeeByStudentId.has(String(student.student_id || '')));
    const attendanceRate = expectedStudents.length > 0
        ? Math.round((attendees.length / expectedStudents.length) * 100)
        : null;
    const resetFilters = () => { setAttendeeFilter('All'); setYearLevelFilter('All'); setAttendeeCourseFilter('All'); setAttendeeSectionFilter('All'); setAttendeeGenderFilter('All'); setAttendeeSearch(''); setPage(1); };
    const hasActiveFilters = attendeeFilter !== 'All' || yearLevelFilter !== 'All' || attendeeCourseFilter !== 'All' || attendeeSectionFilter !== 'All' || attendeeGenderFilter !== 'All' || Boolean(attendeeQuery);
    const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
    const safePage = Math.min(page, totalPages);
    const pageItems = filtered.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);
    const selectClass = 'rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-200';
    return createPortal((
        // Anchored to the content region (#staff-content-region) so it fills only the
        // page area — right of the sidebar, below the header — and follows the sidebar
        // when it collapses. z stays below the sidebar (z-30) so its toggle stays usable.
        <div className="absolute inset-x-0 bottom-0 top-[4.25rem] z-20 flex bg-black/30 p-2 backdrop-blur-sm sm:p-3">
            <div className="flex w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-gray-100 p-4 sm:px-6">
                    <div className="min-w-0">
                        <h3 className="text-lg font-bold text-gray-900">Attendees List</h3>
                        <p className="truncate text-xs text-gray-500">
                            {selectedEventTitle}
                            {selectedAttendanceEvent ? ` · Audience: ${getAudienceLabel(selectedAttendanceEvent)}` : ''}
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        {attendees.length > 0 && (
                            <Button variant="danger" size="sm" onClick={() => setConfirmVoid(true)} leftIcon={<XCircle size={14} />}>Void All Attendance</Button>
                        )}
                        <Button variant="secondary" size="sm" onClick={() => {
                            if (filtered.length === 0 && expectedStudents.length === 0) return;
                            const headers = ['Student ID', 'Student Name', 'Sex Assigned at Birth', 'Gender Identity', 'College', 'Course', 'Year Level', 'Section', 'Time In', 'Time Out', 'Status'];
                            // When filters are active export only what's visible; otherwise use the
                            // full expected-students roster (includes absent rows).
                            const rows = !hasActiveFilters && expectedStudents.length > 0
                                ? expectedStudents.map((student: any) => {
                                    const attendance = attendeeByStudentId.get(String(student.student_id || ''));
                                    return [
                                        student.student_id || attendance?.student_id || '',
                                        attendance?.student_name || getStudentName(student),
                                        student.sex || attendance?.sex || '',
                                        student.gender_identity || attendance?.gender_identity || '',
                                        student.department || attendance?.department || '',
                                        student.course || attendance?.course || '',
                                        student.year_level || attendance?.year_level || '',
                                        student.section || attendance?.section || '',
                                        attendance?.time_in ? new Date(attendance.time_in).toLocaleString() : '-',
                                        attendance?.time_out ? new Date(attendance.time_out).toLocaleString() : '-',
                                        attendance ? (attendance.time_out ? 'Completed' : 'Still In') : (selectedAttendanceEvent?.attendance_required ? 'Absent' : 'Not attended')
                                    ];
                                })
                                : filtered.map(a => [
                                    a.student_id || '',
                                    a.student_name || '',
                                    a.sex || '',
                                    a.gender_identity || '',
                                    a.department || '',
                                    a.course || '',
                                    a.year_level || '',
                                    a.section || '',
                                    a.time_in ? new Date(a.time_in).toLocaleString() : '-',
                                    a.time_out ? new Date(a.time_out).toLocaleString() : '-',
                                    a.time_out ? 'Completed' : 'Still In'
                                ]);
                            exportToExcel(headers, rows, `${selectedEventTitle || 'event'}_attendees`);
                        }} disabled={filtered.length === 0 && expectedStudents.length === 0} leftIcon={<Download size={14} />}>
                            Export {hasActiveFilters ? `${filtered.length} filtered` : 'Excel'}
                        </Button>
                        <button type="button" aria-label="Close attendees" onClick={() => { setShowAttendeesModal(false); resetFilters(); setExpectedStudents([]); setSelectedAttendanceEvent(null); }}><XCircle className="text-gray-400 hover:text-gray-600" /></button>
                    </div>
                </div>

                {isLoading ? (
                    <div role="status" aria-label="Loading attendees" className="flex flex-1 flex-col animate-pulse">
                        <div aria-hidden="true" className="space-y-3 border-b border-gray-100 bg-gray-50/70 p-4 sm:px-6">
                            <div className="flex gap-2">
                                <div className="h-6 w-16 rounded-full bg-slate-200" />
                                <div className="h-6 w-24 rounded-full bg-slate-200" />
                                <div className="h-6 w-20 rounded-full bg-slate-200" />
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                                {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-9 rounded-lg bg-slate-200" />)}
                            </div>
                        </div>
                        <div aria-hidden="true" className="flex-1">
                            <div className="grid grid-cols-5 gap-4 bg-slate-50 px-6 py-3.5 border-b border-slate-200">
                                {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-3 rounded bg-slate-200" />)}
                            </div>
                            {Array.from({ length: 8 }, (_, row) => (
                                <div key={row} className="grid grid-cols-5 gap-4 border-b border-gray-100 px-6 py-4">
                                    {Array.from({ length: 5 }, (_, column) => <div key={column} className="h-4 rounded bg-slate-100" />)}
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Stats + filters */}
                        <div className="space-y-3 border-b border-gray-100 bg-gray-50/70 p-4 sm:px-6">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="rounded-full bg-blue-100 px-2.5 py-1 font-bold text-blue-700">{attendees.length} Total</span>
                                <span className="rounded-full bg-rose-100 px-2.5 py-1 font-bold text-rose-700">{demographics.sexCounts.female} Female</span>
                                <span className="rounded-full bg-sky-100 px-2.5 py-1 font-bold text-sky-700">{demographics.sexCounts.male} Male</span>
                                <span className="rounded-full bg-green-100 px-2.5 py-1 font-bold text-green-700">{completedCount} Completed</span>
                                <span className="rounded-full bg-yellow-100 px-2.5 py-1 font-bold text-yellow-700">{attendees.length - completedCount} Still In</span>
                                {expectedStudents.length > 0 && <span className="rounded-full bg-slate-100 px-2.5 py-1 font-bold text-slate-700">{expectedStudents.length} Expected</span>}
                                {expectedStudents.length > 0 && <span className="rounded-full bg-red-100 px-2.5 py-1 font-bold text-red-700">{absentStudents.length} {selectedAttendanceEvent?.attendance_required ? 'Absent' : 'Not attended'}</span>}
                                {attendanceRate !== null && <span className="rounded-full bg-indigo-100 px-2.5 py-1 font-bold text-indigo-700">{attendanceRate}% Attendance</span>}
                                <button
                                    type="button"
                                    onClick={() => setShowAttendeeDemographics((prev) => !prev)}
                                    className="ml-auto inline-flex items-center gap-1 font-bold text-purple-600 hover:text-purple-700"
                                >
                                    <Users size={12} />
                                    <span>Demographics</span>
                                    <ChevronDown size={12} className={`transition-transform duration-200 ${showAttendeeDemographics ? 'rotate-180' : ''}`} />
                                </button>
                            </div>

                            {showAttendeeDemographics && (
                                <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-2">
                                    {/* Sex Assigned at Birth */}
                                    <div className="space-y-1.5">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sex Assigned at Birth</p>
                                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5">
                                                <div>
                                                    <p className="text-[11px] font-semibold text-slate-600">Female</p>
                                                    <p className="mt-0.5 text-sm font-black tabular-nums leading-tight text-slate-900">
                                                        {demographics.sexCounts.female.toLocaleString()}
                                                    </p>
                                                </div>
                                                <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                                    {demographics.total > 0 ? ((demographics.sexCounts.female / demographics.total) * 100).toFixed(1) : 0}%
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5">
                                                <div>
                                                    <p className="text-[11px] font-semibold text-slate-600">Male</p>
                                                    <p className="mt-0.5 text-sm font-black tabular-nums leading-tight text-slate-900">
                                                        {demographics.sexCounts.male.toLocaleString()}
                                                    </p>
                                                </div>
                                                <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                                    {demographics.total > 0 ? ((demographics.sexCounts.male / demographics.total) * 100).toFixed(1) : 0}%
                                                </span>
                                            </div>
                                            {demographics.sexCounts.other > 0 && (
                                                <div className="col-span-2 flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 sm:col-span-1">
                                                    <div>
                                                        <p className="text-[11px] font-semibold text-slate-600">Other / Unset</p>
                                                        <p className="mt-0.5 text-sm font-black tabular-nums leading-tight text-slate-700">
                                                            {demographics.sexCounts.other.toLocaleString()}
                                                        </p>
                                                    </div>
                                                    <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                                                        {demographics.total > 0 ? ((demographics.sexCounts.other / demographics.total) * 100).toFixed(1) : 0}%
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Gender Identity */}
                                    <div className="space-y-1.5">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Gender Identity</p>
                                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5">
                                                <div className="min-w-0">
                                                    <p className="truncate text-[11px] font-semibold text-slate-600" title="CIS Gender">CIS Gender</p>
                                                    <p className="mt-0.5 text-sm font-black tabular-nums leading-tight text-slate-900">
                                                        {demographics.genderCounts.cisgender.toLocaleString()}
                                                    </p>
                                                </div>
                                                <span className="ml-1 shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                                    {demographics.total > 0 ? ((demographics.genderCounts.cisgender / demographics.total) * 100).toFixed(1) : 0}%
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5">
                                                <div className="min-w-0">
                                                    <p className="truncate text-[11px] font-semibold text-slate-600" title="Transgender">Transgender</p>
                                                    <p className="mt-0.5 text-sm font-black tabular-nums leading-tight text-slate-900">
                                                        {demographics.genderCounts.transgender.toLocaleString()}
                                                    </p>
                                                </div>
                                                <span className="ml-1 shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                                    {demographics.total > 0 ? ((demographics.genderCounts.transgender / demographics.total) * 100).toFixed(1) : 0}%
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5">
                                                <div className="min-w-0">
                                                    <p className="truncate text-[11px] font-semibold text-slate-600" title="Non-binary gender">Non-binary</p>
                                                    <p className="mt-0.5 text-sm font-black tabular-nums leading-tight text-slate-900">
                                                        {demographics.genderCounts.nonBinary.toLocaleString()}
                                                    </p>
                                                </div>
                                                <span className="ml-1 shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                                    {demographics.total > 0 ? ((demographics.genderCounts.nonBinary / demographics.total) * 100).toFixed(1) : 0}%
                                                </span>
                                            </div>
                                            {demographics.genderCounts.preferNotToSay > 0 && (
                                                <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 p-2.5">
                                                    <div className="min-w-0">
                                                        <p className="truncate text-[11px] font-semibold text-slate-600" title="Prefer not to say">Prefer not to say</p>
                                                        <p className="mt-0.5 text-sm font-black tabular-nums leading-tight text-slate-700">
                                                            {demographics.genderCounts.preferNotToSay.toLocaleString()}
                                                        </p>
                                                    </div>
                                                    <span className="ml-1 shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                                                        {demographics.total > 0 ? ((demographics.genderCounts.preferNotToSay / demographics.total) * 100).toFixed(1) : 0}%
                                                    </span>
                                                </div>
                                            )}
                                            {demographics.genderCounts.other > 0 && (
                                                <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 p-2.5">
                                                    <div className="min-w-0">
                                                        <p className="truncate text-[11px] font-semibold text-slate-600" title="Other">Other</p>
                                                        <p className="mt-0.5 text-sm font-black tabular-nums leading-tight text-slate-700">
                                                            {demographics.genderCounts.other.toLocaleString()}
                                                        </p>
                                                    </div>
                                                    <span className="ml-1 shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                                                        {demographics.total > 0 ? ((demographics.genderCounts.other / demographics.total) * 100).toFixed(1) : 0}%
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                                <input
                                    value={attendeeSearch}
                                    onChange={(e) => { setAttendeeSearch(e.target.value); setPage(1); }}
                                    placeholder="Search name or ID…"
                                    className="col-span-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:border-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-200 sm:col-span-1"
                                />
                                {depts.length > 0 && (
                                    <select aria-label="Filter by college" value={attendeeFilter} onChange={(e) => { setAttendeeFilter(e.target.value); setPage(1); }} className={selectClass}>
                                        <option value="All">All Colleges ({attendees.length})</option>
                                        {depts.map((dept) => <option key={dept} value={dept}>{dept} ({attendees.filter(a => a.department === dept).length})</option>)}
                                    </select>
                                )}
                                {yearLevels.length > 0 && (
                                    <select aria-label="Filter by year level" value={yearLevelFilter} onChange={(e) => { setYearLevelFilter(e.target.value); setPage(1); }} className={selectClass}>
                                        <option value="All">All Years</option>
                                        {yearLevels.map((yl) => <option key={yl} value={yl}>{yl} ({attendees.filter(a => a.year_level === yl).length})</option>)}
                                    </select>
                                )}
                                {courses.length > 0 && (
                                    <select aria-label="Filter by course" value={attendeeCourseFilter} onChange={(e) => { setAttendeeCourseFilter(e.target.value); setPage(1); }} className={selectClass}>
                                        <option value="All">All Courses</option>
                                        {courses.map((c) => <option key={c} value={c}>{c} ({attendees.filter(a => a.course === c).length})</option>)}
                                    </select>
                                )}
                                {sections.length > 0 && (
                                    <select aria-label="Filter by section" value={attendeeSectionFilter} onChange={(e) => { setAttendeeSectionFilter(e.target.value); setPage(1); }} className={selectClass}>
                                        <option value="All">All Sections</option>
                                        {sections.map((s) => <option key={s} value={s}>Sec {s} ({attendees.filter(a => a.section === s).length})</option>)}
                                    </select>
                                )}
                                <select aria-label="Filter by gender" value={attendeeGenderFilter} onChange={(e) => { setAttendeeGenderFilter(e.target.value); setPage(1); }} className={selectClass}>
                                    <option value="All">All Genders</option>
                                    <option value="Female">Female ({demographics.sexCounts.female})</option>
                                    <option value="Male">Male ({demographics.sexCounts.male})</option>
                                    {demographics.genderCounts.cisgender > 0 && <option value="CIS Gender">CIS Gender ({demographics.genderCounts.cisgender})</option>}
                                    {demographics.genderCounts.transgender > 0 && <option value="Transgender">Transgender ({demographics.genderCounts.transgender})</option>}
                                    {demographics.genderCounts.nonBinary > 0 && <option value="Non-binary">Non-binary ({demographics.genderCounts.nonBinary})</option>}
                                    {demographics.genderCounts.preferNotToSay > 0 && <option value="Prefer not to say">Prefer not to say ({demographics.genderCounts.preferNotToSay})</option>}
                                    {demographics.genderCounts.other > 0 && <option value="Other">Other ({demographics.genderCounts.other})</option>}
                                </select>
                            </div>
                            {hasActiveFilters && (
                                <div className="flex items-center gap-3 text-xs text-gray-500">
                                    <span>Showing {filtered.length} of {attendees.length}</span>
                                    <button type="button" onClick={resetFilters} className="font-bold text-purple-600 hover:text-purple-700">Clear filters</button>
                                </div>
                            )}
                        </div>
                        {confirmVoid && (
                            <div className="mx-4 my-3 rounded-xl border border-red-200 bg-red-50 p-4">
                                <p className="text-sm font-bold text-red-700 mb-1">Void all attendance?</p>
                                <p className="text-xs text-red-600 mb-3">This permanently wipes all time-in/time-out records for this event (e.g. the event did not happen). This cannot be undone.</p>
                                <div className="flex gap-3">
                                    <Button variant="secondary" size="sm" onClick={() => setConfirmVoid(false)}>Cancel</Button>
                                    <Button variant="danger" size="sm" onClick={async () => { await handleVoidAttendance(selectedAttendanceEvent?.id); setConfirmVoid(false); }}>Yes, void all attendance</Button>
                                </div>
                            </div>
                        )}
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex-1 flex flex-col min-h-0">
                            <div className="flex-1 overflow-y-auto custom-scrollbar min-h-0">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                                        <tr>
                                            <th scope="col" className="px-6 py-3.5 font-bold text-[11px] text-slate-500 uppercase tracking-wider">
                                                Student Name
                                            </th>
                                            <th scope="col" className="px-6 py-3.5 font-bold text-[11px] text-slate-500 uppercase tracking-wider">
                                                Gender
                                            </th>
                                            <th scope="col" className="px-6 py-3.5 font-bold text-[11px] text-slate-500 uppercase tracking-wider">
                                                Course &amp; Year
                                            </th>
                                            <th scope="col" className="px-6 py-3.5 font-bold text-[11px] text-slate-500 uppercase tracking-wider">
                                                Attendance
                                            </th>
                                            <th scope="col" className="px-6 py-3.5 text-right font-bold text-[11px] text-slate-500 uppercase tracking-wider">
                                                Verification
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {pageItems.map((att) => (
                                            <tr key={att.id} className="group transition-colors hover:bg-purple-50/40">
                                                <td className="px-6 py-4">
                                                    <div className="font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                                                        {toTitleCase(att.student_name, '—')}
                                                    </div>
                                                    <div className="font-mono text-[11px] text-slate-400 mt-0.5 font-medium">
                                                        {att.student_id ? `${att.student_id} · ` : ''}{att.department || 'Dept Unknown'}
                                                    </div>
                                                </td>
                                                <td className="whitespace-nowrap px-6 py-4">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border ${att.sex?.toLowerCase() === 'female'
                                                            ? 'bg-rose-50 text-rose-700 border-rose-100/60'
                                                            : att.sex?.toLowerCase() === 'male'
                                                                ? 'bg-sky-50 text-sky-700 border-sky-100/60'
                                                                : 'bg-slate-100 text-slate-600 border-slate-200'
                                                            }`}>
                                                            {att.sex || 'Sex —'}
                                                        </span>
                                                        {att.gender_identity && (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-purple-50 text-[10px] font-semibold text-purple-700 border border-purple-100/60">
                                                                {att.gender_identity}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="max-w-[20rem] px-6 py-4">
                                                    <div className="font-medium text-slate-800 truncate" title={att.course || undefined}>
                                                        {att.course || 'Unknown Course'}
                                                    </div>
                                                    <div className="text-[10.5px] font-bold text-purple-700 mt-0.5 uppercase tracking-wider">
                                                        {att.year_level || 'YEAR NOT SET'}{att.section ? ` — SEC ${att.section}` : ''}
                                                    </div>
                                                </td>
                                                <td className="whitespace-nowrap px-6 py-4">
                                                    <div className="font-semibold text-slate-800">
                                                        {new Date(att.time_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        <span className="text-[11px] text-slate-400 font-normal ml-1.5">
                                                            {new Date(att.time_in).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                    <div className="text-[11px] mt-0.5">
                                                        {att.time_out ? (
                                                            <span className="font-medium text-emerald-700">
                                                                Out: {new Date(att.time_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200/60">
                                                                Still In
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                                    <div className="flex items-center justify-end gap-3">
                                                        {att.latitude ? (
                                                            <a href={`https://maps.google.com/?q=${att.latitude},${att.longitude}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline">
                                                                <MapPin size={12} /> Map
                                                            </a>
                                                        ) : null}
                                                        <AttendanceProofButton
                                                            storedReference={att.proof_url}
                                                            attendanceId={Number(att.id)}
                                                            onError={(message) => showToast?.(message, 'error')}
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {filtered.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-16 text-center text-slate-400 font-medium">
                                                    {hasActiveFilters ? 'No attendees match the filters.' : 'No attendees yet.'}
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            {filtered.length > 0 && (
                                <PaginationControls
                                    page={safePage}
                                    pageSize={ITEMS_PER_PAGE}
                                    total={filtered.length}
                                    onPageChange={setPage}
                                />
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    ), document.getElementById('staff-content-region') || document.body);
};

const AbsentModal = ({
    isLoading, attendees, expectedStudents, selectedAttendanceEvent, selectedEventTitle, setShowAbsentModal, setExpectedStudents, setSelectedAttendanceEvent
}: any) => {
    const [search, setSearch] = useState('');
    const [deptFilter, setDeptFilter] = useState('All');
    const [courseFilter, setCourseFilter] = useState('All');
    const [yearFilter, setYearFilter] = useState('All');
    const [page, setPage] = useState(1);
    const attendedIds = new Set(attendees.map((att: any) => String(att.student_id || '')));
    const absentStudents = expectedStudents.filter((student: any) => !attendedIds.has(String(student.student_id || '')));
    const depts = [...new Set(absentStudents.flatMap((s: any) => s.department ? [s.department] : []))].sort() as string[];
    const courses = [...new Set(absentStudents.flatMap((s: any) => s.course ? [s.course] : []))].sort() as string[];
    const years = [...new Set(absentStudents.flatMap((s: any) => s.year_level ? [s.year_level] : []))].sort() as string[];
    let filtered = deptFilter === 'All' ? absentStudents : absentStudents.filter((s: any) => s.department === deptFilter);
    if (courseFilter !== 'All') filtered = filtered.filter((s: any) => s.course === courseFilter);
    if (yearFilter !== 'All') filtered = filtered.filter((s: any) => s.year_level === yearFilter);
    const query = search.trim().toLowerCase();
    if (query) filtered = filtered.filter((s: any) => getStudentName(s).toLowerCase().includes(query));
    const attendanceRate = expectedStudents.length > 0 ? Math.round((attendees.length / expectedStudents.length) * 100) : null;
    const absentLabel = selectedAttendanceEvent?.attendance_required ? 'Absent' : 'Not attended';
    const resetFilters = () => { setSearch(''); setDeptFilter('All'); setCourseFilter('All'); setYearFilter('All'); setPage(1); };
    const hasActiveFilters = deptFilter !== 'All' || courseFilter !== 'All' || yearFilter !== 'All' || Boolean(query);
    const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
    const safePage = Math.min(page, totalPages);
    const pageItems = filtered.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);
    const selectClass = 'rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-red-300 focus:outline-none focus:ring-2 focus:ring-red-200';
    return createPortal((
        <div className="absolute inset-x-0 bottom-0 top-[4.25rem] z-20 flex bg-black/30 p-2 backdrop-blur-sm sm:p-3">
            <div className="flex w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-start justify-between gap-4 border-b border-gray-100 p-4 sm:px-6">
                    <div className="min-w-0">
                        <h3 className="text-lg font-bold text-gray-900">{absentLabel === 'Absent' ? 'Absent Students' : 'Expected Students Not Yet Attended'}</h3>
                        <p className="truncate text-xs text-gray-500">
                            {selectedEventTitle}
                            {selectedAttendanceEvent ? ` · Audience: ${getAudienceLabel(selectedAttendanceEvent)}` : ''}
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={() => {
                            const headers = ['Student ID', 'Student Name', 'Sex Assigned at Birth', 'Gender Identity', 'College', 'Course', 'Year Level'];
                            const rows = filtered.map((s: any) => [s.student_id || '', getStudentName(s), s.sex || '', s.gender_identity || '', s.department || '', s.course || '', s.year_level || '']);
                            exportToExcel(headers, rows, `${selectedEventTitle || 'event'}_absent`);
                        }} disabled={filtered.length === 0} leftIcon={<Download size={14} />}>
                            Export Excel
                        </Button>
                        <button type="button" aria-label="Close absent list" onClick={() => { setShowAbsentModal(false); setExpectedStudents([]); setSelectedAttendanceEvent(null); }}><XCircle className="text-gray-400 hover:text-gray-600" /></button>
                    </div>
                </div>
                {isLoading ? (
                    <div role="status" aria-label="Loading absent students" className="flex flex-1 flex-col animate-pulse">
                        <div aria-hidden="true" className="space-y-3 border-b border-gray-100 bg-gray-50/70 p-4 sm:px-6">
                            <div className="flex gap-2">
                                <div className="h-6 w-20 rounded-full bg-slate-200" />
                                <div className="h-6 w-16 rounded-full bg-slate-200" />
                                <div className="h-6 w-20 rounded-full bg-slate-200" />
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {Array.from({ length: 4 }, (_, index) => <div key={index} className="h-9 rounded-lg bg-slate-200" />)}
                            </div>
                        </div>
                        <div aria-hidden="true" className="flex-1">
                            <div className="grid grid-cols-3 gap-4 bg-red-50 px-4 py-3">
                                {Array.from({ length: 3 }, (_, index) => <div key={index} className="h-3 rounded bg-red-100" />)}
                            </div>
                            {Array.from({ length: 8 }, (_, row) => (
                                <div key={row} className="grid grid-cols-3 gap-4 border-b border-gray-100 px-4 py-3">
                                    {Array.from({ length: 3 }, (_, column) => <div key={column} className="h-3 rounded bg-slate-100" />)}
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="space-y-3 border-b border-gray-100 bg-gray-50/70 p-4 sm:px-6">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="rounded-full bg-slate-100 px-2.5 py-1 font-bold text-slate-700">{expectedStudents.length} Expected</span>
                                <span className="rounded-full bg-green-100 px-2.5 py-1 font-bold text-green-700">{attendees.length} Present</span>
                                <span className="rounded-full bg-red-100 px-2.5 py-1 font-bold text-red-700">{absentStudents.length} {absentLabel}</span>
                                {attendanceRate !== null && <span className="rounded-full bg-indigo-100 px-2.5 py-1 font-bold text-indigo-700">{attendanceRate}% Attendance</span>}
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                <input
                                    value={search}
                                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                                    placeholder="Search name…"
                                    className="col-span-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:border-red-300 focus:outline-none focus:ring-2 focus:ring-red-200 sm:col-span-1"
                                />
                                {depts.length > 0 && (
                                    <select value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }} className={selectClass}>
                                        <option value="All">All Colleges ({absentStudents.length})</option>
                                        {depts.map((dept) => <option key={dept} value={dept}>{dept} ({absentStudents.filter((s: any) => s.department === dept).length})</option>)}
                                    </select>
                                )}
                                {years.length > 0 && (
                                    <select value={yearFilter} onChange={(e) => { setYearFilter(e.target.value); setPage(1); }} className={selectClass}>
                                        <option value="All">All Years</option>
                                        {years.map((yl) => <option key={yl} value={yl}>{yl} ({absentStudents.filter((s: any) => s.year_level === yl).length})</option>)}
                                    </select>
                                )}
                                {courses.length > 0 && (
                                    <select value={courseFilter} onChange={(e) => { setCourseFilter(e.target.value); setPage(1); }} className={selectClass}>
                                        <option value="All">All Courses</option>
                                        {courses.map((c) => <option key={c} value={c}>{c} ({absentStudents.filter((s: any) => s.course === c).length})</option>)}
                                    </select>
                                )}
                            </div>
                            {hasActiveFilters && (
                                <div className="flex items-center gap-3 text-xs text-gray-500">
                                    <span>Showing {filtered.length} of {absentStudents.length}</span>
                                    <button type="button" onClick={resetFilters} className="font-bold text-red-600 hover:text-red-700">Clear filters</button>
                                </div>
                            )}
                        </div>
                        <div className="p-0 overflow-y-auto flex-1">
                            {filtered.length === 0 ? <p className="text-center py-8 text-gray-500">{hasActiveFilters ? 'No absent students match the filters.' : `No ${absentLabel.toLowerCase()} students.`}</p> : (
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-red-50 text-red-700 sticky top-0"><tr><th className="px-4 py-2">Student</th><th className="px-4 py-2">Course</th><th className="px-4 py-2">Year</th></tr></thead>
                                    <tbody className="divide-y divide-red-50">
                                        {pageItems.map((student: any) => (
                                            <tr key={student.student_id} className="hover:bg-red-50/40">
                                                <td className="px-4 py-2"><p className="font-bold text-gray-800">{getStudentName(student)}</p><p className="text-[10px] text-gray-500">{student.student_id} | {student.department || '-'}</p></td>
                                                <td className="px-4 py-2 text-gray-600">{student.course || '-'}</td>
                                                <td className="px-4 py-2 text-gray-600">{student.year_level || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                        {filtered.length > 0 && (
                            <PaginationControls
                                page={safePage}
                                pageSize={ITEMS_PER_PAGE}
                                total={filtered.length}
                                onPageChange={setPage}
                            />
                        )}
                    </>
                )}
            </div>
        </div>
    ), document.getElementById('staff-content-region') || document.body);
};

const RegistrantsModal = ({
    selectedEventTitle, registrations, selectedRegistrationEvent, registrantStatusFilter, setRegistrantStatusFilter, setShowRegistrantsModal, setRegistrations, setSelectedRegistrationEvent
}: any) => {
    const statusCounts = registrations.reduce((counts: Record<string, number>, registration: any) => {
        const status = registration.attendance_status || 'Registered';
        counts[status] = (counts[status] || 0) + 1;
        return counts;
    }, {});
    const filteredRegistrations = registrantStatusFilter === 'All'
        ? registrations
        : registrations.filter((registration: any) => registration.attendance_status === registrantStatusFilter);
    const activeRegisteredCount = registrations.filter((registration: any) => registration.attendance_status !== 'Cancelled').length;
    const attendedCount = statusCounts.Attended || 0;
    const absentCount = statusCounts.Absent || 0;
    const attendanceRate = activeRegisteredCount > 0
        ? Math.round((attendedCount / activeRegisteredCount) * 100)
        : 0;
    const capacity = Number(selectedRegistrationEvent?.capacity || 0);
    const remainingSlots = capacity > 0 ? Math.max(capacity - activeRegisteredCount, 0) : null;
    return (
        <div className="fixed inset-0 bg-transparent z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl flex flex-col max-h-[84vh]">
                <div className="p-6 border-b bg-gray-50 rounded-t-2xl">
                    <div className="flex justify-between items-center gap-4 mb-4">
                        <div>
                            <h3 className="font-bold text-lg">Registered Students</h3>
                            <p className="text-xs text-gray-500">{selectedEventTitle}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                    const headers = ['Student Name', 'Student ID', 'College', 'Course', 'Year Level', 'Section', 'Registration Status', 'Registered At', 'Time In', 'Time Out'];
                                    const rows = filteredRegistrations.map((registration: any) => [
                                        registration.student_name || '',
                                        registration.student_id || '',
                                        registration.department || '',
                                        registration.course || '',
                                        registration.year_level || '',
                                        registration.section || '',
                                        registration.attendance_status || registration.status || '',
                                        registration.registered_at ? new Date(registration.registered_at).toLocaleString() : '',
                                        registration.attendance?.time_in ? new Date(registration.attendance.time_in).toLocaleString() : '-',
                                        registration.attendance?.time_out ? new Date(registration.attendance.time_out).toLocaleString() : '-'
                                    ]);
                                    exportToExcel(headers, rows, `${selectedEventTitle || 'event'}_registrants`);
                                }}
                                disabled={filteredRegistrations.length === 0}
                                leftIcon={<Download size={14} />}
                            >
                                Export Excel
                            </Button>
                            <button type="button" aria-label="Close registrants" onClick={() => { setShowRegistrantsModal(false); setRegistrations([]); setSelectedRegistrationEvent(null); setRegistrantStatusFilter('All'); }}><XCircle className="text-gray-400 hover:text-gray-600" /></button>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs mb-4">
                        <span className="bg-blue-100 text-blue-700 px-2.5 py-1 rounded-full font-bold">{activeRegisteredCount} Registered</span>
                        <span className="bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full font-bold">{attendedCount} Attended</span>
                        <span className="bg-red-100 text-red-700 px-2.5 py-1 rounded-full font-bold">{absentCount} Absent</span>
                        <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full font-bold">{statusCounts.Cancelled || 0} Cancelled</span>
                        <span className="bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-full font-bold">{attendanceRate}% Attendance</span>
                        {remainingSlots !== null && <span className="bg-purple-100 text-purple-700 px-2.5 py-1 rounded-full font-bold">{remainingSlots} Slots Left</span>}
                    </div>
                    {selectedRegistrationEvent && (
                        <p className="mb-3 text-xs font-semibold text-gray-500">
                            Deadline: {formatRegistrationDeadline(selectedRegistrationEvent.registration_deadline)} | Walk-ins: {selectedRegistrationEvent.allow_walk_ins ? 'Allowed' : 'Not allowed'}
                        </p>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                        {REGISTRANT_STATUS_OPTIONS.map((status) => (
                            <button type="button"
                                key={status}
                                onClick={() => setRegistrantStatusFilter(status)}
                                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${registrantStatusFilter === status ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'}`}
                            >
                                {status}{status !== 'All' ? ` (${statusCounts[status] || 0})` : ''}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="p-0 overflow-y-auto flex-1">
                    {filteredRegistrations.length === 0 ? <p className="text-center py-8 text-gray-500">No registered students yet.</p> : (
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500 sticky top-0">
                                <tr>
                                    <th className="px-6 py-3">Student</th>
                                    <th className="px-6 py-3">Course</th>
                                    <th className="px-6 py-3">Year / Sec</th>
                                    <th className="px-6 py-3">Registered</th>
                                    <th className="px-6 py-3">Attendance Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filteredRegistrations.map((registration: any) => (
                                    <tr key={registration.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-3">
                                            <p className="font-bold text-gray-900">{toTitleCase(registration.student_name, '-')}</p>
                                            <p className="text-xs text-gray-500">{registration.student_id} | {registration.department || '-'}</p>
                                        </td>
                                        <td className="px-6 py-3 text-gray-600 text-xs font-medium">{registration.course || '-'}</td>
                                        <td className="px-6 py-3 text-gray-600 text-xs font-medium">{registration.year_level || '-'}{registration.section ? ` - ${registration.section}` : ''}</td>
                                        <td className="px-6 py-3 text-gray-600 text-xs">{registration.registered_at ? new Date(registration.registered_at).toLocaleString() : '-'}</td>
                                        <td className="px-6 py-3">
                                            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${getRegistrationStatusClass(registration.attendance_status)}`}>
                                                {registration.attendance_status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};

const FeedbackModal = ({
    selectedEventTitle, eventDate, evaluationCreatedAt, feedbackList, setShowFeedbackModal
}: any) => {
    const [page, setPage] = useState(1);
    const totalPages = Math.max(1, Math.ceil(feedbackList.length / ITEMS_PER_PAGE));
    const safePage = Math.min(page, totalPages);
    const pageItems = feedbackList.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);

    return (
        <Modal
            open
            onClose={() => setShowFeedbackModal(false)}
            size="full"
            anchorId="staff-content-region"
            title="Event Feedback"
            subtitle={selectedEventTitle}
            headerMeta={
                <dl className="flex flex-wrap gap-x-5 gap-y-2 text-xs sm:justify-end sm:text-right">
                    <div>
                        <dt className="font-semibold text-slate-500">Event date</dt>
                        <dd className="font-bold text-slate-900">{formatDate(eventDate)}</dd>
                    </div>
                    <div>
                        <dt className="font-semibold text-slate-500">Evaluation created</dt>
                        <dd className="font-bold text-slate-900">{formatDate(evaluationCreatedAt)}</dd>
                    </div>
                </dl>
            }
        >
            {feedbackList.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-500">No feedback submitted yet.</p>
            ) : (
                <div className="overflow-hidden rounded-xl border border-gray-200">
                    <ul className="divide-y divide-gray-100">
                        {pageItems.map((fb: any) => {
                            const criteriaScores = [fb.q1_score, fb.q2_score, fb.q3_score, fb.q4_score, fb.q5_score, fb.q6_score, fb.q7_score]
                                .map((value) => Number(value))
                                .filter((score) => Number.isFinite(score) && score >= 1 && score <= 5);
                            const numericRating = Number(fb.rating);
                            const displayRating = Number.isFinite(numericRating) && numericRating > 0
                                ? numericRating
                                : (criteriaScores.length > 0 ? Number((criteriaScores.reduce((sum, score) => sum + score, 0) / criteriaScores.length).toFixed(1)) : 0);
                            const roundedRating = Math.round(displayRating);
                            const mainComment = fb.open_comments || fb.feedback || fb.comments || '';
                            const submittedAt = fb.submitted_at || fb.created_at;
                            return (
                                <li key={fb.id} className="px-3 py-2 sm:px-4">
                                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                                        <div className="flex items-center gap-1 text-yellow-500">
                                            {[1, 2, 3, 4, 5].map((idx) => (
                                                <Star key={idx} size={12} fill={idx <= roundedRating ? 'currentColor' : 'none'} className={idx <= roundedRating ? 'text-yellow-500' : 'text-gray-300'} />
                                            ))}
                                            <span className="ml-1 text-[11px] font-bold text-gray-600">{displayRating ? `${displayRating}/5` : 'No rating'}</span>
                                        </div>
                                        <time className="text-[11px] text-gray-400">{submittedAt ? new Date(submittedAt).toLocaleDateString() : '—'}</time>
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-baseline gap-x-5 gap-y-0.5 text-[11px] leading-4 text-gray-600">
                                        {mainComment
                                            ? <p className="min-w-48 flex-1 text-xs italic text-gray-700">"{mainComment}"</p>
                                            : <p className="min-w-48 flex-1 text-gray-400">No comment provided.</p>}
                                        {fb.open_best && <p><span className="font-bold text-gray-700">Liked best:</span> {fb.open_best}</p>}
                                        {fb.open_suggestions && <p><span className="font-bold text-gray-700">Suggestion:</span> {fb.open_suggestions}</p>}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                    <ListPager page={safePage} totalPages={totalPages} totalItems={feedbackList.length} onPageChange={setPage} itemLabel="reviews" />
                </div>
            )}
        </Modal>
    );
};

const parseEventDescription = (description?: string) => {
    if (!description) return { theme: null, body: '' };
    const lines = description.split('\n');
    let theme: string | null = null;
    const remainingLines: string[] = [];

    for (const line of lines) {
        const trimmed = line.trim();
        const match = trimmed.match(/^(?:💙\s*)?Theme:\s*(?:"([^"]+)"|(.+))$/i);
        if (!theme && match) {
            theme = (match[1] || match[2] || '').trim();
        } else {
            remainingLines.push(line);
        }
    }

    return {
        theme,
        body: remainingLines.join('\n').trim()
    };
};

const getTypeTextColor = (type: unknown) => {
    if (type === 'Announcement') return 'text-[#0c2348] bg-slate-100 border-slate-200/80';
    if (type === 'Orientation') return 'text-amber-700 bg-amber-50 border-amber-200/70';
    if (type === 'Seminar') return 'text-emerald-700 bg-emerald-50 border-emerald-200/70';
    if (type === 'Meeting') return 'text-slate-700 bg-slate-100 border-slate-200/80';
    return 'text-blue-700 bg-blue-50 border-blue-200/70';
};

const EventDetailModal = ({
    detailEvent,
    onClose,
    isArchived,
    canArchiveRecords,
    evaluations,
    handleEditEvent,
    handleDeleteEvent,
    onOpenExtend,
    onOpenReschedule,
    handleViewAttendees,
    handleViewAbsent,
    handleViewRegistrants,
    handleViewFeedback,
    handleBuildEvaluation,
    handleViewEvaluationResults
}: any) => {
    const { theme, body } = parseEventDescription(detailEvent.description);
    const isAnnouncement = detailEvent.type === 'Announcement';
    const evalEntry = evaluations?.get(detailEvent.id);

    return createPortal((
        <div className="absolute inset-x-0 bottom-0 top-[4.25rem] max-sm:fixed max-sm:top-[3.15rem] max-sm:z-[45] z-20 flex bg-black/30 p-1.5 backdrop-blur-sm sm:p-3" onClick={onClose}>
            <div role="dialog" aria-modal="true" aria-label={detailEvent.title} className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
                <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-100 bg-slate-50/70 flex items-start justify-between gap-4 shrink-0">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className={`inline-flex rounded-full px-3 py-0.5 text-xs font-bold ${getEventTypeBadgeClass(detailEvent.type)}`}>
                                {detailEvent.type}
                            </span>
                            {isArchived ? (
                                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-500">
                                    <Archive size={11} /> Archived
                                </span>
                            ) : (
                                <>
                                    {isAttendanceActivityType(detailEvent.type) && detailEvent.attendance_required && (
                                        <span className="inline-flex rounded-full bg-red-50 border border-red-200/70 px-2.5 py-0.5 text-xs font-bold text-red-600">Required</span>
                                    )}
                                    {isRegistrationEvent(detailEvent) && (
                                        <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 text-xs font-bold text-emerald-700">Registration</span>
                                    )}
                                </>
                            )}
                        </div>
                        <h3 className="mt-2 break-words text-lg sm:text-xl font-bold text-slate-900">{detailEvent.title}</h3>
                    </div>
                    <button type="button" aria-label="Close event details" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer">
                        <XCircle />
                    </button>
                </div>

                {/* Action Bar inside Detail Modal */}
                {!isAnnouncement && (
                    <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-white px-4 py-2.5 sm:px-6 shrink-0">
                        <button
                            type="button"
                            onClick={() => { onClose(); if (detailEvent.id) handleViewFeedback(detailEvent); }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 transition cursor-pointer"
                            aria-label={`Reviews (${detailEvent.feedbackCount || 0})`}
                        >
                            <Star size={13} className="text-amber-500" />
                            <span>Reviews ({detailEvent.feedbackCount || 0})</span>
                        </button>

                        {isRegistrationEvent(detailEvent) && (
                            <button
                                type="button"
                                onClick={() => { onClose(); if (detailEvent.id) handleViewRegistrants(detailEvent); }}
                                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 transition cursor-pointer"
                                aria-label={`Registrants (${detailEvent.registeredCount || 0})`}
                            >
                                <Users size={13} className="text-emerald-600" />
                                <span>Registrants ({detailEvent.registeredCount || 0})</span>
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => { onClose(); if (detailEvent.id) handleViewAttendees(detailEvent); }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer"
                            aria-label={`Attendees (${detailEvent.attendees || 0})`}
                        >
                            <Users size={13} className="text-blue-600" />
                            <span>Attendees ({detailEvent.attendees || 0})</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => { onClose(); if (detailEvent.id) handleViewAbsent(detailEvent); }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
                            aria-label="Absent"
                        >
                            <UserX size={13} className="text-rose-500" />
                            <span>Absent</span>
                        </button>

                        {evalEntry ? (
                            <button
                                type="button"
                                onClick={() => { onClose(); if (detailEvent.id) handleViewEvaluationResults(detailEvent); }}
                                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-[#0c2348] transition cursor-pointer"
                                aria-label={`Evaluation (${evalEntry.responseCount})`}
                            >
                                <ClipboardList size={13} className="text-[#0c2348]" />
                                <span>
                                    {detailEvent.audience_type === 'peer_facilitators' ? 'Peer Evaluation' : 'Evaluation'} ({evalEntry.responseCount})
                                </span>
                            </button>
                        ) : !isArchived ? (
                            <button
                                type="button"
                                onClick={() => { onClose(); if (detailEvent.id) handleBuildEvaluation(detailEvent); }}
                                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-[#0c2348] transition cursor-pointer"
                                aria-label="Create Evaluation"
                            >
                                <Plus size={13} className="text-[#0c2348]" />
                                <span>
                                    {detailEvent.audience_type === 'peer_facilitators' ? 'Create Peer Evaluation' : 'Create Evaluation'}
                                </span>
                            </button>
                        ) : null}

                        <button
                            type="button"
                            onClick={() => { onClose(); onOpenExtend(detailEvent); }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 transition cursor-pointer"
                            aria-label="Extend attendance"
                        >
                            <Clock size={13} className="text-teal-600" />
                            <span>Extend attendance</span>
                        </button>
                    </div>
                )}

                <div className="flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto">
                    {theme && (
                        <div className="rounded-2xl border border-blue-200/70 bg-blue-50/60 px-4 py-3 text-sm font-semibold text-blue-700">
                            Theme: &quot;{theme}&quot;
                        </div>
                    )}

                    <section className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 sm:p-5">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Description</h4>
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">
                            {body || (!theme ? detailEvent.description : '') || 'No description provided.'}
                        </p>
                    </section>

                    <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                        {detailEvent.location && (
                            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/55 px-4 py-3">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Location</p>
                                <p className="text-xs sm:text-sm font-bold text-slate-900">{detailEvent.location}</p>
                            </div>
                        )}
                        {detailEvent.event_date && (
                            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/55 px-4 py-3">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Date</p>
                                <p className="text-xs sm:text-sm font-bold text-slate-900">{detailEvent.event_date}</p>
                            </div>
                        )}
                        {detailEvent.event_time && (
                            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/55 px-4 py-3">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Time</p>
                                <p className="text-xs sm:text-sm font-bold text-slate-900">{detailEvent.event_time}{detailEvent.end_time ? ` → ${detailEvent.end_time}` : ''}</p>
                            </div>
                        )}
                        {isAttendanceActivityType(detailEvent.type) && (
                            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/55 px-4 py-3">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Attendance &amp; Rating</p>
                                <p className="text-xs sm:text-sm font-bold text-slate-900">
                                    {detailEvent.attendees || 0} Attendees{detailEvent.avgRating ? ` · ★ ${detailEvent.avgRating}` : ''}
                                </p>
                            </div>
                        )}
                        {isRegistrationEvent(detailEvent) && (
                            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 px-4 py-3">
                                <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider mb-1">Registrants</p>
                                <p className="text-xs sm:text-sm font-bold text-slate-900">{detailEvent.registeredCount || 0}{detailEvent.capacity ? ` / ${detailEvent.capacity}` : ''}</p>
                            </div>
                        )}
                        {isRegistrationEvent(detailEvent) && (
                            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 px-4 py-3">
                                <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider mb-1">Deadline</p>
                                <p className="text-xs sm:text-sm font-bold text-slate-900">{formatRegistrationDeadline(detailEvent.registration_deadline)}</p>
                            </div>
                        )}
                        {isRegistrationEvent(detailEvent) && (
                            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 px-4 py-3">
                                <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider mb-1">Walk-ins</p>
                                <p className="text-xs sm:text-sm font-bold text-slate-900">{detailEvent.allow_walk_ins ? 'Allowed' : 'Not allowed'}</p>
                            </div>
                        )}
                        {isAttendanceActivityType(detailEvent.type) && (
                            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/55 p-4 sm:col-span-2 lg:col-span-4">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                                    Audience — {detailEvent.audience_type === 'peer_facilitators' ? 'Peer Facilitators Only' : getAudienceModeLabel(detailEvent)}
                                </p>
                                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                                    {getAudienceBulletItems(detailEvent).map((bullet) => (
                                        <li key={bullet} className="flex items-start gap-2">
                                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0c2348]" />
                                            <span className="min-w-0 break-words">{bullet}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>

                <div className="px-4 py-3.5 sm:px-6 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex flex-wrap items-center gap-2">
                        {!isArchived && !isAnnouncement && (
                            <Button
                                variant="secondary"
                                size="sm"
                                className="!rounded-xl"
                                leftIcon={<Calendar size={14} />}
                                onClick={() => { onClose(); onOpenReschedule(detailEvent); }}
                            >
                                Reschedule
                            </Button>
                        )}
                        {!isArchived && (
                            <Button
                                variant="primary"
                                size="sm"
                                className="!rounded-xl !bg-[#0c2348] hover:!bg-[#143263]"
                                leftIcon={<Edit size={14} />}
                                aria-label={`Edit ${detailEvent.title}`}
                                onClick={() => { onClose(); handleEditEvent(detailEvent); }}
                            >
                                Edit
                            </Button>
                        )}
                        {!isArchived && canArchiveRecords && (
                            <Button
                                variant="secondary"
                                size="sm"
                                className="!rounded-xl !text-amber-700 !border-amber-200 hover:!bg-amber-50"
                                leftIcon={<Archive size={14} />}
                                aria-label={`Archive ${detailEvent.title}`}
                                onClick={() => { onClose(); if (detailEvent.id) handleDeleteEvent(detailEvent.id); }}
                            >
                                Archive
                            </Button>
                        )}
                    </div>
                    <Button variant="secondary" size="sm" className="!rounded-xl ml-auto" onClick={onClose}>
                        Close
                    </Button>
                </div>
            </div>
        </div>
    ), document.getElementById('staff-content-region') || document.body);
};

const CareStaffEventsPage = ({ functions }: CareStaffEventsPageProps) => {
    const {
        showToast,
        canPerformAction,
        canArchiveRecords,
        eventFilter,
        setEventFilter,
        isRefreshingData,
        setIsRefreshingData,
        events,
        archivedEvents,
        fetchEvents,
        showEventModal,
        setShowEventModal,
        showDeleteEventModal,
        setShowDeleteEventModal,
        showAttendeesModal,
        setShowAttendeesModal,
        showAbsentModal,
        setShowAbsentModal,
        showRegistrantsModal,
        setShowRegistrantsModal,
        showFeedbackModal,
        setShowFeedbackModal,
        isAttendanceLoading,
        detailEvent,
        setDetailEvent,
        editingEventId,
        setEditingEventId,
        eventToDelete,
        setEventToDelete,
        newEvent,
        setNewEvent,
        departmentOptions,
        setDepartmentOptions,
        courseOptions,
        setCourseOptions,
        attendees,
        setAttendees,
        expectedStudents,
        setExpectedStudents,
        registrations,
        setRegistrations,
        feedbackList,
        setFeedbackList,
        selectedEventTitle,
        setSelectedEventTitle,
        selectedAttendanceEvent,
        setSelectedAttendanceEvent,
        selectedFeedbackEvent,
        selectedRegistrationEvent,
        setSelectedRegistrationEvent,
        attendeeFilter,
        setAttendeeFilter,
        yearLevelFilter,
        setYearLevelFilter,
        attendeeCourseFilter,
        setAttendeeCourseFilter,
        attendeeSectionFilter,
        setAttendeeSectionFilter,
        registrantStatusFilter,
        setRegistrantStatusFilter,
        createEvent,
        isSavingEvent,
        startNewEvent,
        handleEditEvent,
        handleExtendAttendance,
        handleRescheduleEvent,
        handleVoidAttendance,
        applyScheduleField,
        handleDeleteEvent,
        confirmDeleteEvent,
        handleViewAttendees,
        handleViewRegistrants,
        handleViewFeedback,
        handleRefreshData,
        getCurrentLocation,
        renderAudienceCheckboxGroup
    } = useCareStaffEvents({ functions });

    const [evaluations, setEvaluations] = useState<Map<number, { form: EvaluationForm; responseCount: number }>>(new Map());
    const [showTemplatesModal, setShowTemplatesModal] = useState(false);
    const [evaluationTarget, setEvaluationTarget] = useState<{ event: SystemEvent; form: EvaluationForm | null } | null>(null);
    const [resultsTarget, setResultsTarget] = useState<{ formId: number; title: string; eventDate?: string | null; isPeerEvent?: boolean } | null>(null);
    const [extendTarget, setExtendTarget] = useState<any>(null);
    const [extendDate, setExtendDate] = useState('');
    const [rescheduleTarget, setRescheduleTarget] = useState<SystemEvent | null>(null);
    const [rescheduleDate, setRescheduleDate] = useState('');
    const [rescheduleStartTime, setRescheduleStartTime] = useState('');
    const [rescheduleEndTime, setRescheduleEndTime] = useState('');

    const onOpenExtend = (item: any) => {
        setExtendTarget(item);
        setExtendDate(suggestExtendDate(item.event_date || '', item.end_time || ''));
    };

    const onOpenReschedule = (item: SystemEvent) => {
        setRescheduleTarget(item);
        setRescheduleDate(item.event_date || '');
        setRescheduleStartTime(item.event_time || '');
        setRescheduleEndTime(item.end_time || '');
    };

    const refreshEvaluations = useCallback(async () => {
        const ids = [...events, ...archivedEvents]
            .map((item: SystemEvent) => item.id)
            .filter((id): id is number => typeof id === 'number');
        try {
            setEvaluations(await getEvaluationsForEvents(ids));
        } catch {
            showToast('Could not load event evaluations.', 'error');
        }
    }, [events, archivedEvents, showToast]);

    useEffect(() => {
        void refreshEvaluations();
    }, [refreshEvaluations]);

    const handleBuildEvaluation = (event: SystemEvent) => {
        setEvaluationTarget({ event, form: evaluations.get(event.id as number)?.form ?? null });
    };

    const handleViewEvaluationResults = (event: SystemEvent) => {
        const existing = evaluations.get(event.id as number);
        if (existing) {
            setResultsTarget({
                formId: existing.form.id,
                title: event.title,
                eventDate: event.event_date,
                isPeerEvent: event.audience_type === 'peer_facilitators'
            });
        }
    };

    const [currentPage, setCurrentPage] = useState(1);
    const [isMobileHeroSummaryOpen, setIsMobileHeroSummaryOpen] = useState(false);
    const [mobileSearchTerm, setMobileSearchTerm] = useState('');

    // Horizontal scroll state for event filter pills strip
    const tabsContainerRef = useRef<HTMLDivElement | null>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [isPointerDown, setIsPointerDown] = useState(false);
    const dragStartX = useRef(0);
    const dragStartScrollLeft = useRef(0);
    const hasDragged = useRef(false);

    const activitiesCount = events.filter((item) => isVisibleForStaffFilter(item, 'Activities')).length;
    const announcementsCount = events.filter((item) => isVisibleForStaffFilter(item, 'Announcements')).length;

    const eventTabs = [
        { id: 'All Items', label: 'All Items', count: events.length },
        { id: 'Activities', label: 'Activities', count: activitiesCount },
        { id: 'Announcements', label: 'Announcements', count: announcementsCount },
        { id: 'Archived', label: 'Archived', count: archivedEvents.length }
    ];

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
    }, [updateTabScrollIndicators, eventTabs.length]);

    useEffect(() => {
        const el = tabsContainerRef.current;
        if (!el) return;
        const activeTabEl = el.querySelector<HTMLButtonElement>('[data-active="true"]');
        if (activeTabEl && typeof activeTabEl.scrollIntoView === 'function') {
            activeTabEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        }
    }, [eventFilter]);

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

    const isArchivedTab = eventFilter === 'Archived';
    const baseFilteredEvents = isArchivedTab
        ? archivedEvents
        : events.filter((item: SystemEvent) => eventFilter === 'All Items' || isVisibleForStaffFilter(item, eventFilter));

    const filteredEvents = mobileSearchTerm.trim()
        ? baseFilteredEvents.filter((item: SystemEvent) => {
            const q = mobileSearchTerm.trim().toLowerCase();
            return (
                String(item.title || '').toLowerCase().includes(q) ||
                String(item.description || '').toLowerCase().includes(q) ||
                String(item.location || '').toLowerCase().includes(q) ||
                String(item.type || '').toLowerCase().includes(q)
            );
        })
        : baseFilteredEvents;

    const { pageSize: eventsPageSize, onFitPageSize: onFitEventsPageSize } = useCareFitPageSize(EVENTS_PAGE_SIZE, currentPage, setCurrentPage);
    const totalEvents = filteredEvents.length;
    const totalPages = Math.max(1, Math.ceil(totalEvents / eventsPageSize));
    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    const paginatedEvents = filteredEvents.slice((safePage - 1) * eventsPageSize, safePage * eventsPageSize);
    const [localDetailEvent, setLocalDetailEvent] = useState<SystemEvent | null>(null);
    const activeDetailEvent = detailEvent || localDetailEvent;
    const openDetailEvent = (item: SystemEvent) => {
        setLocalDetailEvent(item);
        setDetailEvent?.(item);
    };
    const closeDetailEvent = () => {
        setLocalDetailEvent(null);
        setDetailEvent?.(null);
    };

    return (
        <>
            <div className="flex h-full min-h-0 w-full min-w-0 flex-col gap-2 md:gap-4">
                {/* Header Banner (Dark Gradient: Compact on Mobile, Unchanged on Desktop) */}
                <div
                    style={{ background: 'linear-gradient(135deg, #0b1d3a 0%, #1e3a8a 100%)' }}
                    className="rounded-xl md:rounded-3xl px-3 py-2.5 sm:p-5 md:p-6 text-white shadow-md border border-white/10 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-4 shrink-0"
                >
                    <div className="flex items-center justify-between md:block gap-2">
                        <div className="min-w-0">
                            <h1 className="text-base sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white leading-tight truncate">
                                Events &amp; Announcements
                            </h1>
                            <p className="mt-0.5 md:mt-1 text-[11px] md:text-sm font-medium text-purple-300/70 line-clamp-1 md:line-clamp-none">
                                Manage campus activities and broadcast official notices.
                            </p>
                        </div>

                        {/* Mobile Collapsible Summary Toggle Pill */}
                        <button
                            type="button"
                            onClick={() => setIsMobileHeroSummaryOpen((prev) => !prev)}
                            aria-expanded={isMobileHeroSummaryOpen}
                            aria-label="Toggle events summary"
                            className="inline-flex md:hidden items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-purple-100 hover:bg-white/15 transition shrink-0 cursor-pointer"
                        >
                            <span>{events.length} Active</span>
                            {isMobileHeroSummaryOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                    </div>

                    {/* Mobile Collapsible Breakdown Drawer (Default Minimized) */}
                    {isMobileHeroSummaryOpen && (
                        <div className="grid grid-cols-4 gap-1.5 pt-1.5 border-t border-white/10 md:hidden animate-fade-in">
                            <button
                                type="button"
                                onClick={() => {
                                    setEventFilter('All Items');
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-purple-200 truncate">All Active</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{events.length}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setEventFilter('Activities');
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-sky-300 truncate">Activities</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{activitiesCount}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setEventFilter('Announcements');
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-amber-300 truncate">Notices</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{announcementsCount}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setEventFilter('Archived');
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-300 truncate">Archived</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{archivedEvents.length}</p>
                            </button>
                        </div>
                    )}

                    <div className="grid grid-cols-2 md:flex items-center gap-1.5 md:gap-2.5 md:flex-wrap w-full md:w-auto">
                        {/* Refresh Data (Hidden on Mobile since top navbar has Refresh, visible on Desktop) */}
                        <button
                            type="button"
                            onClick={handleRefreshData}
                            disabled={isRefreshingData}
                            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur-sm transition-all duration-200 hover:shadow-sm disabled:opacity-50 cursor-pointer"
                        >
                            <RefreshCw size={14} className={isRefreshingData ? 'animate-spin' : ''} />
                            <span>{isRefreshingData ? 'Refreshing...' : 'Refresh Data'}</span>
                        </button>

                        {/* Evaluation Templates */}
                        <button
                            type="button"
                            onClick={() => setShowTemplatesModal(true)}
                            className="inline-flex justify-center items-center gap-1.5 px-2.5 py-1.5 md:px-3.5 md:py-2 rounded-lg md:rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[11px] md:text-xs font-semibold backdrop-blur-sm transition-all duration-200 hover:shadow-sm cursor-pointer"
                        >
                            <ClipboardList size={13} className="shrink-0 md:w-[14px] md:h-[14px]" />
                            <span className="truncate">Evaluation Templates</span>
                        </button>

                        {/* + Create New */}
                        <button
                            type="button"
                            onClick={startNewEvent}
                            className="inline-flex justify-center items-center gap-1.5 px-2.5 py-1.5 md:px-4 md:py-2 rounded-lg md:rounded-xl bg-purple-500 hover:bg-purple-400 text-white text-[11px] md:text-xs font-bold transition-all duration-200 hover:shadow-md cursor-pointer"
                        >
                            <Plus size={13} className="stroke-[2.5] shrink-0 md:w-[14px] md:h-[14px]" />
                            <span className="truncate">Create New</span>
                        </button>
                    </div>
                </div>

                {/* White Toolbar: Unified Search + Counter Row & Horizontally Scrollable Filter Tabs */}
                <div className="bg-white rounded-xl md:rounded-3xl border border-slate-200/85 p-2 md:px-4 md:py-2.5 shadow-2xs flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 shrink-0 w-full min-w-0 overflow-hidden">
                    {/* Search + Active/Archived Counter */}
                    <div className="order-1 xl:order-2 flex items-center justify-between gap-2 w-full xl:w-auto shrink-0">
                        <div className="relative flex-1 xl:w-64 min-w-0">
                            <Search size={13} className="pointer-events-none absolute left-2.5 md:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={mobileSearchTerm}
                                onChange={(e) => {
                                    setMobileSearchTerm(e.target.value);
                                    setCurrentPage(1);
                                }}
                                placeholder="Search title, venue, or theme..."
                                aria-label="Search events and announcements"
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

                        <span className="rounded-lg md:rounded-full bg-slate-100/90 border border-slate-200/80 px-2.5 md:px-3 py-1 text-[10.5px] md:text-xs font-bold text-[#0c2348] shrink-0 tabular-nums">
                            {eventFilter === 'Archived' ? `Archived: ${archivedEvents.length}` : `Active: ${events.length}`}
                        </span>
                    </div>

                    {/* Horizontally Scrollable Filter Pills */}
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
                            className={`flex items-center gap-1.5 md:gap-2 overflow-x-auto overflow-y-hidden py-0.5 px-0.5 w-full min-w-0 touch-pan-x overscroll-x-contain select-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${isPointerDown ? 'cursor-grabbing' : 'cursor-grab'
                                }`}
                            style={{ WebkitOverflowScrolling: 'touch' }}
                        >
                            {eventTabs.map((tab) => {
                                const isActive = eventFilter === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        data-active={isActive ? 'true' : 'false'}
                                        aria-pressed={isActive}
                                        onClick={() => {
                                            if (hasDragged.current) return;
                                            setEventFilter(tab.id);
                                            setCurrentPage(1);
                                        }}
                                        className={`inline-flex items-center gap-1.5 md:gap-2 rounded-full px-2.5 py-1 md:px-4 md:py-1.5 text-[10.5px] md:text-xs font-semibold border transition-all duration-150 shrink-0 select-none whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${isActive
                                            ? 'bg-[#0c2348] text-white border-[#0c2348] shadow-xs'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                                            }`}
                                    >
                                        {tab.id === 'Archived' && (
                                            <Archive size={12} className={`md:w-[13px] md:h-[13px] ${isActive ? 'text-white' : 'text-slate-400'}`} />
                                        )}
                                        <span>{tab.label}</span>
                                        <span
                                            className={`inline-flex items-center justify-center min-w-[1.1rem] md:min-w-[1.25rem] h-4 md:h-5 px-1 md:px-1.5 rounded-full text-[9.5px] md:text-[11px] font-bold ${isActive
                                                ? 'bg-white/20 text-white'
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

                {/* Unified Multi-Column Vertically Aligned List Card */}
                <CareUnifiedList
                    ariaLabel="Events and announcements"
                    onFitPageSize={onFitEventsPageSize}
                    columns={[
                        { key: 'title', label: 'Title' },
                        { key: 'category', label: 'Category' },
                        { key: 'audience', label: 'Audience' },
                        { key: 'venue', label: 'Venue' },
                        { key: 'date', label: 'Schedule' },
                        { key: 'status', label: 'Engagement', align: 'right' }
                    ]}
                    isEmpty={paginatedEvents.length === 0}
                    emptyIcon={<Calendar size={22} />}
                    emptyTitle="No active events or announcements found."
                    mobileHeader={(
                        <div className="flex md:hidden items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 bg-slate-50/40 shrink-0">
                            <div className="min-w-0">
                                <h2 className="text-xs font-extrabold text-slate-900 truncate">
                                    {eventFilter}
                                </h2>
                                <p className="text-[10px] font-medium text-slate-500">
                                    {totalEvents} {totalEvents === 1 ? 'item' : 'items'} shown
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                                <div className="rounded-lg border border-sky-200/80 bg-[#eff6ff] px-2 py-0.5 text-center min-w-[56px]">
                                    <span className="block text-[8px] font-extrabold uppercase tracking-wider text-sky-600">Activities</span>
                                    <span className="block text-[11px] font-black text-sky-800 leading-tight">{activitiesCount}</span>
                                </div>
                                <div className="rounded-lg border border-amber-200/80 bg-[#fffbeb] px-2 py-0.5 text-center min-w-[54px]">
                                    <span className="block text-[8px] font-extrabold uppercase tracking-wider text-amber-600">Notices</span>
                                    <span className="block text-[11px] font-black text-amber-800 leading-tight">{announcementsCount}</span>
                                </div>
                            </div>
                        </div>
                    )}
                    pagination={{
                        page: safePage,
                        pageSize: eventsPageSize,
                        total: totalEvents,
                        itemLabel: 'items',
                        disabled: isRefreshingData,
                        onPageChange: setCurrentPage
                    }}
                >
                    {paginatedEvents.map((item: SystemEvent) => {
                        const isAnnouncement = item.type === 'Announcement';
                        return (
                            <CareUnifiedListRow
                                key={item.id}
                                onClick={() => openDetailEvent(item)}
                                ariaLabel={`View details for ${item.title}`}
                                leading={isAnnouncement ? <Bell size={16} /> : <Calendar size={16} />}
                                badges={(
                                    <>
                                        {!isArchivedTab && item.attendance_required && (
                                            <span className="rounded-full bg-red-50 border border-red-200/70 px-2 py-0.5 text-[10px] font-bold text-red-600">
                                                Required
                                            </span>
                                        )}
                                        {!isArchivedTab && isRegistrationEvent(item) && (
                                            <span className="rounded-full bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                                Registration
                                            </span>
                                        )}
                                    </>
                                )}
                                cells={[
                                    { content: item.title },
                                    {
                                        content: (
                                            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${getTypeTextColor(item.type)}`}>
                                                {item.type}
                                            </span>
                                        ),
                                        mobileLabel: 'Type',
                                        className: 'whitespace-nowrap'
                                    },
                                    {
                                        content: isAnnouncement
                                            ? 'Campus-wide'
                                            : (item.audience_type === 'peer_facilitators' ? 'Peer Facilitators Only' : getAudienceModeLabel(item)),
                                        mobileLabel: 'Audience',
                                        className: 'whitespace-nowrap'
                                    },
                                    {
                                        content: item.location || (isAnnouncement ? 'Online / General' : 'TBA'),
                                        title: item.location || undefined,
                                        mobileLabel: 'Venue',
                                        className: 'max-w-[14rem] truncate'
                                    },
                                    {
                                        content: item.event_date || '—',
                                        mobileLabel: 'Date',
                                        className: 'whitespace-nowrap tabular-nums'
                                    },
                                    {
                                        content: isArchivedTab ? (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                                                Archived
                                            </span>
                                        ) : isAnnouncement ? (
                                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                                                Notice
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-2.5 py-0.5 text-[10px] font-bold text-[#0c2348] tabular-nums">
                                                <Users size={11} className="text-blue-600" />
                                                <span>{item.attendees || 0} Attendees</span>
                                                {item.avgRating && (
                                                    <span className="ml-0.5 inline-flex items-center gap-0.5 text-amber-600">
                                                        · <Star size={10} fill="currentColor" /> {item.avgRating}
                                                    </span>
                                                )}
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
            </div>

            {/* Event Modal - Enhanced for Create/Edit */}
            {showEventModal && (
                <EventFormModal
                    newEvent={newEvent}
                    setNewEvent={setNewEvent}
                    editingEventId={editingEventId}
                    createEvent={createEvent}
                    isSavingEvent={isSavingEvent}
                    departmentOptions={departmentOptions}
                    courseOptions={courseOptions}
                    getCurrentLocation={getCurrentLocation}
                    setShowEventModal={setShowEventModal}
                    setEditingEventId={setEditingEventId}
                    renderAudienceCheckboxGroup={renderAudienceCheckboxGroup}
                    applyScheduleField={applyScheduleField}
                />
            )}

            {/* Attendees Modal */}
            {showAttendeesModal && (
                <AttendeesModal
                    showToast={showToast}
                    isLoading={isAttendanceLoading}
                    attendees={attendees}
                    expectedStudents={expectedStudents}
                    selectedAttendanceEvent={selectedAttendanceEvent}
                    attendeeFilter={attendeeFilter}
                    setAttendeeFilter={setAttendeeFilter}
                    yearLevelFilter={yearLevelFilter}
                    setYearLevelFilter={setYearLevelFilter}
                    attendeeCourseFilter={attendeeCourseFilter}
                    setAttendeeCourseFilter={setAttendeeCourseFilter}
                    attendeeSectionFilter={attendeeSectionFilter}
                    setAttendeeSectionFilter={setAttendeeSectionFilter}
                    setShowAttendeesModal={setShowAttendeesModal}
                    selectedEventTitle={selectedEventTitle}
                    setExpectedStudents={setExpectedStudents}
                    setSelectedAttendanceEvent={setSelectedAttendanceEvent}
                    handleVoidAttendance={handleVoidAttendance}
                />
            )}

            {/* Absent Students Modal */}
            {showAbsentModal && (
                <AbsentModal
                    isLoading={isAttendanceLoading}
                    attendees={attendees}
                    expectedStudents={expectedStudents}
                    selectedAttendanceEvent={selectedAttendanceEvent}
                    selectedEventTitle={selectedEventTitle}
                    setShowAbsentModal={setShowAbsentModal}
                    setExpectedStudents={setExpectedStudents}
                    setSelectedAttendanceEvent={setSelectedAttendanceEvent}
                />
            )}

            {/* Registrants Modal */}
            {showRegistrantsModal && (
                <RegistrantsModal
                    selectedEventTitle={selectedEventTitle}
                    registrations={registrations}
                    selectedRegistrationEvent={selectedRegistrationEvent}
                    registrantStatusFilter={registrantStatusFilter}
                    setRegistrantStatusFilter={setRegistrantStatusFilter}
                    setShowRegistrantsModal={setShowRegistrantsModal}
                    setRegistrations={setRegistrations}
                    setSelectedRegistrationEvent={setSelectedRegistrationEvent}
                />
            )}

            {/* Feedback Modal */}
            {showFeedbackModal && (
                <FeedbackModal
                    selectedEventTitle={selectedEventTitle}
                    eventDate={selectedFeedbackEvent?.event_date}
                    evaluationCreatedAt={evaluations.get(selectedFeedbackEvent?.id as number)?.form.created_at}
                    feedbackList={feedbackList}
                    setShowFeedbackModal={setShowFeedbackModal}
                />
            )}

            {activeDetailEvent && (
                <EventDetailModal
                    detailEvent={activeDetailEvent}
                    onClose={closeDetailEvent}
                    isArchived={isArchivedTab}
                    canArchiveRecords={canArchiveRecords}
                    evaluations={evaluations}
                    handleEditEvent={handleEditEvent}
                    handleDeleteEvent={handleDeleteEvent}
                    onOpenExtend={onOpenExtend}
                    onOpenReschedule={onOpenReschedule}
                    handleViewAttendees={handleViewAttendees}
                    handleViewAbsent={(item: SystemEvent) => handleViewAttendees(item, 'absent')}
                    handleViewRegistrants={handleViewRegistrants}
                    handleViewFeedback={handleViewFeedback}
                    handleBuildEvaluation={handleBuildEvaluation}
                    handleViewEvaluationResults={handleViewEvaluationResults}
                />
            )}

            {showTemplatesModal && (
                <EventEvaluationTemplatesModal
                    open={showTemplatesModal}
                    onClose={() => setShowTemplatesModal(false)}
                    showToast={showToast}
                />
            )}

            {evaluationTarget && (
                <EventEvaluationBuilderModal
                    open={Boolean(evaluationTarget)}
                    onClose={() => setEvaluationTarget(null)}
                    eventId={evaluationTarget.event.id as number}
                    eventTitle={evaluationTarget.event.title}
                    isPeerEvent={evaluationTarget.event.audience_type === 'peer_facilitators'}
                    existingForm={evaluationTarget.form}
                    showToast={showToast}
                    onSaved={refreshEvaluations}
                />
            )}

            {resultsTarget && (
                <EventEvaluationResultsModal
                    open={Boolean(resultsTarget)}
                    onClose={() => setResultsTarget(null)}
                    formId={resultsTarget.formId}
                    eventTitle={resultsTarget.title}
                    eventDate={resultsTarget.eventDate}
                    isPeerEvent={resultsTarget.isPeerEvent}
                    showToast={showToast}
                />
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteEventModal && canArchiveRecords && (
                <div className="fixed inset-0 bg-transparent flex items-center justify-center z-[60] p-4">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 text-center animate-scale-in">
                        <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4"><Archive size={32} /></div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Archive Item</h3>
                        <p className="text-gray-500 mb-6">Are you sure you want to archive this event or announcement? Attendance and feedback history stay intact.</p>
                        <div className="flex gap-3">
                            <Button variant="secondary" className="flex-1" onClick={() => setShowDeleteEventModal(false)}>Cancel</Button>
                            <Button variant="danger" className="flex-1" onClick={confirmDeleteEvent}>Yes, Archive</Button>
                        </div>
                    </div>
                </div>
            )}

            {extendTarget && (
                <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
                    <Card className="w-full max-w-md">
                        <CardContent className="p-6">
                            <h3 className="text-xl font-bold text-gray-900 mb-1">Extend attendance</h3>
                            <p className="text-sm text-gray-500 mb-4">
                                {extendTarget.title} &mdash; time in, time out, rating and the evaluation form reopen until this date.
                                An archived event comes back into the students&rsquo; list.
                            </p>
                            <label htmlFor="extend-closes-at" className="block text-xs font-bold text-gray-500 mb-1">Attendance closes</label>
                            <input
                                id="extend-closes-at"
                                type="datetime-local"
                                className="w-full border rounded-lg p-2 text-sm"
                                value={extendDate}
                                min={nowCloseDate()}
                                onChange={e => setExtendDate(e.target.value)}
                            />
                            <div className="flex gap-3 mt-6">
                                <Button variant="secondary" className="flex-1" onClick={() => setExtendTarget(null)}>Cancel</Button>
                                <Button
                                    className="flex-1"
                                    onClick={async () => {
                                        await handleExtendAttendance(extendTarget, extendDate);
                                        setExtendTarget(null);
                                    }}
                                >
                                    Reopen
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {rescheduleTarget && (
                <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
                    <Card className="w-full max-w-md">
                        <CardContent className="p-6">
                            <h3 className="text-xl font-bold text-gray-900 mb-1">Reschedule event</h3>
                            <p className="text-sm text-gray-500 mb-4">
                                {rescheduleTarget.title} &mdash; move the date and time. Rescheduling resets the attendance close date to 3 days after the new end time.
                            </p>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div>
                                    <label htmlFor="reschedule-date" className="block text-xs font-bold text-gray-500 mb-1">Date</label>
                                    <input id="reschedule-date" type="date" required className="w-full border rounded-lg p-2 text-sm" value={rescheduleDate} onChange={e => setRescheduleDate(e.target.value)} />
                                </div>
                                <div>
                                    <label htmlFor="reschedule-start-time" className="block text-xs font-bold text-gray-500 mb-1">Start time</label>
                                    <input id="reschedule-start-time" type="time" required className="w-full border rounded-lg p-2 text-sm" value={rescheduleStartTime} onChange={e => setRescheduleStartTime(e.target.value)} />
                                </div>
                                <div>
                                    <label htmlFor="reschedule-end-time" className="block text-xs font-bold text-gray-500 mb-1">End time</label>
                                    <input id="reschedule-end-time" type="time" className="w-full border rounded-lg p-2 text-sm" value={rescheduleEndTime} onChange={e => setRescheduleEndTime(e.target.value)} />
                                </div>
                            </div>
                            <div className="flex gap-3 mt-6">
                                <Button variant="secondary" className="flex-1" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
                                <Button
                                    className="flex-1"
                                    onClick={async () => {
                                        await handleRescheduleEvent(rescheduleTarget, {
                                            event_date: rescheduleDate,
                                            event_time: rescheduleStartTime,
                                            end_time: rescheduleEndTime
                                        });
                                        setRescheduleTarget(null);
                                    }}
                                >
                                    Reschedule
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </>
    );
};

export default CareStaffEventsPage;

