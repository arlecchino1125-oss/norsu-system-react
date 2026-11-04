import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, Users } from 'lucide-react';
import { supabase } from '../../../../../lib/supabase';
import { Card } from '../../../../../components/ui/Card';
import Modal from '../../../../../components/ui/Modal';
import { formatHours, isSessionRunning, sessionDate, sessionHours, splitAmPm, totalHours } from '../../../../../utils/volunteerHours';
import { toTitleCase } from '../../../../../utils/formatters';
import { abbreviateCourseName } from '../../population/utils';

const COLUMNS = `
    id, student_id, time_in, time_out,
    students:student_id ( first_name, last_name, course, year_level, department )
`;

const formatClock = (timestamp: string) =>
    new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

const formatDayLabel = (day: string) =>
    new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });

/** A DTR cell: first time in to last time out for that half of the day. */
const spanLabel = (sessions: any[]) => {
    if (sessions.length === 0) return '—';
    const last = sessions[sessions.length - 1];
    const end = last.time_out ? formatClock(last.time_out) : 'ongoing';
    return `${formatClock(sessions[0].time_in)} – ${end}${last.time_out && isSessionRunning(last) ? ' (on duty)' : ''}`;
};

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
                    course: [session.students?.course, session.students?.year_level].filter(Boolean).join(' - ') || session.students?.department || 'N/A',
                    shortCourse: [session.students?.course ? abbreviateCourseName(session.students.course) : null, session.students?.year_level].filter(Boolean).join(' - ') || session.students?.department || 'N/A',
                    sessions: []
                };
                entry.sessions.push(session);
                return acc.set(session.student_id, entry);
            }, new Map()).values()
    ).toSorted((a: any, b: any) => a.name.localeCompare(b.name));

    if (isLoading) {
        return <div className="py-12 text-center text-gray-500">Loading facilitator hours...</div>;
    }

    if (days.length === 0) {
        return (
            <Card className="p-12 text-center text-gray-500">
                No volunteer hours logged yet. Approved peer facilitators tap Time In once per shift from the student portal; each shift closes automatically at 12:00 PM or 5:00 PM.
            </Card>
        );
    }

    return (
        <div className="space-y-1.5 md:space-y-6 flex-1 min-h-0 flex flex-col">
            <div className="flex flex-row items-center justify-between gap-1.5 md:gap-4 rounded-xl border border-slate-200/80 md:border-slate-100 bg-white md:bg-slate-50 px-2.5 py-1.5 md:p-4 shadow-2xs md:shadow-none lg:flex-row lg:items-center lg:justify-between shrink-0">
                <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
                    <label htmlFor="facilitator-hours-day" className="text-[11px] md:text-xs font-bold whitespace-nowrap text-gray-500">Date</label>
                    <select
                        id="facilitator-hours-day"
                        value={activeDay}
                        onChange={(e) => setSelectedDay(e.target.value)}
                        className="rounded-lg border border-gray-300 bg-white px-2 md:px-3 py-1 md:py-2 text-[11px] md:text-sm font-semibold md:font-normal focus:border-blue-500 focus:ring-2 focus:ring-blue-500 max-w-[140px] sm:max-w-none truncate"
                    >
                        {days.map((day) => (
                            <option key={day} value={day}>{formatDayLabel(day)}</option>
                        ))}
                    </select>
                </div>
                <div className="flex items-center gap-1.5 md:gap-6 shrink-0">
                    <div className="flex items-center gap-1 md:gap-2 max-md:rounded-lg max-md:bg-blue-50/70 max-md:border max-md:border-blue-100 max-md:px-2 max-md:py-0.5">
                        <Users className="h-3 w-3 md:h-4 md:w-4 text-blue-600 shrink-0" />
                        <span className="text-[11px] md:text-sm font-bold text-gray-900">{entries.length}</span>
                        <span className="hidden sm:inline text-xs text-gray-500">facilitator{entries.length === 1 ? '' : 's'}</span>
                    </div>
                    <div className="flex items-center gap-1 md:gap-2 max-md:rounded-lg max-md:bg-emerald-50/70 max-md:border max-md:border-emerald-100 max-md:px-2 max-md:py-0.5">
                        <Clock className="h-3 w-3 md:h-4 md:w-4 text-emerald-600 shrink-0" />
                        <span className="text-[11px] md:text-sm font-bold text-gray-900">
                            {formatHours(entries.reduce((sum: number, entry: any) => sum + totalHours(entry.sessions), 0))}
                        </span>
                        <span className="hidden sm:inline text-xs text-gray-500">volunteered</span>
                    </div>
                </div>
            </div>

            <Card className="overflow-hidden flex-1 min-h-0 flex flex-col">
                <div className="overflow-x-auto flex-1 min-h-0 overflow-y-auto">
                    <table role="table" className="w-full text-left text-sm max-md:block">
                        <thead className="max-md:hidden border-b bg-gray-50 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-6 py-4 font-bold">Facilitator</th>
                                <th className="px-6 py-4 font-bold">Course &amp; Year</th>
                                <th className="px-6 py-4 font-bold">Morning</th>
                                <th className="px-6 py-4 font-bold">Afternoon</th>
                                <th className="px-6 py-4 text-right font-bold">Total</th>
                            </tr>
                        </thead>
                        <tbody className="max-md:block max-md:p-2 max-md:space-y-2 md:divide-y md:divide-gray-100">
                            {entries.map((entry: any) => {
                                const { morning, afternoon } = splitAmPm(entry.sessions);
                                return (
                                    <tr
                                        key={entry.student_id}
                                        onClick={() => setOpenEntry(entry)}
                                        className="max-md:block max-md:relative max-md:rounded-xl max-md:border max-md:border-slate-200/85 max-md:bg-white max-md:p-3 max-md:shadow-2xs cursor-pointer transition-colors hover:bg-blue-50/50"
                                    >
                                        <td className="max-md:block max-md:p-0 max-md:pr-20 px-6 py-4">
                                            <button type="button" className="text-left font-bold text-gray-900 text-xs md:text-sm hover:text-blue-700 hover:underline">
                                                {entry.name}
                                            </button>
                                            <div className="text-[11px] md:text-xs font-mono md:font-sans text-gray-500">{entry.student_id}</div>
                                        </td>
                                        <td className="max-md:block max-md:mt-1.5 max-md:rounded-lg max-md:bg-slate-50/90 max-md:border max-md:border-slate-100 max-md:px-2.5 max-md:py-1 max-md:text-[11px] max-md:leading-snug px-6 py-4 text-gray-600">
                                            <span className="md:hidden">{entry.shortCourse}</span>
                                            <span className="hidden md:inline">{entry.course}</span>
                                        </td>
                                        <td className="max-md:inline-block max-md:w-1/2 max-md:p-0 max-md:pr-1 max-md:mt-2 max-md:text-[11px] px-6 py-4 text-gray-600">
                                            <span className="md:hidden block text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Morning</span>
                                            {spanLabel(morning)}
                                        </td>
                                        <td className="max-md:inline-block max-md:w-1/2 max-md:p-0 max-md:pl-1 max-md:mt-2 max-md:text-[11px] px-6 py-4 text-gray-600">
                                            <span className="md:hidden block text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Afternoon</span>
                                            {spanLabel(afternoon)}
                                        </td>
                                        <td className="max-md:block max-md:p-0 max-md:absolute max-md:right-3 max-md:top-3 max-md:rounded-full max-md:bg-emerald-50 max-md:border max-md:border-emerald-200 max-md:px-2 max-md:py-0.5 max-md:text-[10.5px] max-md:text-emerald-700 px-6 py-4 text-right font-bold text-gray-900">
                                            {formatHours(totalHours(entry.sessions))}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </Card>

            {openEntry && (
                <FacilitatorDtrModal entry={openEntry} day={activeDay} onClose={() => setOpenEntry(null)} />
            )}
        </div>
    );
}
