import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, ClipboardList, Trash2, XCircle, Download, UploadCloud, Archive, Eye, Pencil, Copy, RotateCcw, Search, X, ChevronDown, ChevronUp } from '../../../../../components/icons/solarIcons';
import { usePermissions } from '../../../../../hooks/usePermissions';
import { supabase } from '../../../../../lib/supabase';
import { managedArchiveService } from '../../../../../services/managedArchiveService';
import { managedDeleteService } from '../../../../../services/managedDeleteService';
import { Button } from '../../../../../components/ui/Button';
import { Card } from '../../../../../components/ui/Card';
import {
    CARE_PAGE_SHELL_CLASS,
    CARE_TOOLBAR_CARD_CLASS,
    CareDetailField,
    CareDetailSection,
    CareUnifiedList,
    CareUnifiedListRow,
    useCareFitPageSize
} from '../../../components/CareUnifiedList';
import type { CareStaffDashboardFunctions } from '../../../types';

const FORMS_PAGE_SIZE = 10;

interface CareStaffFormsPageProps {
    functions: Pick<CareStaffDashboardFunctions, 'showToast'>;
    refreshSignal?: number;
}

const FORM_COLUMNS = 'id, title, description, is_active, created_at, source_form_id';
const QUESTION_COLUMNS = 'id, form_id, question_text, question_type, scale_min, scale_max, order_index, created_at, is_required';

const handleDownloadTemplate = () => {
    const content = "I feel stressed often\nI have trouble sleeping\nI need financial assistance";
    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = "questions_template.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
};

const FormDetailModal = ({ form, canArchiveRecords, onEdit, onPreview, onDuplicate, onDeactivate, onClose }: any) => (
    <div className="absolute max-md:fixed inset-x-0 bottom-0 top-[4.25rem] max-md:top-[3.15rem] z-20 max-md:z-[45] flex bg-slate-950/30 p-1.5 sm:p-3 backdrop-blur-[2px]">
        <Card className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-3 md:px-6 md:py-5 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50 text-[#0c2348]">
                        <ClipboardList size={18} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-sm md:text-lg text-slate-900 truncate">{form.title}</h3>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Active
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">Assessment form overview &amp; management</p>
                    </div>
                </div>
                <Button variant="ghost" size="sm" aria-label="Close form details" onClick={onClose}><XCircle size={20} /></Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-5 space-y-4 bg-slate-50/40">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <CareDetailField label="Status" value="Active (Live in Student Portal)" />
                    <CareDetailField
                        label="Collected Submissions"
                        value={`${form.responses ?? 0} response${(form.responses ?? 0) === 1 ? '' : 's'}`}
                    />
                    <CareDetailField label="Last Updated" value={form.lastUpdated || '—'} />
                </div>
                <CareDetailSection title="Description & Purpose">
                    <p className="whitespace-pre-wrap text-xs md:text-sm text-slate-700">
                        {form.description || 'No description provided for this assessment form.'}
                    </p>
                </CareDetailSection>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-3 max-md:pr-14 md:px-6 md:py-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant="primary"
                        size="sm"
                        className="whitespace-nowrap !rounded-xl !bg-[#0c2348] hover:!bg-[#143263]"
                        leftIcon={<Pencil size={14} />}
                        onClick={onEdit}
                    >
                        Edit
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        className="whitespace-nowrap !rounded-xl"
                        leftIcon={<Eye size={14} />}
                        onClick={onPreview}
                    >
                        Preview
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        className="whitespace-nowrap !rounded-xl"
                        leftIcon={<Copy size={14} />}
                        onClick={onDuplicate}
                        title="Re-run this assessment later with the same questions"
                    >
                        Duplicate
                    </Button>
                    {canArchiveRecords && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="whitespace-nowrap !rounded-xl text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                            leftIcon={<Archive size={14} />}
                            onClick={onDeactivate}
                            aria-label="Deactivate Form"
                        >
                            Deactivate
                        </Button>
                    )}
                </div>
                <Button variant="secondary" size="sm" className="!rounded-xl" onClick={onClose}>
                    Close
                </Button>
            </div>
        </Card>
    </div>
);

const isTextQuestion = (question: any) => question?.question_type === 'text' || question?.question_type === 'open_ended';

// is_required is the single intake rule now; rows saved before the flag existed
// fall back to what both portals enforced then: everything but free text is
// required.
const isRequiredQuestion = (question: any) => question?.is_required ?? !isTextQuestion(question);

// ponytail: one head-count per form (and per question, only when a destructive
// edit is attempted) -- the lists are tiny and it avoids new aggregate RPCs.
const attachResponseCounts = async (forms: any[]) => Promise.all(forms.map(async (form) => {
    const { count } = await supabase
        .from('needs_assessment_submissions')
        .select('id', { count: 'exact', head: true })
        .eq('form_id', form.id);
    return { ...form, responses: count ?? 0 };
}));

const countQuestionAnswers = async (questionId: number) => {
    const { count, error } = await supabase
        .from('needs_assessment_answers')
        .select('id', { count: 'exact', head: true })
        .eq('question_id', questionId);
    if (error) throw error;
    return count ?? 0;
};

