import React from 'react';
import {
    ArrowRightLeft,
    CalendarDays,
    CheckCircle2,
    ClipboardCheck,
    ClipboardList,
    Clock,
    Download,
    FileText,
    Inbox,
    ListChecks,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    Upload,
    Users,
    XCircle
} from '../../../../../components/icons/solarIcons';
import { m } from 'framer-motion';
import { formatDate, formatDateTime, formatTime, toTitleCase } from '../../../../../utils/formatters';
import StatusBadge from '../../../../../components/StatusBadge';
import { AsyncButton, Button } from '../../../../../components/ui/Button';
import Modal from '../../../../../components/ui/Modal';
import SearchableSelect from '../../../../../components/ui/SearchableSelect';
import {
    CARE_PAGE_SHELL_CLASS,
    CARE_TOOLBAR_CARD_CLASS,
    CareDetailField,
    CareDetailSection,
    CareUnifiedList,
    CareUnifiedListRow,
    formatShortDepartment,
    formatShortProgram,
    getCareInitials,
    useCareFitPageSize
} from '../../../components/CareUnifiedList';
import { useCareStaffNat } from '../hooks/useCareStaffNat';
import NatApplicationDetailsModal from './NatApplicationDetailsModal';
import NatScheduleModal from './NatScheduleModal';
import {
    INTERVIEW_STATUS,
    NAT_PAGE_SIZE
} from '../constants';
import {
    buildApplicantName,
    getApplicantRouteLabel,
    filterNatCoursesByDepartment,
    getNatCourseDepartment,
    paginateLocalRows
} from '../utils';

const TH_CLASS = 'px-4 py-2.5 text-[10px] font-black uppercase tracking-widest text-slate-400/80 border-b border-slate-100 bg-slate-50/40';
const TD_CLASS = 'px-4 py-2.5 align-middle text-sm font-semibold text-slate-700';

const EmptyState = ({ icon, title, hint }: any) => (
    <m.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center gap-3 py-8 text-center"
    >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
            {React.cloneElement(icon, { size: 22 })}
        </div>
        <div className="space-y-0.5">
            <h4 className="text-sm font-extrabold text-slate-800">{title}</h4>
            <p className="mx-auto max-w-xs text-xs font-semibold text-slate-400 leading-relaxed">{hint}</p>
        </div>
    </m.div>
);

const LoadingSkeleton = () => (
    <div className="overflow-hidden rounded-xl md:rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
            <div className="h-8 w-72 animate-pulse rounded-full bg-slate-100" />
        </div>
        <div className="divide-y divide-slate-100 px-5">
            {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3.5 py-3.5">
                    <div className="h-9 w-9 animate-pulse rounded-xl bg-slate-100" />
                    <div className="flex-1 space-y-1.5">
                        <div className="h-3.5 w-48 animate-pulse rounded-full bg-slate-100" />
                    </div>
                    <div className="hidden h-5 w-28 animate-pulse rounded-full bg-slate-100 sm:block" />
                    <div className="hidden h-5 w-20 animate-pulse rounded-full bg-slate-50 md:block" />
                </div>
            ))}
        </div>
    </div>
);

const NAT_TOOLBAR_SELECT_CLASS = 'cursor-pointer rounded-lg md:rounded-full border border-slate-200 bg-white px-3 py-1 md:py-1.5 text-[11px] md:text-xs font-semibold text-slate-700 transition hover:border-slate-300 focus:border-blue-500 focus:outline-none';
const NAT_TOOLBAR_INPUT_CLASS = 'w-full rounded-lg md:rounded-full border border-slate-200 bg-slate-50/70 md:bg-white px-3 py-1 md:py-2 text-[11px] md:text-xs font-medium text-slate-800 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none';
const NAT_TOOLBAR_TITLE_CLASS = 'text-xs md:text-sm font-extrabold text-slate-900';
const NAT_TOOLBAR_HINT_CLASS = 'text-[11px] text-slate-500 truncate';
const NAT_COUNT_PILL_CLASS = 'rounded-full bg-slate-100/90 border border-slate-200/80 px-3 py-1 text-[11px] md:text-xs font-bold text-[#0c2348] tabular-nums shrink-0';

