import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
    ChevronDown,
    ClipboardList,
    Download,
    Eye,
    FileQuestion,
    FileSpreadsheet,
    FileText,
    Link2,
    Loader2,
    RefreshCw,
    Search,
    Users
} from '../../../../../components/icons/solarIcons';

import { formatDateTime, toTitleCase } from '../../../../../utils/formatters';
import { Button } from '../../../../../components/ui/Button';
import Modal from '../../../../../components/ui/Modal';
import {
    CareDetailField,
    CareUnifiedList,
    CareUnifiedListRow,
    useCareFitPageSize,
    formatShortDepartment,
    formatShortProgram,
    getCareInitials
} from '../../../components/CareUnifiedList';
import CounselingResponseDetailModal from './CounselingResponseDetailModal';
import {
    computeEvaluationDemographics,
    exportCounselingEvaluationsCsv,
    exportCounselingEvaluationsExcel,
    exportCounselingEvaluationsPdf,
    exportSingleCounselingEvaluationPdf
} from '../counselingEvaluationExport';
import type {
    CounselingEvaluationQuestion,
    CounselingEvaluationResponse
} from '../counselingEvaluationService';

interface CounselingEvaluationsListProps {
    evaluations: CounselingEvaluationResponse[];
    questions: CounselingEvaluationQuestion[];
    hasForm: boolean;
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
    onManageForm?: () => void;
    /** When true (dept portal) the "manage form" button is hidden. */
    readOnly?: boolean;
}

const EVALS_PAGE_SIZE = 10;

const SourceBadge = ({ linked }: { linked: boolean }) =>
    linked ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700">
            <Link2 size={11} /> Linked to session
        </span>
    ) : (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-700">
            <FileQuestion size={11} /> Open evaluation
        </span>
    );

