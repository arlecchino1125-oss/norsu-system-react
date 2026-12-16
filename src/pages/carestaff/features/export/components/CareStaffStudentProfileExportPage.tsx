import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    Download,
    FileArchive,
    FileSpreadsheet,
    Loader2,
    Printer,
    Search,
    User,
    Users,
    Check,
    ChevronDown,
    X
} from '../../../../../components/icons/solarIcons';
import { getAllStudentsForExport, getStudentByStudentId } from '../../../../../services/careStaffService';
import { ResolvedProfileImage } from '../../../../../components/ResolvedProfileImage';
import {
    exportAllActiveStudentsProfilePdf,
    exportStudentProfileSheetPdf,
    filterAndSortActiveStudents,
    formatMiddleInitial,
    mapStudentToProfileSheetData,
    normalizeStudentSuffix,
    resolveStudentProfilePhotoUrl,
    type BulkStudentProfilePdfProgress,
    type StudentProfileSheetData
} from '../../../../../utils/studentProfileSheetPdf';
import { toTitleCase } from '../../../../../utils/formatters';

export interface CareStaffStudentProfileExportPageProps {
    showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
    handleExportExcel?: () => void;
    handleExportZip?: () => void;
    canExportStudents?: boolean;
    exportStatus?: string | null;
}

const YesNoCircles: React.FC<{ isYes: boolean }> = ({ isYes }) => (
    <div className="flex flex-col items-center justify-center py-0.5 leading-none">
        <div className="flex items-center gap-2">
            <span
                className={`inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border-[1.5px] text-[7px] font-black tracking-tighter ${
                    !isYes
                        ? 'border-slate-800 bg-slate-200/80 text-slate-950 shadow-inner'
                        : 'border-slate-600 bg-white text-slate-700'
                }`}
            >
                NO
            </span>
            <span
                className={`inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border-[1.5px] text-[6.5px] font-black tracking-tighter ${
                    isYes
                        ? 'border-slate-800 bg-slate-200/80 text-slate-950 shadow-inner'
                        : 'border-slate-600 bg-white text-slate-700'
                }`}
            >
                YES
            </span>
        </div>
        <span className="mt-0.5 text-[9px] font-medium text-[#002060]">
            {isYes ? 'Yes' : 'No'}
        </span>
    </div>
);

const LABEL_CELL_STYLE: React.CSSProperties = {
    backgroundColor: '#EEECE1',
    color: '#002060',
    borderRight: '1px solid #D0D7DE',
    borderBottom: '1px solid #D0D7DE'
};

const VALUE_CELL_STYLE: React.CSSProperties = {
    backgroundColor: '#FFFFFF',
    color: '#002060',
    borderRight: '1px solid #E2E8F0',
    borderBottom: '1.5px solid #00B0F0'
};

const BANNER_CELL_STYLE: React.CSSProperties = {
    backgroundColor: '#E6B8B7',
    color: '#111827',
    marginTop: '-1.5px',
    borderTop: '1.5px solid #00B0F0',
    borderBottom: '1.5px solid #00B0F0',
    borderRight: '1px solid #D0D7DE'
};

const SheetRow: React.FC<{ columns: string; children: React.ReactNode }> = ({ columns, children }) => (
    <div className="grid w-full" style={{ gridTemplateColumns: columns }}>
        {children}
    </div>
);

const SheetLabelCell: React.FC<{ children: React.ReactNode; className?: string }> = ({
    children,
    className = ''
}) => (
    <div
        style={LABEL_CELL_STYLE}
        className={`px-1.5 py-1 font-bold uppercase flex items-center text-[9px] leading-tight ${className}`}
    >
        <span className="min-w-0 break-words">{children}</span>
    </div>
);

const SheetValueCell: React.FC<{ children?: React.ReactNode; className?: string }> = ({
    children,
    className = ''
}) => (
    <div
        style={VALUE_CELL_STYLE}
        className={`px-2 py-1 flex items-center justify-start text-left text-[10px] leading-snug min-w-0 ${className}`}
    >
        <span className="min-w-0 w-full break-words whitespace-normal">{children}</span>
    </div>
);

const SheetYesNoCell: React.FC<{ isYes: boolean }> = ({ isYes }) => (
    <div style={VALUE_CELL_STYLE} className="px-1.5 py-0.5 flex items-center justify-center">
        <YesNoCircles isYes={isYes} />
    </div>
);

const SheetBannerRow: React.FC<{ title: string }> = ({ title }) => (
    <div
        style={BANNER_CELL_STYLE}
        className="w-full py-0.5 text-center text-[11px] font-extrabold uppercase underline tracking-wide"
    >
        {title}
    </div>
);

