import { useState } from 'react';
import { ClipboardList, HeartHandshake, Clock, ClipboardCheck } from 'lucide-react';
import type { CareStaffDashboardFunctions } from '../../../types';
import CareStaffVolunteerFormsTable from './CareStaffVolunteerFormsTable';
import CareStaffActiveFacilitatorsTable from './CareStaffActiveFacilitatorsTable';
import CareStaffFacilitatorHours from './CareStaffFacilitatorHours';
import CareStaffPeerEvaluationsTab from './CareStaffPeerEvaluationsTab';

interface CareStaffPeerFacilitatorsPageProps {
    functions: Pick<CareStaffDashboardFunctions, 'showToast'>;
    refreshSignal?: number;
}

type PeerTab = 'applications' | 'active' | 'hours' | 'evaluations';

const TABS: { key: PeerTab; label: string; icon: typeof ClipboardList }[] = [
    { key: 'applications', label: 'Applications', icon: ClipboardList },
    { key: 'active', label: 'Active Facilitators', icon: HeartHandshake },
    { key: 'hours', label: 'Facilitator Hours', icon: Clock },
    { key: 'evaluations', label: 'Evaluations', icon: ClipboardCheck }
];

const CareStaffPeerFacilitatorsPage = ({ functions, refreshSignal = 0 }: CareStaffPeerFacilitatorsPageProps) => {
    const [activeTab, setActiveTab] = useState<PeerTab>('applications');
    const [applicationToolbarHost, setApplicationToolbarHost] = useState<HTMLDivElement | null>(null);

    return (
        <div className="flex h-full min-h-0 w-full min-w-0 flex-col gap-1.5 md:gap-6 animate-fade-in">
            {/* Compact Hero Bar on Mobile, Standard Header on Desktop */}
            <div className="max-md:rounded-xl max-md:px-3 max-md:py-2 max-md:text-white max-md:shadow-sm max-md:border max-md:border-purple-900/40 max-md:bg-[linear-gradient(135deg,#0b1d3a_0%,#1e3a8a_100%)] shrink-0">
                <div className="flex items-center justify-between gap-2">
                    <h1 className="text-sm sm:text-2xl font-extrabold md:font-bold tracking-tight text-white md:text-gray-900 truncate">Peer Facilitators</h1>
                    <span className="md:hidden inline-flex items-center rounded-full bg-white/15 border border-white/20 px-2 py-0.5 text-[9.5px] font-bold text-purple-100 shrink-0">
                        {TABS.find((t) => t.key === activeTab)?.label}
                    </span>
                </div>
                <p className="max-md:hidden mt-1 text-sm text-gray-500">
                    Review applications, manage the active roster, and track volunteer hours.
                </p>
            </div>

            <div className="flex flex-col gap-1.5 md:gap-2 border-b border-gray-200 max-md:rounded-xl max-md:border max-md:border-slate-200/80 max-md:bg-white max-md:px-2 max-md:py-1.5 max-md:shadow-2xs 2xl:flex-row 2xl:items-end 2xl:justify-between shrink-0">
                <div
                    role="tablist"
                    aria-label="Peer facilitator sections"
                    className="flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                    {TABS.map(({ key, label, icon: Icon }) => (
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === key}
                            key={key}
                            onClick={() => setActiveTab(key)}
                            className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-bold transition-colors max-md:rounded-full max-md:border max-md:px-2.5 max-md:py-1 max-md:text-[10.5px] shrink-0 cursor-pointer ${
                                activeTab === key
                                    ? 'border-blue-600 text-blue-600 max-md:bg-purple-600 max-md:text-white max-md:border-purple-600 max-md:shadow-2xs'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 max-md:bg-slate-50/90 max-md:text-slate-600 max-md:border-slate-200/90'
                            }`}
                        >
                            <span className="flex items-center gap-1 md:gap-2">
                                <Icon size={12} className="md:w-4 md:h-4 shrink-0" /> {label}
                            </span>
                        </button>
                    ))}
                </div>
                {activeTab === 'applications' && (
                    <div
                        ref={setApplicationToolbarHost}
                        aria-label="Application controls"
                        className="min-w-0 md:pb-2 2xl:ml-auto"
                    />
                )}
            </div>

            {activeTab === 'applications' ? (
                <CareStaffVolunteerFormsTable
                    functions={functions}
                    refreshSignal={refreshSignal}
                    toolbarHost={applicationToolbarHost}
                />
            ) : activeTab === 'active' ? (
                <CareStaffActiveFacilitatorsTable functions={functions} refreshSignal={refreshSignal} />
            ) : activeTab === 'hours' ? (
                <CareStaffFacilitatorHours refreshSignal={refreshSignal} />
            ) : (
                <CareStaffPeerEvaluationsTab functions={functions} refreshSignal={refreshSignal} />
            )}
        </div>
    );
};

export default CareStaffPeerFacilitatorsPage;