const NatStatePill = ({ active, activeLabel = 'Active', inactiveLabel = 'Closed' }: { active: boolean; activeLabel?: string; inactiveLabel?: string }) => (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${active
        ? 'border-emerald-200/80 bg-emerald-50 text-emerald-700'
        : 'border-slate-200 bg-slate-100 text-slate-500'}`}
    >
        <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
        {active ? activeLabel : inactiveLabel}
    </span>
);

const applicantDisplayName = (app: any) => toTitleCase(`${app?.first_name || ''} ${app?.last_name || ''}`) || buildApplicantName(app) || 'Applicant';

// PAGE 5: NAT Management
const NatLimitsTab = ({
    courseLimits, limitsPage, setLimitsPage
}: any) => {
    const [departmentFilter, setDepartmentFilter] = React.useState('All');
    const [detailCourse, setDetailCourse] = React.useState<any>(null);
    const { pageSize: limitsPageSize, onFitPageSize: onFitLimitsPageSize } = useCareFitPageSize(NAT_PAGE_SIZE, limitsPage, setLimitsPage);
    const departmentOptions = Array.from(
        new Set<string>(courseLimits.map((course: any) => getNatCourseDepartment(course)))
    ).sort((a, b) => a.localeCompare(b));
    const filteredCourseLimits = filterNatCoursesByDepartment(courseLimits, departmentFilter);
    const totalLimitPages = Math.max(1, Math.ceil(filteredCourseLimits.length / limitsPageSize));
    const safeLimitsPage = Math.min(limitsPage, totalLimitPages);
    const visibleCourseLimits = paginateLocalRows(filteredCourseLimits, safeLimitsPage, limitsPageSize);

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:gap-4">
            <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${CARE_TOOLBAR_CARD_CLASS}`}>
                <div className="min-w-0">
                    <h3 className={NAT_TOOLBAR_TITLE_CLASS}>Course Limits</h3>
                    <p className={NAT_TOOLBAR_HINT_CLASS}>Review course quotas by college department.</p>
                </div>
                <SearchableSelect
                    label="College department"
                    value={departmentFilter}
                    options={[
                        { label: 'All college departments', value: 'All' },
                        ...departmentOptions.map((department) => ({ label: department, value: department }))
                    ]}
                    onChange={(value) => {
                        setDepartmentFilter(value);
                        setLimitsPage(1);
                    }}
                    placeholder="Select college department"
                    searchable={false}
                    className="w-full sm:w-72"
                />
            </div>

            <CareUnifiedList
                ariaLabel="NAT course limits list"
                onFitPageSize={onFitLimitsPageSize}
                columns={[
                    { key: 'program', label: 'Program' },
                    { key: 'department', label: 'Department' },
                    { key: 'capacity', label: 'Course Capacity', align: 'center' },
                    { key: 'limit', label: 'App Limit', align: 'center' },
                    { key: 'status', label: 'Status', align: 'right' }
                ]}
                isEmpty={visibleCourseLimits.length === 0}
                emptyIcon={<ListChecks size={22} />}
                emptyTitle="No courses found"
                emptyHint={departmentFilter === 'All'
                    ? 'Courses added under Student Population enrollment keys will appear here.'
                    : 'No courses are assigned to this college department.'}
                pagination={{
                    page: safeLimitsPage,
                    pageSize: limitsPageSize,
                    total: filteredCourseLimits.length,
                    itemLabel: 'courses',
                    onPageChange: setLimitsPage
                }}
            >
                {visibleCourseLimits.map((course: any) => {
                    const dept = getNatCourseDepartment(course);
                    return (
                        <CareUnifiedListRow
                            key={course.id}
                            leading={<ListChecks size={16} />}
                            cells={[
                                { content: formatShortProgram(course.name), title: course.name },
                                {
                                    content: formatShortDepartment(dept),
                                    title: dept,
                                    mobileLabel: 'Dept',
                                    className: 'whitespace-nowrap'
                                },
                                {
                                    content: String(course.capacity ?? 500),
                                    mono: true,
                                    align: 'center',
                                    mobileLabel: 'Capacity'
                                },
                                {
                                    content: String(course.application_limit ?? 200),
                                    mono: true,
                                    align: 'center',
                                    mobileLabel: 'App Limit'
                                },
                                {
                                    content: <NatStatePill active={course.status !== 'Closed'} activeLabel="Open" inactiveLabel="Closed" />,
                                    isStatus: true,
                                    align: 'right'
                                }
                            ]}
                            onClick={() => setDetailCourse(course)}
                        />
                    );
                })}
            </CareUnifiedList>

            <Modal
                open={Boolean(detailCourse)}
                onClose={() => setDetailCourse(null)}
                anchorId="staff-content-region"
                title={detailCourse?.name || 'Course Limit'}
                size="lg"
                headerMeta={detailCourse ? <NatStatePill active={detailCourse.status !== 'Closed'} activeLabel="Open" inactiveLabel="Closed" /> : undefined}
                footer={(
                    <div className="flex justify-end">
                        <Button variant="secondary" size="sm" onClick={() => setDetailCourse(null)}>Close</Button>
                    </div>
                )}
            >
                {detailCourse && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <CareDetailField label="Course" value={detailCourse.name} />
                        <CareDetailField label="College Department" value={getNatCourseDepartment(detailCourse)} />
                        <CareDetailField label="Course Capacity" value={String(detailCourse.capacity ?? 500)} mono />
                        <CareDetailField label="Application Limit" value={String(detailCourse.application_limit ?? 200)} mono />
                        <CareDetailField label="Admission Status" value={detailCourse.status || 'Open'} className="sm:col-span-2" />
                    </div>
                )}
            </Modal>
        </div>
    );
};

