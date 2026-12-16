import { ClockDisplay, GreetingText } from '../../../../../components/ClockDisplay';
import {
    BarChart2, LayoutDashboard,
    ClipboardCheck, CalendarCheck, Award,
    Users, HeartHandshake, FileText, BookOpen
} from '../../../../../components/icons/solarIcons';
import type { AuthSession, CareStaffDashboardFunctions } from '../../../types';
import { m } from 'framer-motion';

type HomePageFunctions = Pick<
    CareStaffDashboardFunctions,
    'handleLaunchModule'
>;

interface HomeAdminToolsProps {
    functions: HomePageFunctions;
}

interface CareStaffHomePageProps {
    functions: HomePageFunctions;
    session?: AuthSession | null;
}

const SYSTEM_HIGHLIGHTS = [
    { label: 'Student Records & Profiles', icon: Users },
    { label: 'Counseling & Support Requests', icon: HeartHandshake },
    { label: 'NAT & Scholarships', icon: FileText },
    { label: 'Events, Forms & Office Logbook', icon: BookOpen }
];

const STAGGER_CONTAINER = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1,
            delayChildren: 0.2
        }
    }
};

const ITEM_SPRING = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
};

const HOME_ADMIN_TOOLS = [
    { title: 'Student Analytics', module: 'Student Analytics', desc: 'Monitor trends & tracking data', icon: <BarChart2 size={21} /> },
    { title: 'Form Management', module: 'Form Management', desc: 'Process and review user forms', icon: <ClipboardCheck size={21} /> },
    { title: 'Event Broadcaster', module: 'Event Broadcaster', desc: 'Manage system announcements', icon: <CalendarCheck size={21} /> },
    { title: 'Manage Scholarships', module: 'Manage Scholarships', desc: 'Manage scholarship programs and applications', icon: <Award size={21} /> },
];

const HomeAdminTools = ({ functions }: HomeAdminToolsProps) => {
    return (
        <div className="relative z-10 mt-6 sm:mt-10 border-t border-white/10 pt-5 sm:pt-8">
            <div className="mb-4 sm:mb-6 flex items-center justify-between px-1 sm:px-2">
                <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-white">
                    <LayoutDashboard size={18} className="text-sky-200" /> Quick Launch
                </h2>
            </div>
            <m.div
                className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5"
                variants={STAGGER_CONTAINER}
                initial="hidden"
                animate="show"
            >
                {HOME_ADMIN_TOOLS.map((tool) => (
                    <m.button
                        key={tool.module}
                        variants={ITEM_SPRING}
                        whileHover={{ y: -3, transition: { duration: 0.2 } }}
                        whileTap={{ scale: 0.99 }}
                        onClick={() => functions.handleLaunchModule(tool.module)}
                        className="care-glass-refract group relative flex flex-col items-start rounded-[1.5rem] sm:rounded-[1.85rem] p-4 sm:p-6 text-left transition-all duration-200 hover:bg-white/90 hover:shadow-[inset_0_1.5px_0.5px_rgba(255,255,255,1),0_20px_42px_-12px_rgba(8,24,56,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#081834]"
                    >
                        <div className="relative z-10 mb-3 sm:mb-5 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border border-white/95 bg-white/85 text-[#0c2348] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_4px_12px_rgba(15,38,84,0.08)] transition-all duration-200 group-hover:border-[#0c2348] group-hover:bg-[#0c2348] group-hover:text-white [&>svg]:w-4 [&>svg]:h-4 sm:[&>svg]:w-[21px] sm:[&>svg]:h-[21px]">
                            {tool.icon}
                        </div>
                        <h3 className="font-bold text-slate-900 group-hover:text-[#0c2348] transition-colors text-sm sm:text-base tracking-tight z-10">{tool.title}</h3>
                        <p className="text-xs sm:text-[14px] text-slate-600 mt-1 sm:mt-2 font-medium leading-relaxed z-10">{tool.desc}</p>
                    </m.button>
                ))}
            </m.div>
        </div>
    );
};

