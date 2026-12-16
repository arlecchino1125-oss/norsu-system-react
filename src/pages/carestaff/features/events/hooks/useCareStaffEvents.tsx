import React, { useState, useEffect, useRef } from 'react';
import {
    Plus, Calendar, Clock, MapPin, Users, Star, XCircle, Download, CheckCircle, Archive, RefreshCw
} from '../../../../../components/icons/solarIcons';
import { usePermissions } from '../../../../../hooks/usePermissions';
import { managedArchiveService } from '../../../../../services/managedArchiveService';
import { supabase } from '../../../../../lib/supabase';
import { exportToExcel } from '../../../../../utils/dashboardUtils';
import { Button } from '../../../../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../../../../components/ui/Card';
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
import { DEFAULT_CLOSE_MS, getEventWindows, parseEventDate, parseEventTime } from '../../../../../utils/eventWindows';
import type { CareStaffDashboardFunctions } from '../../../types';
import { attachEvaluationTemplate, type EvaluationForm } from '../eventEvaluationService';
import { sendPublicPushBroadcast } from '../../../../../services/pushNotificationService';


export interface CareStaffEventsPageProps {
    functions?: Pick<CareStaffDashboardFunctions, 'showToast'>;
}

const EVENT_ATTENDANCE_COLUMNS = 'id, event_id, student_id, student_name, checked_in_at, time_in, time_out, proof_url, latitude, longitude, department';
const EVENT_REGISTRATION_COLUMNS = 'id, event_id, student_id, student_name, email, department, course, year_level, section, status, registered_at, cancelled_at, updated_at';
const EVENT_FEEDBACK_COLUMNS = [
    'id',
    'event_id',
    'student_id',
    'student_name',
    'sex',
    'college',
    'date_of_activity',
    'rating',
    'feedback',
    'q1_score',
    'q2_score',
    'q3_score',
    'q4_score',
    'q5_score',
    'q6_score',
    'q7_score',
    'open_best',
    'open_suggestions',
    'open_comments',
    'submitted_at'
].join(', ');

export const createEmptyEvent = (): Partial<SystemEvent> & { send_push_notification?: boolean } => ({
    title: '',
    description: '',
    event_date: '',
    event_time: '',
    end_time: '',
    location: '',
    latitude: '',
    longitude: '',
    type: 'Event',
    participation_mode: 'general_attendance',
    audience_type: 'all_students',
    audience_departments: [],
    audience_courses: [],
    audience_year_levels: [],
    audience_sections: [],
    attendance_required: false,
    allow_walk_ins: true,
    capacity: null,
    registration_deadline: '',
    attendance_closes_at: '',
    require_photo: false,
    require_geolocation: false,
    send_push_notification: true
});

export const getEventTypeBadgeClass = (type: unknown) => {
    if (type === 'Announcement') return 'bg-purple-100 text-purple-700';
    if (type === 'Seminar') return 'bg-emerald-100 text-emerald-700';
    if (type === 'Orientation') return 'bg-orange-100 text-orange-700';
    if (type === 'Meeting') return 'bg-slate-100 text-slate-700';
    return 'bg-blue-100 text-blue-700';
};

export const getArchivedEventTypeBadgeClass = (type: unknown) =>
    getEventTypeBadgeClass(type).replace('100', '50').replace('700', '500');

const toggleStringValue = (values: string[] | undefined, value: string) => {
    const current = cleanAudienceValues(values || []);
    return current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value];
};

export const isVisibleForStaffFilter = (item: SystemEvent, filter: string) => {
    if (filter === 'Activities') return isAttendanceActivityType(item.type);
    if (filter === 'Announcements') return item.type === 'Announcement';
    return true;
};

export const getAudienceModeLabel = (event: SystemEvent) => {
    const audienceType = getEventAudienceType(event);
    if (audienceType === 'all_students') return 'All students';
    if (audienceType === 'graduating_students') return 'Graduating students';
    if (audienceType === 'peer_facilitators') return 'Peer Facilitators';
    return 'Selected students';
};

