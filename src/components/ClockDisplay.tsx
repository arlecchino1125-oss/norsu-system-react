import { useState, useEffect } from 'react';
import { Sunrise, Sun, Moon } from './icons/solarIcons';

// Standalone live clock — isolated re-renders so parent doesn't flicker
export const useLiveClock = () => {
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const hours = currentTime.getHours();
    const period = hours < 12 ? 'morning' : hours < 18 ? 'afternoon' : 'evening';
    const greeting = period === 'morning' ? 'Good Morning' : period === 'afternoon' ? 'Good Afternoon' : 'Good Evening';
    const timeString = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
    const dateString = currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const [timePart, ampm] = timeString.split(' ');
    const [h, m, s] = timePart.split(':');

    return { greeting, period, h, m, s, ampm, dateString };
};

export const ClockDisplay = () => {
    const { h, m, s, ampm, dateString } = useLiveClock();
    return (
        <div className="relative">
            <div className="rounded-[2rem] border border-white/25 bg-white/10 backdrop-blur-2xl px-8 py-6 min-w-[260px] shadow-[inset_0_1.5px_0.5px_rgba(255,255,255,0.38),inset_0_-1px_1px_rgba(2,6,23,0.28),0_16px_38px_-10px_rgba(2,6,23,0.35)]">
                <div className="flex items-baseline justify-center gap-1 mb-3">
                    <span className="text-5xl md:text-6xl font-extrabold tracking-tight tabular-nums text-white">{h}</span>
                    <span className="text-5xl md:text-6xl font-light text-sky-200 animate-pulse">:</span>
                    <span className="text-5xl md:text-6xl font-extrabold tracking-tight tabular-nums text-white">{m}</span>
                    <span className="text-5xl md:text-6xl font-light text-sky-200 animate-pulse">:</span>
                    <span className="text-4xl md:text-5xl font-bold tracking-tight tabular-nums text-sky-200">{s}</span>
                    <span className="text-lg font-bold text-sky-300 ml-2 self-start mt-2">{ampm}</span>
                </div>
                <p className="text-sky-100/90 text-sm font-medium text-center">{dateString}</p>
            </div>
            <div className="absolute inset-0 bg-sky-400/20 blur-2xl rounded-[2rem] -z-10" />
        </div>
    );
};

export const GreetingText = () => {
    const { greeting, period } = useLiveClock();
    const GreetingIcon = period === 'morning' ? Sunrise : period === 'afternoon' ? Sun : Moon;
    const iconColor =
        period === 'morning'
            ? 'text-amber-300'
            : period === 'afternoon'
              ? 'text-yellow-300'
              : 'text-indigo-300';

    return (
        <p className="inline-flex items-center gap-1.5 text-sky-300/85 text-sm font-medium tracking-wide uppercase mb-2 animate-fade-in-up">
            <GreetingIcon size={15} className={`${iconColor} shrink-0`} aria-hidden="true" />
            <span>{greeting}</span>
        </p>
    );
};
