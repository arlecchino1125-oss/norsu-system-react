import { useEffect, useMemo, useState } from 'react';
import { Plus, XCircle, Download, RefreshCw, Edit, User, Users, Search, X, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Calendar } from 'lucide-react';
import { Button } from '../../../../../components/ui/Button';
import { useCareStaffScholarship } from '../hooks/useCareStaffScholarship';
import type { CareStaffScholarshipPageProps } from '../hooks/useCareStaffScholarship';

const SCHOLARSHIPS_PAGE_SIZE = 10;

const EMPTY_SCHOLARSHIP_FORM = {
    title: '',
    description: '',
    requirements: '',
    deadline: '',
    application_method: 'portal',
    application_url: '',
    is_active: true,
    send_push_notification: true
};

const ScholarshipFormModal = ({ isEditing, loading, form, setForm, onClose, onSave }: any) => (
    <div className="absolute inset-x-0 bottom-0 top-[4.25rem] max-md:top-0 z-20 flex bg-slate-950/30 p-1.5 backdrop-blur-[2px] sm:p-3">
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl animate-scale-in">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-3.5 py-2.5 md:px-6 md:py-5 gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                    <span aria-hidden="true" className="md:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600 border border-purple-100">
                        <Plus size={16} className="stroke-[2.5]" />
                    </span>
                    <div className="min-w-0">
                        <h3 className="font-extrabold md:font-bold text-sm md:text-lg text-slate-900 truncate">{isEditing ? 'Edit Scholarship' : 'Add New Scholarship'}</h3>
                        <p className="md:hidden text-[10.5px] font-medium text-slate-500 truncate">
                            Configure program details, eligibility, and deadline.
                        </p>
                    </div>
                </div>
                <Button variant="ghost" size="sm" aria-label="Close scholarship form" onClick={onClose}>
                    <XCircle className="text-gray-400 hover:text-gray-600" />
                </Button>
            </div>
            <div className="min-h-0 flex-1 space-y-2.5 md:space-y-4 overflow-y-auto px-3.5 py-3 md:px-6 md:py-5">
                <div>
                    <label htmlFor="scholarship-title" className="block text-[11px] md:text-xs font-bold text-slate-600 md:text-gray-500 mb-1">Scholarship Title</label>
                    <input
                        id="scholarship-title"
                        className="w-full border border-slate-200 md:border-gray-200 bg-slate-50/60 md:bg-white rounded-xl md:rounded-lg px-3 py-1.5 md:p-2 text-xs md:text-sm font-medium md:font-normal text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                        value={form.title}
                        onChange={e => setForm({ ...form, title: e.target.value })}
                        placeholder="e.g. Academic Excellence 2026"
                    />
                </div>
                <div>
                    <label htmlFor="scholarship-description" className="mb-1 block text-[11px] md:text-xs font-bold text-slate-600 md:text-gray-500">Description</label>
                    <textarea
                        id="scholarship-description"
                        className="w-full h-32 md:h-auto resize-y rounded-xl md:rounded-lg border border-slate-200 md:border-gray-200 bg-slate-50/60 md:bg-white px-3 py-2 md:px-3 md:py-2.5 text-xs md:text-sm leading-relaxed md:leading-6 text-gray-800 outline-none transition-colors placeholder:text-slate-400 md:placeholder:text-gray-500 focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                        rows={8}
                        value={form.description}
                        onChange={e => setForm({ ...form, description: e.target.value })}
                        placeholder="Overview..."
                    />
                </div>
                <div>
                    <label htmlFor="scholarship-requirements" className="mb-1 block text-[11px] md:text-xs font-bold text-slate-600 md:text-gray-500">Requirements</label>
                    <textarea
                        id="scholarship-requirements"
                        className="w-full h-32 md:h-auto resize-y rounded-xl md:rounded-lg border border-slate-200 md:border-gray-200 bg-slate-50/60 md:bg-white px-3 py-2 md:px-3 md:py-2.5 text-xs md:text-sm leading-relaxed md:leading-6 text-gray-800 outline-none transition-colors placeholder:text-slate-400 md:placeholder:text-gray-500 focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                        rows={8}
                        value={form.requirements}
                        onChange={e => setForm({ ...form, requirements: e.target.value })}
                        placeholder="List requirements..."
                    />
                </div>

                <div className="grid grid-cols-2 gap-2.5 md:block md:space-y-4">
                    <div>
                        <label htmlFor="scholarship-deadline" className="block text-[11px] md:text-xs font-bold text-slate-600 md:text-gray-500 mb-1">Deadline</label>
                        <input
                            id="scholarship-deadline"
                            type="date"
                            className="w-full border border-slate-200 md:border-gray-200 bg-slate-50/60 md:bg-white rounded-xl md:rounded-lg px-2.5 py-1.5 md:p-2 text-xs md:text-sm font-medium md:font-normal text-slate-800 focus:bg-white focus:border-purple-500 focus:outline-none"
                            value={form.deadline}
                            onChange={e => setForm({ ...form, deadline: e.target.value })}
                        />
                    </div>

                    <div>
                        <label htmlFor="scholarship-application-method" className="block text-[11px] md:text-xs font-bold text-slate-600 md:text-gray-500 mb-1">Application Method</label>
                        <select
                            id="scholarship-application-method"
                            className="w-full border border-slate-200 md:border-gray-200 rounded-xl md:rounded-lg px-2.5 py-1.5 md:p-2 text-xs md:text-sm font-medium md:font-normal text-slate-800 bg-slate-50/60 md:bg-white focus:bg-white focus:border-purple-500 focus:outline-none"
                            value={form.application_method || 'portal'}
                            onChange={e => setForm({ ...form, application_method: e.target.value })}
                        >
                            <option value="portal">Apply Through Portal</option>
                            <option value="external_link">External Link</option>
                            <option value="express_interest">Express Interest / Reservation</option>
                        </select>
                    </div>
                </div>

                {form.application_method === 'external_link' && (
                    <div>
                        <label htmlFor="scholarship-application-url" className="block text-[11px] md:text-xs font-bold text-slate-600 md:text-gray-500 mb-1">Application URL</label>
                        <input
                            id="scholarship-application-url"
                            type="url"
                            className="w-full border border-slate-200 md:border-gray-200 bg-slate-50/60 md:bg-white rounded-xl md:rounded-lg px-3 py-1.5 md:p-2 text-xs md:text-sm"
                            value={form.application_url || ''}
                            onChange={e => setForm({ ...form, application_url: e.target.value })}
                            placeholder="https://example.com/apply"
                        />
                    </div>
                )}

                {isEditing ? (
                    <div>
                        <label htmlFor="scholarship-status" className="block text-[11px] md:text-xs font-bold text-slate-600 md:text-gray-500 mb-1">Status</label>
                        <select
                            id="scholarship-status"
                            className="w-full border border-slate-200 md:border-gray-200 rounded-xl md:rounded-lg px-3 py-1.5 md:p-2 text-xs md:text-sm bg-slate-50/60 md:bg-white"
                            value={form.is_active === false ? 'closed' : 'open'}
                            onChange={e => setForm({ ...form, is_active: e.target.value === 'open' })}
                        >
                            <option value="open">Open (Visible to Students)</option>
                            <option value="closed">Closed (Hidden from Students)</option>
                        </select>
                    </div>
                ) : (
                    <label htmlFor="scholarship-send-push" className="flex min-h-[38px] md:min-h-[44px] cursor-pointer select-none items-center gap-2.5 rounded-xl border border-purple-200/70 md:border-gray-200 bg-purple-50/40 md:bg-white px-3 py-2 md:py-2.5 text-xs md:text-sm font-medium text-slate-700 md:text-gray-700 transition-colors hover:border-gray-300">
                        <input
                            id="scholarship-send-push"
                            type="checkbox"
                            checked={form.send_push_notification !== false}
                            onChange={e => setForm({ ...form, send_push_notification: e.target.checked })}
                            className="h-4 w-4 cursor-pointer rounded border-gray-300 text-purple-600 focus:ring-purple-500 shrink-0"
                        />
                        <span className="leading-snug">Send push notification to Public Hub subscribers</span>
                    </label>
                )}
            </div>
            <div className="shrink-0 border-t border-slate-100 bg-slate-50/80 md:bg-slate-50/50 px-3.5 py-2.5 pr-14 md:px-6 md:py-4 flex items-center gap-2">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    className="md:hidden inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 shrink-0"
                >
                    Cancel
                </button>
                <Button variant="primary" size="lg" className="w-full max-md:py-2 max-md:text-xs max-md:rounded-xl" isLoading={loading} onClick={onSave} disabled={loading}>
                    {isEditing ? 'Save Changes' : 'Post Scholarship'}
                </Button>
            </div>
        </div>
    </div>
);