export const getAudienceBulletItems = (event: SystemEvent) => {
    const audienceType = getEventAudienceType(event);
    if (audienceType === 'all_students') {
        return ['All students'];
    }

    const items: string[] = [];
    const departments = getAudienceValues(event, 'audience_departments');
    const courses = getAudienceValues(event, 'audience_courses');
    const yearLevels = getAudienceValues(event, 'audience_year_levels');
    const sections = getAudienceValues(event, 'audience_sections');

    if (audienceType === 'peer_facilitators') items.push('Peer Facilitators only');
    if (audienceType === 'graduating_students') items.push('Graduating students');
    if (departments.length > 0) items.push(`Departments: ${departments.join(', ')}`);
    if (courses.length > 0) items.push(`Courses: ${courses.join(', ')}`);
    if (yearLevels.length > 0) items.push(`Year levels: ${yearLevels.join(', ')}`);
    if (sections.length > 0) items.push(`Sections: ${sections.join(', ')}`);

    return items.length > 0 ? items : ['Selected students'];
};

export const isRegistrationEvent = (event: SystemEvent | Partial<SystemEvent> | null | undefined) =>
    event?.participation_mode === 'registration_required';

export const formatRegistrationDeadline = (value: unknown) => {
    if (!value) return 'No deadline';
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
    });
};

const toDatetimeLocalInput = (value: unknown) => {
    if (!value) return '';
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) return String(value).slice(0, 16);
    const offsetMs = date.getTimezoneOffset() * 60 * 1000;
    return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

// The form takes a `datetime-local` value ('YYYY-MM-DDTHH:mm'). Blank means
// "use the default", which the RPCs read as end + 3 days.
const toCloseTimestamp = (value: string) => {
    const parsed = value ? new Date(value) : null;
    return parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : null;
};

export const getEventScheduleProblem = (event: Partial<SystemEvent>): {
    field: 'event_date' | 'event_time' | 'end_time' | 'attendance_closes_at';
    message: string;
} | null => {
    if (!isAttendanceActivityType(event.type)) return null;

    const date = parseEventDate(event.event_date);
    const dateParts = String(event.event_date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!date || !dateParts || date.getFullYear() !== Number(dateParts[1])
        || date.getMonth() + 1 !== Number(dateParts[2]) || date.getDate() !== Number(dateParts[3])) {
        return { field: 'event_date', message: 'Pick a valid event date.' };
    }
    if (!parseEventTime(event.event_time)) {
        return { field: 'event_time', message: 'Pick a valid start time.' };
    }
    if (event.end_time && !parseEventTime(event.end_time)) {
        return { field: 'end_time', message: 'Pick a valid end time.' };
    }

    const { start, end } = getEventWindows(event);
    if (event.end_time && start && end && end <= start) {
        return { field: 'end_time', message: 'End time must be later than start time.' };
    }
    if (event.attendance_closes_at) {
        const closesAt = new Date(event.attendance_closes_at);
        if (Number.isNaN(closesAt.getTime())) {
            return { field: 'attendance_closes_at', message: 'Pick a valid attendance and evaluation deadline.' };
        }
        if (end && closesAt <= end) {
            return { field: 'attendance_closes_at', message: 'Attendance and evaluation deadline must be after the event ends.' };
        }
    }
    return null;
};

// Re-anchor an explicit close date onto a new schedule by keeping the same
// offset from the event start. NULL (no explicit close) stays NULL -- the
// default (end + 3 days) recomputes from the new schedule on its own.
export const shiftAttendanceCloseDate = (
    originalClose: string | null | undefined,
    originalSchedule: { event_date?: string; event_time?: string },
    nextSchedule: { event_date?: string; event_time?: string }
): string | null => {
    if (!originalClose) return null;

    const originalDate = parseEventDate(originalSchedule?.event_date);
    const originalTime = parseEventTime(originalSchedule?.event_time);
    const nextDate = parseEventDate(nextSchedule?.event_date);
    const nextTime = parseEventTime(nextSchedule?.event_time);
    if (!originalDate || !originalTime || !nextDate || !nextTime) return originalClose;

    const originalStart = new Date(originalDate);
    originalStart.setHours(originalTime.hour, originalTime.minute, originalTime.second, 0);
    const nextStart = new Date(nextDate);
    nextStart.setHours(nextTime.hour, nextTime.minute, nextTime.second, 0);

    const close = new Date(originalClose);
    if (Number.isNaN(close.getTime())) return originalClose;

    const shifted = new Date(close.getTime() + (nextStart.getTime() - originalStart.getTime()));
    return Number.isNaN(shifted.getTime()) ? originalClose : shifted.toISOString();
};

