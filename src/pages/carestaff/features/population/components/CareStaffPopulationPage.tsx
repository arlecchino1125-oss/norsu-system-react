import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { m, AnimatePresence } from 'framer-motion';
import {
    Users, Search, Edit, Trash2, Archive,
    PieChart, List, ArrowUpDown, TrendingUp, CheckCircle2,
    Eye, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
    Download, RefreshCw, Settings, Flag, MessageSquareMore,
    Users2, X, Check, Filter, XCircle, Loader2, MoreHorizontal,
    ChevronDown, ChevronUp
} from '../../../../../components/icons/solarIcons';
import { AsyncButton } from '../../../../../components/ui/Button';
import type { CareStaffDashboardFunctions } from '../../../types';
import { useCareStaffPopulation } from '../hooks/useCareStaffPopulation';
import { ExportProgressModal } from '../../../../../components/ExportProgressModal';
import StudentEditModal from './StudentEditModal';
import ArchivedStudentsModal from './ArchivedStudentsModal';
import EnrollmentKeysModal from './EnrollmentKeysModal';
import StudentProfileModal from './StudentProfileModal';
import IdSwapModal from './IdSwapModal';
import CareStaffStudentProfileExportPage from '../../export/components/CareStaffStudentProfileExportPage';
import { STUDENT_BACKGROUND_FILTERS } from '../constants';
import { getArchivedSnapshotForSchoolYear, abbreviateCourseName } from '../utils';
import { formatShortDepartment, useCareFitRowsObserver } from '../../../components/CareUnifiedList';
import { toTitleCase } from '../../../../../utils/formatters';

interface CareStaffPopulationPageProps {
    functions: Pick<CareStaffDashboardFunctions, 'showToast'>;
    pendingProfileId?: string | null;
    onProfileOpened?: () => void;
    refreshSignal?: number;
}

