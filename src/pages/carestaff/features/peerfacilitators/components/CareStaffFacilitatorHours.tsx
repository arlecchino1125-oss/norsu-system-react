import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, Users } from '../../../../../components/icons/solarIcons';
import { supabase } from '../../../../../lib/supabase';
import Modal from '../../../../../components/ui/Modal';
import {
    CARE_TOOLBAR_CARD_CLASS,
    CareUnifiedList,
    CareUnifiedListRow,
    useCareFitPageSize,
    formatShortDepartment,
    formatShortProgram,
    getCareInitials
} from '../../../components/CareUnifiedList';
import { formatHours, isSessionRunning, sessionDate, sessionHours, splitAmPm, totalHours } from '../../../../../utils/volunteerHours';
import { toTitleCase } from '../../../../../utils/formatters';

const HOURS_PAGE_SIZE = 10;

const COLUMNS = `
    id, student_id, time_in, time_out,
    students:student_id ( first_name, last_name, course, year_level, department )
`;

const formatClock = (timestamp: string) =>
    new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

const formatDayLabel = (day: string) =>
    new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });

const DtrColumn = ({ label, sessions }: { label: string; sessions: any[] }) => (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
            <h4 className="text-xs font-black uppercase tracking-[0.12em] text-slate-500">{label}</h4>
            <span className="text-xs font-black text-slate-900">{formatHours(totalHours(sessions))}</span>
        </div>
        {sessions.length === 0 ? (
            <p className="py-4 text-center text-xs font-semibold text-slate-400">No time logged</p>
        ) : (
            <ul className="mt-2 space-y-1.5">
                {sessions.map((session) => (
                    <li key={session.id} className="flex items-center justify-between gap-3 text-xs">
                        <span className="font-semibold text-slate-600">
                            {formatClock(session.time_in)} – {session.time_out ? formatClock(session.time_out) : <span className="font-bold text-amber-600">ongoing</span>}
                            {session.time_out && isSessionRunning(session) && <span className="ml-1 font-bold text-emerald-600">(on duty)</span>}
                        </span>
                        <span className="font-bold text-slate-900">
                            {session.time_out ? formatHours(sessionHours(session)) : '—'}
                        </span>
                    </li>
                ))}
            </ul>
        )}
    </div>
);

const FacilitatorDtrModal = ({ entry, day, onClose }: any) => {
    const { morning, afternoon } = splitAmPm(entry.sessions);
    return (
        <Modal
            open
            anchorId="staff-content-region"
            title={entry.name}
            subtitle={`${entry.student_id} · ${formatDayLabel(day)}`}
            onClose={onClose}
        >
            <div className="mx-auto w-full max-w-4xl space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <DtrColumn label="Morning" sessions={morning} />
                    <DtrColumn label="Afternoon" sessions={afternoon} />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3">
                    <span className="text-xs font-black uppercase tracking-[0.12em] text-emerald-700">Total for the day</span>
                    <span className="text-base font-black text-emerald-800">{formatHours(totalHours(entry.sessions))}</span>
                </div>
            </div>
        </Modal>
    );
};

interface CareStaffFacilitatorHoursProps {
    refreshSignal?: number;
}

