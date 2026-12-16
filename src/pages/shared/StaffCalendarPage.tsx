import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, CalendarDays, ChevronLeft, ChevronRight, Clock, Filter, MapPin, MessageSquare, RefreshCw, Search, Users, X } from '../../components/icons/solarIcons';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { getDepartmentInterviewQueue } from '../../services/deptService';
import { COUNSELING_CALENDAR_STATUSES, COUNSELING_STATUS, getCounselingScheduledDate } from '../../utils/workflow';
import { toTitleCase } from '../../utils/formatters';

type StaffCalendarScope = 'department' | 'care';
type CalendarItemType = 'Interview' | 'Counseling' | 'Event';

interface StaffCalendarPageProps {
    scope: StaffCalendarScope;
    departmentName?: string;
    accent?: 'emerald' | 'purple' | 'blue';
}

interface CalendarItem {
    id: string;
    type: CalendarItemType;
    sortAt: string;
    dateLabel: string;
    timeLabel: string;
    title: string;
    details: string;
    location: string;
    status: string;
}

const normalizeDateInput = (value: unknown) => {
    const raw = String(value || '').trim();
    if (!raw) return null;
    const normalized = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(raw)
        ? raw.replace(' ', 'T')
        : raw;
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatDateLabel = (value: unknown) => {
    const parsed = normalizeDateInput(value);
    if (!parsed) return 'Date pending';
    return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatTimeLabel = (value: unknown) => {
    const parsed = normalizeDateInput(value);
    if (!parsed) return 'Time pending';
    return parsed.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

const getTodayStart = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const getInterviewCourseName = (application: any) => {
    const currentChoice = Number(application?.current_choice || 1);
    if (currentChoice === 2) return String(application?.alt_course_1 || '').trim() || null;
    if (currentChoice === 3) return String(application?.alt_course_2 || '').trim() || null;
    return String(application?.priority_course || '').trim() || null;
};

const ACCENT_STYLES = {
    emerald: {
        icon: 'text-emerald-600',
        button: 'border-emerald-200 hover:border-emerald-300 hover:text-emerald-700',
        active: 'bg-emerald-600 text-white border-emerald-600',
        muted: 'bg-emerald-50 text-emerald-700 border-emerald-100'
    },
    purple: {
        icon: 'text-purple-600',
        button: 'border-purple-200 hover:border-purple-300 hover:text-purple-700',
        active: 'bg-purple-600 text-white border-purple-600',
        muted: 'bg-purple-50 text-purple-700 border-purple-100'
    }
} as const;

const CALENDAR_PAGE_SIZE = 10;

const StaffCalendarPage = ({
    scope,
    departmentName,
    accent = 'emerald'
}: StaffCalendarPageProps) => {
    const [selectedType, setSelectedType] = useState<'All' | CalendarItemType>('All');
    const [selectedDate, setSelectedDate] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const styles = ACCENT_STYLES[accent];

    const isDeptScope = scope === 'department';
    const deptNameTrim = String(departmentName || '').trim();

    // ponytail: cache interviews to prevent redundant API sweeps on tab switch
    const { data: interviewRows, isLoading: loadingInterviews, error: interviewsError, refetch: refetchInterviews } = useQuery({
        queryKey: ['calendar-interviews', scope, departmentName],
        queryFn: async () => {
            if (isDeptScope) {
                if (!deptNameTrim) return [];
                return getDepartmentInterviewQueue(deptNameTrim);
            } else {
                const { data, error } = await supabase
                    .from('applications')
                    .select('id, first_name, last_name, reference_id, priority_course, alt_course_1, alt_course_2, current_choice, status, interview_date, interview_venue, interview_panel, interview_queue_status')
                    .eq('status', 'Interview Scheduled')
                    .not('interview_date', 'is', null)
                    .order('interview_date', { ascending: true });
                if (error) throw error;
                return (data || []).filter((row: any) => String(row?.interview_queue_status || '').trim() !== 'Absent');
            }
        },
        staleTime: 60000
    });

    // ponytail: cache counseling requests to prevent redundant API sweeps on tab switch
    const { data: counselingRows, isLoading: loadingCounseling, error: counselingError, refetch: refetchCounseling } = useQuery({
        queryKey: ['calendar-counseling', scope, departmentName],
        queryFn: async () => {
            let query = supabase
                .from('counseling_requests')
                .select('id, student_name, department, request_type, status, scheduled_date, created_at')
                .in('status', [...COUNSELING_CALENDAR_STATUSES])
                .order('scheduled_date', { ascending: true });

            if (isDeptScope) {
                if (!deptNameTrim) return [];
                query = query.eq('department', deptNameTrim);
            }
            const { data, error } = await query;
            if (error) throw error;
            return data || [];
        },
        staleTime: 60000
    });

    // ponytail: cache events to prevent redundant API sweeps on tab switch
    const { data: eventRows, isLoading: loadingEvents, error: eventsError, refetch: refetchEvents } = useQuery({
        queryKey: ['calendar-events'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('events')
                .select('id, title, type, location, event_date, event_time, created_at')
                .eq('is_archived', false)
                .not('event_date', 'is', null)
                .order('event_date', { ascending: true });
            if (error) throw error;
            return data || [];
        },
        staleTime: 60000
    });

    const isLoading = loadingInterviews || loadingCounseling || loadingEvents;
    const error = (interviewsError || counselingError || eventsError)
        ? [interviewsError, counselingError, eventsError].map((e: any) => e?.message).filter(Boolean).join('; ')
        : null;

    const loadCalendarItems = useCallback(async () => {
        await Promise.all([
            refetchInterviews(),
            refetchCounseling(),
            refetchEvents()
        ]);
    }, [refetchInterviews, refetchCounseling, refetchEvents]);

    const items = useMemo(() => {
        const todayStart = getTodayStart();
        const nextItems: CalendarItem[] = [
            ...(Array.isArray(interviewRows) ? interviewRows : []).flatMap((application: any) => (
                String(application?.status || '').trim() === 'Interview Scheduled' ? [{
                    id: `interview-${application.id}`,
                    type: 'Interview' as const,
                    sortAt: String(application?.interview_date || ''),
                    dateLabel: formatDateLabel(application?.interview_date),
                    timeLabel: formatTimeLabel(application?.interview_date),
                    title: toTitleCase([application?.first_name, application?.last_name].map((value: unknown) => String(value || '').trim()).filter(Boolean).join(' ')) || 'Applicant',
                    details: [
                        String(application?.reference_id || '').trim() ? `Ref: ${application.reference_id}` : null,
                        getInterviewCourseName(application)
                    ].filter(Boolean).join(' • '),
                    location: [
                        String(application?.interview_venue || '').trim() || 'Venue pending',
                        String(application?.interview_panel || '').trim() ? `Panel: ${application.interview_panel}` : null
                    ].filter(Boolean).join(' • '),
                    status: 'Interview Scheduled'
                }] : []
            )),
            ...((counselingRows || []).map((request: any) => ({
                id: `counseling-${request.id}`,
                type: 'Counseling' as const,
                sortAt: String(getCounselingScheduledDate(request) || ''),
                dateLabel: formatDateLabel(getCounselingScheduledDate(request)),
                timeLabel: formatTimeLabel(getCounselingScheduledDate(request)),
                title: toTitleCase(String(request?.student_name || '').trim()) || 'Student',
                details: [
                    String(request?.request_type || '').trim() || 'Counseling session',
                    scope === 'care' ? String(request?.department || '').trim() || null : null
                ].filter(Boolean).join(' • '),
                location: scope === 'department'
                    ? 'College counseling schedule'
                    : 'CARE counseling schedule',
                status: String(request?.status || '').trim() || 'Scheduled'
            })) || []),
            ...((eventRows || []).map((event: any) => ({
                id: `event-${event.id}`,
                type: 'Event' as const,
                sortAt: [String(event?.event_date || '').trim(), String(event?.event_time || '').trim()].filter(Boolean).join(' ') || String(event?.created_at || ''),
                dateLabel: formatDateLabel([String(event?.event_date || '').trim(), String(event?.event_time || '').trim()].filter(Boolean).join(' ')),
                timeLabel: String(event?.event_time || '').trim() || 'All day',
                title: String(event?.title || '').trim() || 'Event',
                details: String(event?.type || '').trim() || 'Event',
                location: String(event?.location || '').trim() || 'Location pending',
                status: String(event?.type || '').trim() || 'Event'
            })) || [])
        ]
            .filter((item) => {
                const parsed = normalizeDateInput(item.sortAt);
                return Boolean(parsed && parsed >= todayStart);
            })
            .sort((left, right) => {
                const leftTime = normalizeDateInput(left.sortAt)?.getTime() || 0;
                const rightTime = normalizeDateInput(right.sortAt)?.getTime() || 0;
                return leftTime - rightTime;
            });

        return nextItems;
    }, [interviewRows, counselingRows, eventRows, scope]);

    const normalizedSearchTerm = searchTerm.trim().toLowerCase();

    const filteredItems = useMemo(() => items.filter((item) => {
        if (selectedType !== 'All' && item.type !== selectedType) return false;
        if (selectedDate) {
            const parsed = normalizeDateInput(item.sortAt);
            const itemDate = parsed ? parsed.toISOString().slice(0, 10) : '';
            if (itemDate !== selectedDate) return false;
        }
        if (normalizedSearchTerm) {
            const haystack = [
                item.title,
                item.details,
                item.location,
                item.status,
                item.type,
                item.dateLabel
            ].join(' ').toLowerCase();
            if (!haystack.includes(normalizedSearchTerm)) return false;
        }
        return true;
    }), [items, normalizedSearchTerm, selectedDate, selectedType]);

    useEffect(() => {
        setCurrentPage(1);
    }, [selectedType, selectedDate, normalizedSearchTerm]);

    const totalItems = filteredItems.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / CALENDAR_PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const pageStartIndex = totalItems === 0 ? 0 : (safePage - 1) * CALENDAR_PAGE_SIZE + 1;
    const pageEndIndex = Math.min(safePage * CALENDAR_PAGE_SIZE, totalItems);

    const summary = useMemo(() => ({
        interviews: items.filter((item) => item.type === 'Interview').length,
        counseling: items.filter((item) => item.type === 'Counseling').length,
        events: items.filter((item) => item.type === 'Event').length
    }), [items]);

    const kpiCards: Array<{
        label: string;
        filterType: CalendarItemType;
        value: number;
        color: string;
        bgColor: string;
        iconColor: string;
        activeRing: string;
        icon: typeof Users;
    }> = [
        {
            label: 'INTERVIEWS',
            filterType: 'Interview',
            value: summary.interviews,
            color: 'text-purple-600',
            bgColor: 'bg-purple-50',
            iconColor: 'text-purple-400',
            activeRing: 'ring-2 ring-purple-500/80 bg-purple-50/20 md:ring-0 md:bg-white',
            icon: Users
        },
        {
            label: 'COUNSELING',
            filterType: 'Counseling',
            value: summary.counseling,
            color: 'text-blue-600',
            bgColor: 'bg-blue-50',
            iconColor: 'text-blue-400',
            activeRing: 'ring-2 ring-blue-500/80 bg-blue-50/20 md:ring-0 md:bg-white',
            icon: MessageSquare
        },
        {
            label: 'EVENTS',
            filterType: 'Event',
            value: summary.events,
            color: 'text-emerald-600',
            bgColor: 'bg-emerald-50',
            iconColor: 'text-emerald-400',
            activeRing: 'ring-2 ring-emerald-500/80 bg-emerald-50/20 md:ring-0 md:bg-white',
            icon: Calendar
        }
    ];

    const hasActiveFilters = selectedType !== 'All' || Boolean(selectedDate) || Boolean(normalizedSearchTerm);

    return (
        <div data-care-theme={scope === 'care' ? 'blue' : undefined} className="flex h-full min-h-0 w-full min-w-0 flex-col gap-2 md:gap-4 animate-fade-in">
            {/* Header Banner (Dark Gradient) */}
            <div
                style={{
                    background: accent === 'emerald'
                        ? 'linear-gradient(135deg, #064e3b 0%, #065f46 100%)'
                        : 'linear-gradient(135deg, #0b1d3a 0%, #1e3a8a 100%)'
                }}
                className={`rounded-xl md:rounded-3xl px-3.5 py-2.5 sm:p-5 md:p-6 text-white shadow-md border flex flex-row md:flex-row items-center justify-between gap-2.5 md:gap-4 shrink-0 ${
                    accent === 'emerald' ? 'border-emerald-900/40' : 'border-blue-900/40'
                }`}
            >
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <h1 className="text-base sm:text-2xl font-extrabold md:font-bold tracking-tight text-white truncate">Calendar View</h1>
                        <span className="md:hidden inline-flex items-center rounded-full bg-white/15 border border-white/20 px-2 py-0.5 text-[10px] font-bold text-white/95 shrink-0">
                            {items.length} Upcoming
                        </span>
                    </div>
                    <p className={`mt-0.5 md:mt-1 text-[11px] md:text-sm font-medium line-clamp-1 md:line-clamp-none ${
                        accent === 'emerald' ? 'text-emerald-200/70' : 'text-blue-200/80'
                    }`}>
                        Simple upcoming list for interviews, counseling schedules, and events.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => void loadCalendarItems()}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 md:px-3.5 md:py-2 rounded-lg md:rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[11px] md:text-xs font-semibold backdrop-blur-sm transition-all duration-200 hover:shadow-sm disabled:opacity-50 cursor-pointer shrink-0 self-center md:self-auto"
                >
                    <RefreshCw size={13} className={`md:w-3.5 md:h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                    <span>{isLoading ? 'Refreshing...' : 'Refresh Calendar'}</span>
                </button>
            </div>

            {/* KPI / Metric Cards — Hidden on Mobile, Kept as is on Desktop */}
            <div className="hidden md:grid md:grid-cols-3 gap-4 shrink-0">
                {kpiCards.map((card) => {
                    const IconComponent = card.icon;
                    return (
                        <div
                            key={card.label}
                            className="bg-white rounded-2xl md:rounded-3xl border border-slate-200/80 p-5 md:p-6 shadow-xs flex items-center justify-between"
                        >
                            <div>
                                <p className={`text-[11px] font-bold tracking-wider uppercase ${card.color}`}>
                                    {card.label}
                                </p>
                                <p className="mt-1 text-3xl md:text-4xl font-extrabold text-gray-900">
                                    {card.value}
                                </p>
                                <p className="mt-1 text-xs text-gray-400 font-medium">
                                    upcoming
                                </p>
                            </div>
                            <div className={`w-11 h-11 md:w-12 md:h-12 rounded-2xl flex items-center justify-center ${card.bgColor} ${card.iconColor}`}>
                                <IconComponent size={20} className="stroke-[1.75]" />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Filter Toolbar */}
            <div className="bg-white rounded-xl md:rounded-3xl border border-slate-200/80 p-2 md:px-6 md:py-3.5 shadow-xs flex flex-col md:flex-row md:items-center gap-2 md:gap-3.5 md:flex-wrap shrink-0">
                {/* Mobile Quick Search Input */}
                <div className="relative flex items-center md:hidden w-full">
                    <Search size={13} className="absolute left-2.5 text-slate-400 pointer-events-none" />
                    <input
                        type="text"
                        aria-label="Search calendar items"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Search student, event, or venue..."
                        className="w-full rounded-lg border border-slate-200/90 bg-slate-50/70 pl-8 pr-7 py-1.5 text-[11px] font-medium text-slate-700 placeholder:text-slate-400 focus:bg-white focus:border-purple-400 focus:outline-none"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => setSearchTerm('')}
                            className="absolute right-2 text-slate-400 hover:text-slate-600"
                        >
                            <X size={12} />
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-1.5 w-full md:w-auto md:flex md:items-center md:gap-3.5">
                    <Filter size={18} className="hidden md:block text-gray-400 shrink-0" />
                    <select
                        aria-label="Filter calendar items by type"
                        value={selectedType}
                        onChange={(event) => setSelectedType(event.target.value as 'All' | CalendarItemType)}
                        className="w-full md:w-auto rounded-lg md:rounded-xl border border-gray-200 bg-white px-2.5 md:px-3.5 py-1.5 text-[11px] md:text-sm text-gray-700 font-medium hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500/20 cursor-pointer"
                    >
                        <option value="All">All Types</option>
                        <option value="Interview">Interviews</option>
                        <option value="Counseling">Counseling</option>
                        <option value="Event">Events</option>
                    </select>
                    <input
                        aria-label="Filter calendar items by date"
                        type="date"
                        value={selectedDate}
                        onChange={(event) => setSelectedDate(event.target.value)}
                        className="w-full md:w-auto rounded-lg md:rounded-xl border border-gray-200 bg-white px-2.5 md:px-3.5 py-1.5 text-[11px] md:text-sm text-gray-700 font-medium hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500/20 cursor-pointer"
                    />
                </div>
                {hasActiveFilters && (
                    <button
                        type="button"
                        onClick={() => {
                            setSelectedType('All');
                            setSelectedDate('');
                            setSearchTerm('');
                        }}
                        className="text-[11px] md:text-xs font-semibold text-purple-600 hover:text-purple-700 hover:underline self-end md:self-auto ml-auto md:ml-2"
                    >
                        Reset Filters
                    </button>
                )}
            </div>

            {/* Upcoming Schedule Section Header */}
            <div className="flex items-center justify-between gap-2 px-1 pt-0.5 md:pt-1 shrink-0">
                <div className="flex items-center gap-1.5 md:gap-2">
                    <Clock size={16} className={`md:w-[18px] md:h-[18px] ${accent === 'emerald' ? 'text-emerald-600' : 'text-purple-600'}`} />
                    <h2 className="text-sm md:text-base font-bold text-gray-900">Upcoming Schedule</h2>
                </div>
                <span className="md:hidden inline-flex items-center rounded-full bg-purple-50 border border-purple-200/70 px-2 py-0.5 text-[10px] font-bold text-purple-700">
                    {filteredItems.length} scheduled
                </span>
            </div>

            {/* Upcoming Schedule Card */}
            <div className="bg-white rounded-xl md:rounded-3xl border border-slate-200/80 shadow-xs flex-1 min-h-0 md:min-h-[340px] flex flex-col justify-between md:justify-center overflow-hidden">
                {error ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 md:p-12 text-center text-red-600">
                        <p className="text-sm font-semibold">{error}</p>
                    </div>
                ) : isLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 md:p-12 text-center text-gray-500">
                        <RefreshCw size={24} className="animate-spin text-purple-500 mb-2" />
                        <p className="text-sm font-medium">Loading calendar items...</p>
                    </div>
                ) : filteredItems.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 md:p-16 text-center">
                        <div className="w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-300 mb-2.5 md:mb-3 shadow-xs">
                            <Calendar size={22} className="text-gray-300 stroke-[1.5]" />
                        </div>
                        <p className="text-xs md:text-sm font-bold text-gray-800">
                            No upcoming items found for the selected filters.
                        </p>
                        <p className="text-[11px] md:text-xs text-gray-400 mt-1">
                            Try changing the type or clearing the date filter.
                        </p>
                    </div>
                ) : (
                    <div className="flex-1 min-h-0 overflow-y-auto md:overflow-visible overflow-x-auto">
                        <table className="block md:table min-w-full text-left text-sm">
                            <thead className="hidden md:table-header-group bg-gray-50/80 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                <tr>
                                    <th className="px-6 py-3.5">Date</th>
                                    <th className="px-6 py-3.5">Type</th>
                                    <th className="px-6 py-3.5">Item</th>
                                    <th className="px-6 py-3.5">Location / Notes</th>
                                    <th className="px-6 py-3.5">Status</th>
                                </tr>
                            </thead>
                            <tbody className="block md:table-row-group p-2 md:p-0 space-y-2 md:space-y-0 md:divide-y md:divide-gray-100">
                                {filteredItems.map((item, index) => {
                                    const isVisibleOnMobilePage = index >= (safePage - 1) * CALENDAR_PAGE_SIZE && index < safePage * CALENDAR_PAGE_SIZE;
                                    return (
                                    <tr
                                        key={item.id}
                                        className={`${isVisibleOnMobilePage ? 'block' : 'hidden'} md:table-row relative rounded-xl md:rounded-none border border-slate-200/85 md:border-0 bg-white p-3 md:p-0 shadow-2xs md:shadow-none hover:bg-gray-50/70 transition-colors`}
                                    >
                                        <td className="block md:table-cell px-2.5 py-1.5 md:px-6 md:py-4 rounded-lg md:rounded-none bg-slate-50/90 md:bg-transparent border border-slate-100 md:border-0 mb-2 md:mb-0 pr-24 md:pr-6 align-top">
                                            <div className="flex items-center md:items-start gap-2 md:gap-2.5">
                                                <CalendarDays size={15} className={`md:w-4 md:h-4 md:mt-0.5 shrink-0 ${styles.icon}`} />
                                                <div className="flex items-center gap-2 md:block flex-wrap">
                                                    <p className="text-xs md:text-sm font-bold md:font-semibold text-gray-900">{item.dateLabel}</p>
                                                    <p className="text-[11px] md:text-xs text-gray-500 flex items-center gap-1 md:mt-0.5">
                                                        <Clock size={11} className="md:w-3 md:h-3 shrink-0" />
                                                        {item.timeLabel}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="block md:table-cell p-0 md:px-6 md:py-4 align-top absolute right-3 top-3.5 md:static">
                                            <span className={`inline-flex rounded-full px-2 md:px-2.5 py-0.5 text-[10px] md:text-xs font-semibold border ${
                                                item.type === 'Interview'
                                                    ? 'bg-purple-50 text-purple-700 border-purple-200/60'
                                                    : item.type === 'Counseling'
                                                    ? 'bg-blue-50 text-blue-700 border-blue-200/60'
                                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
                                            }`}>
                                                {item.type}
                                            </span>
                                        </td>
                                        <td className="block md:table-cell p-0 md:px-6 md:py-4 align-top">
                                            <p className="text-[13px] md:text-sm font-bold md:font-semibold text-gray-900">{item.title}</p>
                                            <p className="text-[11px] md:text-xs text-gray-500 mt-0.5">{item.details || 'No additional details'}</p>
                                        </td>
                                        <td className="block md:table-cell p-0 mt-1.5 md:mt-0 md:px-6 md:py-4 align-top">
                                            <p className="text-[11px] md:text-sm text-gray-700 flex items-start gap-1.5">
                                                <MapPin size={13} className="md:w-3.5 md:h-3.5 mt-0.5 text-gray-400 shrink-0" />
                                                <span>{item.location}</span>
                                            </p>
                                        </td>
                                        <td className="block md:table-cell p-0 mt-2 pt-1.5 border-t border-slate-100 md:border-0 md:mt-0 md:pt-0 md:px-6 md:py-4 align-top">
                                            <span className="inline-flex rounded-full bg-gray-100 px-2 md:px-2.5 py-0.5 text-[10px] md:text-xs font-semibold text-gray-700">
                                                {item.status}
                                            </span>
                                        </td>
                                    </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Mobile-only Sticky Pagination Footer */}
                <div className="md:hidden flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-3 py-2 shrink-0">
                    <span className="text-[11px] font-medium text-slate-500">
                        Showing <strong className="font-bold text-slate-700">{totalItems === 0 ? 0 : `${pageStartIndex}-${pageEndIndex}`}</strong> of <strong className="font-bold text-slate-700">{totalItems}</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            aria-label="Previous page"
                            disabled={safePage <= 1}
                            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
                        >
                            <ChevronLeft size={13} />
                        </button>
                        <span className="text-[11px] font-bold text-slate-700 min-w-[28px] text-center">
                            {safePage}/{totalPages}
                        </span>
                        <button
                            type="button"
                            aria-label="Next page"
                            disabled={safePage >= totalPages}
                            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
                        >
                            <ChevronRight size={13} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StaffCalendarPage;