const CareStaffHomePage = ({ functions, session }: CareStaffHomePageProps) => {
    const rawStaffName = String(session?.full_name || '').trim();
    const hasPersonalStaffName = Boolean(rawStaffName) && !/^care\s*staff$/i.test(rawStaffName);

    return (
        <div className="overflow-x-hidden pt-2">
            {/* Welcome Hero with Live Clock - Micro-Interactions Upgrade */}
            <m.div
                initial={{ opacity: 0, y: 30, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 25 }}
                className="care-glass-sapphire relative flex flex-col overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] p-5 sm:p-8 lg:p-14 text-white sm:min-h-[calc(100vh-8rem)] md:min-h-[calc(100vh-8.75rem)]"
            >
                {/* Top specular meniscus reflection */}
                <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
                {/* Subtle ambient lighting */}
                <m.div
                    initial={{ rotate: 0 }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 150, repeat: Infinity, ease: "linear" }}
                    className="absolute top-0 right-0 w-[400px] sm:w-[800px] h-[400px] sm:h-[800px] bg-blue-500/15 rounded-full blur-[80px] sm:blur-[120px] -mr-40 sm:-mr-64 -mt-40 sm:-mt-64 pointer-events-none"
                />
                <m.div
                    initial={{ rotate: 0 }}
                    animate={{ rotate: -360 }}
                    transition={{ duration: 200, repeat: Infinity, ease: "linear" }}
                    className="absolute bottom-0 left-0 w-[300px] sm:w-[600px] h-[300px] sm:h-[600px] bg-sky-500/10 rounded-full blur-[60px] sm:blur-[100px] -ml-24 sm:-ml-40 -mb-24 sm:-mb-40 pointer-events-none"
                />

                {/* Subtle grid pattern overlay */}
                <div className="absolute inset-0 opacity-[0.15] pointer-events-none" style={{ backgroundImage: `url("data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNNTQgNThoLTQ4YTYgNiAwIDAgMS02LTZWNmE2IDYgMCAwIDEgNi02aDQ4YTYgNiAwIDAgMSA2IDZ2NDhhNiA2IDAgMCAxLTYgNnoiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9zdmc+")` }} />

                <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-12">
                    {/* Left: Greeting & System Overview */}
                    <div className="text-center lg:text-left flex-1 max-w-3xl">
                        <GreetingText />
                        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-3 sm:mb-5 leading-[1.15]">
                            {hasPersonalStaffName ? `Welcome, ${rawStaffName}` : 'Welcome'}{' '}
                            <br className="hidden lg:block" />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-blue-200 to-indigo-300">
                                to CARE
                            </span>
                        </h1>
                        <p className="text-blue-100/90 text-sm sm:text-[15.5px] lg:text-[16.5px] leading-relaxed mb-5 sm:mb-6 max-w-2xl font-medium mx-auto lg:mx-0">
                            Your centralized hub for NORSU-G student care operations. Manage student population records and printable profiles, track counseling and support requests, oversee NAT admissions and scholarships, and coordinate forms, events, and office logs—all in one unified workspace.
                        </p>
                        <div className="flex flex-wrap gap-2 justify-center lg:justify-start">
                            {SYSTEM_HIGHLIGHTS.map(({ label, icon: Icon }) => (
                                <span
                                    key={label}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] backdrop-blur-md"
                                >
                                    <Icon size={13} className="text-sky-200 shrink-0" />
                                    <span>{label}</span>
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Right: Live Clock */}
                    <m.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3, delay: 0.15 }}
                        className="hidden lg:block flex-shrink-0 cursor-default"
                    >
                        <ClockDisplay />
                    </m.div>
                </div>

                {/* Admin Tools Quick Launch */}
                <HomeAdminTools functions={functions} />
            </m.div>
        </div>
    );
};

export default CareStaffHomePage;