export default function CareStaffFacilitatorHours({ refreshSignal = 0 }: CareStaffFacilitatorHoursProps) {
    const [selectedDay, setSelectedDay] = useState<string | null>(null);
    const [openEntry, setOpenEntry] = useState<any>(null);
    const [page, setPage] = useState(1);

    const { data: sessions = [], isLoading } = useQuery({
        queryKey: ['care-staff-facilitator-hours', refreshSignal],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('peer_facilitator_attendance')
                .select(COLUMNS)
                .order('time_in', { ascending: false });
            if (error) throw error;
            return data || [];
        }
    });

    const days = Array.from(new Set(sessions.map((s: any) => sessionDate(s.time_in))));
    const activeDay = selectedDay && days.includes(selectedDay) ? selectedDay : days[0];

    // One DTR line per facilitator for the selected day, not one per punch.
    const entries = Array.from(
        sessions
            .filter((s: any) => sessionDate(s.time_in) === activeDay)
            .reduce((acc: Map<string, any>, session: any) => {
                const entry = acc.get(session.student_id) ?? {
                    student_id: session.student_id,
                    name: toTitleCase([session.students?.first_name, session.students?.last_name].filter(Boolean).join(' ')) || session.student_id,
                    department: session.students?.department || '',
                    course: session.students?.course || '',
                    year_level: session.students?.year_level || '',
                    sessions: []
                };
                entry.sessions.push(session);
                return acc.set(session.student_id, entry);
            }, new Map()).values()
    ).toSorted((a: any, b: any) => a.name.localeCompare(b.name));

    const { pageSize: hoursPageSize, onFitPageSize: onFitHoursPageSize } = useCareFitPageSize(HOURS_PAGE_SIZE, page, setPage);
    const totalPages = Math.max(1, Math.ceil(entries.length / hoursPageSize));
    const safePage = Math.min(page, totalPages);
    const pagedEntries = entries.slice((safePage - 1) * hoursPageSize, safePage * hoursPageSize);

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:gap-4">
            {days.length > 0 && (
                <div className={`flex flex-row items-center justify-between gap-2 md:gap-4 ${CARE_TOOLBAR_CARD_CLASS}`}>
                    <div className="flex items-center gap-1.5 md:gap-2.5 min-w-0">
                        <label htmlFor="facilitator-hours-day" className="text-[11px] md:text-xs font-bold whitespace-nowrap text-slate-600">Date</label>
                        <select
                            id="facilitator-hours-day"
                            value={activeDay}
                            onChange={(e) => {
                                setSelectedDay(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-lg md:rounded-full border border-slate-200 bg-white px-2.5 md:px-3.5 py-1 md:py-1.5 text-[11px] md:text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15 max-w-[140px] sm:max-w-none truncate"
                        >
                            {days.map((day) => (
                                <option key={day} value={day}>{formatDayLabel(day)}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex items-center gap-1.5 md:gap-2.5 shrink-0">
                        <div className="flex items-center gap-1 md:gap-1.5 rounded-lg md:rounded-full bg-blue-50/75 border border-blue-100 px-2 md:px-3 py-0.5 md:py-1">
                            <Users className="h-3 w-3 md:h-3.5 md:w-3.5 text-blue-600 shrink-0" />
                            <span className="text-[11px] md:text-xs font-bold text-slate-900 tabular-nums">{entries.length}</span>
                            <span className="hidden sm:inline text-xs font-medium text-slate-600">facilitator{entries.length === 1 ? '' : 's'}</span>
                        </div>
                        <div className="flex items-center gap-1 md:gap-1.5 rounded-lg md:rounded-full bg-emerald-50/75 border border-emerald-100 px-2 md:px-3 py-0.5 md:py-1">
                            <Clock className="h-3 w-3 md:h-3.5 md:w-3.5 text-emerald-600 shrink-0" />
                            <span className="text-[11px] md:text-xs font-bold text-slate-900 tabular-nums">
                                {formatHours(entries.reduce((sum: number, entry: any) => sum + totalHours(entry.sessions), 0))}
                            </span>
                            <span className="hidden sm:inline text-xs font-medium text-slate-600">volunteered</span>
                        </div>
                    </div>
                </div>
            )}

            <CareUnifiedList
                ariaLabel="Facilitator volunteer hours list"
                onFitPageSize={onFitHoursPageSize}
                columns={[
                    { key: 'facilitator', label: 'Facilitator' },
                    { key: 'student_id', label: 'Student ID' },
                    { key: 'department', label: 'Department' },
                    { key: 'program', label: 'Program' },
                    { key: 'year', label: 'Year' },
                    { key: 'date', label: 'Date' },
                    { key: 'hours', label: 'Total Hours', align: 'right' }
                ]}
                isLoading={isLoading}
                loadingText="Loading facilitator hours..."
                isEmpty={days.length === 0 || entries.length === 0}
                emptyIcon={<Clock size={22} />}
                emptyTitle="No volunteer hours logged yet."
                emptyHint="Approved peer facilitators tap Time In once per shift from the student portal; each shift closes automatically at 12:00 PM or 5:00 PM."
                pagination={{
                    page: safePage,
                    pageSize: hoursPageSize,
                    total: entries.length,
                    itemLabel: 'facilitators',
                    isLoading,
                    onPageChange: setPage
                }}
            >
                {pagedEntries.map((entry: any) => (
                    <CareUnifiedListRow
                        key={entry.student_id}
                        leading={getCareInitials(entry.name)}
                        cells={[
                            { content: entry.name },
                            { content: entry.student_id || '—', mono: true, mobileLabel: 'ID', className: 'whitespace-nowrap' },
                            {
                                content: formatShortDepartment(entry.department),
                                title: entry.department || undefined,
                                mobileLabel: 'Dept',
                                className: 'whitespace-nowrap'
                            },
                            {
                                content: formatShortProgram(entry.course),
                                title: entry.course || undefined,
                                mobileLabel: 'Program',
                                className: 'whitespace-nowrap'
                            },
                            {
                                content: entry.year_level || '—',
                                mobileLabel: 'Year',
                                className: 'whitespace-nowrap'
                            },
                            {
                                content: activeDay ? formatDayLabel(activeDay) : '—',
                                mobileLabel: 'Date',
                                className: 'whitespace-nowrap'
                            },
                            {
                                content: (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 tabular-nums">
                                        <Clock size={11} className="text-emerald-600 shrink-0" />
                                        {formatHours(totalHours(entry.sessions))}
                                    </span>
                                ),
                                isStatus: true,
                                align: 'right'
                            }
                        ]}
                        onClick={() => setOpenEntry(entry)}
                    />
                ))}
            </CareUnifiedList>

            {openEntry && (
                <FacilitatorDtrModal entry={openEntry} day={activeDay} onClose={() => setOpenEntry(null)} />
            )}
        </div>
    );
}