// Suggests the default so staff sees the real date rather than an empty box.
// DEFAULT_CLOSE_MS comes from eventWindows.ts on purpose: that file is the
// single source of truth for this span, and restating 3 days here is exactly
// the drift the lockstep test exists to prevent.
export const suggestCloseDate = (eventDate: string, endTime: string) => {
    if (!eventDate) return '';
    const end = new Date(`${eventDate}T${endTime || '23:59'}`);
    if (Number.isNaN(end.getTime())) return '';
    const close = new Date(end.getTime() + DEFAULT_CLOSE_MS);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${close.getFullYear()}-${pad(close.getMonth() + 1)}-${pad(close.getDate())}T${pad(close.getHours())}:${pad(close.getMinutes())}`;
};

// Now, as a datetime-local value. The floor for any reopening.
export const nowCloseDate = () => toDatetimeLocalInput(new Date().toISOString());

// Extend reopens events that have already closed, so its suggestion has to land
// in the future. suggestCloseDate is anchored to the event date, which for the
// backlog this button exists to recover is always in the past -- accepting that
// default would save an already-expired deadline and reopen nothing.
// Both strings are 'YYYY-MM-DDTHH:mm', so comparing them is comparing instants.
export const suggestExtendDate = (eventDate: string, endTime: string) => {
    const fromNow = toDatetimeLocalInput(new Date(Date.now() + DEFAULT_CLOSE_MS).toISOString());
    const fromEvent = suggestCloseDate(eventDate, endTime);
    return fromEvent > fromNow ? fromEvent : fromNow;
};

const getEventEndDate = (event: SystemEvent | null | undefined) => {
    if (!event?.event_date) return null;
    const timeValue = String(event.end_time || event.event_time || '23:59').slice(0, 8);
    const date = new Date(`${event.event_date}T${timeValue}`);
    return Number.isNaN(date.getTime()) ? null : date;
};

const getRegistrationAttendanceStatus = (event: SystemEvent | null, registration: any, attendance?: any) => {
    if (registration?.status === 'Cancelled') return 'Cancelled';
    if (attendance?.time_in || registration?.status === 'Attended') return 'Attended';
    if (registration?.status === 'Absent') return 'Absent';

    const eventEndDate = getEventEndDate(event);
    if (eventEndDate && Date.now() > eventEndDate.getTime()) return 'Absent';

    return 'Registered';
};

export const getRegistrationStatusClass = (status: string) => {
    if (status === 'Attended') return 'bg-emerald-100 text-emerald-700';
    if (status === 'Absent') return 'bg-red-100 text-red-700';
    if (status === 'Cancelled') return 'bg-slate-100 text-slate-500';
    return 'bg-blue-100 text-blue-700';
};

export function useCareStaffEvents({ functions }: any) {
    const { showToast } = functions || {};
    const { canPerformAction } = usePermissions();
    const canArchiveRecords = canPerformAction('archive_records');

    // Filter States
    const [eventFilter, setEventFilter] = useState('All Items');
    const [isRefreshingData, setIsRefreshingData] = useState(false);

    // Data States from Custom Hook
    const { events, archivedEvents, refetchEvents: fetchEvents } = useEventsData();

    // UI/Modal States
    const [showEventModal, setShowEventModal] = useState(false);
    const [showDeleteEventModal, setShowDeleteEventModal] = useState(false);
    const [showAttendeesModal, setShowAttendeesModal] = useState(false);
    const [showAbsentModal, setShowAbsentModal] = useState(false);
    const [showRegistrantsModal, setShowRegistrantsModal] = useState(false);
    const [showFeedbackModal, setShowFeedbackModal] = useState(false);
    const [isAttendanceLoading, setIsAttendanceLoading] = useState(false);
    const [detailEvent, setDetailEvent] = useState<SystemEvent | null>(null);

    // Target Item States
    const [editingEventId, setEditingEventId] = useState<number | null>(null);
    // Snapshot of the schedule being edited so a date/time change can re-anchor an
    // untouched close date onto the new schedule instead of leaving a stale deadline.
    const [editBaseline, setEditBaseline] = useState<{ event_date?: string; event_time?: string; end_time?: string; attendance_closes_at?: string | null } | null>(null);
    const [eventToDelete, setEventToDelete] = useState<number | null>(null);
    const [newEvent, setNewEvent] = useState<Partial<SystemEvent>>(() => createEmptyEvent());
    const [isSavingEvent, setIsSavingEvent] = useState(false);
    const pendingCreatedEventId = useRef<number | null>(null);
    const [departmentOptions, setDepartmentOptions] = useState<string[]>([]);
    const [courseOptions, setCourseOptions] = useState<string[]>([]);

    // Associated Data States (Attendees, Feedback)
    const [attendees, setAttendees] = useState<any[]>([]);
    const [expectedStudents, setExpectedStudents] = useState<any[]>([]);
    const [registrations, setRegistrations] = useState<any[]>([]);
    const [feedbackList, setFeedbackList] = useState<any[]>([]);
    const [selectedEventTitle, setSelectedEventTitle] = useState<string>('');
    const [selectedAttendanceEvent, setSelectedAttendanceEvent] = useState<SystemEvent | null>(null);
    const [selectedFeedbackEvent, setSelectedFeedbackEvent] = useState<SystemEvent | null>(null);
    const [selectedRegistrationEvent, setSelectedRegistrationEvent] = useState<SystemEvent | null>(null);

    // Attendee Filters
    const [attendeeFilter, setAttendeeFilter] = useState('All');
    const [yearLevelFilter, setYearLevelFilter] = useState('All');
    const [attendeeCourseFilter, setAttendeeCourseFilter] = useState('All');
    const [attendeeSectionFilter, setAttendeeSectionFilter] = useState('All');
    const [registrantStatusFilter, setRegistrantStatusFilter] = useState('All');

    useEffect(() => {
        const loadAudienceOptions = async () => {
            try {
                const [departments, courses] = await Promise.all([
                    getDepartments(),
                    getCoursesWithDepartments()
                ]);
                setDepartmentOptions((departments || []).flatMap((dept: any) => {
                    const name = String(dept.name || '');
                    return name ? [name] : [];
                }));
                setCourseOptions((courses || []).flatMap((course: any) => {
                    const name = String(course.name || '');
                    return name ? [name] : [];
                }));
            } catch (error) {
                console.error('Failed to load event audience options.', error);
            }
        };

        void loadAudienceOptions();
    }, []);

    // Handlers
    const startNewEvent = () => {
        pendingCreatedEventId.current = null;
        setEditingEventId(null);
        setNewEvent(createEmptyEvent());
        setShowEventModal(true);
    };

    const createEvent = async (e: any, evaluationTemplate?: EvaluationForm) => {
        e.preventDefault();
        if (isSavingEvent) return;
        try {
            const isAttendanceActivity = isAttendanceActivityType(newEvent.type);
            const audienceType = isAttendanceActivity ? getEventAudienceType(newEvent) : 'all_students';
            const participationMode = isAttendanceActivity
                ? (newEvent.participation_mode || 'general_attendance')
                : 'general_attendance';
            const capacityValue = Number(newEvent.capacity || 0);
            const latitudeValue = Number(newEvent.latitude);
            const longitudeValue = Number(newEvent.longitude);
            // Close-date awareness: when editing and the schedule moved but the close
            // date field still holds its pre-filled value, re-anchor the close date
            // onto the new schedule so the card does not re-archive on a stale deadline.
            let attendanceCloseAt = toCloseTimestamp(newEvent.attendance_closes_at || '');
            if (editingEventId && editBaseline) {
                const prefillClose = toDatetimeLocalInput(editBaseline.attendance_closes_at || '');
                const closeUntouched = (newEvent.attendance_closes_at || '') === prefillClose;
                if (closeUntouched
                    && (newEvent.event_date !== editBaseline.event_date || newEvent.event_time !== editBaseline.event_time)) {
                    attendanceCloseAt = shiftAttendanceCloseDate(
                        editBaseline.attendance_closes_at || null,
                        { event_date: editBaseline.event_date, event_time: editBaseline.event_time },
                        { event_date: newEvent.event_date, event_time: newEvent.event_time }
                    );
                }
            }
            const scheduleProblem = getEventScheduleProblem({
                ...newEvent,
                attendance_closes_at: attendanceCloseAt || newEvent.attendance_closes_at
            });
            if (scheduleProblem) {
                if (showToast) showToast(scheduleProblem.message, 'error');
                return;
            }
            setIsSavingEvent(true);
            const payload = {
                title: newEvent.title,
                type: newEvent.type,
                description: newEvent.description,
                location: isAttendanceActivity ? newEvent.location : 'Online/General',
                event_date: newEvent.event_date,
                event_time: isAttendanceActivity ? (newEvent.event_time || null) : null,
                end_time: isAttendanceActivity ? (newEvent.end_time || null) : null,
                latitude: isAttendanceActivity && newEvent.latitude && Number.isFinite(latitudeValue) ? latitudeValue : null,
                longitude: isAttendanceActivity && newEvent.longitude && Number.isFinite(longitudeValue) ? longitudeValue : null,
                participation_mode: participationMode,
                audience_type: audienceType,
                audience_departments: audienceType === 'all_students' ? [] : cleanAudienceValues(newEvent.audience_departments || []),
                audience_courses: audienceType === 'all_students' ? [] : cleanAudienceValues(newEvent.audience_courses || []),
                audience_year_levels: audienceType === 'all_students' ? [] : cleanAudienceValues(newEvent.audience_year_levels || []),
                audience_sections: audienceType === 'all_students' ? [] : cleanAudienceValues(newEvent.audience_sections || []),
                attendance_required: isAttendanceActivity ? Boolean(newEvent.attendance_required) : false,
                allow_walk_ins: participationMode === 'registration_required' ? Boolean(newEvent.allow_walk_ins) : true,
                capacity: participationMode === 'registration_required' && Number.isFinite(capacityValue) && capacityValue > 0
                    ? capacityValue
                    : null,
                registration_deadline: participationMode === 'registration_required' && newEvent.registration_deadline
                    ? newEvent.registration_deadline
                    : null,
                require_photo: isAttendanceActivity ? Boolean(newEvent.require_photo) : true,
                require_geolocation: isAttendanceActivity && Boolean(newEvent.require_geolocation),
                attendance_closes_at: isAttendanceActivity ? attendanceCloseAt : null,
                is_archived: false
            };

            const eventId = editingEventId || pendingCreatedEventId.current;
            if (eventId) {
                const { error } = await supabase.from('events').update(payload).eq('id', eventId);
                if (error) throw error;
            } else {
                const { data, error } = await supabase.from('events').insert([payload]).select('id').single();
                if (error) throw error;
                pendingCreatedEventId.current = data.id;
            }
            if (!editingEventId && isAttendanceActivity && evaluationTemplate && pendingCreatedEventId.current) {
                await attachEvaluationTemplate(pendingCreatedEventId.current, evaluationTemplate);
            }
            const createdId = pendingCreatedEventId.current;
            const shouldSendPush = !editingEventId && (newEvent as any).send_push_notification !== false;
            pendingCreatedEventId.current = null;
            if (shouldSendPush) {
                const pushCategory = isAttendanceActivity ? (newEvent.type || 'Event') : 'Announcement';
                const pushTitle = isAttendanceActivity
                    ? `📅 New ${newEvent.type || 'Event'}: ${newEvent.title}`
                    : `📢 Announcement: ${newEvent.title}`;
                void sendPublicPushBroadcast({
                    category: pushCategory,
                    title: pushTitle,
                    body: newEvent.description || '',
                    url: isAttendanceActivity ? '/public?service=events' : '/public',
                    tag: `care-event-${createdId || Date.now()}`
                });
            }
            if (showToast) showToast('Changes saved.');
            setShowEventModal(false);
            setEditingEventId(null);
            setNewEvent(createEmptyEvent());
            await fetchEvents();
        } catch (err: any) {
            if (showToast) showToast(pendingCreatedEventId.current
                ? `The event was saved, but its evaluation could not be attached. Submit again to retry. ${err.message}`
                : err.message, 'error');
        } finally {
            setIsSavingEvent(false);
        }
    };

    const handleEditEvent = (item: SystemEvent) => {
        pendingCreatedEventId.current = null;
        setEditBaseline({
            event_date: item.event_date,
            event_time: item.event_time,
            end_time: item.end_time,
            attendance_closes_at: item.attendance_closes_at ?? null
        });
        setNewEvent({
            title: item.title,
            type: item.type,
            description: item.description,
            location: item.location || '',
            event_date: item.event_date || '',
            event_time: item.event_time || '',
            end_time: item.end_time || '',
            latitude: item.latitude || '',
            longitude: item.longitude || '',
            participation_mode: item.participation_mode || 'general_attendance',
            audience_type: item.audience_type || 'all_students',
            audience_departments: item.audience_departments || [],
            audience_courses: item.audience_courses || [],
            audience_year_levels: item.audience_year_levels || [],
            audience_sections: item.audience_sections || [],
            attendance_required: Boolean(item.attendance_required),
            allow_walk_ins: item.allow_walk_ins ?? true,
            capacity: item.capacity || null,
            registration_deadline: toDatetimeLocalInput(item.registration_deadline || ''),
            attendance_closes_at: toDatetimeLocalInput(item.attendance_closes_at || ''),
            require_photo: item.require_photo !== false,
            require_geolocation: Boolean(item.require_geolocation)
        });
        setEditingEventId(item.id || null);
        setShowEventModal(true);
    };

    // Editing form field that drives the schedule (date / start / end). On an
    // edit it re-anchors the close-date field while the staff member has not
    // touched it, so moving an event moves its close date along instead of
    // leaving a stale deadline that would re-archived the card.
    const applyScheduleField = (field: 'event_date' | 'event_time' | 'end_time', value: string) => {
        setNewEvent(prev => {
            const next = { ...prev, [field]: value };
            if (!editingEventId || !editBaseline) return next;

            const prefillClose = toDatetimeLocalInput(editBaseline.attendance_closes_at || '');
            const closeUntouched = (prev.attendance_closes_at || '') === prefillClose;
            if (!closeUntouched) return next;

            const shifted = shiftAttendanceCloseDate(
                editBaseline.attendance_closes_at || null,
                { event_date: editBaseline.event_date, event_time: editBaseline.event_time },
                { event_date: next.event_date, event_time: next.event_time }
            );
            return { ...next, attendance_closes_at: toDatetimeLocalInput(shifted || '') };
        });
    };

    // Pushes an event's single closing date forward. Un-archiving is the point,
    // not a side effect: the events staff most needs to reopen are the ones that
    // already scrolled out of the students' view.
    const handleExtendAttendance = async (item: SystemEvent, closesAt: string) => {
        const parsed = closesAt ? new Date(closesAt) : null;
        if (!parsed || Number.isNaN(parsed.getTime())) {
            if (showToast) showToast('Pick a valid closing date.', 'error');
            return;
        }
        try {
            const { error } = await supabase
                .from('events')
                .update({ attendance_closes_at: parsed.toISOString(), is_archived: false })
                .eq('id', item.id);
            if (error) throw error;
            if (showToast) showToast('Attendance reopened.');
            await fetchEvents();
        } catch (err: any) {
            if (showToast) showToast(err.message, 'error');
        }
    };

    const handleDeleteEvent = async (id: number) => {
        setEventToDelete(id);
        setShowDeleteEventModal(true);
    };

    const confirmDeleteEvent = async () => {
        if (!eventToDelete) return;
        try {
            await managedArchiveService.archiveEvent(eventToDelete);
            if (showToast) showToast('Item archived.');
            setShowDeleteEventModal(false);
            setEventToDelete(null);
            await fetchEvents();
        } catch (err: any) {
            if (showToast) showToast(err.message, 'error');
            setShowDeleteEventModal(false);
            setEventToDelete(null);
        }
    };

    const handleViewAttendees = async (item: SystemEvent, target: 'attendees' | 'absent' = 'attendees') => {
        setSelectedEventTitle(item.title);
        setSelectedAttendanceEvent(item);
        setAttendees([]);
        setExpectedStudents([]);
        setIsAttendanceLoading(true);
        if (target === 'absent') setShowAbsentModal(true);
        else setShowAttendeesModal(true);
        setYearLevelFilter('All');
        setAttendeeCourseFilter('All');
        setAttendeeSectionFilter('All');
        try {
            const { data, error } = await supabase.from('event_attendance').select(EVENT_ATTENDANCE_COLUMNS).eq('event_id', item.id).order('time_in', { ascending: false });
            if (error) throw error;

            // Enrich with year_level, section, course, department, sex, gender_identity from students table
            let enriched = data || [];
            if (enriched.length > 0) {
                const studentIds = [...new Set(enriched.flatMap((a: any) => a.student_id ? [a.student_id] : []))];
                if (studentIds.length > 0) {
                    const { data: studs } = await supabase.from('students').select('student_id, year_level, section, course, department, sex, gender_identity').in('student_id', studentIds);
                    const stuMap: any = {};
                    (studs || []).forEach((s: any) => { stuMap[s.student_id] = s; });
                    enriched = enriched.map((a: any) => ({
                        ...a,
                        year_level: stuMap[a.student_id]?.year_level || '',
                        section: stuMap[a.student_id]?.section || '',
                        course: a.course || stuMap[a.student_id]?.course || '',
                        department: stuMap[a.student_id]?.department || '',
                        sex: stuMap[a.student_id]?.sex || '',
                        gender_identity: stuMap[a.student_id]?.gender_identity || ''
                    }));
                }
            }

            let expected: any[] = [];
            const shouldLoadExpectedStudents = isAttendanceActivityType(item.type)
                && (target === 'absent' || Boolean(item.attendance_required) || getEventAudienceType(item) !== 'all_students');
            if (shouldLoadExpectedStudents) {
                // Page past Supabase's 1000-row cap so the expected/absent counts are real
                const pageSize = 1000;
                for (let from = 0; ; from += pageSize) {
                    let expectedQuery: any = supabase
                        .from('students')
                        .select('student_id, first_name, middle_name, last_name, suffix, email, department, course, year_level, section, status, sex, gender_identity')
                        .eq('is_archived', false)
                        .eq('status', 'Active');
                    expectedQuery = applyEventAudienceQuery(expectedQuery, item);
                    const { data: expectedData, error: expectedError } = await expectedQuery
                        .order('last_name', { ascending: true })
                        .range(from, from + pageSize - 1);
                    if (expectedError) throw expectedError;
                    expected = expected.concat(expectedData || []);
                    if (!expectedData || expectedData.length < pageSize) break;
                }
            }

            setAttendees(enriched);
            setExpectedStudents(expected);
        } catch (err: any) {
            if (showToast) showToast(err.message, 'error');
        } finally {
            setIsAttendanceLoading(false);
        }
    };

    const handleViewRegistrants = async (item: SystemEvent) => {
        setSelectedEventTitle(item.title);
        setSelectedRegistrationEvent(item);
        try {
            const [
                { data: registrationData, error: registrationError },
                { data: attendanceData, error: attendanceError }
            ] = await Promise.all([
                supabase
                    .from('event_registrations')
                    .select(EVENT_REGISTRATION_COLUMNS)
                    .eq('event_id', item.id)
                    .order('registered_at', { ascending: false }),
                supabase
                    .from('event_attendance')
                    .select(EVENT_ATTENDANCE_COLUMNS)
                    .eq('event_id', item.id)
            ]);

            if (registrationError) throw registrationError;
            if (attendanceError) throw attendanceError;

            const attendanceByStudentId = new Map(
                (attendanceData || []).map((attendance: any) => [String(attendance.student_id || ''), attendance])
            );
            const enriched = (registrationData || []).map((registration: any) => {
                const attendance = attendanceByStudentId.get(String(registration.student_id || ''));
                return {
                    ...registration,
                    attendance,
                    attendance_status: getRegistrationAttendanceStatus(item, registration, attendance)
                };
            });

            setRegistrations(enriched);
            setRegistrantStatusFilter('All');
            setShowRegistrantsModal(true);
        } catch (err: any) {
            if (showToast) showToast(err.message, 'error');
        }
    };

    const handleViewFeedback = async (item: SystemEvent) => {
        setSelectedEventTitle(item.title);
        setSelectedFeedbackEvent(item);
        try {
            const { data, error } = await supabase.from('event_feedback').select(EVENT_FEEDBACK_COLUMNS).eq('event_id', item.id).order('submitted_at', { ascending: false });
            if (error) throw error;
            setFeedbackList(data || []);
            setShowFeedbackModal(true);
        } catch (err: any) {
            if (showToast) showToast(err.message, 'error');
        }
    };

    const handleRefreshData = async () => {
        setIsRefreshingData(true);
        try {
            await fetchEvents();
            showToast?.('Events refreshed.', 'success');
        } finally {
            setIsRefreshingData(false);
        }
    };

    const getCurrentLocation = () => {
        if (!navigator.geolocation) {
            if (showToast) showToast("Your browser doesn't support location services.", 'error');
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setNewEvent((prev: any) => ({ ...prev, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
                if (showToast) showToast("Location retrieved!");
            },
            (err) => {
                if (showToast) showToast("Unable to retrieve location: ", 'error');
            }
        );
    };

    const renderAudienceCheckboxGroup = (
        label: string,
        field: 'audience_departments' | 'audience_courses' | 'audience_year_levels' | 'audience_sections',
        options: string[],
        formatLabel = (value: string) => value
    ) => {
        if (options.length === 0) return null;
        const selectedValues = cleanAudienceValues((newEvent[field] as string[]) || []);
        const selectedValueSet = new Set(selectedValues);

        return (
            <div>
                <p className="mb-2 block text-sm font-semibold text-gray-700">{label}</p>
                <div className="max-h-32 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {options.map((option) => (
                        <label key={option} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                            <input
                                type="checkbox"
                                checked={selectedValueSet.has(option)}
                                onChange={() => setNewEvent({
                                    ...newEvent,
                                    [field]: toggleStringValue(selectedValues, option)
                                })}
                                className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                            />
                            <span className="truncate">{formatLabel(option)}</span>
                        </label>
                    ))}
                </div>
            </div>
        );
    };

    // Quick reschedule: moves only date/start/end and resets the close date so
    // the card re-evaluates against the new schedule instead of an old deadline.
    const handleRescheduleEvent = async (
        item: SystemEvent,
        { event_date, event_time, end_time }: { event_date?: string; event_time?: string; end_time?: string }
    ) => {
        if (!item.id || !event_date || !event_time) {
            if (showToast) showToast('Pick a valid date and start time.', 'error');
            return;
        }
        try {
            const { error } = await supabase
                .from('events')
                .update({
                    event_date,
                    event_time: event_time || null,
                    end_time: end_time || null,
                    attendance_closes_at: null
                })
                .eq('id', item.id);
            if (error) throw error;
            if (showToast) showToast('Event rescheduled.');
            await fetchEvents();
        } catch (err: any) {
            if (showToast) showToast(err.message, 'error');
        }
    };

    // Void the event's attendance: wipes every time-in/out record and resets the
    // denormalized attendees counter so the public/dept portals stay honest.
    const handleVoidAttendance = async (eventId?: number) => {
        if (!eventId) return;
        try {
            const { error: deleteError } = await supabase
                .from('event_attendance')
                .delete()
                .eq('event_id', eventId);
            if (deleteError) throw deleteError;

            const { error: resetError } = await supabase
                .from('events')
                .update({ attendees: 0 })
                .eq('id', eventId);
            if (resetError) throw resetError;

            if (selectedAttendanceEvent) await handleViewAttendees(selectedAttendanceEvent);
            else setAttendees([]);

            if (showToast) showToast('All attendance voided.');
            await fetchEvents();
        } catch (err: any) {
            if (showToast) showToast(err.message, 'error');
        }
    };

    return {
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
        isSavingEvent,
        startNewEvent,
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
        setSelectedFeedbackEvent,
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
    };
}