const PopulationHeader = ({
    isRefreshingData, handleRefreshData, canArchiveRecords, canRestoreRecords,
    overviewLoading, populationOverview, openArchivedStudentsModal, setShowIdSwapModal,
    setShowEnrollmentModal, viewMode, setViewMode,
    canExportStudents
}: any) => {
    const [isMobileHeroExpanded, setIsMobileHeroExpanded] = useState(false);

    return (
        <m.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0a192f] rounded-xl md:rounded-3xl px-3 py-2.5 sm:p-5 md:p-6 text-white shadow-md border border-white/10 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 md:gap-4 shrink-0"
        >
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <h1 className="text-base sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white leading-tight">Student Population</h1>
                    <p className="text-purple-200/80 text-[10.5px] sm:text-xs md:text-sm mt-0.5 md:mt-1 font-medium leading-snug">
                        Comprehensive management and analytics for the student body.
                    </p>
                </div>

                {isMobileHeroExpanded && (
                    <button
                        type="button"
                        onClick={() => setIsMobileHeroExpanded(false)}
                        aria-expanded={true}
                        aria-label="Hide hero actions"
                        className="md:hidden shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-purple-100 text-[10.5px] font-semibold transition-all"
                    >
                        <span>Hide</span>
                        <ChevronUp size={12} />
                    </button>
                )}
            </div>

            {/* Mobile Collapsible Hero Actions (Default Minimized) */}
            <div className="md:hidden">
                {!isMobileHeroExpanded ? (
                    <button
                        type="button"
                        onClick={() => setIsMobileHeroExpanded(true)}
                        aria-expanded={false}
                        aria-label="Show hero actions: Refresh, Export, Archive, Swap IDs, Settings, Stats"
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-white text-[10.5px] font-semibold backdrop-blur-sm transition-all"
                    >
                        <span className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span className="inline-flex items-center gap-1 text-purple-200 shrink-0">
                                <RefreshCw size={11} />
                                <Download size={11} />
                                <Archive size={11} />
                                <ArrowUpDown size={11} />
                                <Settings size={11} className="text-purple-300" />
                                <TrendingUp size={11} />
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-purple-200 shrink-0">
                            <span>Actions</span>
                            <ChevronDown size={13} />
                        </span>
                    </button>
                ) : (
                    <div className="grid grid-cols-3 gap-1.5">
                        <button
                            type="button"
                            onClick={handleRefreshData}
                            disabled={isRefreshingData}
                            className="inline-flex items-center justify-center gap-1 min-h-8 px-1.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white text-[10.5px] sm:text-xs font-semibold backdrop-blur-sm transition-all duration-200 disabled:opacity-50"
                        >
                            <RefreshCw size={12} className={`shrink-0 ${isRefreshingData ? 'animate-spin' : ''}`} />
                            <span>Refresh</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setViewMode(viewMode === 'export' ? 'list' : 'export')}
                            disabled={!canExportStudents}
                            className={`inline-flex items-center justify-center gap-1 min-h-8 px-1.5 py-1.5 rounded-lg border text-[10.5px] sm:text-xs font-semibold backdrop-blur-sm transition-all duration-200 disabled:opacity-50 ${
                                viewMode === 'export'
                                    ? 'bg-white text-[#0a192f] border-white font-bold'
                                    : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                            }`}
                        >
                            {viewMode === 'export' ? <List size={12} className="shrink-0" /> : <Download size={12} className="shrink-0" />}
                            <span>{viewMode === 'export' ? 'Student List' : 'Export'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={openArchivedStudentsModal}
                            disabled={!(canArchiveRecords || canRestoreRecords)}
                            className="inline-flex items-center justify-center gap-1 min-h-8 px-1.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white text-[10.5px] sm:text-xs font-semibold backdrop-blur-sm transition-all duration-200 disabled:opacity-50"
                        >
                            <Archive size={12} className="shrink-0" />
                            <span>Archive ({overviewLoading ? '…' : populationOverview.archivedStudents})</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowIdSwapModal(true)}
                            className="inline-flex items-center justify-center gap-1 min-h-8 px-1.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white text-[10.5px] sm:text-xs font-semibold backdrop-blur-sm transition-all duration-200"
                        >
                            <ArrowUpDown size={12} className="shrink-0" />
                            <span>Swap IDs</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowEnrollmentModal(true)}
                            aria-label="Settings"
                            title="System Settings"
                            className="inline-flex items-center justify-center min-h-8 px-1.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white shadow-sm transition-all duration-200"
                        >
                            <Settings size={14} className="shrink-0" />
                        </button>

                        <button
                            type="button"
                            onClick={() => setViewMode(viewMode === 'stats' ? 'list' : 'stats')}
                            className="inline-flex items-center justify-center gap-1 min-h-8 px-1.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white text-[10.5px] sm:text-xs font-semibold backdrop-blur-sm transition-all duration-200"
                        >
                            {viewMode === 'stats' ? <List size={12} className="shrink-0" /> : <TrendingUp size={12} className="shrink-0" />}
                            <span>{viewMode === 'stats' ? 'List' : 'Stats'}</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Desktop Consolidated Single-Row Toolbar */}
            <div className="hidden md:flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={handleRefreshData}
                    disabled={isRefreshingData}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur-sm transition-all duration-200 disabled:opacity-50 hover:shadow-sm"
                >
                    <RefreshCw size={14} className={isRefreshingData ? 'animate-spin' : ''} />
                    <span>Refresh</span>
                </button>

                {(canArchiveRecords || canRestoreRecords) && (
                    <button
                        type="button"
                        onClick={openArchivedStudentsModal}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur-sm transition-all duration-200 hover:shadow-sm"
                    >
                        <Archive size={14} />
                        <span>Archived ({overviewLoading ? '...' : populationOverview.archivedStudents})</span>
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => setShowIdSwapModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur-sm transition-all duration-200 hover:shadow-sm"
                >
                    <ArrowUpDown size={14} />
                    <span>Swap IDs</span>
                </button>

                {canExportStudents && (
                    <button
                        type="button"
                        onClick={() => setViewMode(viewMode === 'export' ? 'list' : 'export')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold backdrop-blur-sm transition-all duration-200 hover:shadow-sm ${
                            viewMode === 'export'
                                ? 'bg-white text-[#0a192f] border-white font-bold shadow-sm'
                                : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                        }`}
                    >
                        {viewMode === 'export' ? <List size={14} /> : <Download size={14} />}
                        <span>{viewMode === 'export' ? 'Student List' : 'Export'}</span>
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => setShowEnrollmentModal(true)}
                    aria-label="System Settings"
                    title="System Settings"
                    className="inline-flex items-center justify-center p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white shadow-sm transition-all duration-200"
                >
                    <Settings size={15} />
                </button>

                <button
                    type="button"
                    onClick={() => setViewMode(viewMode === 'stats' ? 'list' : 'stats')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur-sm transition-all duration-200 hover:shadow-sm"
                >
                    {viewMode === 'stats' ? <List size={14} /> : <PieChart size={14} />}
                    <span>{viewMode === 'stats' ? 'View List' : 'View Stats'}</span>
                </button>
            </div>
        </m.div>
    );
};

const PopulationToolbar = ({
    searchTerm, setSearchTerm, overviewLoading, populationOverview,
    activeFilterCount, onOpenFilters
}: any) => (
    <m.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1, ease: 'easeOut' }}
        className="bg-white rounded-xl md:rounded-2xl border border-slate-200/70 p-2 sm:p-2.5 md:p-3 shadow-2xs flex flex-col gap-2 shrink-0"
    >
        {/* Mobile Layout: Search + Filters row */}
        <div className="flex items-center gap-1.5 md:hidden">
            <div className="relative flex-1 min-w-0">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <label htmlFor="population-search-mobile" className="sr-only">Search students by name or ID</label>
                <input
                    id="population-search-mobile"
                    type="text"
                    placeholder="Search name or ID"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 transition-all focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/10"
                />
            </div>

            <button
                type="button"
                onClick={onOpenFilters}
                className={`shrink-0 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all shadow-2xs ${activeFilterCount > 0
                    ? 'bg-purple-600 border-purple-600 text-white hover:bg-purple-700 shadow-purple-500/20'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:bg-purple-50/40'
                    }`}
            >
                <Filter size={13} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                    <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-white text-purple-700 text-[9.5px] font-extrabold">
                        {activeFilterCount}
                    </span>
                )}
            </button>
        </div>

        {/* Desktop Layout */}
        <div className="hidden md:flex flex-row items-center justify-between gap-3">
            {/* Search by Name or ID */}
            <div className="relative w-full md:w-64 lg:w-72 shrink-0">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <label htmlFor="population-search" className="sr-only">Search students by name or ID</label>
                <input
                    id="population-search"
                    type="text"
                    placeholder="Search by Name or ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs md:text-sm font-medium transition-all focus:bg-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/10"
                />
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-2 gap-2 flex-1 min-w-0 max-w-sm">
                {/* Active Students */}
                <div className="flex items-center gap-2 md:gap-2.5 px-3 py-1.5 md:py-2 rounded-xl bg-slate-50/80 border border-slate-200/80 min-w-0">
                    <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-[#0c2348] shrink-0">
                        <CheckCircle2 size={15} />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[9px] md:text-[9.5px] font-bold uppercase tracking-wider text-slate-400 truncate">ACTIVE STUDENTS</p>
                        <p className="text-sm md:text-base font-extrabold text-slate-900 leading-tight">
                            {overviewLoading ? '...' : (populationOverview.activeStudents || 0).toLocaleString()}
                        </p>
                    </div>
                </div>

                {/* Archived Students */}
                <div className="flex items-center gap-2 md:gap-2.5 px-3 py-1.5 md:py-2 rounded-xl bg-slate-50/80 border border-slate-200/80 min-w-0">
                    <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-[#0c2348] shrink-0">
                        <Archive size={15} />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[9px] md:text-[9.5px] font-bold uppercase tracking-wider text-slate-400 truncate">ARCHIVED STUDENTS</p>
                        <p className="text-sm md:text-base font-extrabold text-slate-900 leading-tight">
                            {overviewLoading ? '...' : (populationOverview.archivedStudents || 0).toLocaleString()}
                        </p>
                    </div>
                </div>
            </div>

            {/* Filter — aligned on the right (exports consolidated in the Export tab) */}
            <div className="shrink-0 flex items-center gap-2 justify-end">
                <button
                    type="button"
                    onClick={onOpenFilters}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs md:text-sm font-bold transition-all shadow-2xs ${activeFilterCount > 0
                        ? 'bg-purple-600 border-purple-600 text-white hover:bg-purple-700 shadow-purple-500/20'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:bg-purple-50/40'
                        }`}
                >
                    <Filter size={14} />
                    <span>Filters</span>
                    {activeFilterCount > 0 && (
                        <span className="inline-flex items-center justify-center min-w-4.5 h-4.5 px-1.5 rounded-full bg-white text-purple-700 text-[10px] font-extrabold">
                            {activeFilterCount}
                        </span>
                    )}
                </button>
            </div>
        </div>
    </m.div>
);

const FilterDrawer = ({
    isOpen, onClose, departmentFilter, setDepartmentFilter,
    courseFilter, setCourseFilter, yearFilter, setYearFilter,
    statusFilter, setStatusFilter, schoolYearFilter, setSchoolYearFilter,
    sectionFilter, setSectionFilter, hasNoteFilter, setHasNoteFilter,
    atRiskFilter, setAtRiskFilter, backgroundFilter, setBackgroundFilter,
    departmentNames, filteredCourseOptions, schoolYearOptions, availableSections,
    setCurrentPage
}: any) => {
    // Local draft state for explicit confirm / clear
    const [draftDept, setDraftDept] = useState(departmentFilter);
    const [draftCourse, setDraftCourse] = useState(courseFilter);
    const [draftYear, setDraftYear] = useState(yearFilter);
    const [draftStatus, setDraftStatus] = useState(statusFilter);
    const [draftSchoolYear, setDraftSchoolYear] = useState(schoolYearFilter);
    const [draftSection, setDraftSection] = useState(sectionFilter);
    const [draftHasNote, setDraftHasNote] = useState(hasNoteFilter);
    const [draftAtRisk, setDraftAtRisk] = useState(atRiskFilter);
    const [draftBackground, setDraftBackground] = useState<string[]>(backgroundFilter);

    // Sync draft with actual filters whenever drawer opens
    useEffect(() => {
        if (isOpen) {
            setDraftDept(departmentFilter);
            setDraftCourse(courseFilter);
            setDraftYear(yearFilter);
            setDraftStatus(statusFilter);
            setDraftSchoolYear(schoolYearFilter);
            setDraftSection(sectionFilter);
            setDraftHasNote(hasNoteFilter);
            setDraftAtRisk(atRiskFilter);
            setDraftBackground(backgroundFilter);
        }
    }, [isOpen, departmentFilter, courseFilter, yearFilter, statusFilter, schoolYearFilter, sectionFilter, hasNoteFilter, atRiskFilter, backgroundFilter]);

    const handleApply = () => {
        setDepartmentFilter(draftDept);
        setCourseFilter(draftCourse);
        setYearFilter(draftYear);
        setStatusFilter(draftStatus);
        setSchoolYearFilter(draftSchoolYear);
        setSectionFilter(draftSection);
        setHasNoteFilter(draftHasNote);
        setAtRiskFilter(draftAtRisk);
        setBackgroundFilter(draftBackground);
        setCurrentPage(1);
        onClose();
    };

    const handleClearAll = () => {
        setDraftDept('All');
        setDraftCourse('All');
        setDraftYear('All');
        setDraftStatus('All');
        setDraftSchoolYear('All');
        setDraftSection('All');
        setDraftHasNote(false);
        setDraftAtRisk(false);
        setDraftBackground([]);
    };

    const draftActiveCount = [draftDept, draftCourse, draftYear, draftStatus, draftSchoolYear, draftSection]
        .filter(v => v !== 'All').length + (draftHasNote ? 1 : 0) + (draftAtRisk ? 1 : 0) + (draftBackground.length ? 1 : 0);

    const drawerContent = (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <m.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/30 backdrop-blur-2xs z-50 transition-opacity"
                    />

                    {/* Right Drawer Panel */}
                    <m.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                        className="fixed inset-y-0 right-0 z-50 w-full md:max-w-md bg-white shadow-2xl flex flex-col md:border-l border-slate-200"
                    >
                        {/* Drawer Header */}
                        <div className="flex items-center justify-between px-4 py-3.5 md:p-5 border-b border-slate-100 shrink-0">
                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="md:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition-colors"
                                >
                                    <ChevronLeft size={15} />
                                    <span>Back</span>
                                </button>
                                <div className="hidden md:flex p-2 rounded-xl bg-purple-50 text-purple-600">
                                    <Filter size={18} />
                                </div>
                                <h2 className="text-base md:text-lg font-bold text-slate-800 tracking-tight">Filter Students</h2>
                                {draftActiveCount > 0 && (
                                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-xs font-bold">
                                        {draftActiveCount} active
                                    </span>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close filters"
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Drawer Body - Scrollable Form Controls */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
                            {/* College */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">College</label>
                                <select
                                    value={draftDept}
                                    onChange={(e) => {
                                        setDraftDept(e.target.value);
                                        setDraftCourse('All');
                                        setDraftYear('All');
                                        setDraftSection('All');
                                    }}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 text-xs font-semibold focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                                >
                                    <option value="All">All Colleges</option>
                                    {departmentNames.map((d: string) => <option key={d} value={d}>{d}</option>)}
                                </select>
                            </div>

                            {/* Course */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Course</label>
                                <select
                                    value={draftCourse}
                                    onChange={(e) => {
                                        setDraftCourse(e.target.value);
                                        setDraftYear('All');
                                        setDraftSection('All');
                                    }}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 text-xs font-semibold focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                                >
                                    <option value="All">All Courses</option>
                                    {filteredCourseOptions.map((c: any) => <option key={c.id} value={c.name}>{c.name}</option>)}
                                </select>
                            </div>

                            {/* Year Level & Status in 2 cols */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Year Level</label>
                                    <select
                                        value={draftYear}
                                        onChange={(e) => { setDraftYear(e.target.value); setDraftSection('All'); }}
                                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 text-xs font-semibold focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                                    >
                                        <option value="All">All Years</option>
                                        <option value="1st Year">1st Year</option>
                                        <option value="2nd Year">2nd Year</option>
                                        <option value="3rd Year">3rd Year</option>
                                        <option value="4th Year">4th Year</option>
                                        <option value="5th Year">5th Year</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Status</label>
                                    <select
                                        value={draftStatus}
                                        onChange={(e) => setDraftStatus(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 text-xs font-semibold focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                                    >
                                        <option value="All">All Statuses</option>
                                        <option value="Active">Active</option>
                                        <option value="Incomplete">Incomplete</option>
                                    </select>
                                </div>
                            </div>

                            {/* School Year & Section */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">School Year</label>
                                    <select
                                        value={draftSchoolYear}
                                        onChange={(e) => { setDraftSchoolYear(e.target.value); setDraftSection('All'); }}
                                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 text-xs font-semibold focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                                    >
                                        <option value="All">All SY</option>
                                        {schoolYearOptions.map((sy: string) => <option key={sy} value={sy}>{sy}</option>)}
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Section</label>
                                    <select
                                        value={draftSection}
                                        onChange={(e) => setDraftSection(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 text-xs font-semibold focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
                                    >
                                        <option value="All">All Sections</option>
                                        {availableSections.map((s: string) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                            </div>

                            {/* Annotations Toggle */}
                            <div className="space-y-1.5 pt-1">
                                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">College Annotations</label>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setDraftHasNote((v: boolean) => !v)}
                                        className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${draftHasNote ? 'bg-purple-600 border-purple-600 text-white shadow-xs' : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100'}`}
                                    >
                                        <MessageSquareMore size={13} />
                                        Has Note
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDraftAtRisk((v: boolean) => !v)}
                                        className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${draftAtRisk ? 'bg-amber-500 border-amber-500 text-white shadow-xs' : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100'}`}
                                    >
                                        <Flag size={13} />
                                        At-Risk
                                    </button>
                                </div>
                            </div>

                            {/* Background Filter Chips */}
                            <div className="space-y-2 pt-1">
                                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Student Background</label>
                                <div className="flex flex-wrap gap-2">
                                    {STUDENT_BACKGROUND_FILTERS.map(({ db, label }) => {
                                        const isSelected = draftBackground.includes(db);
                                        return (
                                            <button
                                                key={db}
                                                type="button"
                                                onClick={() => {
                                                    setDraftBackground((prev: string[]) =>
                                                        prev.includes(db) ? prev.filter(x => x !== db) : [...prev, db]
                                                    );
                                                }}
                                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${isSelected
                                                    ? 'bg-[#2563EB] text-white shadow-2xs border border-purple-500'
                                                    : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-800'
                                                    }`}
                                            >
                                                {isSelected ? (
                                                    <Check size={12} strokeWidth={3} className="text-white" />
                                                ) : (
                                                    <Users2 size={12} className="text-slate-400" />
                                                )}
                                                <span>{label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <p className="text-[10.5px] text-slate-400 leading-tight">Selecting multiple matches students with any chosen background.</p>
                            </div>
                        </div>

                        {/* Drawer Footer Actions */}
                        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center gap-3 shrink-0">
                            <button
                                type="button"
                                onClick={handleClearAll}
                                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors"
                            >
                                Clear All
                            </button>
                            <button
                                type="button"
                                onClick={handleApply}
                                className="flex-1 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm transition-all text-center"
                            >
                                Apply Filters
                            </button>
                        </div>
                    </m.div>
                </>
            )}
        </AnimatePresence>
    );

    return typeof document !== 'undefined' ? createPortal(drawerContent, document.body) : drawerContent;
};

const PopulationTable = ({
    sortConfig, handleSort, isStudentTableLoading, effectiveTotal, paginatedStudents,
    studentAnnotationsById, schoolYearFilter, canArchiveRecords,
    openProfileModal, openEditModal, setStudentToDelete, setShowDeleteModal,
    startIndex, endIndex, currentPage, setCurrentPage,
    totalPages, paginationItems, itemsPerPage, onFitItemsPerPage, overviewLoading, populationOverview
}: any) => {
    const [openActionMenuId, setOpenActionMenuId] = useState<string | number | null>(null);
    const actionMenuRef = useRef<HTMLDivElement | null>(null);
    const desktopScrollRef = useRef<HTMLDivElement | null>(null);
    useCareFitRowsObserver(desktopScrollRef, onFitItemsPerPage, true);

    useEffect(() => {
        if (openActionMenuId === null) return;
        const handleOutsideClick = (event: MouseEvent) => {
            if (actionMenuRef.current && !actionMenuRef.current.contains(event.target as Node)) {
                setOpenActionMenuId(null);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, [openActionMenuId]);

    useEffect(() => {
        setOpenActionMenuId(null);
    }, [currentPage, paginatedStudents]);

    return (
        <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.35, ease: 'easeOut' }}
            data-refresh-surface
            className="flex flex-1 flex-col min-h-0 bg-white rounded-2xl border border-slate-200/70 shadow-2xs md:overflow-hidden"
        >
            {/* Mobile Student Cards View */}
            <div className="flex flex-col md:hidden">
                {/* Mobile Section Header with Combined Active & Archived Counters */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 shrink-0">
                    <div className="min-w-0">
                        <h2 className="text-sm font-extrabold text-slate-900 leading-tight">Students</h2>
                        <p className="text-[10.5px] font-medium text-slate-400 mt-0.5">
                            {isStudentTableLoading
                                ? 'Loading records...'
                                : `${paginatedStudents.length} ${paginatedStudents.length === 1 ? 'record' : 'records'} shown`}
                        </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        {/* Active Counter */}
                        <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-50/80 border border-slate-200/80">
                            <CheckCircle2 size={12} className="text-[#0c2348] shrink-0" />
                            <div>
                                <p className="text-[8px] font-extrabold uppercase tracking-wide text-slate-500 leading-none">ACTIVE</p>
                                <p className="text-[11px] font-extrabold text-slate-900 leading-tight mt-0.5">
                                    {overviewLoading ? '…' : (populationOverview?.activeStudents || 0).toLocaleString()}
                                </p>
                            </div>
                        </div>

                        {/* Archived Counter */}
                        <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-50/80 border border-slate-200/80">
                            <Archive size={12} className="text-[#0c2348] shrink-0" />
                            <div>
                                <p className="text-[8px] font-extrabold uppercase tracking-wide text-slate-500 leading-none">ARCHIVED</p>
                                <p className="text-[11px] font-extrabold text-slate-900 leading-tight mt-0.5">
                                    {overviewLoading ? '…' : (populationOverview?.archivedStudents || 0).toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Mobile Cards List */}
                <div className="p-2 space-y-1.5">
                    {isStudentTableLoading ? (
                        <div className="py-12 text-center text-xs font-medium text-slate-400">
                            Loading students...
                        </div>
                    ) : effectiveTotal === 0 ? (
                        <div className="py-12 text-center text-xs font-medium text-slate-400">
                            No students found.
                        </div>
                    ) : (
                        paginatedStudents.map((student: any) => {
                            const annotations = studentAnnotationsById[String(student.id)] || [];
                            const hasDeptNote = annotations.some((annotation: any) => String(annotation.note || '').trim());
                            const isDeptFlagged = annotations.some((annotation: any) => annotation.is_at_risk);
                            const filteredSnapshot = schoolYearFilter === 'All'
                                ? null
                                : getArchivedSnapshotForSchoolYear(student, schoolYearFilter);
                            const displayDept = filteredSnapshot?.department || student.department || '';
                            const shortDept = formatShortDepartment(displayDept, '');
                            const displayCourse = filteredSnapshot?.course || student.course || '-';
                            const shortCourse = abbreviateCourseName(displayCourse);
                            const displayYear = filteredSnapshot?.year_level || student.year_level || '-';
                            const isInactive = student.status === 'Inactive' || student.profile_completed !== true;
                            const fullName = toTitleCase(`${student.first_name || ''} ${student.last_name || ''}`);
                            const isMenuOpen = openActionMenuId === student.id;

                            return (
                                <div
                                    key={student.id}
                                    onClick={() => openProfileModal(student)}
                                    className="relative rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 shadow-2xs transition-colors hover:border-slate-300 cursor-pointer"
                                >
                                    <div className="flex items-center justify-between gap-1.5">
                                        <p className="min-w-0 flex-1 text-[12.5px] sm:text-[13px] font-extrabold text-slate-900 leading-snug break-words">
                                            {fullName}
                                        </p>

                                        <div className="flex items-center gap-1 shrink-0">
                                            {isInactive ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200/60">
                                                    <span className="w-1 h-1 rounded-full bg-amber-500" />
                                                    INCOMPLETE
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                                                    <span className="w-1 h-1 rounded-full bg-emerald-500" />
                                                    ACTIVE
                                                </span>
                                            )}

                                            <div
                                                ref={isMenuOpen ? actionMenuRef : undefined}
                                                className="relative"
                                            >
                                                <button
                                                    type="button"
                                                    aria-label={`Actions for ${fullName}`}
                                                    aria-expanded={isMenuOpen}
                                                    aria-haspopup="menu"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setOpenActionMenuId((prev) => (prev === student.id ? null : student.id));
                                                    }}
                                                    className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                                                >
                                                    <MoreHorizontal size={14} />
                                                </button>

                                                {isMenuOpen && (
                                                    <div
                                                        role="menu"
                                                        aria-label={`Actions for ${fullName}`}
                                                        className="absolute right-0 top-7 z-30 w-32 rounded-xl border border-slate-200/90 bg-white p-1 shadow-lg shadow-slate-900/10"
                                                    >
                                                        <button
                                                            type="button"
                                                            role="menuitem"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOpenActionMenuId(null);
                                                                openProfileModal(student);
                                                            }}
                                                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-bold text-slate-700 transition-colors hover:bg-purple-50 hover:text-purple-700"
                                                        >
                                                            <Eye size={13} className="text-purple-600 shrink-0" />
                                                            <span>View</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            role="menuitem"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOpenActionMenuId(null);
                                                                openEditModal(student);
                                                            }}
                                                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-bold text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700"
                                                        >
                                                            <Edit size={13} className="text-blue-600 shrink-0" />
                                                            <span>Edit</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            role="menuitem"
                                                            disabled={!canArchiveRecords}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOpenActionMenuId(null);
                                                                setStudentToDelete(student);
                                                                setShowDeleteModal(true);
                                                            }}
                                                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-bold text-amber-700 transition-colors hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
                                                        >
                                                            <Archive size={13} className="text-amber-600 shrink-0" />
                                                            <span>Archive</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                        <span className="text-[10.5px] font-mono font-semibold text-slate-400">
                                            {student.student_id}
                                        </span>

                                        {shortDept && (
                                            <span
                                                className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-slate-100 text-[#0c2348] border border-slate-200/80 text-[10px] font-bold leading-none"
                                                title={displayDept}
                                            >
                                                {shortDept}
                                            </span>
                                        )}

                                        <span
                                            className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-100/80 text-[10px] font-bold leading-none"
                                            title={displayCourse}
                                        >
                                            {shortCourse}
                                        </span>

                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                            {displayYear}{student.section ? ` — Sec ${student.section}` : ''}
                                            {filteredSnapshot && <span className="ml-1 text-[9.5px] text-indigo-600">({schoolYearFilter})</span>}
                                        </span>

                                        {hasDeptNote && (
                                            <span className="inline-flex items-center gap-0.5 rounded-full border border-purple-200/60 bg-purple-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-purple-700">
                                                <MessageSquareMore size={9} />
                                                Note
                                            </span>
                                        )}

                                        {isDeptFlagged && (
                                            <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-200/60 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-700">
                                                <Flag size={9} />
                                                At-Risk
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Mobile Sticky Footer Pagination */}
                <div className="sticky bottom-0 z-10 flex items-center justify-between gap-2 border-t border-slate-100 bg-white/95 backdrop-blur-md px-3 py-2 rounded-b-2xl shrink-0 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]">
                    <button
                        type="button"
                        onClick={() => setCurrentPage((p: number) => Math.max(1, p - 1))}
                        disabled={isStudentTableLoading || currentPage === 1}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-purple-200 hover:text-purple-700 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Previous page"
                    >
                        <ChevronLeft size={16} />
                    </button>

                    <div className="min-w-0 text-center">
                        <p className="text-[11px] font-extrabold text-slate-900 leading-tight">
                            Page {currentPage} of {totalPages}
                        </p>
                        <p className="text-[10px] font-medium text-slate-400">
                            {isStudentTableLoading
                                ? 'Loading...'
                                : `${effectiveTotal.toLocaleString()} ${effectiveTotal === 1 ? 'student' : 'students'}`}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setCurrentPage((p: number) => Math.min(totalPages, p + 1))}
                        disabled={isStudentTableLoading || currentPage === totalPages}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-purple-200 hover:text-purple-700 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Next page"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>

            {/* Desktop Multi-Column Vertically Aligned Table */}
            <div ref={desktopScrollRef} className="hidden md:block flex-1 min-h-0 overflow-y-auto overflow-x-auto custom-scrollbar">
                <table role="table" aria-label="Student population list" className="w-full border-collapse text-left text-[13px]">
                    <thead className="sticky top-0 z-10 border-b border-slate-200/85 bg-slate-50/95 backdrop-blur-sm">
                        <tr>
                            <th scope="col" className="px-4 py-2.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 whitespace-nowrap align-middle">
                                <button
                                    type="button"
                                    onClick={() => handleSort('last_name')}
                                    className={`inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer transition-colors hover:text-[#0c2348] ${
                                        sortConfig?.key === 'last_name' ? 'text-[#0c2348] font-black' : 'text-slate-500 font-extrabold'
                                    }`}
                                >
                                    <span>Student</span>
                                    <ArrowUpDown size={11} className={sortConfig?.key === 'last_name' ? 'text-[#0c2348]' : 'text-slate-400'} />
                                </button>
                            </th>
                            <th scope="col" className="px-4 py-2.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 whitespace-nowrap align-middle">
                                <button
                                    type="button"
                                    onClick={() => handleSort('student_id')}
                                    className={`inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer transition-colors hover:text-[#0c2348] ${
                                        sortConfig?.key === 'student_id' ? 'text-[#0c2348] font-black' : 'text-slate-500 font-extrabold'
                                    }`}
                                >
                                    <span>Student ID</span>
                                    <ArrowUpDown size={11} className={sortConfig?.key === 'student_id' ? 'text-[#0c2348]' : 'text-slate-400'} />
                                </button>
                            </th>
                            <th scope="col" className="px-4 py-2.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 whitespace-nowrap align-middle">
                                <button
                                    type="button"
                                    onClick={() => handleSort('department')}
                                    className={`inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer transition-colors hover:text-[#0c2348] ${
                                        sortConfig?.key === 'department' ? 'text-[#0c2348] font-black' : 'text-slate-500 font-extrabold'
                                    }`}
                                >
                                    <span>Department</span>
                                    <ArrowUpDown size={11} className={sortConfig?.key === 'department' ? 'text-[#0c2348]' : 'text-slate-400'} />
                                </button>
                            </th>
                            <th scope="col" className="px-4 py-2.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 whitespace-nowrap align-middle">
                                <button
                                    type="button"
                                    onClick={() => handleSort('course')}
                                    className={`inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer transition-colors hover:text-[#0c2348] ${
                                        sortConfig?.key === 'course' ? 'text-[#0c2348] font-black' : 'text-slate-500 font-extrabold'
                                    }`}
                                >
                                    <span>Program</span>
                                    <ArrowUpDown size={11} className={sortConfig?.key === 'course' ? 'text-[#0c2348]' : 'text-slate-400'} />
                                </button>
                            </th>
                            <th scope="col" className="px-4 py-2.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 whitespace-nowrap align-middle">
                                <button
                                    type="button"
                                    onClick={() => handleSort('year_level')}
                                    className={`inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer transition-colors hover:text-[#0c2348] ${
                                        sortConfig?.key === 'year_level' ? 'text-[#0c2348] font-black' : 'text-slate-500 font-extrabold'
                                    }`}
                                >
                                    <span>Year</span>
                                    <ArrowUpDown size={11} className={sortConfig?.key === 'year_level' ? 'text-[#0c2348]' : 'text-slate-400'} />
                                </button>
                            </th>
                            <th scope="col" className="px-4 py-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 whitespace-nowrap align-middle">
                                Status
                            </th>
                            <th scope="col" className="w-8 px-2.5 py-2.5" aria-hidden="true" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {isStudentTableLoading ? (
                            <tr>
                                <td colSpan={7} className="h-64 p-12 text-center text-slate-400 font-medium">Loading students...</td>
                            </tr>
                        ) : effectiveTotal === 0 ? (
                            <tr>
                                <td colSpan={7} className="h-64 p-12 text-center text-slate-400 font-medium">No students found.</td>
                            </tr>
                        ) : (
                            <AnimatePresence mode="wait">
                                {paginatedStudents.map((student: any, idx: number) => {
                                    const annotations = studentAnnotationsById[String(student.id)] || [];
                                    const hasDeptNote = annotations.some((annotation: any) => String(annotation.note || '').trim());
                                    const isDeptFlagged = annotations.some((annotation: any) => annotation.is_at_risk);
                                    const filteredSnapshot = schoolYearFilter === 'All'
                                        ? null
                                        : getArchivedSnapshotForSchoolYear(student, schoolYearFilter);
                                    const displayDept = filteredSnapshot?.department || student.department || '';
                                    const shortDept = formatShortDepartment(displayDept);
                                    const displayCourse = filteredSnapshot?.course || student.course || '-';
                                    const shortCourse = abbreviateCourseName(displayCourse);
                                    const displayYear = filteredSnapshot?.year_level || student.year_level || '—';
                                    const isInactive = student.status === 'Inactive' || student.profile_completed !== true;
                                    const fullName = toTitleCase(`${student.first_name || ''} ${student.last_name || ''}`);
                                    const initials = `${(student.first_name || 'S')[0] || ''}${(student.last_name || '')[0] || ''}`.toUpperCase() || 'ST';

                                    return (
                                        <m.tr
                                            key={student.id}
                                            data-care-row=""
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.15, delay: idx * 0.015 }}
                                            onClick={() => openProfileModal(student)}
                                            onKeyDown={(e) => {
                                                if (e.target !== e.currentTarget) return;
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    openProfileModal(student);
                                                }
                                            }}
                                            tabIndex={0}
                                            className="group odd:bg-white even:bg-slate-50/35 hover:bg-blue-50/45 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                                        >
                                            {/* Column 1: Student */}
                                            <td className="align-middle px-4 py-3">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50/90 text-[#0c2348] text-[11px] font-extrabold transition-colors group-hover:bg-[#0c2348] group-hover:border-[#0c2348] group-hover:text-white">
                                                        {initials}
                                                    </div>
                                                    <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                                                        <span className="font-bold text-slate-900 text-[13px] truncate group-hover:text-[#0c2348] transition-colors">
                                                            {fullName}
                                                        </span>
                                                        {hasDeptNote && (
                                                            <span className="inline-flex items-center gap-1 rounded-full border border-blue-200/70 bg-blue-50 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-blue-700">
                                                                <MessageSquareMore size={10} />
                                                                Note
                                                            </span>
                                                        )}
                                                        {isDeptFlagged && (
                                                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/70 bg-amber-50 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-amber-700">
                                                                <Flag size={10} />
                                                                At-Risk
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Column 2: Student ID */}
                                            <td className="align-middle px-4 py-3 font-mono text-xs font-semibold text-slate-500 tabular-nums whitespace-nowrap">
                                                {student.student_id || '—'}
                                            </td>

                                            {/* Column 3: Department (Abbreviated) */}
                                            <td className="align-middle px-4 py-3 whitespace-nowrap" title={displayDept || undefined}>
                                                <span className="inline-flex items-center rounded-lg bg-slate-100/90 border border-slate-200/80 px-2 py-0.5 text-[11px] font-bold text-[#0c2348]">
                                                    {shortDept}
                                                </span>
                                            </td>

                                            {/* Column 4: Program / Course (Abbreviated) */}
                                            <td className="align-middle px-4 py-3 whitespace-nowrap" title={displayCourse !== '-' ? displayCourse : undefined}>
                                                <span className="inline-flex items-center rounded-lg bg-blue-50/75 border border-blue-200/60 px-2.5 py-0.5 text-[11px] font-bold text-[#0c2348]">
                                                    {shortCourse === '-' ? '—' : shortCourse}
                                                </span>
                                            </td>

                                            {/* Column 5: Year Level */}
                                            <td className="align-middle px-4 py-3 text-xs font-semibold text-slate-600 whitespace-nowrap">
                                                {displayYear === '-' ? '—' : displayYear}
                                                {student.section ? ` · Sec ${student.section}` : ''}
                                                {filteredSnapshot ? ` (${schoolYearFilter})` : ''}
                                            </td>

                                            {/* Column 6: Status */}
                                            <td className="align-middle px-4 py-3 text-right whitespace-nowrap">
                                                {isInactive ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200/70">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                                        INCOMPLETE
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                        ACTIVE
                                                    </span>
                                                )}
                                            </td>

                                            {/* Trailing Chevron */}
                                            <td className="align-middle w-8 px-2.5 py-3 text-right">
                                                <ChevronRight
                                                    size={15}
                                                    aria-hidden="true"
                                                    className="inline-block text-slate-300 group-hover:text-[#0c2348] group-hover:translate-x-0.5 transition-all"
                                                />
                                            </td>
                                        </m.tr>
                                    );
                                })}
                            </AnimatePresence>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Desktop Sticky Table Footer Pagination */}
            <div className="hidden md:flex sticky bottom-0 z-10 flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-200/80 bg-white/95 backdrop-blur-md px-6 py-3 text-xs shrink-0 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]">
                <span className="font-medium text-slate-500">
                    {isStudentTableLoading
                        ? 'Loading students...'
                        : effectiveTotal === 0
                            ? 'No students found.'
                            : `Showing ${startIndex + 1}-${endIndex} of ${effectiveTotal.toLocaleString()} students`}
                </span>

                <div className="flex flex-wrap items-center justify-end gap-1">
                    <button
                        type="button"
                        onClick={() => setCurrentPage(1)}
                        disabled={isStudentTableLoading || currentPage === 1}
                        className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg border border-slate-200 bg-white px-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#0c2348] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                        aria-label="First page"
                    >
                        <ChevronsLeft size={13} />
                    </button>
                    <button
                        type="button"
                        onClick={() => setCurrentPage((p: number) => Math.max(1, p - 1))}
                        disabled={isStudentTableLoading || currentPage === 1}
                        className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg border border-slate-200 bg-white px-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#0c2348] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                        aria-label="Previous page"
                    >
                        <ChevronLeft size={13} />
                    </button>

                    {paginationItems.map((item: any, index: number) => (
                        typeof item === 'number' ? (
                            <button
                                key={`student-page-${item}`}
                                type="button"
                                onClick={() => setCurrentPage(item)}
                                disabled={isStudentTableLoading}
                                className={`inline-flex h-7 min-w-7 items-center justify-center rounded-lg border px-2 text-xs font-bold transition tabular-nums cursor-pointer ${item === currentPage
                                    ? 'border-[#0c2348] bg-[#0c2348] text-white shadow-2xs'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0c2348]'
                                    }`}
                                aria-current={item === currentPage ? 'page' : undefined}
                            >
                                {item}
                            </button>
                        ) : (
                            <span key={`student-ellipsis-${index}`} className="inline-flex h-7 min-w-7 items-center justify-center text-slate-400 text-xs">
                                ...
                            </span>
                        )
                    ))}

                    <button
                        type="button"
                        onClick={() => setCurrentPage((p: number) => Math.min(totalPages, p + 1))}
                        disabled={isStudentTableLoading || currentPage === totalPages}
                        className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg border border-slate-200 bg-white px-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#0c2348] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                        aria-label="Next page"
                    >
                        <ChevronRight size={13} />
                    </button>
                    <button
                        type="button"
                        onClick={() => setCurrentPage(totalPages)}
                        disabled={isStudentTableLoading || currentPage === totalPages}
                        className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg border border-slate-200 bg-white px-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#0c2348] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                        aria-label="Last page"
                    >
                        <ChevronsRight size={13} />
                    </button>
                </div>
            </div>
        </m.div>
    );
};

const PopulationStatsView = ({
    courseYearCountsLoading, allCourses, courseYearCountMap
}: any) => (
    <m.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.35 }}
        className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/70 shadow-2xs overflow-hidden p-4 md:p-6 flex flex-col"
    >
        <h3 className="font-bold text-base md:text-lg text-slate-900 mb-4 flex items-center gap-2">
            <PieChart size={18} className="text-purple-600 shrink-0" /> Live Student Population Counter
        </h3>

        {/* Mobile Stats Cards */}
        <div className="space-y-2.5 md:hidden">
            {courseYearCountsLoading ? (
                <div className="p-8 text-center text-sm text-slate-400">Loading student population stats...</div>
            ) : allCourses.map((course: any) => {
                const courseCounts = courseYearCountMap[course.name] || {};
                const y1 = courseCounts['1st Year'] || 0;
                const y2 = courseCounts['2nd Year'] || 0;
                const y3 = courseCounts['3rd Year'] || 0;
                const y4 = courseCounts['4th Year'] || 0;
                const total = y1 + y2 + y3 + y4;
                return (
                    <div key={course.id} className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-slate-800 leading-snug">{course.name}</p>
                            <span className="shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/60 text-xs font-black">
                                {total} total
                            </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 text-center">
                            <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                                <p className="text-[9px] font-bold uppercase text-slate-400">1st Yr</p>
                                <p className="text-xs font-bold text-slate-700 mt-0.5">{y1}</p>
                            </div>
                            <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                                <p className="text-[9px] font-bold uppercase text-slate-400">2nd Yr</p>
                                <p className="text-xs font-bold text-slate-700 mt-0.5">{y2}</p>
                            </div>
                            <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                                <p className="text-[9px] font-bold uppercase text-slate-400">3rd Yr</p>
                                <p className="text-xs font-bold text-slate-700 mt-0.5">{y3}</p>
                            </div>
                            <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                                <p className="text-[9px] font-bold uppercase text-slate-400">4th Yr</p>
                                <p className="text-xs font-bold text-slate-700 mt-0.5">{y4}</p>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>

        {/* Desktop Stats Table */}
        <div className="hidden md:block flex-1 min-h-0 overflow-y-auto custom-scrollbar">
            <table className="w-full text-left text-sm border-collapse">
                <thead className="sticky top-0 bg-white border-b border-slate-200 text-[10.5px] uppercase tracking-wider text-slate-400 font-bold">
                    <tr>
                        <th className="p-3.5 font-bold">Course</th>
                        <th className="p-3.5 font-bold text-center">1st Year</th>
                        <th className="p-3.5 font-bold text-center">2nd Year</th>
                        <th className="p-3.5 font-bold text-center">3rd Year</th>
                        <th className="p-3.5 font-bold text-center">4th Year</th>
                        <th className="p-3.5 font-bold text-center bg-purple-50/50 text-purple-700">Total</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {courseYearCountsLoading ? (
                        <tr><td colSpan={6} className="p-12 text-center text-slate-400">Loading student population stats...</td></tr>
                    ) : allCourses.map((course: any) => {
                        const courseCounts = courseYearCountMap[course.name] || {};
                        const y1 = courseCounts['1st Year'] || 0;
                        const y2 = courseCounts['2nd Year'] || 0;
                        const y3 = courseCounts['3rd Year'] || 0;
                        const y4 = courseCounts['4th Year'] || 0;
                        const total = y1 + y2 + y3 + y4;
                        return (
                            <tr key={course.id} className="odd:bg-white even:bg-slate-50/40 hover:bg-purple-50/30 transition-colors">
                                <td className="p-3.5 font-bold text-slate-800">{course.name}</td>
                                <td className="p-3.5 text-center font-medium text-slate-600">{y1}</td>
                                <td className="p-3.5 text-center font-medium text-slate-600">{y2}</td>
                                <td className="p-3.5 text-center font-medium text-slate-600">{y3}</td>
                                <td className="p-3.5 text-center font-medium text-slate-600">{y4}</td>
                                <td className="p-3.5 text-center font-black text-purple-700 bg-purple-50/30">{total}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    </m.div>
);

const RefreshingOverlay = () => (
    <div className="pointer-events-none fixed left-1/2 top-24 z-[60] w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 lg:left-auto lg:right-8 lg:translate-x-0" role="status" aria-live="polite">
        <div className="care-refresh-card relative overflow-hidden rounded-xl border border-slate-200 bg-white/95 p-4 shadow-2xl shadow-slate-300/40 backdrop-blur-md">
            <div className="care-refresh-scan" aria-hidden="true" />
            <div className="relative flex items-center gap-3">
                <div className="care-refresh-core relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0c2348] text-white shadow-md">
                    <span className="care-refresh-ring care-refresh-ring-one" aria-hidden="true" />
                    <span className="care-refresh-ring care-refresh-ring-two" aria-hidden="true" />
                    <RefreshCw size={20} className="care-refresh-icon" />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-900">Refreshing student data</p>
                        <span className="care-refresh-dot" aria-hidden="true" />
                        <span className="care-refresh-dot care-refresh-dot-delay-one" aria-hidden="true" />
                        <span className="care-refresh-dot care-refresh-dot-delay-two" aria-hidden="true" />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">Syncing totals, filters, and the current page.</p>
                </div>
            </div>
            <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="care-refresh-progress h-full rounded-full" />
            </div>
        </div>
    </div>
);

const CareStaffPopulationPage = ({ functions, pendingProfileId, onProfileOpened, refreshSignal = 0 }: CareStaffPopulationPageProps) => {
    const {
        showToast, canArchiveRecords, canRestoreRecords, populationOverview,
        overviewLoading, allCourses, allDepartments,
        archivedStudentsList, archivedStudentsLoading,
        availableSections, courseYearCountsLoading,
        courseApplicantCounts, courseApplicantCountsLoading,
        showEnrollmentModal, setShowEnrollmentModal, showArchivedStudentsModal,
        setShowArchivedStudentsModal, showEditModal, setShowEditModal, editForm, setEditForm, showDeleteModal,
        setShowDeleteModal, studentToDelete, setStudentToDelete, archivedSearchTerm, setArchivedSearchTerm, restoringStudentId,
        openEditModal, handleUpdateStudent, confirmDeleteStudent, handleRestoreStudent, searchTerm,
        setSearchTerm, currentPage, setCurrentPage, enrollmentStatusFilter,
        setEnrollmentStatusFilter, enrollmentSearchQuery, setEnrollmentSearchQuery, totalEnrollmentKeysCount, courseFilter,
        setCourseFilter, departmentFilter, setDepartmentFilter, courseDeptFilter, setCourseDeptFilter, yearFilter,
        setYearFilter, statusFilter, setStatusFilter, schoolYearFilter, setSchoolYearFilter, sectionFilter,
        setSectionFilter, hasNoteFilter, setHasNoteFilter, atRiskFilter, setAtRiskFilter, backgroundFilter,
        setBackgroundFilter, activeFilterCount, viewMode, setViewMode, itemsPerPage, onFitItemsPerPage,
        isRefreshingData, sortConfig,
        enrollmentKeys, courseForm, setCourseForm, bulkWindowForm, setBulkWindowForm, isApplyingBulkWindow,
        isSyncingBulkKeys, settingsTab, setSettingsTab, showIdSwapModal,
        setShowIdSwapModal, sourceId, setSourceId, targetId, setTargetId, isSwappingIds,
        sourceStudent, setSourceStudent, targetStudent, setTargetStudent, sourceLoading,
        targetLoading, profileViewStudent,
        setProfileViewStudent, profileCategoryIndex, setProfileCategoryIndex, profileLoading, showPhotoModal,
        setShowPhotoModal, openProfileModal, fetchEnrollmentKeys, handleRefreshData,
        applyBulkCourseYearWindow, clearBulkCourseYearWindow, syncEnrollmentKeysFromStudents, handleAddCourse, handleUpdateCourseLimit, handleBulkUpload,
        handleDownloadTemplate, departmentNames, filteredCourseOptions, schoolYearOptions, courseRowsForManagement,
        bulkTargetCount, filteredArchivedStudents, handleExportExcel, handleExportZip, exportStatus, exportProgress, exportFormat, canExportStudents, handleSwapIds, handleSort,
        effectiveTotal, isStudentTableLoading, totalPages,
        startIndex, paginatedStudents, studentAnnotationsById, paginationItems, endIndex,
        courseYearCountMap, openArchivedStudentsModal, handleDeleteKey, handleGenerateKey
    } = useCareStaffPopulation({ functions, pendingProfileId, onProfileOpened, refreshSignal });

    const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

    return (
        <div className={`relative flex-1 flex flex-col min-h-0 gap-2 md:gap-3 w-full max-w-full md:h-full md:overflow-hidden ${isRefreshingData ? 'care-student-refreshing' : ''}`}>
            {isRefreshingData && <RefreshingOverlay />}

            {/* 1. Header Banner (Always Retained Across List, Stats, and Export Views) */}
            <PopulationHeader
                isRefreshingData={isRefreshingData}
                handleRefreshData={handleRefreshData}
                canArchiveRecords={canArchiveRecords}
                canRestoreRecords={canRestoreRecords}
                overviewLoading={overviewLoading}
                populationOverview={populationOverview}
                openArchivedStudentsModal={openArchivedStudentsModal}
                setShowIdSwapModal={setShowIdSwapModal}
                setShowEnrollmentModal={setShowEnrollmentModal}
                viewMode={viewMode}
                setViewMode={setViewMode}
                canExportStudents={canExportStudents}
            />

            {/* 2. Export Tab View OR Student List / Stats View */}
            {viewMode === 'export' ? (
                <CareStaffStudentProfileExportPage
                    showToast={showToast}
                    handleExportExcel={handleExportExcel}
                    handleExportZip={handleExportZip}
                    canExportStudents={canExportStudents}
                    exportStatus={exportStatus}
                />
            ) : (
                <>
                    {/* Search & Stats Toolbar */}
                    <PopulationToolbar
                        searchTerm={searchTerm}
                        setSearchTerm={setSearchTerm}
                        overviewLoading={overviewLoading}
                        populationOverview={populationOverview}
                        activeFilterCount={activeFilterCount}
                        onOpenFilters={() => setIsFilterDrawerOpen(true)}
                    />

                    {/* Table / Stats View */}
                    {viewMode === 'stats' ? (
                        <PopulationStatsView
                            courseYearCountsLoading={courseYearCountsLoading}
                            allCourses={allCourses}
                            courseYearCountMap={courseYearCountMap}
                        />
                    ) : (
                        <PopulationTable
                            sortConfig={sortConfig}
                            handleSort={handleSort}
                            isStudentTableLoading={isStudentTableLoading}
                            effectiveTotal={effectiveTotal}
                            paginatedStudents={paginatedStudents}
                            studentAnnotationsById={studentAnnotationsById}
                            schoolYearFilter={schoolYearFilter}
                            canArchiveRecords={canArchiveRecords}
                            openProfileModal={openProfileModal}
                            openEditModal={openEditModal}
                            setStudentToDelete={setStudentToDelete}
                            setShowDeleteModal={setShowDeleteModal}
                            startIndex={startIndex}
                            endIndex={endIndex}
                            currentPage={currentPage}
                            setCurrentPage={setCurrentPage}
                            totalPages={totalPages}
                            paginationItems={paginationItems}
                            itemsPerPage={itemsPerPage}
                            onFitItemsPerPage={onFitItemsPerPage}
                            overviewLoading={overviewLoading}
                            populationOverview={populationOverview}
                        />
                    )}
                </>
            )}

            {/* 4. Filter Right-Side Drawer */}
            <FilterDrawer
                isOpen={isFilterDrawerOpen}
                onClose={() => setIsFilterDrawerOpen(false)}
                departmentFilter={departmentFilter}
                setDepartmentFilter={setDepartmentFilter}
                courseFilter={courseFilter}
                setCourseFilter={setCourseFilter}
                yearFilter={yearFilter}
                setYearFilter={setYearFilter}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                schoolYearFilter={schoolYearFilter}
                setSchoolYearFilter={setSchoolYearFilter}
                sectionFilter={sectionFilter}
                setSectionFilter={setSectionFilter}
                hasNoteFilter={hasNoteFilter}
                setHasNoteFilter={setHasNoteFilter}
                atRiskFilter={atRiskFilter}
                setAtRiskFilter={setAtRiskFilter}
                backgroundFilter={backgroundFilter}
                setBackgroundFilter={setBackgroundFilter}
                departmentNames={departmentNames}
                filteredCourseOptions={filteredCourseOptions}
                schoolYearOptions={schoolYearOptions}
                availableSections={availableSections}
                setCurrentPage={setCurrentPage}
            />

            {/* 5. Modals */}
            <StudentEditModal
                allCourses={allCourses}
                editForm={editForm}
                handleUpdateStudent={handleUpdateStudent}
                setEditForm={setEditForm}
                setShowEditModal={setShowEditModal}
                showEditModal={showEditModal}
            />

            {/* Archive Student Confirmation Modal */}
            {showDeleteModal && studentToDelete && canArchiveRecords && (
                <div className="fixed inset-0 md:absolute md:inset-0 z-40 flex items-center justify-center p-4 pointer-events-auto">
                    <button
                        type="button"
                        aria-label="Close archive dialog backdrop"
                        onClick={() => { setShowDeleteModal(false); setStudentToDelete(null); }}
                        className="absolute inset-0 bg-transparent focus:outline-none cursor-default"
                    />
                    <div className="relative z-10 bg-white rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.28)] w-full max-w-md overflow-hidden border border-slate-200/90 animate-scale-in">
                        <div className="bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0a192f] p-5 px-6 flex justify-between items-center text-white border-b border-white/10">
                            <div>
                                <h3 className="font-extrabold text-base text-white">Archive Student</h3>
                                <p className="text-purple-200/80 text-xs mt-0.5">Move student to archived storage.</p>
                            </div>
                            <button
                                type="button"
                                aria-label="Close archive student dialog"
                                onClick={() => { setShowDeleteModal(false); setStudentToDelete(null); }}
                                className="text-purple-200 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <p className="text-xs md:text-sm text-slate-700 leading-relaxed">
                                Archive <span className="font-bold text-slate-900">{toTitleCase(`${studentToDelete.first_name || ''} ${studentToDelete.last_name || ''}`)}</span> ({studentToDelete.student_id}) and mark the linked enrollment key as archived?
                            </p>
                            <p className="text-[11.5px] text-slate-500 leading-relaxed bg-amber-50/70 border border-amber-200/60 rounded-xl p-3 text-amber-800">
                                The student record remains preserved in the archive history and can be restored at any time.
                            </p>
                            <div className="pt-2 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => { setShowDeleteModal(false); setStudentToDelete(null); }}
                                    className="flex-1 px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                                >
                                    Cancel
                                </button>
                                <AsyncButton
                                    type="button"
                                    onClick={confirmDeleteStudent}
                                    className="flex-1 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center justify-center shadow-sm"
                                >
                                    Archive
                                </AsyncButton>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ArchivedStudentsModal
                archivedSearchTerm={archivedSearchTerm}
                archivedStudentsList={archivedStudentsList}
                archivedStudentsLoading={archivedStudentsLoading}
                canRestoreRecords={canRestoreRecords}
                filteredArchivedStudents={filteredArchivedStudents}
                handleRestoreStudent={handleRestoreStudent}
                openProfileModal={openProfileModal}
                restoringStudentId={restoringStudentId}
                setArchivedSearchTerm={setArchivedSearchTerm}
                setShowArchivedStudentsModal={setShowArchivedStudentsModal}
                showArchivedStudentsModal={showArchivedStudentsModal}
            />

            <EnrollmentKeysModal
                allCourses={allCourses}
                allDepartments={allDepartments}
                applyBulkCourseYearWindow={applyBulkCourseYearWindow}
                bulkTargetCount={bulkTargetCount}
                bulkWindowForm={bulkWindowForm}
                clearBulkCourseYearWindow={clearBulkCourseYearWindow}
                courseApplicantCounts={courseApplicantCounts}
                courseApplicantCountsLoading={courseApplicantCountsLoading}
                courseDeptFilter={courseDeptFilter}
                courseForm={courseForm}
                courseRowsForManagement={courseRowsForManagement}
                departmentNames={departmentNames}
                enrollmentKeys={enrollmentKeys}
                enrollmentSearchQuery={enrollmentSearchQuery}
                enrollmentStatusFilter={enrollmentStatusFilter}
                handleAddCourse={handleAddCourse}
                handleBulkUpload={handleBulkUpload}
                handleDeleteKey={handleDeleteKey}
                handleDownloadTemplate={handleDownloadTemplate}
                handleGenerateKey={handleGenerateKey}
                handleUpdateCourseLimit={handleUpdateCourseLimit}
                modalState={{
                    canArchiveRecords,
                    isApplyingBulkWindow,
                    isSyncingBulkKeys,
                    showEnrollmentModal
                }}
                setBulkWindowForm={setBulkWindowForm}
                setCourseDeptFilter={setCourseDeptFilter}
                setCourseForm={setCourseForm}
                setEnrollmentSearchQuery={setEnrollmentSearchQuery}
                setEnrollmentStatusFilter={setEnrollmentStatusFilter}
                setSettingsTab={setSettingsTab}
                setShowEnrollmentModal={setShowEnrollmentModal}
                settingsTab={settingsTab}
                syncEnrollmentKeysFromStudents={syncEnrollmentKeysFromStudents}
                totalEnrollmentKeysCount={totalEnrollmentKeysCount}
            />

            <StudentProfileModal
                canArchiveRecords={canArchiveRecords}
                onArchiveStudent={(student: any) => {
                    setProfileViewStudent(null);
                    setStudentToDelete(student);
                    setShowDeleteModal(true);
                }}
                openEditModal={openEditModal}
                profileCategoryIndex={profileCategoryIndex}
                profileLoading={profileLoading}
                profileStudentAnnotations={profileViewStudent ? studentAnnotationsById[String(profileViewStudent.id)] || [] : []}
                profileViewStudent={profileViewStudent}
                setProfileCategoryIndex={setProfileCategoryIndex}
                setProfileViewStudent={setProfileViewStudent}
                setShowPhotoModal={setShowPhotoModal}
                showPhotoModal={showPhotoModal}
                showToast={showToast}
            />

            <IdSwapModal
                handleSwapIds={handleSwapIds}
                isSwappingIds={isSwappingIds}
                setShowIdSwapModal={setShowIdSwapModal}
                setSourceId={setSourceId}
                setSourceStudent={setSourceStudent}
                setTargetId={setTargetId}
                setTargetStudent={setTargetStudent}
                showIdSwapModal={showIdSwapModal}
                sourceId={sourceId}
                sourceLoading={sourceLoading}
                sourceStudent={sourceStudent}
                targetId={targetId}
                targetLoading={targetLoading}
                targetStudent={targetStudent}
            />

            {/* 6. Realtime Visual Export Modal */}
            <ExportProgressModal
                isOpen={exportProgress.isExporting}
                format={exportFormat}
                exportProgress={exportProgress}
                title={exportFormat === 'zip' ? 'Exporting Student Profiles & Documents' : 'Exporting Student Population'}
                subtitle={exportFormat === 'zip' ? 'Bundling student profiles and supporting documents into ZIP archive' : 'Generating complete student population Excel spreadsheet'}
                badgeDetails={[
                    { label: `${(populationOverview.activeStudents || 0).toLocaleString()} Active Students`, tone: 'purple' },
                    ...(exportFormat === 'zip'
                        ? [{ label: 'Supporting Documents Bundled', tone: 'amber' as const }]
                        : [{ label: 'Document Links Included', tone: 'emerald' as const }])
                ]}
                helperNote={exportFormat === 'zip' ? 'Please keep this window open while we download and compress supporting documents.' : 'Please wait while we compile student records and format your spreadsheet.'}
            />
        </div>
    );
};

export default CareStaffPopulationPage;