const FormEditorModal = ({
    form, setForm, questions, canDeleteRecords,
    onQuestionChange, onQuestionTypeChange, onQuestionRequiredChange, onAddQuestion, onRemoveQuestion, onBulkUpload, onClose, onSave
}: any) => (
    <div className="absolute max-md:fixed inset-x-0 bottom-0 top-[4.25rem] max-md:top-[3.15rem] z-20 max-md:z-[45] flex bg-slate-950/30 p-1.5 sm:p-3 backdrop-blur-[2px]">
        <Card className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-4 py-3 md:px-6 md:py-5">
                <h3 className="font-bold text-sm md:text-lg text-gray-900">{form.id ? 'Edit Form' : 'Create Form'}</h3>
                <Button variant="ghost" size="sm" aria-label="Close form editor" onClick={onClose}><XCircle size={20} /></Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 md:px-6 md:py-5">
                <div className="mb-3 md:mb-6"><label htmlFor="care-form-title" className="block text-[11px] md:text-xs font-bold text-gray-700 mb-1">Form Title</label><input id="care-form-title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-1.5 md:py-2 border border-gray-300 rounded-lg text-xs md:text-sm" placeholder="e.g. Student Satisfaction Survey" /></div>
                <div className="mb-3 md:mb-6"><label htmlFor="care-form-description" className="block text-[11px] md:text-xs font-bold text-gray-700 mb-1">Description</label><textarea id="care-form-description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-1.5 md:py-2 border border-gray-300 rounded-lg text-xs md:text-sm" rows={2} placeholder="Purpose of this form..."></textarea></div>
                <div className="mb-2.5 md:mb-3 flex flex-col md:flex-row md:flex-wrap md:items-center justify-between gap-2 md:gap-3">
                    <p className="block text-[11px] md:text-xs font-bold text-gray-700">Questions ({questions.length})</p>
                    <div className="max-md:grid max-md:grid-cols-2 max-md:gap-1.5 flex flex-wrap items-center gap-2">
                        <Button variant="ghost" size="sm" className="max-md:border max-md:border-slate-200 max-md:bg-slate-50/70 max-md:!px-2 max-md:!py-1.5 max-md:!text-[10.5px]" leftIcon={<Download size={13} />} onClick={handleDownloadTemplate}>Download Template</Button>
                        <label className="flex min-h-8 cursor-pointer items-center justify-center rounded-lg px-2 md:px-3 text-[10.5px] md:text-xs font-bold text-purple-600 hover:bg-purple-50 max-md:border max-md:border-purple-200 max-md:bg-purple-50/60"><UploadCloud size={13} className="mr-1.5 shrink-0" /> Upload Questions<input type="file" accept=".txt,.csv" className="hidden" onChange={onBulkUpload} /></label>
                        <Button variant="ghost" size="sm" className="max-md:border max-md:border-slate-200 max-md:bg-slate-50/70 max-md:!px-2 max-md:!py-1.5 max-md:!text-[10.5px]" leftIcon={<Plus size={13} />} onClick={() => onAddQuestion('text')}>Add Text Field</Button>
                        <Button variant="ghost" size="sm" className="max-md:border max-md:border-purple-200 max-md:bg-purple-50/60 max-md:!text-purple-700 max-md:!px-2 max-md:!py-1.5 max-md:!text-[10.5px]" leftIcon={<Plus size={13} />} onClick={() => onAddQuestion('scale')}>Add Question</Button>
                    </div>
                </div>
                <div className="space-y-2">
                    {questions.map((q: any, idx: number) => {
                        const canRemoveQuestion = canDeleteRecords || !q.id;
                        return (
                            <div key={q.id ?? q.clientId} className="flex max-md:flex-wrap gap-1.5 md:gap-2 items-center max-md:rounded-xl max-md:border max-md:border-slate-200 max-md:bg-slate-50/60 max-md:p-2">
                                <div className="bg-gray-100 max-md:bg-purple-100 max-md:text-purple-700 max-md:font-bold px-2.5 md:px-3 py-1.5 md:py-2 rounded-l-lg max-md:rounded-lg border border-r-0 max-md:border-r border-gray-300 max-md:border-purple-200 text-gray-500 text-[11px] md:text-xs flex items-center h-full">{idx + 1}</div>
                                <input aria-label={`Question ${idx + 1}`} value={q.question_text} onChange={e => onQuestionChange(idx, e.target.value)} className="flex-1 min-w-0 max-md:w-[calc(100%-2.75rem)] max-md:flex-none px-2.5 md:px-3 py-1.5 md:py-2 border border-gray-300 rounded-none max-md:rounded-lg max-md:bg-white text-xs md:text-sm focus:outline-none focus:border-blue-600" placeholder="Enter question text..." />
                                <select
                                    aria-label={`Answer type for question ${idx + 1}`}
                                    value={isTextQuestion(q) ? 'text' : 'scale'}
                                    onChange={e => onQuestionTypeChange(idx, e.target.value)}
                                    className="shrink-0 max-md:flex-1 rounded-none max-md:rounded-lg border border-l-0 max-md:border-l border-gray-300 bg-white px-2 py-1.5 md:py-2 text-[11px] md:text-xs font-bold text-gray-600 focus:outline-none focus:border-blue-600"
                                >
                                    <option value="scale">Scale 1-5</option>
                                    <option value="text">Text answer</option>
                                </select>
                                <label className={`flex shrink-0 items-center gap-1.5 border border-l-0 max-md:border-l border-gray-300 bg-white px-2 py-1.5 md:py-2 text-[11px] font-bold text-gray-600 max-md:rounded-lg ${canRemoveQuestion ? 'rounded-none' : 'rounded-r-lg'}`}>
                                    <input
                                        type="checkbox"
                                        aria-label={`Required for question ${idx + 1}`}
                                        checked={isRequiredQuestion(q)}
                                        onChange={e => onQuestionRequiredChange(idx, e.target.checked)}
                                        className="h-3.5 w-3.5 accent-blue-600"
                                    />
                                    Required
                                </label>
                                {canRemoveQuestion && (
                                    <Button variant="danger" size="sm" className="border-l-0 rounded-l-none rounded-r-lg max-md:rounded-lg max-md:border-l" aria-label={`Remove question ${idx + 1}`} onClick={() => onRemoveQuestion(idx)}><Trash2 size={14} /></Button>
                                )}
                            </div>
                        );
                    })}
                    {questions.length === 0 && <p className="text-xs md:text-sm text-gray-400 italic text-center py-4">No questions added yet.</p>}
                </div>
            </div>
            <div className="flex shrink-0 justify-end gap-2 md:gap-3 border-t border-gray-100 bg-gray-50/50 px-4 py-2.5 max-md:pr-14 md:px-6 md:py-4">
                <Button variant="secondary" className="max-md:!py-1.5 max-md:!text-xs" onClick={onClose}>Cancel</Button>
                <Button variant="primary" className="max-md:!py-1.5 max-md:!text-xs" onClick={onSave}>Save Changes</Button>
            </div>
        </Card>
    </div>
);

