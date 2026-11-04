import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../../../../lib/supabase';
import { Button } from '../../../../../components/ui/Button';
import { formatHours, isSessionRunning, sessionHours, totalHours } from '../../../../../utils/volunteerHours';

const COLUMNS = 'id, student_id, time_in, time_out';

const formatClock = (timestamp: string) =>
    new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

interface VolunteerTimeLogProps {
    studentId: string;
    showToast?: (message: string, type?: string) => void;
    timeInEnabled?: boolean;
}

export default function VolunteerTimeLog({ studentId, showToast, timeInEnabled = true }: VolunteerTimeLogProps) {
    const { data: sessions = [], isLoading, isError, refetch } = useQuery({
        queryKey: ['student-facilitator-hours', studentId],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('peer_facilitator_attendance')
                .select(COLUMNS)
                .eq('student_id', studentId)
                .order('time_in', { ascending: false });
            if (error) throw error;
            return data || [];
        }
    });

    const fetchSessions = () => refetch();
    // One tap per shift: the server stamps time_out with the shift end (12 PM / 5 PM),
    // so "running" just means that end is still ahead of us.
    const openSession = sessions.find((session) => isSessionRunning(session));

    const handleTimeIn = async () => {
        // The stamp trigger enforces the 7 AM - 5 PM window and one time-in per shift.
        const { error } = await supabase
            .from('peer_facilitator_attendance')
            .insert([{ student_id: studentId }]);
        if (error) {
            showToast?.(error.code === 'P0001' ? error.message : 'Unable to time in. Please try again.', 'error');
            await fetchSessions();
            return;
        }
        showToast?.('Timed in. Your shift closes automatically, no need to time out.');
        await fetchSessions();
    };

    return (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-500">Facilitator Hours</p>
                    <h3 className="mt-1 text-base font-black text-slate-950">Volunteer Time Log</h3>
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                        Total logged: {formatHours(totalHours(sessions))}
                        {openSession ? ` · Timed in at ${formatClock(openSession.time_in)}` : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                        Tap once per shift. Morning ends 12:00 PM, afternoon ends 5:00 PM.
                    </p>
                </div>
                {openSession ? (
                    <div className="shrink-0 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-center">
                        <p className="text-[11px] font-black uppercase tracking-[0.12em] text-emerald-600">On duty</p>
                        <p className="text-[11px] font-semibold text-emerald-700">
                            {openSession.time_out ? `Until ${formatClock(openSession.time_out)}` : 'Shift in progress'}
                        </p>
                    </div>
                ) : timeInEnabled ? (
                    <Button variant="primary" onClick={handleTimeIn} className="shrink-0">Time In</Button>
                ) : (
                    <div className="shrink-0 rounded-xl border border-amber-100 bg-amber-50 px-3 py-2 text-center">
                        <p className="text-[11px] font-black uppercase tracking-[0.12em] text-amber-600">Paused</p>
                        <p className="text-[11px] font-semibold text-amber-700">Hours logging is off right now.</p>
                    </div>
                )}
            </div>

            {/* ponytail: native <details>, no disclosure state to manage.
                Collapsed by default -- the running total is already in the header,
                and the history is reference, not why a peer opens the page. */}
            <details className="mt-4 border-t border-slate-100 pt-3">
                <summary className="cursor-pointer text-[10px] font-black uppercase tracking-[0.16em] text-slate-400 transition hover:text-slate-600">
                    Session history{sessions.length ? ` (${sessions.length})` : ''}
                </summary>
                {isLoading ? (
                    <p className="py-4 text-center text-[11px] font-semibold text-slate-400">Loading your hours...</p>
                ) : isError ? (
                    <p className="py-4 text-center text-[11px] font-semibold text-rose-500">Unable to load your volunteer hours.</p>
                ) : sessions.length === 0 ? (
                    <p className="py-4 text-center text-[11px] font-semibold text-slate-400">No volunteer hours logged yet.</p>
                ) : (
                    <ul className="mt-3 space-y-1.5">
                        {sessions.slice(0, 10).map((session) => (
                            <li key={session.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
                                <span className="text-[11px] font-bold text-slate-700">
                                    {new Date(session.time_in).toLocaleDateString()}
                                </span>
                                <span className="text-[11px] font-semibold text-slate-500">
                                    {formatClock(session.time_in)} – {session.time_out ? formatClock(session.time_out) : 'ongoing'}
                                    {isSessionRunning(session) ? ' (on duty)' : ''}
                                </span>
                                <span className="text-[11px] font-black text-slate-900">
                                    {session.time_out ? formatHours(sessionHours(session)) : '—'}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </details>
        </section>
    );
}