const ApplicantsModal = ({ scholarship, loading, error, applicants, getStudentFullName, onExport, onClose }: any) => (
    <div className="absolute inset-x-0 bottom-0 top-[4.25rem] max-md:top-0 z-20 flex bg-slate-950/30 p-1.5 backdrop-blur-[2px] sm:p-3">
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl animate-scale-in">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-3.5 md:px-6 md:py-5 gap-2">
                <div className="min-w-0">
                    <h3 className="font-bold text-base md:text-lg truncate">Applicants List</h3>
                    <p className="text-xs text-gray-500 truncate">{scholarship.title}</p>
                </div>
                <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
                    <Button variant="ghost" size="sm" className="bg-green-50 text-green-700 hover:bg-green-100" leftIcon={<Download size={14} />} onClick={onExport}>Export Excel</Button>
                    <Button variant="ghost" size="sm" aria-label="Close scholarship applicants" onClick={onClose}><XCircle className="text-gray-400 hover:text-gray-600" /></Button>
                </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
                {loading ? (
                    <div className="text-center py-12 text-gray-400">Loading applicants...</div>
                ) : error ? (
                    <div className="text-center py-12 text-red-500">{error}</div>
                ) : applicants.length === 0 ? <div className="text-center py-12 text-gray-400">No applicants yet.</div> : (
                    <table className="block md:table w-full text-left text-sm">
                        <thead className="hidden md:table-header-group bg-gray-50 text-xs uppercase text-gray-500 sticky top-0"><tr><th className="px-6 py-3">Student Name</th><th className="px-6 py-3">Course &amp; Year</th><th className="px-6 py-3">Contact</th><th className="px-6 py-3">Date Applied</th></tr></thead>
                        <tbody className="block md:table-row-group p-2.5 md:p-0 space-y-2 md:space-y-0 md:divide-y md:divide-gray-100">
                            {applicants.map((app: any) => (
                                <tr key={app.id} className="block md:table-row rounded-xl md:rounded-none border border-slate-200/80 md:border-0 bg-white p-3 md:p-0 shadow-2xs md:shadow-none hover:bg-gray-50">
                                    <td className="block md:table-cell p-0 md:px-6 md:py-3">
                                        <p className="font-bold text-gray-900">{getStudentFullName(app)}</p>
                                        <p className="text-xs text-gray-500">{app.student?.email || '-'}</p>
                                    </td>
                                    <td className="block md:table-cell p-0 mt-1.5 md:mt-0 md:px-6 md:py-3 text-xs md:text-sm text-gray-600">
                                        {`${app.student?.course || ''}${app.student?.course && app.student?.year_level ? ' - ' : ''}${app.student?.year_level || ''}` || '-'}
                                    </td>
                                    <td className="block md:table-cell p-0 mt-1 md:mt-0 md:px-6 md:py-3 text-xs md:text-sm text-gray-600">
                                        {app.student?.mobile || '-'}
                                    </td>
                                    <td className="block md:table-cell p-0 mt-1.5 pt-1.5 border-t border-slate-100 md:border-0 md:mt-0 md:pt-0 md:px-6 md:py-3 text-[11px] md:text-sm text-gray-500">
                                        {new Date(app.created_at).toLocaleDateString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    </div>
);

const ScholarshipDetailModal = ({ scholarship, onEdit, onClose }: any) => (
    <div className="absolute inset-x-0 bottom-0 top-[4.25rem] max-md:top-0 z-20 flex bg-slate-950/30 p-1.5 backdrop-blur-[2px] sm:p-3" onClick={onClose}>
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl animate-scale-in" onClick={(event) => event.stopPropagation()}>
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-4 py-3.5 md:px-6 md:py-5">
                <div>
                    <h3 className="font-bold text-base md:text-lg text-gray-900">{scholarship.title}</h3>
                    <p className="text-xs text-gray-500 mt-1">Deadline: {scholarship.deadline ? new Date(scholarship.deadline).toLocaleDateString() : 'N/A'}</p>
                </div>
                <Button variant="ghost" size="sm" aria-label="Close scholarship details" onClick={onClose}><XCircle className="text-gray-400 hover:text-gray-600" /></Button>
            </div>
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4 md:px-6 md:py-5">
                <section>
                    <h4 className="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">Description</h4>
                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{scholarship.description || 'No description provided.'}</p>
                </section>
                <section>
                    <h4 className="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">Requirements</h4>
                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{scholarship.requirements || 'No requirements listed.'}</p>
                </section>
            </div>
            <div className="flex shrink-0 items-center justify-between border-t border-slate-100 bg-slate-50/50 px-4 py-3.5 md:px-6 md:py-4">
                <Button variant="primary" onClick={onEdit}>
                    Edit Scholarship
                </Button>
                <Button variant="secondary" onClick={onClose}>Close</Button>
            </div>
        </div>
    </div>
);

const CareStaffScholarshipPage = ({ functions }: CareStaffScholarshipPageProps) => {
    const {
        loading,
        isRefreshingData,
        isEditing,
        setIsEditing,
        parsedScholarships,
        parsedClosedScholarships,
        showScholarshipModal,
        setShowScholarshipModal,
        showApplicantModal,
        setShowApplicantModal,
        applicantsLoading,
        applicantsError,
        scholarshipForm,
        setScholarshipForm,
        applicantsList,
        selectedScholarship,
        detailScholarship,
        setDetailScholarship,
        handleSaveScholarship,
        handleViewApplicants,
        handleRefreshData,
        getStudentFullName,
        handleExportApplicants,
        handleExportApplicantsForScholarship
    } = useCareStaffScholarship({ functions });
    const [section, setSection] = useState<'active' | 'closed'>('active');
    const [mobileSearchTerm, setMobileSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [isMobileHeroSummaryOpen, setIsMobileHeroSummaryOpen] = useState(false);

    const visibleScholarships = section === 'active' ? parsedScholarships : parsedClosedScholarships;
    const totalProgramsCount = parsedScholarships.length + parsedClosedScholarships.length;
    const normalizedSearch = mobileSearchTerm.trim().toLowerCase();

    const filteredScholarships = useMemo(() => {
        if (!normalizedSearch) return visibleScholarships;
        return visibleScholarships.filter((s: any) => {
            const haystack = [
                s?.title,
                s?.description,
                s?.requirements,
                s?.application_method,
                s?.deadline
            ].map((val) => String(val || '')).join(' ').toLowerCase();
            return haystack.includes(normalizedSearch);
        });
    }, [visibleScholarships, normalizedSearch]);

    useEffect(() => {
        setCurrentPage(1);
    }, [section, normalizedSearch]);

    const totalFiltered = filteredScholarships.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / SCHOLARSHIPS_PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const startItem = totalFiltered === 0 ? 0 : (safePage - 1) * SCHOLARSHIPS_PAGE_SIZE + 1;
    const endItem = Math.min(safePage * SCHOLARSHIPS_PAGE_SIZE, totalFiltered);

    const openAddScholarship = () => {
        setIsEditing(false);
        setScholarshipForm({ ...EMPTY_SCHOLARSHIP_FORM });
        setShowScholarshipModal(true);
    };

    const openEditScholarship = (scholarship: any) => {
        setIsEditing(true);
        setScholarshipForm(scholarship);
        setShowScholarshipModal(true);
    };

    const closeScholarshipForm = () => {
        setShowScholarshipModal(false);
        setIsEditing(false);
        setScholarshipForm({ ...EMPTY_SCHOLARSHIP_FORM });
    };

    return (
        <div className="relative flex h-full min-h-0 w-full min-w-0 flex-col gap-2 md:gap-4 animate-fade-in">
            {/* Header Banner (Dark Gradient) */}
            <div
                style={{ background: 'linear-gradient(135deg, #0b1d3a 0%, #1e3a8a 100%)' }}
                className="rounded-xl md:rounded-3xl p-3 sm:p-5 md:p-6 text-white shadow-md border border-purple-900/40 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-4 shrink-0"
            >
                <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                        <h1 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white truncate">Scholarship Management</h1>
                        <p className="mt-0.5 md:mt-1 text-[11px] md:text-sm font-medium text-purple-300/70 line-clamp-1 md:line-clamp-none">Manage active scholarships and view applicants.</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsMobileHeroSummaryOpen((prev) => !prev)}
                        aria-expanded={isMobileHeroSummaryOpen}
                        aria-label="Toggle scholarship summary"
                        className="md:hidden inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 px-2.5 py-1 text-[10.5px] font-bold text-white shrink-0 transition"
                    >
                        <span>{parsedScholarships.length} Active</span>
                        {isMobileHeroSummaryOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                </div>

                {/* Mobile Collapsible Breakdown Drawer (Default Minimized) */}
                {isMobileHeroSummaryOpen && (
                    <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-white/10 md:hidden animate-fade-in">
                        <button
                            type="button"
                            onClick={() => setSection('active')}
                            className="rounded-lg bg-white/10 border border-white/10 px-2.5 py-1.5 text-left hover:bg-white/15 transition"
                        >
                            <p className="text-[9px] font-bold uppercase tracking-wider text-purple-200 truncate">Total Programs</p>
                            <p className="text-xs font-black text-white leading-tight mt-0.5">{totalProgramsCount}</p>
                        </button>
                        <button
                            type="button"
                            onClick={() => setSection('active')}
                            className="rounded-lg bg-white/10 border border-white/10 px-2.5 py-1.5 text-left hover:bg-white/15 transition"
                        >
                            <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-300 truncate">Active Open</p>
                            <p className="text-xs font-black text-white leading-tight mt-0.5">{parsedScholarships.length}</p>
                        </button>
                        <button
                            type="button"
                            onClick={() => setSection('closed')}
                            className="rounded-lg bg-white/10 border border-white/10 px-2.5 py-1.5 text-left hover:bg-white/15 transition"
                        >
                            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-300 truncate">Closed</p>
                            <p className="text-xs font-black text-white leading-tight mt-0.5">{parsedClosedScholarships.length}</p>
                        </button>
                    </div>
                )}

                <div className="flex items-center gap-2 md:gap-2.5 flex-wrap w-full md:w-auto">
                    <button
                        type="button"
                        onClick={handleRefreshData}
                        disabled={isRefreshingData}
                        className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur-sm transition-all duration-200 hover:shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                        <RefreshCw size={14} className={isRefreshingData ? 'animate-spin' : ''} />
                        <span>{isRefreshingData ? 'Refreshing...' : 'Refresh Data'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={openAddScholarship}
                        className="inline-flex w-full md:w-auto justify-center items-center gap-1.5 px-3 py-1.5 md:px-3.5 md:py-2 rounded-lg md:rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-[11px] md:text-xs font-bold shadow-sm transition-all duration-200 hover:shadow-md cursor-pointer"
                    >
                        <Plus size={14} className="stroke-[2.5]" />
                        <span>Add Scholarship</span>
                    </button>
                </div>
            </div>

            {/* Unified Mobile Search + Pill Tabs Toolbar (Card on Mobile, Bare Pill Tabs on Desktop) */}
            <div className="bg-white md:bg-transparent rounded-xl md:rounded-none border border-slate-200/80 md:border-0 p-2 md:p-0 shadow-xs md:shadow-none flex flex-col gap-2 shrink-0">
                {/* Mobile Search + Total Counter Row */}
                <div className="flex md:hidden items-center justify-between gap-1.5 w-full">
                    <div className="relative flex-1 min-w-0">
                        <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={mobileSearchTerm}
                            onChange={(e) => setMobileSearchTerm(e.target.value)}
                            placeholder="Search scholarship title or requirements..."
                            aria-label="Search scholarships"
                            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-7 pr-6 py-1 text-[11px] font-medium text-slate-800 placeholder:text-slate-400 focus:border-purple-400 focus:bg-white focus:outline-none"
                        />
                        {mobileSearchTerm && (
                            <button
                                type="button"
                                onClick={() => setMobileSearchTerm('')}
                                aria-label="Clear search"
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                                <X size={12} />
                            </button>
                        )}
                    </div>
                    <span className="rounded-lg bg-purple-50/80 border border-purple-200/60 px-2.5 py-1 text-[10.5px] font-bold text-purple-700 shrink-0">
                        Total: {totalProgramsCount}
                    </span>
                </div>

                {/* Pill Tabs Toolbar */}
                <div className="grid grid-cols-2 md:flex items-center gap-1.5 md:gap-2.5" role="tablist" aria-label="Scholarship status">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={section === 'active'}
                        aria-label={`Active (${parsedScholarships.length})`}
                        className={`inline-flex items-center justify-center md:justify-start rounded-lg md:rounded-full px-3 py-1.5 md:px-4 md:py-1.5 text-[11px] md:text-xs transition-all cursor-pointer ${
                            section === 'active'
                                ? 'bg-purple-600 text-white shadow-sm border border-purple-600 font-bold'
                                : 'bg-slate-50/80 md:bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 font-semibold'
                        }`}
                        onClick={() => setSection('active')}
                    >
                        <span>Active</span>
                        <span
                            className={`ml-1.5 rounded-full px-1.5 md:px-2 py-0.5 text-[10px] md:text-[11px] font-bold ${
                                section === 'active' ? 'bg-purple-700 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                        >
                            {parsedScholarships.length}
                        </span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={section === 'closed'}
                        aria-label={`Closed (${parsedClosedScholarships.length})`}
                        className={`inline-flex items-center justify-center md:justify-start rounded-lg md:rounded-full px-3 py-1.5 md:px-4 md:py-1.5 text-[11px] md:text-xs transition-all cursor-pointer ${
                            section === 'closed'
                                ? 'bg-purple-600 text-white shadow-sm border border-purple-600 font-bold'
                                : 'bg-slate-50/80 md:bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 font-semibold'
                        }`}
                        onClick={() => setSection('closed')}
                    >
                        <span>Closed</span>
                        <span
                            className={`ml-1.5 rounded-full px-1.5 md:px-2 py-0.5 text-[10px] md:text-[11px] font-bold ${
                                section === 'closed' ? 'bg-purple-700 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                        >
                            {parsedClosedScholarships.length}
                        </span>
                    </button>
                </div>
            </div>

            {/* Mobile Section Header with Active Category & Tinted Quick Counters */}
            <div className="flex md:hidden items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200/80 bg-white shadow-2xs shrink-0">
                <div className="min-w-0">
                    <h2 className="text-xs font-extrabold text-slate-900 truncate">
                        {section === 'active' ? 'Active Scholarships' : 'Closed Scholarships'}
                    </h2>
                    <p className="text-[10px] font-medium text-slate-500">
                        {totalFiltered} {totalFiltered === 1 ? 'scholarship' : 'scholarships'} shown
                    </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                    <div className="rounded-lg border border-emerald-200/80 bg-[#ecfdf5] px-2 py-0.5 text-center min-w-[52px]">
                        <span className="block text-[8px] font-extrabold uppercase tracking-wider text-emerald-600">Accepting</span>
                        <span className="block text-[11px] font-black text-emerald-800 leading-tight">{parsedScholarships.length}</span>
                    </div>
                    <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-center min-w-[52px]">
                        <span className="block text-[8px] font-extrabold uppercase tracking-wider text-slate-500">Ended</span>
                        <span className="block text-[11px] font-black text-slate-700 leading-tight">{parsedClosedScholarships.length}</span>
                    </div>
                </div>
            </div>

            {/* Content Area */}
            <section
                role="tabpanel"
                aria-label={`${section === 'active' ? 'Active' : 'Closed'} scholarships`}
                className="flex-1 min-h-0 overflow-y-auto md:overflow-visible rounded-xl md:rounded-none border border-slate-200/80 md:border-0 bg-white md:bg-transparent p-2 md:p-0 shadow-2xs md:shadow-none"
            >
                {filteredScholarships.length === 0 ? (
                    <div className="rounded-xl md:rounded-3xl border border-dashed border-gray-200 bg-white/60 p-8 md:p-16 min-h-[260px] md:min-h-[380px] flex flex-col items-center justify-center text-center">
                        <div className="w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-400 mb-3 md:mb-4 shadow-xs">
                            <User size={22} className="text-purple-400 stroke-[1.5]" />
                        </div>
                        <p className="font-bold text-xs md:text-sm text-gray-800">
                            {section === 'active' ? 'No active scholarships found.' : 'No closed scholarships found.'}
                        </p>
                        <p className="text-[11px] md:text-xs text-gray-400 mt-1">
                            {section === 'active' ? 'Click "Add Scholarship" to create one.' : 'Closed scholarships will appear here.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-5">
                        {filteredScholarships.map((s: any, index: number) => {
                            const isVisibleOnMobilePage = index >= (safePage - 1) * SCHOLARSHIPS_PAGE_SIZE && index < safePage * SCHOLARSHIPS_PAGE_SIZE;
                            return (
                                <div
                                    key={s.id}
                                    onClick={() => setDetailScholarship(s)}
                                    className={`${isVisibleOnMobilePage ? 'flex' : 'hidden md:flex'} bg-white rounded-xl md:rounded-3xl border border-slate-200/80 p-3.5 md:p-5 shadow-xs flex-col justify-between hover:shadow-md hover:border-purple-200/60 transition-all duration-200 cursor-pointer min-h-0 md:min-h-[190px]`}
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2.5 md:gap-3">
                                            <div className="w-8 h-8 md:w-9 md:h-9 rounded-lg md:rounded-xl bg-purple-50/70 md:bg-gray-50 border border-purple-100/80 md:border-gray-100 flex items-center justify-center text-purple-500 md:text-gray-400 shrink-0">
                                                <User size={16} className="md:w-[18px] md:h-[18px] stroke-[1.75]" />
                                            </div>
                                            <div className="flex flex-row md:flex-col items-center md:items-end gap-1.5 md:gap-1 flex-wrap justify-end">
                                                {section === 'closed' ? (
                                                    <span className="rounded-full bg-gray-100 px-2 md:px-2.5 py-0.5 text-[10px] md:text-[11px] font-semibold text-gray-600">
                                                        Closed
                                                    </span>
                                                ) : (
                                                    <span className="rounded-full bg-emerald-50 border border-emerald-200/60 px-2 md:px-2.5 py-0.5 text-[10px] md:text-[11px] font-semibold text-emerald-700">
                                                        Open
                                                    </span>
                                                )}
                                                <span className="inline-flex items-center gap-1 rounded-md md:rounded-none bg-slate-50 md:bg-transparent border border-slate-200/70 md:border-0 px-1.5 py-0.5 md:p-0 text-[10.5px] md:text-xs text-slate-500 md:text-gray-400 font-medium">
                                                    <Calendar size={11} className="md:hidden text-purple-500 shrink-0" />
                                                    <span>Deadline: {s.deadline ? new Date(s.deadline).toLocaleDateString() : 'N/A'}</span>
                                                </span>
                                            </div>
                                        </div>
                                        <h3 className="font-bold text-sm md:text-[15px] text-gray-900 leading-snug line-clamp-2 md:line-clamp-3 mt-2.5 md:mt-3 mb-2 md:mb-4 hover:text-purple-600 transition-colors">
                                            {s.title}
                                        </h3>
                                        {s.description && (
                                            <p className="md:hidden text-[11px] text-slate-500 line-clamp-2 mb-2.5 leading-relaxed">
                                                {s.description}
                                            </p>
                                        )}
                                    </div>
                                    <div className="pt-2.5 md:pt-3 border-t border-gray-100/80 flex items-center justify-between gap-2 text-[11px] md:text-xs">
                                        <button
                                            type="button"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                handleViewApplicants(s);
                                            }}
                                            className="inline-flex items-center gap-1.5 rounded-lg md:rounded-none bg-purple-50/70 md:bg-transparent border border-purple-200/60 md:border-0 px-2.5 py-1 md:p-0 font-semibold md:font-medium text-purple-700 md:text-gray-500 hover:text-purple-600 transition-colors cursor-pointer"
                                        >
                                            <Users size={13} className="md:w-[14px] md:h-[14px] text-purple-500 md:text-gray-400" />
                                            <span>View Applicants</span>
                                        </button>
                                        <div className="flex items-center gap-1.5 md:gap-3">
                                            {section === 'active' && (
                                                <button
                                                    type="button"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        openEditScholarship(s);
                                                    }}
                                                    title="Edit Scholarship"
                                                    className="inline-flex items-center gap-1 rounded-lg md:rounded-none bg-slate-50 md:bg-transparent border border-slate-200/80 md:border-0 px-2 py-1 md:p-0 font-semibold md:font-medium text-purple-600 hover:text-purple-700 transition-colors cursor-pointer"
                                                >
                                                    <Edit size={12} className="md:w-[13px] md:h-[13px]" />
                                                    <span>Edit</span>
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    handleExportApplicantsForScholarship(s);
                                                }}
                                                className="inline-flex items-center gap-1 md:gap-1.5 rounded-lg md:rounded-none bg-emerald-50/70 md:bg-transparent border border-emerald-200/60 md:border-0 px-2 py-1 md:p-0 font-semibold md:font-medium text-emerald-700 md:text-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer"
                                            >
                                                <Download size={12} className="md:w-[14px] md:h-[14px] text-emerald-500" />
                                                <span>Export</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Mobile Sticky Pagination Footer (FAB-safe pr-14 on mobile, hidden on desktop) */}
            <div className="flex md:hidden sticky bottom-0 z-10 bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-xl px-3 py-2 pr-14 items-center justify-between text-[11px] text-slate-500 shrink-0 shadow-xs">
                <div>
                    Showing <span className="font-bold text-gray-900">{totalFiltered === 0 ? 0 : `${startItem}–${endItem}`}</span> of <span className="font-bold text-gray-900">{totalFiltered}</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                        disabled={isRefreshingData || safePage <= 1}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-40 transition-colors shadow-2xs cursor-pointer"
                        aria-label="Previous page"
                    >
                        <ChevronLeft size={14} />
                    </button>
                    <span className="text-[11px] font-semibold text-gray-700 px-1">
                        {safePage} / {totalPages}
                    </span>
                    <button
                        type="button"
                        onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
                        disabled={isRefreshingData || safePage >= totalPages}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-40 transition-colors shadow-2xs cursor-pointer"
                        aria-label="Next page"
                    >
                        <ChevronRight size={14} />
                    </button>
                </div>
            </div>

            {/* Modals */}
            {showScholarshipModal && (
                <ScholarshipFormModal
                    isEditing={isEditing}
                    loading={loading}
                    form={scholarshipForm}
                    setForm={setScholarshipForm}
                    onClose={closeScholarshipForm}
                    onSave={handleSaveScholarship}
                />
            )}

            {showApplicantModal && selectedScholarship && (
                <ApplicantsModal
                    scholarship={selectedScholarship}
                    loading={applicantsLoading}
                    error={applicantsError}
                    applicants={applicantsList}
                    getStudentFullName={getStudentFullName}
                    onExport={handleExportApplicants}
                    onClose={() => setShowApplicantModal(false)}
                />
            )}

            {detailScholarship && (
                <ScholarshipDetailModal
                    scholarship={detailScholarship}
                    onEdit={() => {
                        setDetailScholarship(null);
                        openEditScholarship(detailScholarship);
                    }}
                    onClose={() => setDetailScholarship(null)}
                />
            )}
        </div>
    );
};

export default CareStaffScholarshipPage;