const FormPreviewModal = ({ form, onClose }: any) => (
    <div className="absolute max-md:fixed inset-x-0 bottom-0 top-[4.25rem] max-md:top-[3.15rem] z-20 max-md:z-[45] flex bg-slate-950/30 p-1.5 sm:p-3 backdrop-blur-[2px]">
        <Card className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-4 py-3 md:px-6 md:py-5 gap-2">
                <h3 className="font-bold text-sm md:text-lg text-gray-900 truncate">Preview: {form.title}</h3>
                <Button variant="ghost" size="sm" aria-label="Close form preview" onClick={onClose}><XCircle size={20} /></Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto bg-gray-50/60 px-3 py-3 md:px-6 md:py-5">
                <div className="mx-auto max-w-3xl rounded-xl border border-gray-200 bg-white p-4 md:p-8 shadow-sm">
                    <h2 className="text-base md:text-2xl font-bold text-gray-900 mb-1 md:mb-2">{form.title}</h2>
                    <p className="text-xs md:text-base text-gray-500 mb-4 md:mb-8">{form.description}</p>
                    <div className="space-y-4 md:space-y-6">
                        {form.questions && form.questions.map((q: any, idx: number) => (
                            <div key={q.id} className="border-b border-gray-100 pb-3 md:pb-4 last:border-0">
                                <p className="block text-xs md:text-sm font-bold text-gray-700 mb-2 md:mb-3">{idx + 1}. {q.question_text}{!isRequiredQuestion(q) && <span className="ml-2 align-middle text-[10px] font-black uppercase tracking-wider text-gray-400">Optional</span>}</p>
                                {isTextQuestion(q) ? (
                                    <textarea disabled rows={3} className="w-full resize-none rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-xs md:text-sm text-gray-400" placeholder="Student types their answer here..." />
                                ) : (
                                    <div className="flex justify-between px-2">
                                        {[1, 2, 3, 4, 5].map(val => (
                                            <div key={val} className="flex flex-col items-center gap-1">
                                                <div className="w-4 h-4 rounded-full border border-gray-300 bg-gray-50"></div>
                                                <span className="text-[10px] text-gray-400">{val}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="mt-5 md:mt-8 pt-4 md:pt-6 border-t border-gray-100">
                        <Button variant="primary" className="w-full opacity-50 cursor-not-allowed" disabled>Submit Form</Button>
                    </div>
                </div>
            </div>
            <div className="flex shrink-0 justify-end border-t border-gray-100 bg-gray-50/50 px-4 py-2.5 max-md:pr-14 md:px-6 md:py-4">
                <Button variant="secondary" className="max-md:!py-1.5 max-md:!text-xs" onClick={onClose}>Close Preview</Button>
            </div>
        </Card>
    </div>
);

const DeactivateFormModal = ({ form, isDeleting, onCancel, onConfirm }: any) => (
    <div className="absolute max-md:fixed inset-x-0 bottom-0 top-[4.25rem] max-md:top-[3.15rem] z-20 max-md:z-[45] flex bg-slate-950/30 p-1.5 sm:p-3 backdrop-blur-[2px]">
        <Card className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
            <div className="flex shrink-0 items-center gap-3 border-b border-gray-100 px-4 py-3 md:px-6 md:py-5">
                <div className="flex h-9 w-9 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600"><Archive size={18} className="md:w-5 md:h-5" /></div>
                <div className="min-w-0">
                    <h3 className="font-bold text-sm md:text-lg text-gray-900">Deactivate Form</h3>
                    <p className="text-xs md:text-sm text-gray-500">Students will no longer see this form in the portal.</p>
                </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 md:px-6 md:py-5">
                <div className="mx-auto max-w-2xl rounded-xl border border-amber-100 bg-amber-50 p-4 md:p-5">
                    <p className="mb-1 text-xs md:text-sm font-medium text-amber-700">You are about to deactivate:</p>
                    <p className="text-xs md:text-sm font-bold text-amber-800">&ldquo;{form.title}&rdquo;</p>
                    <ul className="mt-3 list-inside list-disc space-y-1 text-xs text-amber-700">
                        <li>The form stops appearing in student views</li>
                        <li>Existing questions remain stored</li>
                        <li>Existing submissions and answers stay available</li>
                    </ul>
                </div>
            </div>
            <div className="flex shrink-0 justify-end gap-2 md:gap-3 border-t border-gray-100 bg-gray-50/50 px-4 py-2.5 max-md:pr-14 md:px-6 md:py-4">
                <Button variant="secondary" className="max-md:!py-1.5 max-md:!text-xs" onClick={onCancel} disabled={isDeleting}>Cancel</Button>
                <Button variant="danger" className="max-md:!py-1.5 max-md:!text-xs" onClick={onConfirm} isLoading={isDeleting} leftIcon={<Archive size={14} />}>
                    Deactivate Form
                </Button>
            </div>
        </Card>
    </div>
);

const InactiveFormsModal = ({ forms, canRestoreRecords, onReactivate, onClose }: any) => (
    <div className="absolute max-md:fixed inset-x-0 bottom-0 top-[4.25rem] max-md:top-[3.15rem] z-20 max-md:z-[45] flex bg-slate-950/30 p-1.5 sm:p-3 backdrop-blur-[2px]">
        <Card className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-4 py-3 md:px-6 md:py-5 gap-2">
                <div className="min-w-0">
                    <h3 className="font-bold text-sm md:text-lg text-gray-900">Inactive Forms</h3>
                    <p className="text-xs md:text-sm text-gray-500 mt-0.5 md:mt-1">These forms are hidden from students but kept with their questions, submissions, and answers.</p>
                </div>
                <Button variant="ghost" size="sm" aria-label="Close inactive forms" onClick={onClose}><XCircle size={20} /></Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 md:px-6 md:py-5">
                {forms.length === 0 ? (
                    <p className="text-xs md:text-sm text-gray-500 text-center py-8">No inactive forms yet.</p>
                ) : (
                    <div className="grid grid-cols-1 gap-3 md:gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {forms.map((form: any) => (
                            <div key={`inactive-form-${form.id}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 md:p-4">
                                <div className="flex justify-between items-start gap-3">
                                    <div className="min-w-0">
                                        <h4 className="font-semibold text-xs md:text-base text-gray-900">{form.title}</h4>
                                        <p className="text-[11px] md:text-xs text-gray-500 mt-0.5 md:mt-1">Created {form.lastUpdated}</p>
                                    </div>
                                    <span className="rounded-full bg-slate-200 px-2 py-0.5 md:py-1 text-[10px] md:text-[11px] font-bold text-slate-700 shrink-0">Inactive</span>
                                </div>
                                <p className="text-xs md:text-sm text-gray-600 mt-2 md:mt-3 line-clamp-3">{form.description || 'No description provided.'}</p>
                                {canRestoreRecords && (
                                    <div className="mt-3 md:mt-4 border-t border-slate-200 pt-2.5 md:pt-3">
                                        <Button variant="primary" size="sm" className="w-full whitespace-nowrap max-md:!py-1.5 max-md:!text-xs" leftIcon={<RotateCcw size={14} />} onClick={() => onReactivate(form)}>
                                            Reactivate
                                        </Button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Card>
    </div>
);

const QuestionDeleteConfirmModal = ({ questionText, answerCount, isDeleting, onCancel, onConfirm }: any) => (
    <div className="absolute max-md:fixed inset-x-0 bottom-0 top-[4.25rem] max-md:top-[3.15rem] z-30 max-md:z-50 flex bg-slate-950/30 p-2 backdrop-blur-[2px] sm:p-3">
        <Card className="relative m-auto flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
            <div className="px-4 py-4 md:px-6 md:py-5">
                <h3 className="font-bold text-base md:text-lg text-gray-900">Delete question?</h3>
                <p className="mt-2 md:mt-3 text-xs md:text-sm text-gray-600">&ldquo;{questionText}&rdquo;</p>
                <p className="mt-2 text-xs md:text-sm font-bold text-amber-700">
                    {answerCount} recorded {answerCount === 1 ? 'answer' : 'answers'} will be deleted permanently, including from reports.
                </p>
            </div>
            <div className="flex shrink-0 justify-end gap-2 md:gap-3 border-t border-gray-100 bg-gray-50/50 px-4 py-3 md:px-6 md:py-4">
                <Button variant="secondary" className="max-md:!py-1.5 max-md:!text-xs" onClick={onCancel} disabled={isDeleting}>Cancel</Button>
                <Button variant="danger" className="max-md:!py-1.5 max-md:!text-xs" onClick={onConfirm} isLoading={isDeleting} leftIcon={<Trash2 size={14} />}>Delete Question</Button>
            </div>
        </Card>
    </div>
);

const CareStaffFormsPage = ({ functions, refreshSignal = 0 }: CareStaffFormsPageProps) => {
    const { canPerformAction } = usePermissions();
    const lastExternalRefreshSignalRef = useRef(refreshSignal);
    const canArchiveRecords = canPerformAction('archive_records');
    const canRestoreRecords = canPerformAction('restore_records');
    const canDeleteRecords = canPerformAction('delete_records');

    // ponytail: cache active forms to prevent redundant requests on tab switch
    const { data: forms = [], isLoading: loadingActive, refetch: refetchActive } = useQuery({
        queryKey: ['care-staff-active-forms'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('needs_assessment_forms')
                .select(FORM_COLUMNS)
                .eq('is_active', true)
                .order('created_at', { ascending: false });
            if (error) throw error;
            const withCounts = await attachResponseCounts(data || []);
            return withCounts.map(f => ({
                ...f,
                lastUpdated: new Date(f.created_at || Date.now()).toLocaleDateString()
            }));
        },
        staleTime: 60000
    });

    // ponytail: cache inactive forms to prevent redundant requests on tab switch
    const { data: inactiveForms = [], isLoading: loadingInactive, refetch: refetchInactive } = useQuery({
        queryKey: ['care-staff-inactive-forms'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('needs_assessment_forms')
                .select(FORM_COLUMNS)
                .eq('is_active', false)
                .order('created_at', { ascending: false });
            if (error) throw error;
            const withCounts = await attachResponseCounts(data || []);
            return withCounts.map(f => ({
                ...f,
                lastUpdated: new Date(f.created_at || Date.now()).toLocaleDateString()
            }));
        },
        staleTime: 60000
    });

    const loading = loadingActive || loadingInactive;

    const fetchForms = useCallback(async () => {
        await Promise.all([refetchActive(), refetchInactive()]);
    }, [refetchActive, refetchInactive]);

    const [detailForm, setDetailForm] = useState<any>(null);
    const [editingForm, setEditingForm] = useState(null);
    const [editingQuestions, setEditingQuestions] = useState<any[]>([]);
    const [showEditor, setShowEditor] = useState(false);
    const [previewForm, setPreviewForm] = useState(null);
    const [showPreview, setShowPreview] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState<any>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [questionDeleteConfirm, setQuestionDeleteConfirm] = useState<any>(null);
    const [isDeletingQuestion, setIsDeletingQuestion] = useState(false);
    const [showInactiveModal, setShowInactiveModal] = useState(false);
    const [mobileSearchTerm, setMobileSearchTerm] = useState('');
    const [formsPage, setFormsPage] = useState(1);
    const [isMobileSummaryOpen, setIsMobileSummaryOpen] = useState(false);

    const totalActiveResponses = useMemo(
        () => forms.reduce((sum: number, f: any) => sum + Number(f?.responses ?? 0), 0),
        [forms]
    );

    const filteredForms = useMemo(() => {
        const q = mobileSearchTerm.trim().toLowerCase();
        if (!q) return forms;
        return forms.filter((f: any) =>
            String(f?.title || '').toLowerCase().includes(q)
            || String(f?.description || '').toLowerCase().includes(q)
        );
    }, [forms, mobileSearchTerm]);

    const { pageSize: formsPageSize, onFitPageSize: onFitFormsPageSize } = useCareFitPageSize(FORMS_PAGE_SIZE, formsPage, setFormsPage);
    const totalFormPages = Math.max(1, Math.ceil(filteredForms.length / formsPageSize));
    const safeFormsPage = Math.min(formsPage, totalFormPages);
    const paginatedForms = useMemo(
        () => filteredForms.slice((safeFormsPage - 1) * formsPageSize, safeFormsPage * formsPageSize),
        [filteredForms, safeFormsPage, formsPageSize]
    );

    useEffect(() => {
        if (refreshSignal === lastExternalRefreshSignalRef.current) return;
        lastExternalRefreshSignalRef.current = refreshSignal;
        void fetchForms();
    }, [fetchForms, refreshSignal]);

    const handlePreview = async (form) => {
        const { data: questions } = await supabase
            .from('needs_assessment_questions')
            .select(QUESTION_COLUMNS)
            .eq('form_id', form.id)
            .order('order_index', { ascending: true });

        setPreviewForm({ ...form, questions: questions || [] });
        setShowPreview(true);
    };

    const handleEdit = async (form) => {
        setEditingForm({ ...form });
        const { data: questions } = await supabase
            .from('needs_assessment_questions')
            .select(QUESTION_COLUMNS)
            .eq('form_id', form.id)
            .order('order_index', { ascending: true });

        setEditingQuestions(questions || []);
        setShowEditor(true);
    };

    const handleCreate = () => {
        setEditingForm({ title: '', description: '' });
        setEditingQuestions([]);
        setShowEditor(true);
    };

    /**
     * Re-running an assessment needs a new form row: one submission per student
     * per form is enforced by a unique index, so re-opening the July form would
     * lock out everyone who already answered it.
     *
     * This opens the normal editor pre-filled instead of saving straight away --
     * staff have to name the run ("... November 2026") and can eyeball the
     * questions first. Question ids are stripped so the shared save path INSERTS
     * copies rather than moving the originals onto the new form.
     */
    const handleDuplicate = async (form) => {
        const { data: questions, error } = await supabase
            .from('needs_assessment_questions')
            .select(QUESTION_COLUMNS)
            .eq('form_id', form.id)
            .order('order_index', { ascending: true });

        if (error) { functions.showToast('Could not read that form to copy it.', 'error'); return; }

        setEditingForm({
            title: `${form.title} (Copy)`,
            description: form.description ?? '',
            // Born inactive: build the next run whenever, publish it from
            // Inactive Forms when the window actually opens.
            is_active: false,
            source_form_id: form.source_form_id ?? form.id
        });
        setEditingQuestions((questions || []).map((q: any) => ({
            clientId: crypto.randomUUID(),
            question_text: q.question_text,
            question_type: q.question_type,
            is_required: isRequiredQuestion(q)
        })));
        setShowEditor(true);
    };

    /** Goes through the archive edge function rather than updating the row here:
     *  this write makes a form answerable by students, so it needs the same
     *  permission gate and audit entry that deactivating one gets. */
    const handleReactivate = async (form: any) => {
        try {
            await managedArchiveService.reactivateForm(Number(form.id));
            functions.showToast(`"${form.title}" is now live for students.`);
            await fetchForms();
        } catch {
            functions.showToast('Could not reactivate that form.', 'error');
        }
    };

    const handleSaveForm = async (e) => {
        e.preventDefault();
        try {
            const formPayload: any = {
                title: editingForm.title,
                description: editingForm.description,
                is_active: editingForm.is_active ?? true
            };
            if (editingForm.id) formPayload.id = editingForm.id;
            if (editingForm.source_form_id) formPayload.source_form_id = editingForm.source_form_id;

            const { data: savedForm, error: formError } = await supabase
                .from('needs_assessment_forms')
                .upsert([formPayload])
                .select(FORM_COLUMNS)
                .single();

            if (formError) throw formError;

            if (editingQuestions.length > 0) {
                const questionsPayload = editingQuestions.map((q, idx) => {
                    const qData: any = {
                        form_id: savedForm.id,
                        question_text: q.question_text,
                        order_index: idx,
                        question_type: isTextQuestion(q) ? 'text' : 'scale',
                        is_required: isRequiredQuestion(q)
                    };
                    if (q.id) qData.id = q.id;
                    return qData;
                });

                const { error: qError } = await supabase
                    .from('needs_assessment_questions')
                    .upsert(questionsPayload);

                if (qError) throw qError;
            }

            functions.showToast("Form saved.");
            setShowEditor(false);
            fetchForms();
        } catch { functions.showToast('Something went wrong.', 'error'); }
    };

    const handleQuestionChange = (idx, val) => {
        const newQs = [...editingQuestions];
        newQs[idx] = { ...newQs[idx], question_text: val };
        setEditingQuestions(newQs);
    };

    const handleQuestionRequiredChange = (idx, is_required) => {
        const newQs = [...editingQuestions];
        newQs[idx] = { ...newQs[idx], is_required };
        setEditingQuestions(newQs);
    };

    /** Flipping scale<->text on a question that already collected answers would
     *  strand every stored value in the wrong column, so the first answer blocks
     *  the change. */
    const handleQuestionTypeChange = async (idx, question_type) => {
        const q = editingQuestions[idx];
        const nextType = question_type === 'text' ? 'text' : 'scale';
        if (q?.id && (isTextQuestion(q) ? 'text' : 'scale') !== nextType) {
            try {
                const answerCount = await countQuestionAnswers(Number(q.id));
                if (answerCount > 0) {
                    functions.showToast('This question already has recorded answers, so its answer type can no longer change.', 'error');
                    return;
                }
            } catch {
                functions.showToast('Could not verify whether this question has answers.', 'error');
                return;
            }
        }
        const newQs = [...editingQuestions];
        newQs[idx] = { ...newQs[idx], question_type };
        setEditingQuestions(newQs);
    };

    const addQuestion = (question_type = 'scale') => {
        setEditingQuestions([...editingQuestions, {
            clientId: crypto.randomUUID(),
            question_text: question_type === 'text' ? 'Others, please specify:' : '',
            question_type,
            // Mirrors the migration backfill: scale questions start required,
            // "Others, please specify:" style text questions start optional.
            is_required: question_type !== 'text'
        }]);
    };

    const deleteQuestionAt = async (idx) => {
        const q = editingQuestions[idx];
        try {
            if (q?.id) {
                await managedDeleteService.deleteFormQuestion(Number(q.id));
            }
            setEditingQuestions(prev => prev.filter((_, i) => i !== idx));
        } catch {
            functions.showToast('Error deleting question.', 'error');
        }
    };

    /** Deleting a question cascades its answers, so anything with recorded
     *  answers needs an explicit confirmation first. */
    const removeQuestion = async (idx) => {
        const q = editingQuestions[idx];
        if (q?.id) {
            try {
                const answerCount = await countQuestionAnswers(Number(q.id));
                if (answerCount > 0) {
                    setQuestionDeleteConfirm({ idx, questionText: q.question_text, answerCount });
                    return;
                }
            } catch {
                functions.showToast('Could not verify whether this question has answers.', 'error');
                return;
            }
        }
        await deleteQuestionAt(idx);
    };

    const handleConfirmQuestionDelete = async () => {
        if (!questionDeleteConfirm) return;
        setIsDeletingQuestion(true);
        await deleteQuestionAt(questionDeleteConfirm.idx);
        setIsDeletingQuestion(false);
        setQuestionDeleteConfirm(null);
    };

    const handleBulkQuestionsUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event: any) => {
            const text = event.target.result as string;
            const lines = text.split(/\r?\n/).filter((line: string) => line.trim() !== '');

            if (lines.length === 0) { functions.showToast("No questions found in file.", 'error'); return; }

            // Every uploaded line becomes a required scale question; the same
            // defaults `addQuestion` uses, written out so the checkbox state
            // never depends on the pre-migration fallback.
            const newQuestions = lines.map(line => ({
                clientId: crypto.randomUUID(),
                question_text: line.trim(),
                question_type: 'scale',
                is_required: true
            }));
            setEditingQuestions(prev => [...prev, ...newQuestions]);
            e.target.value = '';
        };
        reader.readAsText(file);
    };

    const handleDeleteForm = async () => {
        if (!deleteConfirm) return;
        setIsDeleting(true);
        try {
            await managedArchiveService.deactivateForm(Number(deleteConfirm.id));
            functions.showToast('Form deactivated. Existing submissions were kept.');
            setDeleteConfirm(null);
            await fetchForms();
        } catch {
            functions.showToast('Error deactivating form: ', 'error');
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div className={CARE_PAGE_SHELL_CLASS}>
            <div className="care-glass-sapphire relative overflow-hidden rounded-xl md:rounded-3xl bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0f2952] px-3.5 py-2.5 sm:p-5 md:p-6 text-white shadow-sm border border-white/15 shrink-0">
                <div className="flex flex-col gap-2.5 md:gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="text-base md:text-2xl font-extrabold tracking-tight text-white leading-tight">Needs Assessments</h1>
                                <span className="max-md:hidden inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/20 px-2.5 py-0.5 text-xs font-bold text-blue-100 tabular-nums">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                    {forms.length} active
                                </span>
                            </div>
                            <p className="mt-0.5 md:mt-1 text-[10.5px] md:text-sm text-blue-100/80 truncate">
                                Manage needs assessment forms, student intake questions, and response cycles.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsMobileSummaryOpen((prev) => !prev)}
                            aria-expanded={isMobileSummaryOpen}
                            aria-label="Toggle assessment summary"
                            className="md:hidden inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 px-2.5 py-1 text-[10px] font-bold text-blue-100 shrink-0 transition"
                        >
                            <span>{forms.length} Active</span>
                            {isMobileSummaryOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                    </div>

                    {isMobileSummaryOpen && (
                        <div className="md:hidden grid grid-cols-3 gap-1.5 pt-1.5 border-t border-white/10">
                            <div className="rounded-lg bg-white/10 border border-white/10 px-2.5 py-1.5">
                                <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-300 truncate">Active</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{forms.length}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowInactiveModal(true)}
                                className="rounded-lg bg-white/10 border border-white/10 px-2.5 py-1.5 text-left hover:bg-white/15 transition"
                            >
                                <p className="text-[9px] font-bold uppercase tracking-wider text-blue-200 truncate">Inactive</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{inactiveForms.length}</p>
                            </button>
                            <div className="rounded-lg bg-white/10 border border-white/10 px-2.5 py-1.5">
                                <p className="text-[9px] font-bold uppercase tracking-wider text-amber-200 truncate">Responses</p>
                                <p className="text-xs font-black text-white leading-tight mt-0.5">{totalActiveResponses}</p>
                            </div>
                        </div>
                    )}

                    <div className="max-md:grid max-md:grid-cols-2 max-md:gap-2 flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                            variant="secondary"
                            leftIcon={<Archive size={14} className="md:w-4 md:h-4" />}
                            onClick={() => setShowInactiveModal(true)}
                            className="!bg-white/12 hover:!bg-white/20 !text-white !border-white/20 !rounded-lg md:!rounded-full max-md:w-full max-md:!px-2.5 max-md:!py-1.5 max-md:!text-[11px]"
                        >
                            Inactive Forms ({inactiveForms.length})
                        </Button>
                        <Button
                            variant="primary"
                            leftIcon={<Plus size={14} className="md:w-4 md:h-4" />}
                            onClick={handleCreate}
                            className="!bg-white hover:!bg-blue-50 !text-[#0a192f] !border-white/80 !font-bold !rounded-lg md:!rounded-full shadow-xs max-md:w-full max-md:!px-2.5 max-md:!py-1.5 max-md:!text-[11px]"
                        >
                            Create New Form
                        </Button>
                    </div>
                </div>
            </div>

            <div className={`flex items-center justify-between gap-2 md:gap-3 ${CARE_TOOLBAR_CARD_CLASS}`}>
                <div className="relative flex-1 min-w-0 md:max-w-md">
                    <Search size={13} className="pointer-events-none absolute left-2.5 md:left-3.5 top-1/2 -translate-y-1/2 text-slate-400 md:w-3.5 md:h-3.5" />
                    <input
                        type="text"
                        value={mobileSearchTerm}
                        onChange={(e) => {
                            setMobileSearchTerm(e.target.value);
                            setFormsPage(1);
                        }}
                        placeholder="Search assessment form title..."
                        aria-label="Search assessment forms"
                        className="w-full rounded-lg md:rounded-full border border-slate-200 bg-slate-50/70 md:bg-white pl-7 md:pl-9 pr-6 md:pr-8 py-1 md:py-2 text-[11px] md:text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15 transition-all"
                    />
                    {mobileSearchTerm && (
                        <button
                            type="button"
                            onClick={() => {
                                setMobileSearchTerm('');
                                setFormsPage(1);
                            }}
                            aria-label="Clear form search"
                            className="absolute right-2 md:right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            <X size={12} />
                        </button>
                    )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <span className="max-md:hidden rounded-full bg-emerald-50/90 border border-emerald-200/70 px-3 py-1 text-xs font-bold text-emerald-700 tabular-nums">
                        {totalActiveResponses} total response{totalActiveResponses === 1 ? '' : 's'}
                    </span>
                    <span className="rounded-lg md:rounded-full bg-slate-100/90 border border-slate-200/80 px-2.5 md:px-3 py-1 text-[10px] md:text-xs font-bold text-[#0c2348] shrink-0 tabular-nums">
                        {filteredForms.length} active
                    </span>
                </div>
            </div>

            <CareUnifiedList
                ariaLabel="Needs assessment forms list"
                onFitPageSize={onFitFormsPageSize}
                columns={[
                    { key: 'title', label: 'Form Title' },
                    { key: 'responses', label: 'Submissions' },
                    { key: 'updated', label: 'Last Updated' },
                    { key: 'status', label: 'Status', align: 'right' }
                ]}
                isLoading={loading}
                loadingText="Loading forms..."
                isEmpty={filteredForms.length === 0}
                emptyIcon={<ClipboardList size={22} />}
                emptyTitle="No assessment forms match your search."
                pagination={{
                    page: safeFormsPage,
                    pageSize: formsPageSize,
                    total: filteredForms.length,
                    itemLabel: 'forms',
                    isLoading: loading,
                    onPageChange: setFormsPage
                }}
            >
                {paginatedForms.map((form: any) => (
                    <CareUnifiedListRow
                        key={form.id}
                        leading={<ClipboardList size={16} />}
                        cells={[
                            { content: form.title },
                            {
                                content: `${form.responses ?? 0} response${(form.responses ?? 0) === 1 ? '' : 's'}`,
                                mobileLabel: 'Submissions',
                                className: 'whitespace-nowrap tabular-nums'
                            },
                            {
                                content: form.lastUpdated || '—',
                                mobileLabel: 'Updated',
                                className: 'whitespace-nowrap tabular-nums'
                            },
                            {
                                content: (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                        Active
                                    </span>
                                ),
                                isStatus: true,
                                align: 'right'
                            }
                        ]}
                        onClick={() => setDetailForm(form)}
                    />
                ))}
            </CareUnifiedList>

            {detailForm && (
                <FormDetailModal
                    form={detailForm}
                    canArchiveRecords={canArchiveRecords}
                    onClose={() => setDetailForm(null)}
                    onEdit={() => {
                        const target = detailForm;
                        setDetailForm(null);
                        void handleEdit(target);
                    }}
                    onPreview={() => {
                        const target = detailForm;
                        setDetailForm(null);
                        void handlePreview(target);
                    }}
                    onDuplicate={() => {
                        const target = detailForm;
                        setDetailForm(null);
                        void handleDuplicate(target);
                    }}
                    onDeactivate={() => {
                        const target = detailForm;
                        setDetailForm(null);
                        setDeleteConfirm(target);
                    }}
                />
            )}

            {showEditor && editingForm && (
                <FormEditorModal
                    form={editingForm}
                    setForm={setEditingForm}
                    questions={editingQuestions}
                    canDeleteRecords={canDeleteRecords}
                    onQuestionChange={handleQuestionChange}
                    onQuestionTypeChange={handleQuestionTypeChange}
                    onQuestionRequiredChange={handleQuestionRequiredChange}
                    onAddQuestion={addQuestion}
                    onRemoveQuestion={removeQuestion}
                    onBulkUpload={handleBulkQuestionsUpload}
                    onClose={() => setShowEditor(false)}
                    onSave={handleSaveForm}
                />
            )}

            {questionDeleteConfirm && (
                <QuestionDeleteConfirmModal
                    questionText={questionDeleteConfirm.questionText}
                    answerCount={questionDeleteConfirm.answerCount}
                    isDeleting={isDeletingQuestion}
                    onCancel={() => setQuestionDeleteConfirm(null)}
                    onConfirm={handleConfirmQuestionDelete}
                />
            )}

            {showPreview && previewForm && (
                <FormPreviewModal form={previewForm} onClose={() => setShowPreview(false)} />
            )}

            {deleteConfirm && canArchiveRecords && (
                <DeactivateFormModal
                    form={deleteConfirm}
                    isDeleting={isDeleting}
                    onCancel={() => setDeleteConfirm(null)}
                    onConfirm={handleDeleteForm}
                />
            )}

            {showInactiveModal && (
                <InactiveFormsModal forms={inactiveForms} canRestoreRecords={canRestoreRecords} onReactivate={handleReactivate} onClose={() => setShowInactiveModal(false)} />
            )}
        </div>
    );
};

export default CareStaffFormsPage;
