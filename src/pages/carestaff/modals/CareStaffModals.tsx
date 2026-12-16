import {
    XCircle, Trash2,
    Plus, CalendarCheck, Send, BarChart2, FileText, Info,
    MessageSquare, LayoutDashboard, HeartHandshake, ClipboardCheck, Activity
} from '../../../components/icons/solarIcons';
import Modal from '../../../components/ui/Modal';
import { CARE_STAFF_NOTES_STORAGE_KEY } from '../../../lib/storageKeys';

export function renderCareStaffModals(p: any) {
    const {
        showCommandHub, setShowCommandHub, commandHubTab, setCommandHubTab, staffNotes, setStaffNotes,
        setActiveTab,
    } = p;
    return (
        <>
            {/* COMMAND HUB FAB */}
            <button type="button"
                onClick={() => setShowCommandHub(true)}
                className="care-glass-sapphire fixed bottom-16 right-3.5 md:bottom-6 md:right-6 z-40 w-11 h-11 md:w-13 md:h-13 text-white rounded-full hover:scale-[1.03] transition-all duration-200 flex items-center justify-center"
                title="Command Hub"
            >
                <LayoutDashboard className="w-5 h-5 md:w-[22px] md:h-[22px]" />
            </button>

            {/* COMMAND HUB PANEL */}
            <Modal
                open={showCommandHub}
                onClose={() => setShowCommandHub(false)}
                size="sm"
                showCloseButton={false}
            >
                {/* Header */}
                <div className="care-glass-sapphire -mx-6 -mt-5 p-4 text-white rounded-t-[1.85rem]">
                    <div className="flex justify-between items-center">
                        <div>
                            <h3 className="font-bold text-sm">Command Hub</h3>
                            <p className="text-blue-100/80 text-[11px]">Quick actions, tips & notes</p>
                        </div>
                        <button
                            type="button"
                            aria-label="Close command hub"
                            onClick={() => setShowCommandHub(false)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-blue-100 transition-colors hover:bg-white/10 hover:text-white"
                        >
                            <XCircle size={16} />
                        </button>
                    </div>
                </div>

                {/* Tab bar */}
                <div className="flex border-b border-gray-100 bg-gray-50/80 -mx-6">
                    {[
                        { key: 'actions', label: 'Actions', icon: <LayoutDashboard size={14} /> },
                        { key: 'help', label: 'Help', icon: <Info size={14} /> },
                        { key: 'notes', label: 'Notes', icon: <FileText size={14} /> },
                    ].map(t => (
                        <button type="button" key={t.key} onClick={() => setCommandHubTab(t.key)} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold transition-all ${commandHubTab === t.key ? 'text-[#0c2348] border-b-2 border-[#0c2348] bg-white' : 'text-gray-400 hover:text-gray-600'}`}>
                            {t.icon} {t.label}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="overflow-y-auto -mx-6 px-6 py-4">
                    {commandHubTab === 'actions' && (
                        <div className="grid grid-cols-2 gap-2.5">
                            {[
                                { label: 'New Event', icon: <CalendarCheck size={18} />, action: () => { setActiveTab('events'); setShowCommandHub(false); } },
                                { label: 'Announcement', icon: <Send size={18} />, action: () => { setActiveTab('events'); setShowCommandHub(false); } },
                                { label: 'Counseling', icon: <MessageSquare size={18} />, action: () => { setActiveTab('counseling'); setShowCommandHub(false); } },
                                { label: 'Support', icon: <HeartHandshake size={18} />, action: () => { setActiveTab('support'); setShowCommandHub(false); } },
                                { label: 'Analytics', icon: <BarChart2 size={18} />, action: () => { setActiveTab('analytics'); setShowCommandHub(false); } },
                                { label: 'NAT Mgmt', icon: <ClipboardCheck size={18} />, action: () => { setActiveTab('nat'); setShowCommandHub(false); } },
                            ].map((item) => (
                                <button type="button" key={item.label} onClick={item.action} className="flex flex-col items-center gap-2 p-4 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/80 transition-colors duration-200 group">
                                    <div className="w-10 h-10 bg-slate-100 border border-slate-200/80 rounded-xl flex items-center justify-center text-[#0c2348] group-hover:bg-[#0c2348] group-hover:border-[#0c2348] group-hover:text-white transition-colors">
                                        {item.icon}
                                    </div>
                                    <span className="text-[11px] font-bold text-slate-700 group-hover:text-slate-900 transition-colors">{item.label}</span>
                                </button>
                            ))}
                        </div>
                    )}

                    {commandHubTab === 'help' && (
                        <div className="space-y-2.5">
                            {[
                                { icon: <CalendarCheck size={16} />, title: 'Events & Announcements', desc: 'Create events from the Events tab or use Quick Actions on Dashboard. Students receive real-time push notifications.' },
                                { icon: <MessageSquare size={16} />, title: 'Counseling Workflow', desc: 'Students submit requests → you Schedule → Conduct session → Mark Complete with notes. Confidential notes are private.' },
                                { icon: <ClipboardCheck size={16} />, title: 'NAT Management', desc: 'Track applicants, manage test schedules, and view test takers (students who timed in & out on exam day).' },
                                { icon: <BarChart2 size={16} />, title: 'Student Analytics', desc: 'Use form-based needs assessments to analyze student wellness trends across departments and year levels.' },
                                { icon: <Activity size={16} />, title: 'Real-time Updates', desc: 'All data syncs in real-time. You\'ll see toast notifications when students submit feedback or new requests arrive.' },
                            ].map((tip) => (
                                <div key={tip.title} className="flex items-start gap-3 p-3 rounded-xl border border-slate-200/70 bg-slate-50/70 hover:bg-slate-100/70 transition-colors">
                                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-[#0c2348]">
                                        {tip.icon}
                                    </span>
                                    <div>
                                        <p className="text-xs font-bold text-slate-800">{tip.title}</p>
                                        <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">{tip.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {commandHubTab === 'notes' && (
                        <div className="space-y-3">
                            <form onSubmit={(e) => {
                                e.preventDefault();
                                const input = (e.currentTarget.elements as any).noteInput as HTMLInputElement;
                                const text = input.value.trim();
                                if (!text) return;
                                const updated = [{ id: Date.now(), text, time: new Date().toLocaleString() }, ...staffNotes];
                                setStaffNotes(updated);
                                localStorage.setItem(CARE_STAFF_NOTES_STORAGE_KEY, JSON.stringify(updated));
                                input.value = '';
                            }} className="flex gap-2">
                                <input name="noteInput" placeholder="Quick note..." className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400 transition-all" />
                                <button type="submit" aria-label="Add note" className="px-3 py-2 bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-xl text-xs font-bold hover:shadow-lg hover:shadow-purple-200 transition-all">
                                    <Plus size={16} />
                                </button>
                            </form>

                            {staffNotes.length === 0 ? (
                                <p className="text-center text-gray-400 text-xs py-6">No notes yet. Jot down reminders, shift handover info, or quick memos.</p>
                            ) : (
                                <div className="space-y-2 max-h-[280px] overflow-y-auto">
                                    {staffNotes.map(note => (
                                        <div key={note.id} className="flex gap-2 p-3 rounded-xl bg-gray-50/80 group hover:bg-yellow-50/50 transition-colors">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs text-gray-800 leading-relaxed">{note.text}</p>
                                                <p className="text-[10px] text-gray-400 mt-1">{note.time}</p>
                                            </div>
                                            <button type="button" aria-label="Delete note" onClick={() => {
                                                const updated = staffNotes.filter(n => n.id !== note.id);
                                                setStaffNotes(updated);
                                                localStorage.setItem(CARE_STAFF_NOTES_STORAGE_KEY, JSON.stringify(updated));
                                            }} className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all flex-shrink-0 self-start">
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </Modal>
        </>
    );
}
