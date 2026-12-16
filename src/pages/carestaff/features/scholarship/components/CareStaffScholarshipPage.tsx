import { useEffect, useMemo, useState } from 'react';
import { Plus, XCircle, Download, RefreshCw, Edit, Award, Users, Search, X, ChevronDown, ChevronUp } from '../../../../../components/icons/solarIcons';
import { Button } from '../../../../../components/ui/Button';
import { CareUnifiedList, CareUnifiedListRow, useCareFitPageSize } from '../../../components/CareUnifiedList';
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
                    <span aria-hidden="true" className="md:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-[#0c2348] border border-slate-200/80">
                        <Plus size={16} />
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

const ScholarshipDetailModal = ({
    scholarship,
    isActiveSection = true,
    onViewApplicants,
    onExportApplicants,
    onEdit,
    onClose
}: any) => (
    <div className="absolute inset-x-0 bottom-0 top-[4.25rem] max-md:top-0 z-20 flex bg-slate-950/30 p-1.5 backdrop-blur-[2px] sm:p-3" onClick={onClose}>
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl animate-scale-in" onClick={(event) => event.stopPropagation()}>
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-4 py-3.5 md:px-6 md:py-5">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-base md:text-lg text-slate-900">{scholarship.title}</h3>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider border ${isActiveSection
                                ? 'border-emerald-200/80 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-slate-100 text-slate-600'
                            }`}>
                            {isActiveSection ? 'Open' : 'Closed'}
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                        Deadline: {scholarship.deadline ? new Date(scholarship.deadline).toLocaleDateString() : 'N/A'}
                    </p>
                </div>
                <Button variant="ghost" size="sm" aria-label="Close scholarship details" onClick={onClose}>
                    <XCircle className="text-slate-400 hover:text-slate-600" />
                </Button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 md:px-6 md:py-5">
                <section className="rounded-2xl border border-slate-200/80 bg-slate-50/55 p-4 md:p-5">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Description</h4>
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{scholarship.description || 'No description provided.'}</p>
                </section>
                <section className="rounded-2xl border border-slate-200/80 bg-slate-50/55 p-4 md:p-5">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Requirements</h4>
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{scholarship.requirements || 'No requirements listed.'}</p>
                </section>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-3.5 md:px-6 md:py-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" size="sm" className="!rounded-xl" leftIcon={<Users size={14} />} onClick={onViewApplicants}>
                        View Applicants
                    </Button>
                    <Button variant="secondary" size="sm" className="!rounded-xl !text-emerald-700 !border-emerald-200 hover:!bg-emerald-50" leftIcon={<Download size={14} />} onClick={onExportApplicants}>
                        Export
                    </Button>
                    {isActiveSection && (
                        <Button variant="primary" size="sm" className="!rounded-xl !bg-[#0c2348] hover:!bg-[#143263]" leftIcon={<Edit size={14} />} onClick={onEdit}>
                            Edit
                        </Button>
                    )}
                </div>
                <Button variant="secondary" size="sm" className="!rounded-xl ml-auto" onClick={onClose}>Close</Button>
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
    const [localDetailScholarship, setLocalDetailScholarship] = useState<any>(null);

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

    const { pageSize: scholarshipsPageSize, onFitPageSize: onFitScholarshipsPageSize } = useCareFitPageSize(SCHOLARSHIPS_PAGE_SIZE, currentPage, setCurrentPage);
    const totalFiltered = filteredScholarships.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / scholarshipsPageSize));
    const safePage = Math.min(currentPage, totalPages);
    const pagedScholarships = filteredScholarships.slice(
        (safePage - 1) * scholarshipsPageSize,
        safePage * scholarshipsPageSize
    );
    const activeDetailScholarship = detailScholarship || localDetailScholarship;
    const openDetailScholarship = (item: any) => {
        setLocalDetailScholarship(item);
        setDetailScholarship(item);
    };
    const closeDetailScholarship = () => {
        setLocalDetailScholarship(null);
        setDetailScholarship(null);
    };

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
                className="rounded-xl md:rounded-3xl p-3 sm:p-5 md:p-6 text-white shadow-md border border-white/10 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-4 shrink-0"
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

            {/* Unified Search + Pill Tabs Toolbar Card */}
            <div className="bg-white rounded-xl md:rounded-3xl border border-slate-200/85 p-2 md:px-4 md:py-2.5 shadow-2xs flex flex-col md:flex-row md:items-center md:justify-between gap-2 shrink-0">
                {/* Pill Tabs Toolbar */}
                <div className="grid grid-cols-2 md:flex items-center gap-1.5 md:gap-2" role="tablist" aria-label="Scholarship status">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={section === 'active'}
                        aria-label={`Active (${parsedScholarships.length})`}
                        className={`inline-flex items-center justify-center md:justify-start rounded-lg md:rounded-full px-3 py-1.5 md:px-4 md:py-1.5 text-[11px] md:text-xs transition-all cursor-pointer ${section === 'active'
                                ? 'bg-[#0c2348] text-white shadow-xs border border-[#0c2348] font-bold'
                                : 'bg-slate-50/80 md:bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200 font-semibold'
                            }`}
                        onClick={() => setSection('active')}
                    >
                        <span>Active</span>
                        <span
                            className={`ml-1.5 rounded-full px-1.5 md:px-2 py-0.5 text-[10px] md:text-[11px] font-bold ${section === 'active' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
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
                        className={`inline-flex items-center justify-center md:justify-start rounded-lg md:rounded-full px-3 py-1.5 md:px-4 md:py-1.5 text-[11px] md:text-xs transition-all cursor-pointer ${section === 'closed'
                                ? 'bg-[#0c2348] text-white shadow-xs border border-[#0c2348] font-bold'
                                : 'bg-slate-50/80 md:bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200 font-semibold'
                            }`}
                        onClick={() => setSection('closed')}
                    >
                        <span>Closed</span>
                        <span
                            className={`ml-1.5 rounded-full px-1.5 md:px-2 py-0.5 text-[10px] md:text-[11px] font-bold ${section === 'closed' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                                }`}
                        >
                            {parsedClosedScholarships.length}
                        </span>
                    </button>
                </div>

                {/* Search + Total Counter */}
                <div className="flex items-center justify-between gap-2 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64 min-w-0">
                        <Search size={13} className="pointer-events-none absolute left-2.5 md:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={mobileSearchTerm}
                            onChange={(e) => setMobileSearchTerm(e.target.value)}
                            placeholder="Search scholarship title or requirements..."
                            aria-label="Search scholarships"
                            className="w-full rounded-lg md:rounded-full border border-slate-200 bg-slate-50/70 md:bg-white pl-7 md:pl-9 pr-6 md:pr-8 py-1 md:py-1.5 text-[11px] md:text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                        />
                        {mobileSearchTerm && (
                            <button
                                type="button"
                                onClick={() => setMobileSearchTerm('')}
                                aria-label="Clear search"
                                className="absolute right-2 md:right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                                <X size={12} />
                            </button>
                        )}
                    </div>
                    <span className="rounded-lg md:rounded-full bg-slate-100/90 border border-slate-200/80 px-2.5 md:px-3 py-1 text-[10.5px] md:text-xs font-bold text-[#0c2348] shrink-0 tabular-nums">
                        Total: {totalProgramsCount}
                    </span>
                </div>
            </div>

            {/* Unified Headerless Stacked Row List Card */}
            <section
                role="tabpanel"
                aria-label={`${section === 'active' ? 'Active' : 'Closed'} scholarships`}
                className="flex min-h-0 flex-1 flex-col"
            >
                <CareUnifiedList
                    ariaLabel={`${section === 'active' ? 'Active' : 'Closed'} scholarships list`}
                    onFitPageSize={onFitScholarshipsPageSize}
                    columns={[
                        { key: 'title', label: 'Scholarship Program' },
                        { key: 'mode', label: 'Application Mode' },
                        { key: 'deadline', label: 'Deadline' },
                        { key: 'status', label: 'Status', align: 'right' }
                    ]}
                    isLoading={loading}
                    loadingText="Loading scholarships..."
                    isEmpty={filteredScholarships.length === 0}
                    emptyIcon={<Award size={22} />}
                    emptyTitle={section === 'active' ? 'No active scholarships found.' : 'No closed scholarships found.'}
                    emptyHint={section === 'active' ? 'Click "Add Scholarship" to create one.' : 'Closed scholarships will appear here.'}
                    mobileHeader={(
                        <div className="flex md:hidden items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 bg-slate-50/40 shrink-0">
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
                    )}
                    pagination={{
                        page: safePage,
                        pageSize: scholarshipsPageSize,
                        total: totalFiltered,
                        itemLabel: 'scholarships',
                        disabled: isRefreshingData,
                        onPageChange: setCurrentPage
                    }}
                >
                    {pagedScholarships.map((s: any) => (
                        <CareUnifiedListRow
                            key={s.id}
                            onClick={() => openDetailScholarship(s)}
                            leading={<Award size={16} />}
                            cells={[
                                { content: s.title },
                                {
                                    content: s.application_method === 'external' ? 'External Application Link' : 'Portal Application',
                                    mobileLabel: 'Mode',
                                    className: 'whitespace-nowrap'
                                },
                                {
                                    content: s.deadline ? new Date(s.deadline).toLocaleDateString() : 'N/A',
                                    mobileLabel: 'Deadline',
                                    className: 'whitespace-nowrap tabular-nums'
                                },
                                {
                                    content:
                                        section === 'closed' ? (
                                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                                                Closed
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                                                Open
                                            </span>
                                        ),
                                    isStatus: true,
                                    align: 'right'
                                }
                            ]}
                        />
                    ))}
                </CareUnifiedList>
            </section>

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

            {activeDetailScholarship && (
                <ScholarshipDetailModal
                    scholarship={activeDetailScholarship}
                    isActiveSection={section === 'active'}
                    onViewApplicants={() => {
                        const target = activeDetailScholarship;
                        closeDetailScholarship();
                        handleViewApplicants(target);
                    }}
                    onExportApplicants={() => handleExportApplicantsForScholarship(activeDetailScholarship)}
                    onEdit={() => {
                        const target = activeDetailScholarship;
                        closeDetailScholarship();
                        openEditScholarship(target);
                    }}
                    onClose={closeDetailScholarship}
                />
            )}
        </div>
    );
};

export default CareStaffScholarshipPage;