export default function CounselingEvaluationsList({
    evaluations,
    questions,
    hasForm,
    isLoading,
    isError,
    onRetry,
    onManageForm,
    readOnly = false
}: CounselingEvaluationsListProps) {
    const [activeStudentKey, setActiveStudentKey] = useState<string | null>(null);
    const [selectedResponse, setSelectedResponse] = useState<CounselingEvaluationResponse | null>(null);
    const [showDemographicsModal, setShowDemographicsModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [page, setPage] = useState(1);
    const [exportingType, setExportingType] = useState<string | null>(null);
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const [downloadingSingleId, setDownloadingSingleId] = useState<number | null>(null);
    const exportMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
                setExportMenuOpen(false);
            }
        };
        if (exportMenuOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [exportMenuOpen]);

    const grouped = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        const map = new Map<string, CounselingEvaluationResponse[]>();

        for (const row of evaluations) {
            const matches =
                !query ||
                (row.student_name && row.student_name.toLowerCase().includes(query)) ||
                (row.student_id && row.student_id.toLowerCase().includes(query)) ||
                (row.department && row.department.toLowerCase().includes(query)) ||
                (row.course && row.course.toLowerCase().includes(query));

            if (!matches) continue;

            const key = String(row.student_id || row.id);
            const bucket = map.get(key);
            if (bucket) bucket.push(row);
            else map.set(key, [row]);
        }

        return [...map.entries()].sort((a, b) => {
            const nameA = (a[1][0]?.student_name || '').toLowerCase();
            const nameB = (b[1][0]?.student_name || '').toLowerCase();
            return nameA.localeCompare(nameB);
        });
    }, [evaluations, searchTerm]);

    const filteredEvaluations = useMemo(() => {
        const list: CounselingEvaluationResponse[] = [];
        for (const [, responses] of grouped) {
            list.push(...responses);
        }
        return list;
    }, [grouped]);

    const demographics = useMemo(() => {
        const demo = computeEvaluationDemographics(evaluations);
        return { sex: demo.sexCounts, gender: demo.genderCounts, total: demo.uniqueStudents };
    }, [evaluations]);

    const { pageSize: evalsPageSize, onFitPageSize: onFitEvalsPageSize } = useCareFitPageSize(EVALS_PAGE_SIZE, page, setPage);
    const totalPages = Math.max(1, Math.ceil(grouped.length / evalsPageSize));
    const safePage = Math.min(page, totalPages);
    const pagedGroups = grouped.slice((safePage - 1) * evalsPageSize, safePage * evalsPageSize);
    const activeGroup = activeStudentKey ? grouped.find(([k]) => k === activeStudentKey)?.[1] ?? null : null;

    const handleExport = async (format: 'excel' | 'pdf' | 'csv') => {
        setExportingType(format);
        setExportMenuOpen(false);
        const scopeLabel = searchTerm.trim() ? `Search: "${searchTerm.trim()}"` : undefined;
        const targetList = searchTerm.trim() ? filteredEvaluations : evaluations;

        try {
            if (format === 'excel') {
                await exportCounselingEvaluationsExcel(targetList, questions, scopeLabel);
            } else if (format === 'pdf') {
                await exportCounselingEvaluationsPdf(targetList, questions, scopeLabel);
            } else if (format === 'csv') {
                exportCounselingEvaluationsCsv(targetList, questions);
            }
        } finally {
            setExportingType(null);
        }
    };

    const handleDownloadSinglePdf = async (resp: CounselingEvaluationResponse) => {
        setDownloadingSingleId(resp.id);
        try {
            await exportSingleCounselingEvaluationPdf(resp, questions);
        } finally {
            setDownloadingSingleId(null);
        }
    };

    if (isError) {
        return (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-8 text-center">
                <p className="text-sm font-bold text-red-600">Could not load evaluations.</p>
                <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry} leftIcon={<RefreshCw size={14} />}>
                    Try again
                </Button>
            </div>
        );
    }

    const toolbar = (
        <>
            <div className="flex flex-col gap-2 sm:gap-3 border-b border-slate-100 px-3 py-2.5 md:px-5 md:py-3 sm:flex-row sm:items-center sm:justify-between shrink-0">
                <div className="relative min-w-0 sm:min-w-[260px]">
                    <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Filter student or ID..."
                        className="w-full rounded-full border border-slate-200 bg-slate-50/70 md:bg-white py-1.5 md:py-2 pl-9 pr-3.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15 transition"
                    />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {demographics.total > 0 && (
                        <button
                            type="button"
                            onClick={() => setShowDemographicsModal(true)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] sm:text-xs font-bold text-slate-700 hover:border-slate-300 hover:text-[#0c2348] transition cursor-pointer"
                        >
                            <Users size={13} className="text-blue-600 shrink-0" />
                            <span>Insights ({demographics.total})</span>
                        </button>
                    )}
                    {!readOnly && onManageForm && (
                        <button
                            type="button"
                            onClick={onManageForm}
                            className="inline-flex flex-1 sm:flex-initial justify-center items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] sm:text-xs font-bold text-slate-700 hover:border-slate-300 hover:text-[#0c2348] transition cursor-pointer"
                        >
                            <FileText size={13} className="text-[#0c2348] shrink-0" />
                            <span className="truncate">{hasForm ? 'Manage Evaluation Form' : 'Build Evaluation Form'}</span>
                        </button>
                    )}
                    {evaluations.length > 0 && (
                        <div className="relative shrink-0" ref={exportMenuRef}>
                            <button
                                type="button"
                                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] sm:text-xs font-bold text-slate-700 hover:border-slate-300 hover:text-[#0c2348] transition disabled:opacity-50 cursor-pointer"
                                disabled={Boolean(exportingType)}
                                onClick={() => setExportMenuOpen((prev) => !prev)}
                            >
                                {exportingType ? (
                                    <Loader2 size={13} className="animate-spin text-blue-600" />
                                ) : (
                                    <Download size={13} className="text-slate-600" />
                                )}
                                <span>{exportingType ? 'Exporting...' : 'Export'}</span>
                                <ChevronDown size={12} className={`text-slate-400 transition-transform ${exportMenuOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {exportMenuOpen && (
                                <div className="absolute right-0 top-full z-30 mt-1.5 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-xl animate-scale-in">
                                    <div className="px-3 py-1.5 border-b border-slate-100">
                                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                                            Export Format
                                        </p>
                                        {searchTerm.trim() && (
                                            <p className="text-[10px] text-blue-600 font-semibold truncate">
                                                Filtering {filteredEvaluations.length} items
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleExport('excel')}
                                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-blue-50/60 hover:text-[#0c2348] transition cursor-pointer"
                                    >
                                        <FileSpreadsheet size={15} className="text-emerald-600 shrink-0" />
                                        <span>Excel Spreadsheet (.xlsx)</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleExport('pdf')}
                                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-blue-50/60 hover:text-[#0c2348] transition cursor-pointer"
                                    >
                                        <FileText size={15} className="text-rose-600 shrink-0" />
                                        <span>PDF Summary Report (.pdf)</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleExport('csv')}
                                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-blue-50/60 hover:text-[#0c2348] transition cursor-pointer"
                                    >
                                        <Download size={15} className="text-blue-600 shrink-0" />
                                        <span>CSV Data File (.csv)</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {!hasForm && !readOnly && (
                <div className="flex items-center gap-3 border-b border-amber-100 bg-amber-50 px-5 py-2.5 shrink-0">
                    <ClipboardList size={15} className="shrink-0 text-amber-600" />
                    <p className="text-xs font-semibold text-amber-800">
                        No active evaluation form yet. Build one so students can evaluate completed sessions.
                    </p>
                </div>
            )}
        </>
    );

    return (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <CareUnifiedList
                ariaLabel="Counseling evaluations"
                onFitPageSize={onFitEvalsPageSize}
                columns={[
                    { key: 'student', label: 'Student' },
                    { key: 'student_id', label: 'Student ID' },
                    { key: 'department', label: 'Department' },
                    { key: 'program', label: 'Program' },
                    { key: 'year', label: 'Year' },
                    { key: 'submitted', label: 'Submitted' },
                    { key: 'status', label: 'Status', align: 'right' }
                ]}
                className="!border-0 !rounded-none !shadow-none"
                topToolbar={toolbar}
                isLoading={isLoading}
                loadingText="Loading evaluations..."
                isEmpty={grouped.length === 0}
                emptyIcon={<Users size={24} />}
                emptyTitle={searchTerm ? 'No evaluations matched your search' : 'No evaluations yet'}
                emptyHint="Responses will appear here as students evaluate their sessions."
                pagination={{
                    page: safePage,
                    pageSize: evalsPageSize,
                    total: grouped.length,
                    itemLabel: 'students',
                    isLoading,
                    onPageChange: setPage
                }}
            >
                {pagedGroups.map(([key, responses]) => {
                    const first = responses[0];
                    const linkedCount = responses.filter((r) => r.counseling_request_id != null).length;
                    const openCount = responses.length - linkedCount;
                    const studentLabel = toTitleCase(first?.student_name, 'Student');

                    return (
                        <CareUnifiedListRow
                            key={key}
                            onClick={() => setActiveStudentKey(key)}
                            leading={getCareInitials(first?.student_name, 'ST')}
                            cells={[
                                {
                                    content: (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setActiveStudentKey(key);
                                            }}
                                            className="text-left font-bold text-inherit truncate cursor-pointer focus:outline-none"
                                        >
                                            {studentLabel}
                                        </button>
                                    )
                                },
                                { content: first?.student_id || '—', mono: true, mobileLabel: 'ID', className: 'whitespace-nowrap' },
                                {
                                    content: formatShortDepartment(first?.department),
                                    title: first?.department || undefined,
                                    mobileLabel: 'Dept',
                                    className: 'whitespace-nowrap'
                                },
                                {
                                    content: formatShortProgram(first?.course),
                                    title: first?.course || undefined,
                                    mobileLabel: 'Program',
                                    className: 'whitespace-nowrap'
                                },
                                { content: first?.year_level || '—', mobileLabel: 'Year', className: 'whitespace-nowrap' },
                                {
                                    content: first?.submitted_at ? formatDateTime(first.submitted_at) : '—',
                                    mobileLabel: 'Submitted',
                                    className: 'whitespace-nowrap tabular-nums'
                                },
                                {
                                    content: (
                                        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider ${openCount > 0
                                                ? 'border-amber-200 bg-amber-50 text-amber-700'
                                                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                            }`}>
                                            {openCount > 0 ? `${openCount} open` : `${linkedCount} linked`}
                                        </span>
                                    ),
                                    isStatus: true,
                                    align: 'right'
                                }
                            ]}
                        />
                    );
                })}
            </CareUnifiedList>

            {activeGroup && (
                <Modal
                    open
                    onClose={() => setActiveStudentKey(null)}
                    anchorId="staff-content-region"
                    size="xl"
                    title={toTitleCase(activeGroup[0]?.student_name, 'Student Evaluation')}
                    subtitle={`${activeGroup[0]?.student_id || '—'} · ${[activeGroup[0]?.department, activeGroup[0]?.course, activeGroup[0]?.year_level].filter(Boolean).join(' · ')}`}
                    footer={(
                        <Button variant="secondary" size="sm" className="!rounded-xl" onClick={() => setActiveStudentKey(null)}>
                            Close
                        </Button>
                    )}
                >
                    <div className="mx-auto max-w-4xl space-y-4">
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <CareDetailField label="Student ID" value={activeGroup[0]?.student_id || '—'} mono />
                            <CareDetailField label="Department" value={activeGroup[0]?.department || '—'} />
                            <CareDetailField label="Sex Assigned" value={activeGroup[0]?.sex || '—'} />
                            <CareDetailField label="Gender Identity" value={activeGroup[0]?.gender_identity || '—'} />
                        </div>

                        <div className="space-y-2.5">
                            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                Submitted Evaluations ({activeGroup.length})
                            </h4>
                            {activeGroup.map((resp) => {
                                const isLinked = resp.counseling_request_id != null;
                                const isDownloadingThis = downloadingSingleId === resp.id;
                                return (
                                    <div
                                        key={resp.id}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <SourceBadge linked={isLinked} />
                                                <span className="text-xs font-semibold text-slate-500">
                                                    Submitted {formatDateTime(resp.submitted_at)}
                                                </span>
                                            </div>
                                            {isLinked && resp.counseling_requests?.scheduled_date && (
                                                <p className="mt-1 text-xs font-medium text-slate-400">
                                                    Session date: {formatDateTime(resp.counseling_requests.scheduled_date)}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center justify-end gap-2 shrink-0">
                                            <button
                                                type="button"
                                                disabled={isDownloadingThis}
                                                onClick={() => handleDownloadSinglePdf(resp)}
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-slate-300 hover:text-[#0c2348] transition cursor-pointer"
                                            >
                                                {isDownloadingThis ? (
                                                    <Loader2 size={13} className="animate-spin text-blue-600" />
                                                ) : (
                                                    <Download size={13} />
                                                )}
                                                <span>{isDownloadingThis ? 'PDF...' : 'PDF'}</span>
                                            </button>
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                onClick={() => setSelectedResponse(resp)}
                                                leftIcon={<Eye size={13} />}
                                                className="!rounded-xl"
                                            >
                                                View Answers
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </Modal>
            )}

            {showDemographicsModal && (
                <Modal
                    open
                    onClose={() => setShowDemographicsModal(false)}
                    anchorId="staff-content-region"
                    size="lg"
                    title="Evaluation Demographics"
                    subtitle={`${demographics.total} unique student respondents`}
                    footer={(
                        <Button variant="secondary" size="sm" className="!rounded-xl" onClick={() => setShowDemographicsModal(false)}>
                            Close
                        </Button>
                    )}
                >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                            <p className="mb-2.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                Sex Assigned at Birth
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {Object.entries(demographics.sex)
                                    .sort((a, b) => b[1] - a[1])
                                    .map(([label, count]) => (
                                        <span
                                            key={label}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                                        >
                                            {label}
                                            <strong className="tabular-nums font-black text-slate-900">{count}</strong>
                                        </span>
                                    ))}
                            </div>
                        </div>
                        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                            <p className="mb-2.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                Gender Identity
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {Object.entries(demographics.gender)
                                    .sort((a, b) => b[1] - a[1])
                                    .map(([label, count]) => (
                                        <span
                                            key={label}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#0c2348]"
                                        >
                                            {label}
                                            <strong className="tabular-nums font-black text-[#0c2348]">{count}</strong>
                                        </span>
                                    ))}
                            </div>
                        </div>
                    </div>
                </Modal>
            )}

            {selectedResponse && (
                <CounselingResponseDetailModal
                    open={Boolean(selectedResponse)}
                    onClose={() => setSelectedResponse(null)}
                    response={selectedResponse}
                    questions={questions}
                />
            )}
        </div>
    );
}
