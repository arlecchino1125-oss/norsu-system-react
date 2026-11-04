/** Shared time math for peer facilitator volunteer logs (student + care staff views). */

export interface VolunteerSession {
    time_in: string;
    time_out?: string | null;
}

/**
 * A session whose shift has not ended yet. Since the one-tap flow, time_out is
 * the scheduled shift end, so it can sit in the future; legacy rows may be null.
 */
export const isSessionRunning = (session: VolunteerSession, now: number = Date.now()): boolean =>
    !session.time_out || new Date(session.time_out).getTime() > now;

/** Hours for one session; a running shift counts only the time served so far. */
export const sessionHours = (session: VolunteerSession, now: number = Date.now()): number => {
    if (!session.time_out) return 0;
    const end = Math.min(new Date(session.time_out).getTime(), now);
    const ms = end - new Date(session.time_in).getTime();
    return ms > 0 ? ms / 3600000 : 0;
};

export const totalHours = (sessions: VolunteerSession[], now: number = Date.now()): number =>
    sessions.reduce((sum, session) => sum + sessionHours(session, now), 0);

/** "2h 30m" — hours read better than a 2.5 decimal on a timesheet. */
export const formatHours = (hours: number): string => {
    const totalMinutes = Math.round(hours * 60);
    return `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`;
};

/** Split by the half of the day a session started in — a DTR's AM / PM columns. */
export const splitAmPm = <T extends VolunteerSession>(sessions: T[]) => {
    const byStart = sessions.toSorted((a, b) => new Date(a.time_in).getTime() - new Date(b.time_in).getTime());
    return {
        morning: byStart.filter((s) => new Date(s.time_in).getHours() < 12),
        afternoon: byStart.filter((s) => new Date(s.time_in).getHours() >= 12)
    };
};

/** Local calendar day (YYYY-MM-DD) of a timestamp — the staff dropdown key. */
export const sessionDate = (timestamp: string): string => {
    const d = new Date(timestamp);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/**
 * End of the shift a time-in belongs to: 12:00 PM for morning, 5:00 PM for afternoon.
 * Mirrors public.peer_shift_end(), which stamps time_out at time-in.
 */
export const getVolunteerAutoTimeoutAt = (timeIn: string): Date => {
    const d = new Date(timeIn);
    const timeout = new Date(d);
    if (d.getHours() < 12) {
        timeout.setHours(12, 0, 0, 0);
    } else {
        timeout.setHours(17, 0, 0, 0);
    }
    return timeout;
};