const NatRequirementsTab = ({
    canArchiveRecords, natRequirements, inactiveNatRequirements, newRequirementName, setNewRequirementName, isSavingRequirement, pendingRequirementDeleteId, requirementsPage, setRequirementsPage, requirementsPageSize, onFitRequirementsPageSize, handleAddRequirement, handleDeleteRequirement, paginatedRequirements
}: any) => {
    const [detailRequirement, setDetailRequirement] = React.useState<any>(null);
    const [showInactive, setShowInactive] = React.useState(false);

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:gap-4">
            <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 ${CARE_TOOLBAR_CARD_CLASS}`}>
                <div className="min-w-0">
                    <h3 className={NAT_TOOLBAR_TITLE_CLASS}>NAT Requirements</h3>
                    <p className={NAT_TOOLBAR_HINT_CLASS}>Shown in the applicant NAT portal and in the application received email.</p>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto">
                    <form onSubmit={handleAddRequirement} className="flex flex-1 gap-2 lg:w-96">
                        <input
                            value={newRequirementName}
                            onChange={(e) => setNewRequirementName(e.target.value)}
                            placeholder="Add requirement name..."
                            aria-label="New NAT requirement name"
                            className={NAT_TOOLBAR_INPUT_CLASS}
                        />
                        <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            disabled={!String(newRequirementName || '').trim() || isSavingRequirement}
                            isLoading={isSavingRequirement}
                            leftIcon={<Plus size={14} />}
                            className="shrink-0 !rounded-lg md:!rounded-full !bg-[#0c2348] hover:!bg-[#143263]"
                        >
                            {isSavingRequirement ? 'Adding' : 'Add'}
                        </Button>
                    </form>
                    <button
                        type="button"
                        onClick={() => setShowInactive(true)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg md:rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] md:text-xs font-bold text-slate-600 hover:bg-slate-50 hover:text-[#0c2348] transition-colors cursor-pointer shrink-0"
                    >
                        <Inbox size={13} />
                        <span>Inactive ({inactiveNatRequirements.length})</span>
                    </button>
                </div>
            </div>

            <CareUnifiedList
                ariaLabel="NAT requirements list"
                onFitPageSize={onFitRequirementsPageSize}
                columns={[
                    { key: 'requirement', label: 'Requirement' },
                    { key: 'scope', label: 'Portal Scope' },
                    { key: 'created', label: 'Created' },
                    { key: 'status', label: 'Status', align: 'right' }
                ]}
                isEmpty={natRequirements.length === 0}
                emptyIcon={<ClipboardList size={22} />}
                emptyTitle="No NAT requirements yet"
                emptyHint="Add requirement items above and they will show up in the applicant portal and confirmation emails."
                pagination={{
                    page: requirementsPage,
                    pageSize: requirementsPageSize ?? NAT_PAGE_SIZE,
                    total: natRequirements.length,
                    itemLabel: 'requirements',
                    onPageChange: setRequirementsPage
                }}
            >
                {paginatedRequirements.map((requirement: any) => (
                    <CareUnifiedListRow
                        key={requirement.id}
                        leading={<ClipboardList size={16} />}
                        cells={[
                            { content: requirement.name },
                            { content: 'NAT Applicant Portal & Email', mobileLabel: 'Scope' },
                            {
                                content: formatDateTime(requirement.created_at),
                                mobileLabel: 'Created',
                                className: 'whitespace-nowrap tabular-nums'
                            },
                            { content: <NatStatePill active activeLabel="Active" />, isStatus: true, align: 'right' }
                        ]}
                        onClick={() => setDetailRequirement(requirement)}
                    />
                ))}
            </CareUnifiedList>

            <Modal
                open={Boolean(detailRequirement)}
                onClose={() => setDetailRequirement(null)}
                anchorId="staff-content-region"
                title="Requirement Details"
                size="md"
                headerMeta={<NatStatePill active activeLabel="Active" />}
                footer={(
                    <div className="flex w-full items-center justify-between gap-2">
                        <div>
                            {canArchiveRecords && detailRequirement && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="!rounded-xl text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                                    leftIcon={<Trash2 size={13} />}
                                    disabled={pendingRequirementDeleteId === detailRequirement.id}
                                    onClick={async () => {
                                        const target = detailRequirement;
                                        await handleDeleteRequirement(target);
                                        setDetailRequirement(null);
                                    }}
                                >
                                    {pendingRequirementDeleteId === detailRequirement.id ? 'Deactivating' : 'Deactivate'}
                                </Button>
                            )}
                        </div>
                        <Button variant="secondary" size="sm" onClick={() => setDetailRequirement(null)}>Close</Button>
                    </div>
                )}
            >
                {detailRequirement && (
                    <div className="grid grid-cols-1 gap-3">
                        <CareDetailField label="Requirement" value={detailRequirement.name} />
                        <CareDetailField label="Created" value={formatDateTime(detailRequirement.created_at)} />
                    </div>
                )}
            </Modal>

            <Modal
                open={showInactive}
                onClose={() => setShowInactive(false)}
                anchorId="staff-content-region"
                title="Inactive Requirements"
                subtitle="Hidden from the NAT portal but kept for reference."
                size="lg"
                footer={(
                    <div className="flex justify-end">
                        <Button variant="secondary" size="sm" onClick={() => setShowInactive(false)}>Close</Button>
                    </div>
                )}
            >
                {inactiveNatRequirements.length === 0 ? (
                    <p className="py-8 text-center text-xs font-semibold text-slate-400">No inactive NAT requirements yet.</p>
                ) : (
                    <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
                        {inactiveNatRequirements.map((requirement: any) => (
                            <div key={`inactive-requirement-${requirement.id}`} className="flex items-center justify-between gap-3 px-4 py-3">
                                <div className="min-w-0">
                                    <p className="truncate text-xs md:text-sm font-bold text-slate-700">{requirement.name}</p>
                                    <p className="text-[11px] font-medium text-slate-400">Created {formatDateTime(requirement.created_at)}</p>
                                </div>
                                <NatStatePill active={false} inactiveLabel="Inactive" />
                            </div>
                        ))}
                    </div>
                )}
            </Modal>
        </div>
    );
};

const NatSchedulesTab = ({
    canArchiveRecords, schedules, normalizeTimeSlots, toggleSchedule, dateApplicantCounts, dateTimeApplicantCounts, openAddScheduleModal, openEditScheduleModal, handleDeleteSchedule, formatTime12h
}: any) => {
    const [page, setPage] = React.useState(1);
    const [detailScheduleId, setDetailScheduleId] = React.useState<any>(null);
    const { pageSize: schedulesPageSize, onFitPageSize: onFitSchedulesPageSize } = useCareFitPageSize(NAT_PAGE_SIZE, page, setPage);
    const totalPages = Math.max(1, Math.ceil(schedules.length / schedulesPageSize));
    const safePage = Math.min(page, totalPages);
    const visibleSchedules = paginateLocalRows(schedules, safePage, schedulesPageSize);
    const detailSchedule = schedules.find((sch: any) => sch.id === detailScheduleId) || null;

    const usageFor = (sch: any) => {
        const totalSlots = sch.slots || 0;
        const usedSlots = Math.min(dateApplicantCounts[sch.date] || 0, totalSlots);
        return {
            totalSlots,
            usedSlots,
            remainingSlots: Math.max(totalSlots - usedSlots, 0),
            usedPercent: totalSlots > 0 ? Math.min(100, Math.round((usedSlots / totalSlots) * 100)) : 0
        };
    };

    const detailUsage = detailSchedule ? usageFor(detailSchedule) : null;

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:gap-4">
            <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${CARE_TOOLBAR_CARD_CLASS}`}>
                <div className="min-w-0">
                    <h3 className={NAT_TOOLBAR_TITLE_CLASS}>Test Schedules</h3>
                    <p className={NAT_TOOLBAR_HINT_CLASS}>Manage NAT test dates, venues, and time-slot capacity.</p>
                </div>
                <Button
                    variant="primary"
                    size="sm"
                    onClick={openAddScheduleModal}
                    leftIcon={<Plus size={14} />}
                    className="shrink-0 !rounded-lg md:!rounded-full !bg-[#0c2348] hover:!bg-[#143263]"
                >
                    Add Schedule
                </Button>
            </div>

            <CareUnifiedList
                ariaLabel="NAT test schedules list"
                onFitPageSize={onFitSchedulesPageSize}
                columns={[
                    { key: 'date', label: 'Test Date' },
                    { key: 'venue', label: 'Venue' },
                    { key: 'used', label: 'Slots Used', align: 'center' },
                    { key: 'remaining', label: 'Remaining', align: 'center' },
                    { key: 'status', label: 'Status', align: 'right' }
                ]}
                isEmpty={schedules.length === 0}
                emptyIcon={<CalendarDays size={22} />}
                emptyTitle="No schedules yet"
                emptyHint="Create a test schedule so applicants can book a NAT slot."
                pagination={{
                    page: safePage,
                    pageSize: schedulesPageSize,
                    total: schedules.length,
                    itemLabel: 'schedules',
                    onPageChange: setPage
                }}
            >
                {visibleSchedules.map((sch: any) => {
                    const usage = usageFor(sch);
                    return (
                        <CareUnifiedListRow
                            key={sch.id}
                            leading={<CalendarDays size={16} />}
                            cells={[
                                { content: formatDate(sch.date) },
                                { content: sch.venue || 'Venue to be announced', mobileLabel: 'Venue' },
                                {
                                    content: `${usage.usedSlots} / ${usage.totalSlots}`,
                                    mono: true,
                                    align: 'center',
                                    mobileLabel: 'Used'
                                },
                                {
                                    content: `${usage.remainingSlots}`,
                                    mono: true,
                                    align: 'center',
                                    mobileLabel: 'Left'
                                },
                                { content: <NatStatePill active={Boolean(sch.is_active)} />, isStatus: true, align: 'right' }
                            ]}
                            onClick={() => setDetailScheduleId(sch.id)}
                        />
                    );
                })}
            </CareUnifiedList>

            <Modal
                open={Boolean(detailSchedule)}
                onClose={() => setDetailScheduleId(null)}
                anchorId="staff-content-region"
                title={detailSchedule ? formatDate(detailSchedule.date) : 'Test Schedule'}
                subtitle={detailSchedule?.venue}
                size="lg"
                headerMeta={detailSchedule ? <NatStatePill active={Boolean(detailSchedule.is_active)} /> : undefined}
                footer={detailSchedule ? (
                    <div className="flex w-full flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                variant="primary"
                                size="sm"
                                className="!rounded-xl !bg-[#0c2348] hover:!bg-[#143263]"
                                leftIcon={<Pencil size={13} />}
                                onClick={() => {
                                    const target = detailSchedule;
                                    setDetailScheduleId(null);
                                    openEditScheduleModal(target);
                                }}
                            >
                                Edit
                            </Button>
                            {canArchiveRecords && (
                                <AsyncButton
                                    type="button"
                                    onClick={() => handleDeleteSchedule(detailSchedule)}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 transition hover:bg-amber-100 disabled:opacity-60"
                                >
                                    <Trash2 size={12} /> {detailSchedule.is_active ? 'Close Schedule' : 'Reopen Schedule'}
                                </AsyncButton>
                            )}
                        </div>
                        <Button variant="secondary" size="sm" onClick={() => setDetailScheduleId(null)}>Close</Button>
                    </div>
                ) : undefined}
            >
                {detailSchedule && detailUsage && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <CareDetailField label="Test Date" value={formatDate(detailSchedule.date)} />
                            <CareDetailField label="Venue" value={detailSchedule.venue || '—'} />
                            <CareDetailField label="Remaining Slots" value={`${detailUsage.remainingSlots} of ${detailUsage.totalSlots}`} />
                        </div>

                        <CareDetailSection title="Slot Usage">
                            <div className="flex items-center justify-between text-xs font-semibold">
                                <span className="text-slate-500">Slots Used</span>
                                <span className="font-bold text-slate-800 tabular-nums">{detailUsage.usedSlots} / {detailUsage.totalSlots}</span>
                            </div>
                            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                                <div className="h-full rounded-full bg-[#0c2348] transition-all duration-500" style={{ width: `${detailUsage.usedPercent}%` }} />
                            </div>
                        </CareDetailSection>

                        {Array.isArray(detailSchedule.time_windows) && detailSchedule.time_windows.length > 0 && (
                            <CareDetailSection title="Time Slots">
                                <div className="space-y-2">
                                    {normalizeTimeSlots(detailSchedule.time_windows).map((slot: any) => {
                                        const key = `${detailSchedule.date}|${slot.start}-${slot.end}`;
                                        const used = dateTimeApplicantCounts[key] || 0;
                                        const remaining = Math.max(slot.slots - used, 0);
                                        return (
                                            <div key={key} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5 text-xs">
                                                <span className="flex items-center gap-1.5 font-bold text-slate-600">
                                                    <Clock size={12} className="shrink-0 text-slate-400" />
                                                    {formatTime12h(slot.start)} - {formatTime12h(slot.end)}
                                                </span>
                                                <span className={`font-mono font-black tabular-nums ${remaining === 0 ? 'text-rose-600' : 'text-[#0c2348]'}`}>{remaining}/{slot.slots}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </CareDetailSection>
                        )}

                        {canArchiveRecords && (
                            <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/55 px-4 py-3">
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Booking Availability</p>
                                    <p className="mt-0.5 text-xs font-semibold text-slate-700">Toggle whether applicants can book this schedule.</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => toggleSchedule(detailSchedule)}
                                    className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition cursor-pointer ${detailSchedule.is_active ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'}`}
                                >
                                    {detailSchedule.is_active ? 'Active' : 'Closed'}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </Modal>
        </div>
    );
};

const NatCompletedTab = ({
    completedApplications, completedFilter, setCompletedFilter, completedPage, setCompletedPage, completedPageSize, onFitCompletedPageSize, completedTotal, openApplicantDetails, getNatCompletedDateLabel
}: any) => (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:gap-4 animate-fade-in">
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${CARE_TOOLBAR_CARD_CLASS}`}>
            <div className="min-w-0">
                <h3 className={NAT_TOOLBAR_TITLE_CLASS}>Completed Logs</h3>
                <p className={NAT_TOOLBAR_HINT_CLASS}>Released NAT results and department admissions outcomes.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <span className={NAT_COUNT_PILL_CLASS}>
                    {completedTotal} record{completedTotal !== 1 ? 's' : ''}
                </span>
                <select aria-label="Filter completed NAT records by status" value={completedFilter} onChange={e => setCompletedFilter(e.target.value)} className={NAT_TOOLBAR_SELECT_CLASS}>
                    <option value="All">All Status</option>
                    <option value="Passed">Passed NAT (Legacy)</option>
                    <option value="Qualified for Interview (1st Choice)">Passed NAT (Interview Prep)</option>
                    <option value="Interview Scheduled">Interview Scheduled</option>
                    <option value="Approved for Enrollment">Approved for Enrollment</option>
                    <option value="Enrolled">Enrolled</option>
                    <option value="Forwarded to 2nd Choice for Interview">Forwarded to 2nd Choice</option>
                    <option value="Forwarded to 3rd Choice for Interview">Forwarded to 3rd Choice</option>
                    <option value="Application Unsuccessful">Unsuccessful</option>
                    <option value="Failed">Failed NAT</option>
                </select>
            </div>
        </div>

        <CareUnifiedList
            ariaLabel="NAT completed logs list"
            onFitPageSize={onFitCompletedPageSize}
            columns={[
                { key: 'applicant', label: 'Applicant' },
                { key: 'reference_id', label: 'Reference ID' },
                { key: 'program', label: 'Program' },
                { key: 'completed', label: 'Date Completed' },
                { key: 'status', label: 'Status', align: 'right' }
            ]}
            isEmpty={completedApplications.length === 0}
            emptyIcon={<ClipboardCheck size={22} />}
            emptyTitle="No completed logs yet"
            emptyHint="Finalized NAT results and enrollment outcomes will be listed here once released."
            pagination={{
                page: completedPage,
                pageSize: completedPageSize ?? NAT_PAGE_SIZE,
                total: completedTotal,
                itemLabel: 'records',
                onPageChange: setCompletedPage
            }}
        >
            {completedApplications.map((app: any) => {
                const rawProgram = app.activated_course || app.priority_course;
                return (
                    <CareUnifiedListRow
                        key={app.id}
                        leading={getCareInitials(applicantDisplayName(app), '?')}
                        badges={app.isArchivedRecord ? (
                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">Archived</span>
                        ) : undefined}
                        cells={[
                            { content: applicantDisplayName(app) },
                            { content: app.reference_id || '—', mono: true, mobileLabel: 'Ref', className: 'whitespace-nowrap' },
                            {
                                content: formatShortProgram(rawProgram),
                                title: rawProgram || undefined,
                                mobileLabel: 'Program',
                                className: 'whitespace-nowrap'
                            },
                            {
                                content: getNatCompletedDateLabel(app),
                                mobileLabel: 'Completed',
                                className: 'whitespace-nowrap tabular-nums'
                            },
                            { content: <StatusBadge status={app.status} />, isStatus: true, align: 'right' }
                        ]}
                        onClick={() => { void openApplicantDetails(app); }}
                    />
                );
            })}
        </CareUnifiedList>
    </div>
);

const NatStatusBoardTab = ({
    statusBoardPage, setStatusBoardPage, statusBoardPageSize, onFitStatusBoardPageSize, setStatusBoardFilter, openApplicantDetails, statusSections, activeStatusSection, activeStatusRows, paginatedStatusRows
}: any) => (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:gap-4 animate-fade-in">
        <div className={`flex flex-col gap-2 ${CARE_TOOLBAR_CARD_CLASS}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                    <h3 className={NAT_TOOLBAR_TITLE_CLASS}>{activeStatusSection?.label || 'Status Board'}</h3>
                    <p className={NAT_TOOLBAR_HINT_CLASS}>{activeStatusSection?.description || 'Review released NAT outcomes and admissions routing.'}</p>
                </div>
                <span className={NAT_COUNT_PILL_CLASS}>
                    {activeStatusRows.length} applicant{activeStatusRows.length !== 1 ? 's' : ''}
                </span>
            </div>
            <div className="flex gap-1 md:gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {statusSections.map((section: any) => {
                    const isActive = activeStatusSection?.id === section.id;
                    return (
                        <button
                            key={section.id}
                            type="button"
                            onClick={() => setStatusBoardFilter(section.id)}
                            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 md:py-1.5 text-[11px] md:text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${isActive
                                ? 'border-[#0c2348] bg-[#0c2348] text-white shadow-2xs'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                        >
                            <span>{section.label}</span>
                            <span className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{section.rows.length}</span>
                        </button>
                    );
                })}
            </div>
        </div>

        <CareUnifiedList
            ariaLabel="NAT status board list"
            onFitPageSize={onFitStatusBoardPageSize}
            columns={[
                { key: 'applicant', label: 'Applicant' },
                { key: 'reference_id', label: 'Reference ID' },
                { key: 'route', label: 'Current Route' },
                { key: 'schedule', label: 'Schedule / Test Date' },
                { key: 'status', label: 'Status', align: 'right' }
            ]}
            isEmpty={activeStatusRows.length === 0}
            emptyIcon={<ListChecks size={22} />}
            emptyTitle="No applicants in this status"
            emptyHint="Applicants will appear here as their NAT results and admissions routing are updated."
            pagination={{
                page: statusBoardPage,
                pageSize: statusBoardPageSize ?? NAT_PAGE_SIZE,
                total: activeStatusRows.length,
                itemLabel: 'applicants',
                onPageChange: setStatusBoardPage
            }}
        >
            {paginatedStatusRows.map((app: any) => {
                const routeLabel = getApplicantRouteLabel(app);
                return (
                    <CareUnifiedListRow
                        key={app.id}
                        leading={getCareInitials(buildApplicantName(app), '?')}
                        cells={[
                            { content: buildApplicantName(app) },
                            { content: app.reference_id || '—', mono: true, mobileLabel: 'Ref', className: 'whitespace-nowrap' },
                            {
                                content: formatShortProgram(routeLabel),
                                title: routeLabel || undefined,
                                mobileLabel: 'Route',
                                className: 'whitespace-nowrap'
                            },
                            {
                                content: String(app.status || '') === INTERVIEW_STATUS
                                    ? (app.interview_date || 'Interview date pending')
                                    : formatDate(app.test_date),
                                mobileLabel: 'Date',
                                className: 'whitespace-nowrap tabular-nums'
                            },
                            { content: <StatusBadge status={app.status} />, isStatus: true, align: 'right' }
                        ]}
                        onClick={() => { void openApplicantDetails(app); }}
                    />
                );
            })}
        </CareUnifiedList>
    </div>
);

const NatTestTakersTab = ({
    courseLimits, supportsAttendance, testTakersCourseFilter, setTestTakersCourseFilter, testTakersPage, setTestTakersPage, testTakersPageSize, onFitTestTakersPageSize, testTakersTotal, bulkPassInputRef, openApplicantDetails, filteredResults, formatAssignedSlot, handleDownloadBulkPassTemplate
}: any) => (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:gap-4 animate-fade-in">
        <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-2 ${CARE_TOOLBAR_CARD_CLASS}`}>
            <div className="min-w-0">
                <h3 className={NAT_TOOLBAR_TITLE_CLASS}>Test Takers</h3>
                <p className={NAT_TOOLBAR_HINT_CLASS}>{supportsAttendance ? 'Applicants who timed in and timed out on their assigned test day.' : 'Applicants who finished the NAT and are awaiting result tagging.'}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <span className={NAT_COUNT_PILL_CLASS}>
                    {testTakersTotal} applicant{testTakersTotal !== 1 ? 's' : ''}
                </span>
                <select aria-label="Filter NAT test takers by course" value={testTakersCourseFilter} onChange={e => setTestTakersCourseFilter(e.target.value)} className={`${NAT_TOOLBAR_SELECT_CLASS} max-w-[14rem] truncate`}>
                    <option value="All">All Courses</option>
                    {courseLimits.map((c: any) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
                <Button variant="ghost" size="sm" className="!rounded-full" onClick={handleDownloadBulkPassTemplate} leftIcon={<FileText size={13} />}>
                    Template
                </Button>
                <Button variant="secondary" size="sm" className="!rounded-full" onClick={() => bulkPassInputRef.current?.click()} leftIcon={<Upload size={13} />}>
                    Bulk Pass
                </Button>
            </div>
        </div>

        <CareUnifiedList
            ariaLabel="NAT test takers list"
            onFitPageSize={onFitTestTakersPageSize}
            columns={[
                { key: 'applicant', label: 'Applicant' },
                { key: 'reference_id', label: 'Reference ID' },
                { key: 'program', label: 'Priority Program' },
                { key: 'test_date', label: 'Test Date' },
                { key: 'attendance', label: supportsAttendance ? 'Time In / Out' : 'Test Slot' },
                { key: 'status', label: 'Status', align: 'right' }
            ]}
            isEmpty={filteredResults.length === 0}
            emptyIcon={<Users size={22} />}
            emptyTitle="No test takers yet"
            emptyHint={supportsAttendance ? 'Applicants appear here after they time in and time out on their test day.' : 'Applicants move here after they are marked as "Test Taken".'}
            pagination={{
                page: testTakersPage,
                pageSize: testTakersPageSize ?? NAT_PAGE_SIZE,
                total: testTakersTotal,
                itemLabel: 'test takers',
                singularLabel: 'test taker',
                onPageChange: setTestTakersPage
            }}
        >
            {filteredResults.map((r: any) => (
                <CareUnifiedListRow
                    key={r.id}
                    leading={getCareInitials(applicantDisplayName(r), '?')}
                    cells={[
                        { content: applicantDisplayName(r) },
                        { content: r.reference_id || '—', mono: true, mobileLabel: 'Ref', className: 'whitespace-nowrap' },
                        {
                            content: formatShortProgram(r.priority_course),
                            title: r.priority_course || undefined,
                            mobileLabel: 'Program',
                            className: 'whitespace-nowrap'
                        },
                        {
                            content: formatDate(r.test_date),
                            mobileLabel: 'Test Date',
                            className: 'whitespace-nowrap tabular-nums'
                        },
                        {
                            content: supportsAttendance
                                ? `${formatTime(r.time_in, '-')} – ${formatTime(r.time_out, '-')}`
                                : formatAssignedSlot(r.test_time),
                            mono: Boolean(supportsAttendance),
                            mobileLabel: supportsAttendance ? 'Time' : 'Slot',
                            className: 'whitespace-nowrap'
                        },
                        { content: <StatusBadge status={r.status} />, isStatus: true, align: 'right' }
                    ]}
                    onClick={() => { void openApplicantDetails(r); }}
                />
            ))}
        </CareUnifiedList>
    </div>
);

const NatApplicationsTab = ({
    searchTerm, setSearchTerm, applicationsPage, setApplicationsPage, applicationsPageSize, onFitApplicationsPageSize, applicationsTotal, openApplicantDetails, filteredApplications, handleExportPDF, handleExportCSV
}: any) => (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:gap-4 animate-fade-in">
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${CARE_TOOLBAR_CARD_CLASS}`}>
            <div className="relative flex-1 min-w-0 sm:max-w-md">
                <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Search by name or reference ID..."
                    aria-label="Search NAT applications"
                    className={`${NAT_TOOLBAR_INPUT_CLASS} pl-8`}
                />
            </div>
            <div className="flex items-center gap-2 shrink-0">
                <span className={NAT_COUNT_PILL_CLASS}>
                    {applicationsTotal} application{applicationsTotal !== 1 ? 's' : ''}
                </span>
                <Button variant="ghost" size="sm" className="!rounded-full" onClick={handleExportCSV} leftIcon={<Download size={13} />}>CSV</Button>
                <Button variant="ghost" size="sm" className="!rounded-full" onClick={handleExportPDF} leftIcon={<FileText size={13} />}>PDF</Button>
            </div>
        </div>

        <CareUnifiedList
            ariaLabel="NAT applications list"
            onFitPageSize={onFitApplicationsPageSize}
            columns={[
                { key: 'applicant', label: 'Applicant' },
                { key: 'reference_id', label: 'Reference ID' },
                { key: 'program', label: 'Priority Program' },
                { key: 'date', label: 'Date Applied' },
                { key: 'status', label: 'Status', align: 'right' }
            ]}
            isEmpty={filteredApplications.length === 0}
            emptyIcon={<Inbox size={22} />}
            emptyTitle="No applications found"
            emptyHint="Try a different search, or refresh the data to pull in the latest NAT applications."
            pagination={{
                page: applicationsPage,
                pageSize: applicationsPageSize ?? NAT_PAGE_SIZE,
                total: applicationsTotal,
                itemLabel: 'applications',
                onPageChange: setApplicationsPage
            }}
        >
            {filteredApplications.map((app: any) => (
                <CareUnifiedListRow
                    key={app.id}
                    leading={getCareInitials(applicantDisplayName(app), '?')}
                    cells={[
                        { content: applicantDisplayName(app) },
                        { content: app.reference_id || '—', mono: true, mobileLabel: 'Ref', className: 'whitespace-nowrap' },
                        {
                            content: formatShortProgram(app.priority_course),
                            title: app.priority_course || undefined,
                            mobileLabel: 'Program',
                            className: 'whitespace-nowrap'
                        },
                        {
                            content: app.created_at ? formatDate(app.created_at) : '—',
                            mobileLabel: 'Applied',
                            className: 'whitespace-nowrap tabular-nums'
                        },
                        { content: <StatusBadge status={app.status} />, isStatus: true, align: 'right' }
                    ]}
                    onClick={() => { void openApplicantDetails(app); }}
                />
            ))}
        </CareUnifiedList>
    </div>
);

const NatBulkPassModal = ({ bulkPassRows, bulkPassFileName, bulkPassApplying, bulkPassSummary, closeBulkPassModal, applyBulkPassList }: any) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm animate-fade-in">
        <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-scale-in">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 bg-gray-50/70 p-6">
                <div>
                    <h3 className="text-lg font-extrabold text-gray-900">Bulk Pass Preview</h3>
                    <p className="mt-1 text-xs text-gray-500">
                        File: <span className="font-semibold text-gray-700">{bulkPassFileName || 'Uploaded list'}</span>
                    </p>
                    <p className="mt-1 text-xs text-gray-400">Matching uses <span className="font-bold">reference_id</span> only. Applicant name is shown only for checking.</p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={closeBulkPassModal} className="text-gray-400 hover:text-gray-600"><XCircle /></Button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
                        <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Ready to Pass</p>
                        <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900">{bulkPassSummary.ready || 0}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
                        <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Already Finalized</p>
                        <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900">{bulkPassSummary.already_finalized || 0}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
                        <p className="text-xs font-bold uppercase tracking-wide text-blue-700">Not Ready Yet</p>
                        <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900">{bulkPassSummary.not_ready || 0}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
                        <p className="text-xs font-bold uppercase tracking-wide text-rose-700">Missing / Invalid</p>
                        <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900">{(bulkPassSummary.missing_reference || 0) + (bulkPassSummary.duplicate_reference || 0) + (bulkPassSummary.not_found || 0)}</p>
                    </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-xs text-slate-700">
                    <ArrowRightLeft size={14} className="mt-0.5 shrink-0" />
                    <p className="leading-relaxed">
                        Uploaded names will never override the system record. They are displayed only to help staff confirm that the uploaded reference list matches the intended applicants.
                    </p>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-gray-100">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-gray-100 bg-gray-50/70">
                            <tr>
                                <th className={TH_CLASS}>Row</th>
                                <th className={TH_CLASS}>Reference ID</th>
                                <th className={TH_CLASS}>Uploaded Name</th>
                                <th className={TH_CLASS}>Matched Applicant</th>
                                <th className={TH_CLASS}>Current Route</th>
                                <th className={TH_CLASS}>Current Status</th>
                                <th className={TH_CLASS}>Preview</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {bulkPassRows.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="p-8">
                                        <EmptyState
                                            icon={<Upload size={24} />}
                                            title="No parsed rows found"
                                            hint="The uploaded file did not contain any readable rows. Check that it follows the template format."
                                        />
                                    </td>
                                </tr>
                            ) : bulkPassRows.map((row: any) => (
                                <tr key={`${row.referenceId || 'row'}-${row.rowNumber}`} className="transition-colors hover:bg-blue-50/40">
                                    <td className={`${TD_CLASS} font-mono text-xs text-gray-500`}>{row.rowNumber}</td>
                                    <td className={`${TD_CLASS} font-mono text-xs text-gray-700`}>{row.referenceId || '—'}</td>
                                    <td className={`${TD_CLASS} text-gray-700`}>{row.applicantName || '—'}</td>
                                    <td className={`${TD_CLASS} font-medium text-gray-800`}>{row.systemName || 'No match found'}</td>
                                    <td className={`${TD_CLASS} text-gray-600`}>{row.routeLabel || '—'}</td>
                                    <td className={TD_CLASS}>{row.currentStatus ? <StatusBadge status={row.currentStatus} /> : '—'}</td>
                                    <td className={TD_CLASS}>
                                        <div className="space-y-1">
                                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${row.matchStatus === 'ready'
                                                ? 'bg-green-100 text-green-700'
                                                : row.matchStatus === 'already_finalized'
                                                    ? 'bg-amber-100 text-amber-700'
                                                    : row.matchStatus === 'not_ready'
                                                        ? 'bg-blue-100 text-blue-700'
                                                        : 'bg-rose-100 text-rose-700'
                                                }`}>
                                                {row.matchStatus === 'ready' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                                                {row.matchStatus === 'ready'
                                                    ? 'Ready'
                                                    : row.matchStatus === 'already_finalized'
                                                        ? 'Finalized'
                                                        : row.matchStatus === 'not_ready'
                                                            ? 'Not Ready'
                                                            : 'Needs Review'}
                                            </span>
                                            <p className="text-xs leading-relaxed text-gray-500">{row.note}</p>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="flex flex-col justify-end gap-3 border-t border-gray-100 bg-gray-50/70 px-6 py-4 sm:flex-row">
                <Button type="button" variant="secondary" size="md" onClick={closeBulkPassModal}>Close</Button>
                <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={applyBulkPassList}
                    isLoading={bulkPassApplying}
                    disabled={!(bulkPassSummary.ready > 0)}
                >
                    Apply Bulk Pass ({bulkPassSummary.ready || 0})
                </Button>
            </div>
        </div>
    </div>
);

const CareStaffNatPage = ({ showToast }: any) => {
    const {
        canArchiveRecords,
        activeTab,
        setActiveTab,
        completedApplications,
        schedules,
        courseLimits,
        natRequirements,
        inactiveNatRequirements,
        supportsAttendance,
        loading,
        isRefreshingData,
        newRequirementName,
        setNewRequirementName,
        isSavingRequirement,
        pendingRequirementDeleteId,
        searchTerm,
        setSearchTerm,
        testTakersCourseFilter,
        setTestTakersCourseFilter,
        completedFilter,
        setCompletedFilter,
        applicationsPage,
        setApplicationsPage,
        applicationsPageSize,
        onFitApplicationsPageSize,
        completedPage,
        setCompletedPage,
        completedPageSize,
        onFitCompletedPageSize,
        testTakersPage,
        setTestTakersPage,
        testTakersPageSize,
        onFitTestTakersPageSize,
        statusBoardPage,
        setStatusBoardPage,
        statusBoardPageSize,
        onFitStatusBoardPageSize,
        requirementsPage,
        setRequirementsPage,
        requirementsPageSize,
        onFitRequirementsPageSize,
        limitsPage,
        setLimitsPage,
        applicationsTotal,
        completedTotal,
        testTakersTotal,
        showModal,
        selectedApp,
        isLoadingSelectedApp,
        showScheduleModal,
        editingSchedule,
        isScheduleDateLocked,
        isSavingSchedule,
        showBulkPassModal,
        bulkPassRows,
        bulkPassFileName,
        bulkPassApplying,
        setStatusBoardFilter,
        scheduleForm,
        setScheduleForm,
        bulkPassInputRef,
        normalizeTimeSlots,
        handleRefreshData,
        closeSelectedAppModal,
        openApplicantDetails,
        updateStatus,
        archiveApplication,
        closeScheduleModal,
        handleSaveSchedule,
        addTimeSlotRow,
        updateTimeSlotRow,
        removeTimeSlotRow,
        toggleSchedule,
        handleAddRequirement,
        handleDeleteRequirement,
        filteredApplications,
        filteredResults,
        getNatCompletedDateLabel,
        dateApplicantCounts,
        dateTimeApplicantCounts,
        openAddScheduleModal,
        openEditScheduleModal,
        handleDeleteSchedule,
        isEditingLegacySchedule,
        formatTime12h,
        formatAssignedSlot,
        handleExportPDF,
        handleExportCSV,
        handleDownloadBulkPassTemplate,
        closeBulkPassModal,
        handleBulkPassFileChange,
        applyBulkPassList,
        bulkPassSummary,
        statusSections,
        activeStatusSection,
        activeStatusRows,
        paginatedStatusRows,
        paginatedRequirements
    } = useCareStaffNat({ showToast });

    const tabs = [
        { id: 'applications', label: 'Applications', count: applicationsTotal },
        { id: 'test takers', label: 'Test Takers', count: testTakersTotal },
        { id: 'status board', label: 'Status Board', count: statusSections.reduce((sum: number, section: any) => sum + section.rows.length, 0) },
        { id: 'completed', label: 'Completed Logs', count: completedTotal },
        { id: 'schedules', label: 'Schedules', count: schedules.length },
        { id: 'requirements', label: 'Requirements', count: natRequirements.length },
        { id: 'limits', label: 'Limits', count: courseLimits.length }
    ];

    return (
        <div className={CARE_PAGE_SHELL_CLASS}>
            <div className="care-glass-sapphire relative overflow-hidden rounded-xl md:rounded-3xl bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0f2952] px-3.5 py-2.5 sm:p-5 md:p-6 text-white shadow-sm border border-white/15 shrink-0">
                <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="max-md:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/12 border border-white/20 text-blue-200">
                            <ClipboardCheck size={20} />
                        </div>
                        <div>
                            <h1 className="text-base sm:text-2xl font-extrabold tracking-tight text-white">NORSU Admission Test Dashboard</h1>
                            <p className="mt-0.5 text-[11px] md:text-sm text-blue-100/80">Manage NAT applications, schedules, and course quotas.</p>
                        </div>
                    </div>
                    <Button
                        variant="secondary"
                        size="md"
                        onClick={handleRefreshData}
                        isLoading={isRefreshingData}
                        leftIcon={<RefreshCw size={15} />}
                        className="shrink-0 !bg-white/12 hover:!bg-white/20 !text-white !border-white/20 !rounded-lg md:!rounded-full max-md:!px-3 max-md:!py-1.5 max-md:!text-xs"
                    >
                        {isRefreshingData ? 'Refreshing...' : 'Refresh Data'}
                    </Button>
                </div>
            </div>

            <input
                ref={bulkPassInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleBulkPassFileChange}
            />

            <div className="max-w-full overflow-x-auto shrink-0">
                <div className="inline-flex min-w-max items-center gap-1 md:gap-1.5 rounded-full border border-slate-200/85 bg-white p-1 md:p-1.5 shadow-2xs">
                    {tabs.map(tab => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                type="button"
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex min-h-8 md:min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 md:px-4 py-1.5 md:py-2 text-xs md:text-sm font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${isActive
                                    ? 'bg-[#0c2348] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                                    }`}
                            >
                                <span>{tab.label}</span>
                                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                    {tab.count}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {loading ? <LoadingSkeleton /> :
                activeTab === 'applications' ? (
                    <NatApplicationsTab
                        searchTerm={searchTerm}
                        setSearchTerm={setSearchTerm}
                        applicationsPage={applicationsPage}
                        setApplicationsPage={setApplicationsPage}
                        applicationsPageSize={applicationsPageSize}
                        onFitApplicationsPageSize={onFitApplicationsPageSize}
                        applicationsTotal={applicationsTotal}
                        openApplicantDetails={openApplicantDetails}
                        filteredApplications={filteredApplications}
                        handleExportPDF={handleExportPDF}
                        handleExportCSV={handleExportCSV}
                    />
                ) : activeTab === 'test takers' ? (
                    <NatTestTakersTab
                        courseLimits={courseLimits}
                        supportsAttendance={supportsAttendance}
                        testTakersCourseFilter={testTakersCourseFilter}
                        setTestTakersCourseFilter={setTestTakersCourseFilter}
                        testTakersPage={testTakersPage}
                        setTestTakersPage={setTestTakersPage}
                        testTakersPageSize={testTakersPageSize}
                        onFitTestTakersPageSize={onFitTestTakersPageSize}
                        testTakersTotal={testTakersTotal}
                        bulkPassInputRef={bulkPassInputRef}
                        openApplicantDetails={openApplicantDetails}
                        filteredResults={filteredResults}
                        formatAssignedSlot={formatAssignedSlot}
                        handleDownloadBulkPassTemplate={handleDownloadBulkPassTemplate}
                    />
                ) : activeTab === 'status board' ? (
                    <NatStatusBoardTab
                        statusBoardPage={statusBoardPage}
                        setStatusBoardPage={setStatusBoardPage}
                        statusBoardPageSize={statusBoardPageSize}
                        onFitStatusBoardPageSize={onFitStatusBoardPageSize}
                        setStatusBoardFilter={setStatusBoardFilter}
                        openApplicantDetails={openApplicantDetails}
                        statusSections={statusSections}
                        activeStatusSection={activeStatusSection}
                        activeStatusRows={activeStatusRows}
                        paginatedStatusRows={paginatedStatusRows}
                    />
                ) : activeTab === 'completed' ? (
                    <NatCompletedTab
                        completedApplications={completedApplications}
                        completedFilter={completedFilter}
                        setCompletedFilter={setCompletedFilter}
                        completedPage={completedPage}
                        setCompletedPage={setCompletedPage}
                        completedPageSize={completedPageSize}
                        onFitCompletedPageSize={onFitCompletedPageSize}
                        completedTotal={completedTotal}
                        openApplicantDetails={openApplicantDetails}
                        getNatCompletedDateLabel={getNatCompletedDateLabel}
                    />
                ) : activeTab === 'schedules' ? (
                    <NatSchedulesTab
                        canArchiveRecords={canArchiveRecords}
                        schedules={schedules}
                        normalizeTimeSlots={normalizeTimeSlots}
                        toggleSchedule={toggleSchedule}
                        dateApplicantCounts={dateApplicantCounts}
                        dateTimeApplicantCounts={dateTimeApplicantCounts}
                        openAddScheduleModal={openAddScheduleModal}
                        openEditScheduleModal={openEditScheduleModal}
                        handleDeleteSchedule={handleDeleteSchedule}
                        formatTime12h={formatTime12h}
                    />
                ) : activeTab === 'requirements' ? (
                    <NatRequirementsTab
                        canArchiveRecords={canArchiveRecords}
                        natRequirements={natRequirements}
                        inactiveNatRequirements={inactiveNatRequirements}
                        newRequirementName={newRequirementName}
                        setNewRequirementName={setNewRequirementName}
                        isSavingRequirement={isSavingRequirement}
                        pendingRequirementDeleteId={pendingRequirementDeleteId}
                        requirementsPage={requirementsPage}
                        setRequirementsPage={setRequirementsPage}
                        requirementsPageSize={requirementsPageSize}
                        onFitRequirementsPageSize={onFitRequirementsPageSize}
                        handleAddRequirement={handleAddRequirement}
                        handleDeleteRequirement={handleDeleteRequirement}
                        paginatedRequirements={paginatedRequirements}
                    />
                ) : (
                    <NatLimitsTab
                        courseLimits={courseLimits}
                        limitsPage={limitsPage}
                        setLimitsPage={setLimitsPage}
                    />
                )
            }

            <NatApplicationDetailsModal
                archiveApplication={archiveApplication}
                canArchiveRecords={canArchiveRecords}
                closeSelectedAppModal={closeSelectedAppModal}
                formatAssignedSlot={formatAssignedSlot}
                isLoadingSelectedApp={isLoadingSelectedApp}
                selectedApp={selectedApp}
                showModal={showModal}
                supportsAttendance={supportsAttendance}
                updateStatus={updateStatus}
            />

            {showBulkPassModal && (
                <NatBulkPassModal
                    bulkPassRows={bulkPassRows}
                    bulkPassFileName={bulkPassFileName}
                    bulkPassApplying={bulkPassApplying}
                    bulkPassSummary={bulkPassSummary}
                    closeBulkPassModal={closeBulkPassModal}
                    applyBulkPassList={applyBulkPassList}
                />
            )}

            <NatScheduleModal
                addTimeSlotRow={addTimeSlotRow}
                closeScheduleModal={closeScheduleModal}
                editingSchedule={editingSchedule}
                handleSaveSchedule={handleSaveSchedule}
                modalState={{
                    isEditingLegacySchedule,
                    isSavingSchedule,
                    isScheduleDateLocked,
                    showScheduleModal
                }}
                normalizeTimeSlots={normalizeTimeSlots}
                removeTimeSlotRow={removeTimeSlotRow}
                scheduleForm={scheduleForm}
                setScheduleForm={setScheduleForm}
                updateTimeSlotRow={updateTimeSlotRow}
            />

        </div>
    );
};

export default CareStaffNatPage;