export const StudentProfilePaperSheet: React.FC<{
    data: StudentProfileSheetData;
    studentRecord: any;
    resolvedPhotoUrl: string | null;
}> = ({ data, studentRecord, resolvedPhotoUrl }) => {
    return (
        <div
            id="student-profile-printable-sheet"
            className="mx-auto w-full min-w-[700px] max-w-[210mm] bg-white p-4 sm:p-6 shadow-lg border border-slate-200 text-[11px] leading-tight select-text"
            style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
        >
            {/* Header Section (Balanced unstretched university header + exact 1:1 student photo) */}
            <div className="flex items-center justify-between gap-3 pb-2">
                <div className="flex-1 flex items-center justify-center gap-3 min-w-0">
                    <img
                        src="/norsu.png"
                        alt="NORSU Seal"
                        className="w-[74px] h-[74px] aspect-square object-contain shrink-0"
                    />
                    <div className="inline-flex flex-col items-stretch text-center shrink-0">
                        <div className="flex items-center justify-between gap-3 text-[9px] text-slate-900">
                            <span>RA 9299</span>
                            <span className="font-bold">Republic of the Philippines</span>
                            <span>June 25, 2004</span>
                        </div>
                        <div className="border-b-2 border-slate-800 pb-0.5 mt-0.5 px-1 text-[18px] font-extrabold tracking-tight leading-none whitespace-nowrap">
                            <span className="text-[#CC0000]">N</span>
                            <span className="text-[#003399]">egros </span>
                            <span className="text-[#CC0000]">O</span>
                            <span className="text-[#003399]">riental </span>
                            <span className="text-[#CC0000]">S</span>
                            <span className="text-[#003399]">tate </span>
                            <span className="text-[#CC0000]">U</span>
                            <span className="text-[#003399]">niversity</span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2 text-[8px] text-slate-800">
                            <span>NOPS (1907)</span>
                            <span>NOTS (1927)</span>
                            <span>EVSAT (1956)</span>
                            <span>CVPC (1983)</span>
                        </div>
                        <p className="mt-0.5 text-[8.5px] font-bold text-slate-900 whitespace-nowrap">
                            Guihulngan Campus, Guihulngan City, Negros Oriental, Philippines 6214
                        </p>
                        <h2
                            className="mt-1.5 text-[18px] font-black uppercase tracking-wider leading-none"
                            style={{ color: '#0F766E' }}
                        >
                            STUDENT&apos;S PROFILE
                        </h2>
                    </div>
                </div>

                {/* Top-Right Student Portrait Box (Exact 1:1 square ratio) */}
                <div className="w-[106px] h-[106px] aspect-square border border-slate-500 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                    {studentRecord?.profile_picture_url && String(studentRecord.profile_picture_url).startsWith('/') ? (
                        <img
                            src={studentRecord.profile_picture_url}
                            alt={data.fullName || 'Student Photo'}
                            className="w-full h-full object-cover object-center"
                        />
                    ) : studentRecord?.profile_picture_url ? (
                        <ResolvedProfileImage
                            storedValue={studentRecord.profile_picture_url}
                            studentId={String(studentRecord.student_id || '')}
                            alt={data.fullName || 'Student Photo'}
                            className="w-full h-full object-cover object-center"
                            previewOnClick={false}
                        />
                    ) : resolvedPhotoUrl ? (
                        <img
                            src={resolvedPhotoUrl}
                            alt={data.fullName || 'Student Photo'}
                            className="w-full h-full object-cover object-center"
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400 p-2 text-center">
                            <User size={26} className="stroke-[1.5]" />
                            <span className="mt-1 text-[8.5px] font-semibold uppercase">2x2 Photo</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Main Compact Form Grid (Matches Exported 1-Page PDF Row-for-Row) */}
            <div className="w-full border-t border-l border-[#D0D7DE]">
                {/* Row 1: STUDENT'S I.D. NO. | FULL NAME */}
                <SheetRow columns="18% 18% 14% 50%">
                    <SheetLabelCell>STUDENT&apos;S I.D. NO.:</SheetLabelCell>
                    <SheetValueCell className="font-medium">{data.studentId}</SheetValueCell>
                    <SheetLabelCell>FULL NAME:</SheetLabelCell>
                    <SheetValueCell className="font-medium">{data.fullName}</SheetValueCell>
                </SheetRow>

                {/* Row 2: COURSE (Full Width so long degree + major + year level fit on 1 row) */}
                <SheetRow columns="18% 82%">
                    <SheetLabelCell>COURSE:</SheetLabelCell>
                    <SheetValueCell>{data.course}</SheetValueCell>
                </SheetRow>

                {/* Row 3: ADDRESS (Full Width with generous room so long addresses never truncate) */}
                <SheetRow columns="18% 82%">
                    <SheetLabelCell>ADDRESS:</SheetLabelCell>
                    <SheetValueCell className="min-h-[1.75rem]">{data.address}</SheetValueCell>
                </SheetRow>

                {/* Row 4: EMAIL ADDRESS | FB ACCOUNT */}
                <SheetRow columns="18% 32% 12% 38%">
                    <SheetLabelCell>EMAIL ADDRESS:</SheetLabelCell>
                    <SheetValueCell className="text-purple-700 underline [&_span]:break-all">
                        {data.email}
                    </SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">FB ACCOUNT:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900 [&_span]:break-all">
                        {data.fbAccount}
                    </SheetValueCell>
                </SheetRow>

                {/* Row 5: DATE OF BIRTH | AGE | SEX | CONTACT NO */}
                <SheetRow columns="18% 18% 6% 8% 6% 12% 13% 19%">
                    <SheetLabelCell>DATE OF BIRTH:</SheetLabelCell>
                    <SheetValueCell>{data.dateOfBirth}</SheetValueCell>
                    <SheetLabelCell>AGE:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900">{data.age}</SheetValueCell>
                    <SheetLabelCell>SEX:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900">{data.sex}</SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">CONTACT NO:</SheetLabelCell>
                    <SheetValueCell>{data.contactNo}</SheetValueCell>
                </SheetRow>

                {/* Row 6: PLACE OF BIRTH | CIVIL STATUS | RELIGION */}
                <SheetRow columns="18% 32% 12% 13% 10% 15%">
                    <SheetLabelCell className="text-[9px]">PLACE OF BIRTH:</SheetLabelCell>
                    <SheetValueCell>{data.placeOfBirth}</SheetValueCell>
                    <SheetLabelCell className="text-[9px]">CIVIL STATUS:</SheetLabelCell>
                    <SheetValueCell>{data.civilStatus}</SheetValueCell>
                    <SheetLabelCell className="text-[9px]">RELIGION:</SheetLabelCell>
                    <SheetValueCell>{data.religion}</SheetValueCell>
                </SheetRow>

                {/* Row 7: SCHOOL LAST ATTENDED | SCHOOL YEAR */}
                <SheetRow columns="18% 52% 13% 17%">
                    <SheetLabelCell className="text-[9px]">SCHOOL LAST ATTENDED:</SheetLabelCell>
                    <SheetValueCell>{data.schoolLastAttended}</SheetValueCell>
                    <SheetLabelCell className="text-[9px]">SCHOOL YEAR:</SheetLabelCell>
                    <SheetValueCell>{data.schoolYear}</SheetValueCell>
                </SheetRow>

                {/* Row 8: PERSON SUPPORTING STUDIES | CONTACT NO */}
                <SheetRow columns="18% 52% 13% 17%">
                    <SheetLabelCell className="text-[8.5px]">
                        PERSON SUPPORTING STUDIES (ASIDE FROM PARENTS):
                    </SheetLabelCell>
                    <SheetValueCell>{data.supporterName}</SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">CONTACT NO:</SheetLabelCell>
                    <SheetValueCell>{data.supporterContact}</SheetValueCell>
                </SheetRow>

                {/* Row 9: PWD | IF YES, PLEASE SPECIFY */}
                <SheetRow columns="18% 18% 14% 50%">
                    <SheetLabelCell className="text-[8.5px]">
                        PERSON WITH DISABILITY (PWD)?
                    </SheetLabelCell>
                    <SheetYesNoCell isYes={data.isPwd} />
                    <SheetLabelCell className="text-[8.5px]">IF YES, PLEASE SPECIFY:</SheetLabelCell>
                    <SheetValueCell>{data.pwdSpecify}</SheetValueCell>
                </SheetRow>

                {/* Row 10: INDIGENOUS GROUP | IF YES, PLEASE SPECIFY */}
                <SheetRow columns="18% 18% 14% 50%">
                    <SheetLabelCell className="text-[8.5px]">
                        MEMBER OF ANY INDIGENOUS GROUP?
                    </SheetLabelCell>
                    <SheetYesNoCell isYes={data.isIndigenous} />
                    <SheetLabelCell className="text-[8.5px]">IF YES, PLEASE SPECIFY:</SheetLabelCell>
                    <SheetValueCell>{data.indigenousSpecify}</SheetValueCell>
                </SheetRow>

                {/* Row 11: SOLO PARENT | DEPENDENT OF A SOLO PARENT (Paired on 1 row) */}
                <SheetRow columns="18% 18% 42% 22%">
                    <SheetLabelCell className="text-[9px]">ARE YOU A SOLO PARENT?</SheetLabelCell>
                    <SheetYesNoCell isYes={data.isSoloParent} />
                    <SheetLabelCell className="text-[9px]">
                        ARE YOU A DEPENDENT OF A SOLO PARENT?
                    </SheetLabelCell>
                    <SheetYesNoCell isYes={data.isDependentOfSoloParent} />
                </SheetRow>

                {/* FAMILY BACKGROUND */}
                <SheetBannerRow title="FAMILY BACKGROUND" />

                {/* Row 12: FATHER'S NAME | OCCUPATION | CONTACT NO */}
                <SheetRow columns="18% 32% 12% 13% 11% 14%">
                    <SheetLabelCell>FATHER&apos;S NAME:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900">{data.fatherName}</SheetValueCell>
                    <SheetLabelCell className="text-[9px]">OCCUPATION:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900">{data.fatherOccupation}</SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">CONTACT NO:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900">{data.fatherContact}</SheetValueCell>
                </SheetRow>

                {/* Row 13: MOTHER'S NAME | OCCUPATION | CONTACT NO */}
                <SheetRow columns="18% 32% 12% 13% 11% 14%">
                    <SheetLabelCell>MOTHER&apos;S NAME:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900">{data.motherName}</SheetValueCell>
                    <SheetLabelCell className="text-[9px]">OCCUPATION:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900">{data.motherOccupation}</SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">CONTACT NO:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900">{data.motherContact}</SheetValueCell>
                </SheetRow>

                {/* Row 14: PARENT'S ADDRESS (Full width) */}
                <SheetRow columns="18% 82%">
                    <SheetLabelCell>PARENT&apos;S ADDRESS:</SheetLabelCell>
                    <SheetValueCell>{data.parentAddress}</SheetValueCell>
                </SheetRow>

                {/* Row 15: NUMBER OF CHILDREN YOUR PARENTS HAVE | YOUR BIRTH ORDER */}
                <SheetRow columns="24% 26% 24% 26%">
                    <SheetLabelCell className="text-[8.5px]">
                        NUMBER OF CHILDREN YOUR PARENTS HAVE:
                    </SheetLabelCell>
                    <SheetValueCell>{data.parentsNumChildren}</SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">
                        YOUR BIRTH ORDER IN THE FAMILY:
                    </SheetLabelCell>
                    <SheetValueCell>{data.birthOrder}</SheetValueCell>
                </SheetRow>

                {/* Row 16: IF MARRIED, NAME OF SPOUSE | OCCUPATION | NO. OF CHILDREN */}
                <SheetRow columns="18% 32% 12% 14% 14% 10%">
                    <SheetLabelCell className="text-[8.5px]">
                        IF MARRIED, NAME OF SPOUSE:
                    </SheetLabelCell>
                    <SheetValueCell>{data.spouseName}</SheetValueCell>
                    <SheetLabelCell className="text-[9px]">OCCUPATION:</SheetLabelCell>
                    <SheetValueCell>{data.spouseOccupation}</SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">NO. OF CHILDREN:</SheetLabelCell>
                    <SheetValueCell>{data.numChildren}</SheetValueCell>
                </SheetRow>

                {/* GUARDIAN (Compact 2-row layout) */}
                <SheetBannerRow title="GUARDIAN" />

                {/* Row 17: FULL NAME | RELATION | CONTACT NO */}
                <SheetRow columns="18% 32% 11% 14% 11% 14%">
                    <SheetLabelCell>FULL NAME:</SheetLabelCell>
                    <SheetValueCell>{data.guardianFullName}</SheetValueCell>
                    <SheetLabelCell className="text-[9px]">RELATION:</SheetLabelCell>
                    <SheetValueCell>{data.guardianRelation}</SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">CONTACT NO:</SheetLabelCell>
                    <SheetValueCell>{data.guardianContact}</SheetValueCell>
                </SheetRow>

                {/* Row 18: GUARDIAN ADDRESS */}
                <SheetRow columns="18% 82%">
                    <SheetLabelCell>ADDRESS:</SheetLabelCell>
                    <SheetValueCell>{data.guardianAddress}</SheetValueCell>
                </SheetRow>

                {/* PERSON TO CONTACT (IN CASE OF EMERGENCY) */}
                <SheetBannerRow title="PERSON TO CONTACT (IN CASE OF EMERGENCY)" />

                {/* Row 19: FULL NAME | RELATION | CONTACT NO */}
                <SheetRow columns="18% 32% 11% 14% 11% 14%">
                    <SheetLabelCell>FULL NAME:</SheetLabelCell>
                    <SheetValueCell>{data.emergencyFullName}</SheetValueCell>
                    <SheetLabelCell className="text-[9px]">RELATION:</SheetLabelCell>
                    <SheetValueCell>{data.emergencyRelation}</SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">CONTACT NO:</SheetLabelCell>
                    <SheetValueCell>{data.emergencyContact}</SheetValueCell>
                </SheetRow>

                {/* Row 20: EMERGENCY ADDRESS */}
                <SheetRow columns="18% 82%">
                    <SheetLabelCell>ADDRESS:</SheetLabelCell>
                    <SheetValueCell>{data.emergencyAddress}</SheetValueCell>
                </SheetRow>

                {/* EDUCATIONAL BACKGROUND */}
                <SheetBannerRow title="EDUCATIONAL BACKGROUND" />

                {/* Row 21: ELEMENTARY | YEAR GRADUATED */}
                <SheetRow columns="18% 54% 14% 14%">
                    <SheetLabelCell>ELEMENTARY:</SheetLabelCell>
                    <SheetValueCell>{data.elementarySchool}</SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">YEAR GRADUATED:</SheetLabelCell>
                    <SheetValueCell>{data.elementaryYearGraduated}</SheetValueCell>
                </SheetRow>

                {/* Row 22: HIGH SCHOOL | YEAR GRADUATED */}
                <SheetRow columns="18% 54% 14% 14%">
                    <SheetLabelCell>HIGH SCHOOL:</SheetLabelCell>
                    <SheetValueCell>{data.highSchool}</SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">YEAR GRADUATED:</SheetLabelCell>
                    <SheetValueCell>{data.highSchoolYearGraduated}</SheetValueCell>
                </SheetRow>

                {/* Row 23: COLLEGE | YEAR GRADUATED */}
                <SheetRow columns="18% 54% 14% 14%">
                    <SheetLabelCell>COLLEGE:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900">{data.collegeSchool}</SheetValueCell>
                    <SheetLabelCell className="text-[8.5px]">YEAR GRADUATED:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900">
                        {data.collegeYearGraduated}
                    </SheetValueCell>
                </SheetRow>

                {/* Row 24: HONOR/AWARD RECEIVED */}
                <SheetRow columns="18% 82%">
                    <SheetLabelCell className="text-[9px]">HONOR/AWARD RECEIVED:</SheetLabelCell>
                    <SheetValueCell>{data.honorAwardReceived}</SheetValueCell>
                </SheetRow>

                {/* EXTRA-CURRICULAR INVOLVEMENT */}
                <SheetBannerRow title="EXTRA-CURRICULAR INVOLVEMENT" />

                {/* Row 25: NAME OF ACTIVITIES */}
                <SheetRow columns="18% 82%">
                    <SheetLabelCell className="text-[9px]">NAME OF ACTIVITIES:</SheetLabelCell>
                    <SheetValueCell className="text-slate-900">
                        {data.extracurricularActivities}
                    </SheetValueCell>
                </SheetRow>

                {/* SCHOLARSHIPS */}
                <SheetBannerRow title="SCHOLARSHIPS" />

                {/* Row 26: NAME OF SCHOLARSHIP AVAILED */}
                <SheetRow columns="18% 82%">
                    <SheetLabelCell className="text-[9px]">
                        NAME OF SCHOLARSHIP AVAILED:
                    </SheetLabelCell>
                    <SheetValueCell className="text-slate-900">
                        {data.scholarshipsAvailed}
                    </SheetValueCell>
                </SheetRow>
            </div>
        </div>
    );
};

