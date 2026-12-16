import { useState } from 'react';
import { ClipboardList, HeartHandshake, Clock, ClipboardCheck } from '../../../../../components/icons/solarIcons';
import { CARE_PAGE_SHELL_CLASS } from '../../../components/CareUnifiedList';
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
        <div className={CARE_PAGE_SHELL_CLASS}>
            {/* Sapphire Liquid-Glass Hero Banner */}
            <div className="care-glass-sapphire relative overflow-hidden rounded-xl md:rounded-3xl bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0f2952] px-3.5 py-2.5 sm:p-5 md:p-6 text-white shadow-sm border border-white/15 shrink-0">
                <div className="flex items-center justify-between gap-2">
                    <h1 className="text-sm sm:text-2xl font-extrabold tracking-tight text-white truncate">Peer Facilitators</h1>
                    <span className="md:hidden inline-flex items-center rounded-full bg-white/15 border border-white/20 px-2 py-0.5 text-[9.5px] font-bold text-blue-100 shrink-0">
                        {TABS.find((t) => t.key === activeTab)?.label}
                    </span>
                </div>
                <p className="max-md:hidden mt-1 text-sm text-blue-100/80">
                    Review applications, manage the active roster, track volunteer hours, and inspect peer event evaluations.
                </p>
            </div>

            <div className="flex flex-col gap-1.5 md:gap-2.5 rounded-xl md:rounded-3xl border border-slate-200/85 bg-white px-2 py-1.5 md:px-3.5 md:py-2.5 shadow-2xs 2xl:flex-row 2xl:items-center 2xl:justify-between shrink-0">
                <div
                    role="tablist"
                    aria-label="Peer facilitator sections"
                    className="flex min-w-0 gap-1 md:gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                    {TABS.map(({ key, label, icon: Icon }) => (
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === key}
                            key={key}
                            onClick={() => setActiveTab(key)}
                            className={`whitespace-nowrap rounded-full border px-2.5 py-1 md:px-4 md:py-2 text-[10.5px] md:text-xs font-bold transition-all shrink-0 cursor-pointer ${
                                activeTab === key
                                    ? 'bg-[#0c2348] text-white border-[#0c2348] shadow-xs'
                                    : 'bg-slate-50/90 md:bg-white/85 text-slate-600 border-slate-200/90 hover:bg-slate-100/80 hover:text-slate-900'
                            }`}
                        >
                            <span className="flex items-center gap-1 md:gap-2">
                                <Icon size={12} className="md:w-3.5 md:h-3.5 shrink-0" /> {label}
                            </span>
                        </button>
                    ))}
                </div>
                {activeTab === 'applications' && (
                    <div
                        ref={setApplicationToolbarHost}
                        aria-label="Application controls"
                        className="min-w-0 2xl:ml-auto"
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