const CareStaffStudentProfileExportPage: React.FC<CareStaffStudentProfileExportPageProps> = ({
    showToast,
    handleExportExcel,
    handleExportZip,
    canExportStudents = true,
    exportStatus = null
}) => {
    const [exportMode, setExportMode] = useState<'single' | 'bulk'>('single');
    const [selectedStudentId, setSelectedStudentId] = useState<string>('');
    const [studentSearch, setStudentSearch] = useState('');
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [isExportingPdf, setIsExportingPdf] = useState(false);
    const [bulkCourseFilter, setBulkCourseFilter] = useState<string>('All');
    const [bulkYearFilter, setBulkYearFilter] = useState<string>('All');
    const [bulkIncludePhotos, setBulkIncludePhotos] = useState<boolean>(true);
    const [isBulkExporting, setIsBulkExporting] = useState<boolean>(false);
    const [bulkProgress, setBulkProgress] = useState<BulkStudentProfilePdfProgress | null>(null);
    const bulkAbortRef = useRef<AbortController | null>(null);
    const dropdownRef = useRef<HTMLDivElement | null>(null);

    const { data: students = [], isLoading: studentsLoading } = useQuery({
        queryKey: ['care_staff_sample_export_students'],
        queryFn: getAllStudentsForExport,
        staleTime: 60_000
    });

    // Abort any running bulk export if the user leaves the Export tab
    useEffect(() => {
        return () => {
            bulkAbortRef.current?.abort();
        };
    }, []);

    const activeStudents = useMemo(() => filterAndSortActiveStudents(students), [students]);

    const bulkCourseOptions = useMemo(() => {
        const set = new Set<string>();
        activeStudents.forEach((s: any) => {
            const c = String(s?.course || '').trim();
            if (c) set.add(c);
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [activeStudents]);

    const bulkYearOptions = useMemo(() => {
        const set = new Set<string>();
        activeStudents.forEach((s: any) => {
            const y = String(s?.year_level || '').trim();
            if (y) set.add(y);
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [activeStudents]);

    const bulkTargetStudents = useMemo(
        () =>
            filterAndSortActiveStudents(students, {
                course: bulkCourseFilter,
                yearLevel: bulkYearFilter
            }),
        [students, bulkCourseFilter, bulkYearFilter]
    );

    // Close student picker dropdown when clicking outside
    useEffect(() => {
        if (!dropdownOpen) return;
        const handleOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [dropdownOpen]);

    const allOptions = useMemo(() => {
        return (students || []).map((s: any) => {
            const baseName = toTitleCase(
                [s.last_name, s.first_name]
                    .filter((v) => v && !/^(0|none|n\/?a)$/i.test(String(v).trim()))
                    .join(' ')
            );
            const middleInitial = formatMiddleInitial(s.middle_name);
            const suffix = normalizeStudentSuffix(s.suffix);
            const fullName = [baseName, middleInitial, suffix].filter(Boolean).join(' ');
            return {
                studentId: String(s.student_id || ''),
                label: `${fullName || s.student_id} (${s.student_id})`,
                subLabel: [s.course, s.year_level].filter(Boolean).join(' · '),
                record: s
            };
        });
    }, [students]);

    const filteredOptions = useMemo(() => {
        const q = studentSearch.trim().toLowerCase();
        if (!q) return allOptions;
        return allOptions.filter(
            (opt) =>
                opt.label.toLowerCase().includes(q) ||
                opt.studentId.toLowerCase().includes(q) ||
                opt.subLabel.toLowerCase().includes(q)
        );
    }, [allOptions, studentSearch]);

    const selectedOption = useMemo(() => {
        if (selectedStudentId) {
            const match = allOptions.find((opt) => opt.studentId === selectedStudentId);
            if (match) return match;
        }
        return allOptions[0] || null;
    }, [allOptions, selectedStudentId]);

    const previewTargetRecord = useMemo(() => {
        if (exportMode === 'bulk') {
            return bulkTargetStudents[0] || selectedOption?.record || null;
        }
        return selectedOption?.record || null;
    }, [exportMode, bulkTargetStudents, selectedOption]);

    const previewStudentId = String(previewTargetRecord?.student_id || '');

    const { data: fullStudentRecord } = useQuery({
        queryKey: ['care_staff_sample_export_student_detail', previewStudentId],
        queryFn: () => getStudentByStudentId(previewStudentId),
        enabled: Boolean(previewStudentId),
        staleTime: 60_000
    });

    const activeStudentRecord = fullStudentRecord || previewTargetRecord;

    const sheetData = useMemo(
        () => (activeStudentRecord ? mapStudentToProfileSheetData(activeStudentRecord) : null),
        [activeStudentRecord]
    );

    const { data: resolvedPhotoUrl = null } = useQuery({
        queryKey: [
            'care_staff_sample_export_student_photo',
            activeStudentRecord?.student_id,
            activeStudentRecord?.profile_picture_url
        ],
        queryFn: () => resolveStudentProfilePhotoUrl(activeStudentRecord),
        enabled: Boolean(activeStudentRecord?.profile_picture_url),
        staleTime: 240_000
    });

    const handleDownloadPdf = async () => {
        if (!activeStudentRecord || !sheetData) return;
        setIsExportingPdf(true);
        try {
            const photoUrl = resolvedPhotoUrl ?? (await resolveStudentProfilePhotoUrl(activeStudentRecord));
            await exportStudentProfileSheetPdf(sheetData, {
                studentRecord: activeStudentRecord,
                photoUrl,
                logoUrl: '/norsu.png'
            });
            showToast?.(`Exported ${sheetData.fullName || sheetData.studentId} profile to 1-page PDF.`, 'success');
        } catch (err) {
            console.error('Failed to export student profile PDF:', err);
            showToast?.('Failed to export student profile PDF.', 'error');
        } finally {
            setIsExportingPdf(false);
        }
    };

    const handleDownloadAllActivePdf = async () => {
        if (bulkTargetStudents.length === 0) {
            showToast?.('No active students match the selected filter.', 'info');
            return;
        }

        const controller = new AbortController();
        bulkAbortRef.current = controller;
        setIsBulkExporting(true);
        setBulkProgress({
            phase: 'preparing',
            completed: 0,
            total: bulkTargetStudents.length,
            photosLoaded: 0
        });

        try {
            const dateStamp = new Date().toISOString().slice(0, 10);
            const scopeTag = [
                bulkCourseFilter !== 'All' ? bulkCourseFilter.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 28) : 'All_Active',
                bulkYearFilter !== 'All' ? bulkYearFilter.replace(/[^a-zA-Z0-9]+/g, '_') : ''
            ]
                .filter(Boolean)
                .join('_');

            const result = await exportAllActiveStudentsProfilePdf(bulkTargetStudents, {
                includePhotos: bulkIncludePhotos,
                logoUrl: '/norsu.png',
                fileName: `Student_Profiles_${scopeTag}_${dateStamp}.pdf`,
                signal: controller.signal,
                onProgress: (progress) => setBulkProgress(progress)
            });

            if (result.cancelled) {
                showToast?.('Bulk student profile PDF export cancelled.', 'info');
            } else {
                showToast?.(
                    `Exported ${result.exportedCount.toLocaleString()} active student profile${result.exportedCount === 1 ? '' : 's'} into 1 PDF (${result.photosLoaded.toLocaleString()} photos embedded).`,
                    'success'
                );
            }
        } catch (err) {
            console.error('Failed to bulk export active student profiles PDF:', err);
            showToast?.('Failed to export all active student profiles to PDF.', 'error');
        } finally {
            bulkAbortRef.current = null;
            setIsBulkExporting(false);
            setBulkProgress(null);
        }
    };

    const handleCancelBulkExport = () => {
        bulkAbortRef.current?.abort();
    };

    const handlePrintSheet = () => {
        if (!sheetData) return;
        const sheetElement = document.getElementById('student-profile-printable-sheet');
        if (!sheetElement) {
            window.print();
            return;
        }

        const printWindow = window.open('', '_blank', 'width=900,height=1100');
        if (!printWindow) {
            window.print();
            return;
        }

        const stylesheets = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
            .map((el) => el.outerHTML)
            .join('\n');

        printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
    <title>Student Profile - ${sheetData.fullName || sheetData.studentId}</title>
    ${stylesheets}
    <style>
        @page { size: A4 portrait; margin: 8mm; }
        html, body {
            margin: 0;
            padding: 0;
            width: 194mm;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }
        #student-profile-printable-sheet {
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 auto !important;
            min-width: 0 !important;
            max-width: 194mm !important;
            width: 194mm !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
        }
    </style>
</head>
<body>
    ${sheetElement.outerHTML}
</body>
</html>`);
        printWindow.document.close();
        printWindow.focus();

        const images = Array.from(printWindow.document.images);
        const waitForImages = Promise.all(
            images.map((img) =>
                img.complete
                    ? Promise.resolve()
                    : new Promise<void>((resolve) => {
                          img.onload = () => resolve();
                          img.onerror = () => resolve();
                      })
            )
        );

        void Promise.race([
            waitForImages,
            new Promise<void>((resolve) => window.setTimeout(resolve, 1500))
        ]).then(() => {
            window.setTimeout(() => {
                // Guarantee single A4 page fit (~281mm printable height = ~1062px at 96dpi)
                const printableSheet = printWindow.document.getElementById('student-profile-printable-sheet');
                if (printableSheet) {
                    const maxHeightPx = 1035;
                    const actualHeightPx = printableSheet.scrollHeight;
                    if (actualHeightPx > maxHeightPx) {
                        const fitScale = Number((maxHeightPx / actualHeightPx).toFixed(4));
                        printableSheet.style.setProperty('zoom', String(fitScale));
                    }
                }
                printWindow.print();
                printWindow.close();
            }, 150);
        });
    };

    const isAnyExportBusy = isExportingPdf || isBulkExporting || Boolean(exportStatus);

    return (
        <div className="flex-1 min-h-0 flex flex-col gap-3 md:overflow-y-auto custom-scrollbar pb-4">
            {/* Compact Single-Row Export Bar (Tabs + Mode Controls + Excel/ZIP inline) */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-2.5 sm:px-3.5 sm:py-2.5 shadow-2xs shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                    {/* Profile PDF Mode Tabs */}
                    <div
                        role="tablist"
                        aria-label="Student profile PDF export mode"
                        className="inline-flex items-center rounded-xl bg-slate-100 p-1 shrink-0"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={exportMode === 'single'}
                            disabled={isBulkExporting}
                            onClick={() => setExportMode('single')}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                                exportMode === 'single'
                                    ? 'bg-white text-slate-900 shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            } disabled:opacity-60`}
                        >
                            <User size={13} className={exportMode === 'single' ? 'text-blue-600' : 'text-slate-400'} />
                            <span>Single Profile</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={exportMode === 'bulk'}
                            disabled={isExportingPdf}
                            onClick={() => setExportMode('bulk')}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                                exportMode === 'bulk'
                                    ? 'bg-white text-slate-900 shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            } disabled:opacity-60`}
                        >
                            <Users size={13} className={exportMode === 'bulk' ? 'text-emerald-600' : 'text-slate-400'} />
                            <span>All Active PDF</span>
                            <span
                                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                                    exportMode === 'bulk'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-slate-200/80 text-slate-600'
                                }`}
                            >
                                {studentsLoading ? '…' : activeStudents.length.toLocaleString()}
                            </span>
                        </button>
                    </div>

                    {/* Mode-Specific Controls Inline Next to Tabs */}
                    {exportMode === 'single' ? (
                        <>
                            <div ref={dropdownRef} className="relative flex-1 min-w-[200px]">
                                <label htmlFor="student-export-picker-trigger" className="sr-only">
                                    Choose student to preview and export
                                </label>
                                <button
                                    id="student-export-picker-trigger"
                                    type="button"
                                    disabled={studentsLoading || allOptions.length === 0}
                                    onClick={() => setDropdownOpen((v) => !v)}
                                    className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-left text-xs font-bold text-slate-800 shadow-2xs transition hover:border-blue-300 hover:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15 disabled:opacity-60"
                                >
                                    <div className="min-w-0 flex-1 truncate">
                                        {studentsLoading ? (
                                            <span className="text-slate-400">Loading students…</span>
                                        ) : selectedOption ? (
                                            <>
                                                <span>{selectedOption.label}</span>
                                                {selectedOption.subLabel && (
                                                    <span className="ml-1.5 text-[11px] font-medium text-slate-400">
                                                        — {selectedOption.subLabel}
                                                    </span>
                                                )}
                                            </>
                                        ) : (
                                            <span className="text-slate-400">No students available</span>
                                        )}
                                    </div>
                                    <ChevronDown size={14} className="text-slate-400 shrink-0" />
                                </button>

                                {dropdownOpen && (
                                    <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                                        <div className="p-2.5 border-b border-slate-100 bg-slate-50/60">
                                            <div className="relative">
                                                <Search
                                                    size={14}
                                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                                />
                                                <input
                                                    type="text"
                                                    value={studentSearch}
                                                    onChange={(e) => setStudentSearch(e.target.value)}
                                                    placeholder="Search student by name, ID, or course..."
                                                    autoFocus
                                                    className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div className="max-h-64 overflow-y-auto divide-y divide-slate-50">
                                            {filteredOptions.length === 0 ? (
                                                <div className="p-4 text-center text-xs text-slate-400">
                                                    No matching students found.
                                                </div>
                                            ) : (
                                                filteredOptions.map((opt) => {
                                                    const isSelected = opt.studentId === selectedOption?.studentId;
                                                    return (
                                                        <button
                                                            key={opt.studentId}
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedStudentId(opt.studentId);
                                                                setDropdownOpen(false);
                                                            }}
                                                            className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left transition hover:bg-blue-50/60 ${
                                                                isSelected ? 'bg-blue-50/80' : ''
                                                            }`}
                                                        >
                                                            <div className="min-w-0">
                                                                <div className="text-xs font-bold text-slate-800 truncate">
                                                                    {opt.label}
                                                                </div>
                                                                {opt.subLabel && (
                                                                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                                                        {opt.subLabel}
                                                                    </p>
                                                                )}
                                                            </div>
                                                            {isSelected && <Check size={15} className="text-blue-600 shrink-0" />}
                                                        </button>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                    type="button"
                                    onClick={handlePrintSheet}
                                    disabled={!sheetData || isAnyExportBusy}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-blue-300 hover:bg-blue-50/40 disabled:opacity-50"
                                >
                                    <Printer size={14} className="text-blue-600" />
                                    <span>Print</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => void handleDownloadPdf()}
                                    disabled={!sheetData || isAnyExportBusy}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {isExportingPdf ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <Download size={14} />
                                    )}
                                    <span>Export PDF</span>
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <select
                                aria-label="Filter active students by course"
                                value={bulkCourseFilter}
                                onChange={(e) => setBulkCourseFilter(e.target.value)}
                                disabled={isBulkExporting || studentsLoading}
                                className="max-w-[200px] rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 focus:bg-white disabled:opacity-60"
                            >
                                <option value="All">All Courses ({activeStudents.length.toLocaleString()})</option>
                                {bulkCourseOptions.map((course) => (
                                    <option key={course} value={course}>
                                        {course}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label="Filter active students by year level"
                                value={bulkYearFilter}
                                onChange={(e) => setBulkYearFilter(e.target.value)}
                                disabled={isBulkExporting || studentsLoading}
                                className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 focus:bg-white disabled:opacity-60"
                            >
                                <option value="All">All Year Levels</option>
                                {bulkYearOptions.map((yr) => (
                                    <option key={yr} value={yr}>
                                        {yr}
                                    </option>
                                ))}
                            </select>

                            <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/60 px-2.5 py-1.5 text-xs font-semibold text-slate-700 select-none cursor-pointer shrink-0">
                                <input
                                    type="checkbox"
                                    checked={bulkIncludePhotos}
                                    onChange={(e) => setBulkIncludePhotos(e.target.checked)}
                                    disabled={isBulkExporting}
                                    className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                />
                                <span>1:1 photos</span>
                            </label>

                            <div className="flex items-center gap-1.5 shrink-0 xl:ml-auto">
                                {isBulkExporting ? (
                                    <button
                                        type="button"
                                        onClick={handleCancelBulkExport}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                                    >
                                        <X size={14} />
                                        <span>Cancel</span>
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => void handleDownloadAllActivePdf()}
                                        disabled={studentsLoading || bulkTargetStudents.length === 0 || isAnyExportBusy}
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                                    >
                                        <Download size={14} />
                                        <span>
                                            Export All Active ({bulkTargetStudents.length.toLocaleString()})
                                        </span>
                                    </button>
                                )}
                            </div>
                        </>
                    )}

                    {/* Dataset Exports (Excel & ZIP) Inline on the Right */}
                    {canExportStudents && (handleExportExcel || handleExportZip) && (
                        <>
                            <span className="hidden lg:block h-5 w-px bg-slate-200 shrink-0" aria-hidden="true" />
                            <div className="flex items-center gap-1.5 shrink-0">
                                {handleExportExcel && (
                                    <button
                                        type="button"
                                        onClick={handleExportExcel}
                                        disabled={isAnyExportBusy}
                                        title="Export student profiles as an Excel spreadsheet with signed document links"
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-purple-300 hover:bg-purple-50/40 disabled:opacity-50"
                                    >
                                        <FileSpreadsheet size={14} className="text-emerald-600" />
                                        <span>Excel</span>
                                    </button>
                                )}
                                {handleExportZip && (
                                    <button
                                        type="button"
                                        onClick={handleExportZip}
                                        disabled={isAnyExportBusy}
                                        title="Export Excel + supporting documents bundled in a ZIP archive"
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-purple-300 hover:bg-purple-50/40 disabled:opacity-50"
                                    >
                                        <FileArchive size={14} className="text-amber-600" />
                                        <span>ZIP</span>
                                    </button>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Live Bulk Export Progress Bar */}
                {isBulkExporting && bulkProgress && (
                    <div className="mt-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-900">
                            <div className="flex items-center gap-2 min-w-0">
                                <Loader2 size={14} className="animate-spin text-emerald-700 shrink-0" />
                                <span className="truncate">
                                    {bulkProgress.phase === 'preparing'
                                        ? 'Preparing PDF document and NORSU seal…'
                                        : bulkProgress.phase === 'saving'
                                          ? `Saving single PDF file (${bulkProgress.total.toLocaleString()} pages)…`
                                          : `Building page ${bulkProgress.completed.toLocaleString()} of ${bulkProgress.total.toLocaleString()}${bulkProgress.currentStudentName ? ` — ${bulkProgress.currentStudentName}` : ''}`}
                                </span>
                            </div>
                            <span className="shrink-0 text-[11px] font-extrabold text-emerald-800">
                                {bulkProgress.total > 0
                                    ? `${Math.round((bulkProgress.completed / bulkProgress.total) * 100)}%`
                                    : '0%'}
                                {bulkIncludePhotos ? ` · ${bulkProgress.photosLoaded.toLocaleString()} photos` : ''}
                            </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-emerald-200/70">
                            <div
                                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-150"
                                style={{
                                    width: `${
                                        bulkProgress.total > 0
                                            ? Math.min(
                                                  100,
                                                  Math.round((bulkProgress.completed / bulkProgress.total) * 100)
                                              )
                                            : 5
                                    }%`
                                }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Live 1-Page Printable Paper Preview */}
            {studentsLoading && !sheetData ? (
                <div className="rounded-2xl border border-slate-200/70 bg-white p-12 text-center text-sm text-slate-400">
                    <Loader2 size={20} className="mx-auto mb-2 animate-spin text-blue-600" />
                    Loading student profile preview…
                </div>
            ) : sheetData ? (
                <div className="overflow-x-auto pb-2">
                    {exportMode === 'bulk' && (
                        <p className="mx-auto mb-2 max-w-[210mm] text-center text-[11px] font-semibold text-slate-500">
                            Page format preview (Page 1 of {bulkTargetStudents.length.toLocaleString()} active students — alphabetical order)
                        </p>
                    )}
                    <StudentProfilePaperSheet
                        data={sheetData}
                        studentRecord={activeStudentRecord}
                        resolvedPhotoUrl={resolvedPhotoUrl}
                    />
                </div>
            ) : (
                <div className="rounded-2xl border border-slate-200/70 bg-white p-12 text-center text-sm text-slate-400">
                    No student records match the current selection.
                </div>
            )}
        </div>
    );
};

export default CareStaffStudentProfileExportPage;
