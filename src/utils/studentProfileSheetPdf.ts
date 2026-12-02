import { loadJsPdf } from '../lib/exportVendors';
import { supabase } from '../lib/supabase';
import { getValidProfileImageUrl } from './formatters';
import {
    getStoredAssetPath,
    isR2Reference,
    resolveStoredAssetUrl,
    resolveStoredAssetUrlsBulk,
    type R2BulkLocatorEntry
} from './storageAssets';

export interface StudentProfileSheetData {
    studentId: string;
    fullName: string;
    address: string;
    course: string;
    contactNo: string;
    email: string;
    fbAccount: string;
    dateOfBirth: string;
    age: string;
    placeOfBirth: string;
    civilStatus: string;
    sex: string;
    religion: string;
    schoolLastAttended: string;
    schoolYear: string;
    supporterName: string;
    supporterRelation: string;
    supporterContact: string;
    isPwd: boolean;
    pwdSpecify: string;
    isIndigenous: boolean;
    indigenousSpecify: string;
    isSoloParent: boolean;
    isDependentOfSoloParent: boolean;
    fatherName: string;
    fatherOccupation: string;
    fatherContact: string;
    motherName: string;
    motherOccupation: string;
    motherContact: string;
    parentAddress: string;
    parentsNumChildren: string;
    birthOrder: string;
    spouseName: string;
    spouseOccupation: string;
    numChildren: string;
    guardianFullName: string;
    guardianAddress: string;
    guardianContact: string;
    guardianRelation: string;
    emergencyFullName: string;
    emergencyAddress: string;
    emergencyContact: string;
    emergencyRelation: string;
    elementarySchool: string;
    elementaryYearGraduated: string;
    highSchool: string;
    highSchoolYearGraduated: string;
    collegeSchool: string;
    collegeYearGraduated: string;
    honorAwardReceived: string;
    extracurricularActivities: string;
    scholarshipsAvailed: string;
    profilePictureRaw: string;
}

export const SAMPLE_IMAGE_STUDENT_RECORD = {
    id: 'sample-image-student',
    student_id: '420000000',
    first_name: 'MECHELLENE',
    middle_name: 'C.',
    last_name: 'VERGARA',
    suffix: '',
    street: 'PANGLAYA-AN',
    city: 'JIMALALUD',
    province: 'NEGROS ORIENTAL',
    course: 'BSIT4 (COMPUTER TECHNOLOGY)',
    year_level: '',
    mobile: '9692401341',
    email: 'mechellenevergara12@gmail.com',
    facebook_url: 'Mechellene C. Vergara',
    dob: '2001-12-31',
    age: 22,
    place_of_birth: 'CEBU CITY',
    civil_status: 'Single',
    sex: 'FEMALE',
    religion: 'ROMAN CATHOLIC',
    school_last_attended: '',
    supporter: '',
    supporter_contact: '',
    is_pwd: false,
    pwd_type: '',
    is_indigenous: false,
    indigenous_group: '',
    is_solo_parent: false,
    is_child_of_solo_parent: false,
    father_name: 'JOSELITO VERGARA',
    father_occupation: 'FARMER',
    father_contact: '9364469171',
    mother_name: 'MARY JANE VERGARA',
    mother_occupation: 'HOUSEWIFE',
    mother_contact: '9364469171',
    parent_address: '',
    parents_num_children: '',
    birth_order: '',
    spouse_name: '',
    spouse_occupation: '',
    num_children: '',
    guardian_name: 'ARSENIA VERGARA',
    guardian_address: 'PANGLAYA-AN, JIMALALUD NEGROS ORIENTAL',
    guardian_contact: '9976428174',
    guardian_relation: 'GRANDMOTHER',
    emergency_name: 'ARSENIA VERGARA',
    emergency_address: 'PANGLAYA-AN, JIMALALUD NEGROS ORIENTAL',
    emergency_number: '9976428174',
    emergency_relationship: 'GRANDMOTHER',
    elem_school: 'BAE ELEMENTARY SCHOOL',
    elem_year_graduated: '2014-2015',
    senior_high_school: 'JIMALALUD NATIONAL HIGH SCHOOL',
    senior_high_year_graduated: '2020-2021',
    college_school: 'NORSU - GUIHULNGAN CAMPUS',
    college_year_graduated: 'ONGOING',
    honors_awards: 'WITH HONOR',
    extracurricular_activities: 'VOLLEYBALL',
    scholarships_availed: 'NA',
    profile_picture_url: '/sample-student-photo.png'
};

const cleanValue = (value: unknown): string => {
    if (value === null || value === undefined) return '';
    const trimmed = String(value).trim();
    if (!trimmed) return '';
    if (/^(0|none|n\/?a|-|—)$/i.test(trimmed)) return '';
    return trimmed;
};

/** Like cleanValue, but preserves "0" as a valid numeric count (e.g. 0 brothers / 0 sisters). */
const cleanCountValue = (value: unknown): string => {
    if (value === null || value === undefined) return '';
    const trimmed = String(value).trim();
    if (!trimmed) return '';
    if (/^(none|n\/?a|-|—)$/i.test(trimmed)) return '';
    return trimmed;
};

const formatBirthDate = (dob: unknown): string => {
    const raw = cleanValue(dob);
    if (!raw) return '';
    const parsed = new Date(raw.includes('T') ? raw : `${raw}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return raw;
    return parsed.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    });
};

const computeAgeFromDob = (dob: unknown, existingAge: unknown): string => {
    const rawAge = cleanValue(existingAge);
    if (rawAge) return rawAge;
    const rawDob = cleanValue(dob);
    if (!rawDob) return '';
    const birth = new Date(rawDob.includes('T') ? rawDob : `${rawDob}T00:00:00`);
    if (Number.isNaN(birth.getTime())) return '';
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age >= 0 ? String(age) : '';
};

const ALLOWED_STUDENT_SUFFIX_MAP: Record<string, string> = {
    SR: 'Sr.',
    SENIOR: 'Sr.',
    JR: 'Jr.',
    JUNIOR: 'Jr.',
    II: 'II',
    '2ND': 'II',
    SECOND: 'II',
    'THE SECOND': 'II',
    III: 'III',
    '3RD': 'III',
    THIRD: 'III',
    'THE THIRD': 'III',
    IV: 'IV',
    '4TH': 'IV',
    FOURTH: 'IV',
    'THE FOURTH': 'IV',
    V: 'V',
    '5TH': 'V',
    FIFTH: 'V',
    'THE FIFTH': 'V',
    VI: 'VI',
    '6TH': 'VI',
    SIXTH: 'VI',
    'THE SIXTH': 'VI'
};

export const formatMiddleInitial = (value: unknown): string => {
    const cleaned = cleanValue(value);
    if (!cleaned) return '';
    const normalized = cleaned.replace(/\./g, '').trim();
    if (!normalized || /^(0+|none|na|n\/a|wala|null|nil)$/i.test(normalized)) return '';
    const match = normalized.match(/[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF]/);
    if (!match) return '';
    return `${match[0].toUpperCase()}.`;
};

export const normalizeStudentSuffix = (value: unknown): string => {
    if (value === null || value === undefined) return '';
    const key = String(value)
        .trim()
        .replace(/^[,.\s]+|[,.\s]+$/g, '')
        .replace(/\./g, '')
        .replace(/\s+/g, ' ')
        .toUpperCase();
    if (!key) return '';
    return ALLOWED_STUDENT_SUFFIX_MAP[key] || '';
};

const buildFullName = (student: any): string => {
    const first = cleanValue(student?.first_name);
    const middleFormatted = formatMiddleInitial(student?.middle_name);
    const last = cleanValue(student?.last_name);
    const suffix = normalizeStudentSuffix(student?.suffix);

    return [first, middleFormatted, last, suffix]
        .filter(Boolean)
        .join(' ')
        .toUpperCase();
};

const buildParentName = (given: unknown, middle: unknown, last: unknown, fallbackFull: unknown): string => {
    const parts = [cleanValue(given), formatMiddleInitial(middle), cleanValue(last)].filter(Boolean);
    if (parts.length > 0) return parts.join(' ').toUpperCase();
    return cleanValue(fallbackFull).toUpperCase();
};

const buildStudentAddress = (student: any): string => {
    const parts = [
        cleanValue(student?.street),
        cleanValue(student?.city),
        cleanValue(student?.province)
    ].filter(Boolean);
    if (parts.length > 0) {
        return parts.join(', ').toUpperCase();
    }
    return cleanValue(student?.address).toUpperCase();
};

const buildCourseLabel = (student: any): string => {
    const course = cleanValue(student?.course);
    const yearLevel = cleanValue(student?.year_level);
    if (!course) return '';
    if (!yearLevel) return course.toUpperCase();
    return `${course} (${yearLevel})`.toUpperCase();
};

export const mapStudentToProfileSheetData = (student: any): StudentProfileSheetData => {
    const isPwd = Boolean(student?.is_pwd);
    const isIndigenous = Boolean(student?.is_indigenous);
    const isSoloParent = Boolean(student?.is_solo_parent);
    const isDependentOfSoloParent = Boolean(student?.is_child_of_solo_parent);

    const pwdSpecify = isPwd
        ? (cleanValue(student?.pwd_type) === 'Other'
            ? cleanValue(student?.pwd_type_other)
            : cleanValue(student?.pwd_type))
        : '';

    const indigenousSpecify = isIndigenous
        ? (cleanValue(student?.indigenous_group) === 'Other'
            ? cleanValue(student?.indigenous_group_other)
            : cleanValue(student?.indigenous_group))
        : '';

    const elementarySchool = cleanValue(student?.elem_school).toUpperCase();
    const elementaryYearGraduated = cleanValue(student?.elem_year_graduated).toUpperCase();

    const highSchool = (cleanValue(student?.senior_high_school) || cleanValue(student?.junior_high_school)).toUpperCase();
    const highSchoolYearGraduated = (
        cleanValue(student?.senior_high_year_graduated) || cleanValue(student?.junior_high_year_graduated)
    ).toUpperCase();

    const collegeRaw = cleanValue(student?.college_school);
    const collegeSchool = (collegeRaw || 'NORSU - GUIHULNGAN CAMPUS').toUpperCase();
    const collegeYearRaw = cleanValue(student?.college_year_graduated);
    const collegeYearGraduated = (collegeYearRaw || 'ONGOING').toUpperCase();

    const explicitSchoolLastAttended = cleanValue(student?.school_last_attended).toUpperCase();
    const derivedSchoolLastAttended = explicitSchoolLastAttended || highSchool || elementarySchool;
    const derivedSchoolYear = explicitSchoolLastAttended
        ? ''
        : (highSchool ? highSchoolYearGraduated : elementaryYearGraduated);

    const activitiesList = [
        cleanValue(student?.extracurricular_activities),
        cleanValue(student?.sports_skills),
        cleanValue(student?.organizations_memberships)
    ].filter(Boolean);
    const uniqueActivities = Array.from(new Set(activitiesList));

    const rawScholarship = String(student?.scholarships_availed ?? '').trim();
    const scholarshipsAvailed = (!rawScholarship || /^(0|none|n\/?a|-)$/i.test(rawScholarship))
        ? 'NA'
        : rawScholarship.toUpperCase();

    const birthOrder = cleanValue(student?.birth_order) === 'Other'
        ? cleanValue(student?.birth_order_other)
        : cleanValue(student?.birth_order);

    return {
        studentId: cleanValue(student?.student_id),
        fullName: buildFullName(student),
        address: buildStudentAddress(student),
        course: buildCourseLabel(student),
        contactNo: cleanValue(student?.mobile),
        email: cleanValue(student?.email),
        fbAccount: cleanValue(student?.facebook_url),
        dateOfBirth: formatBirthDate(student?.dob),
        age: computeAgeFromDob(student?.dob, student?.age),
        placeOfBirth: cleanValue(student?.place_of_birth).toUpperCase(),
        civilStatus: cleanValue(student?.civil_status),
        sex: cleanValue(student?.sex).toUpperCase(),
        religion: cleanValue(student?.religion).toUpperCase(),
        schoolLastAttended: derivedSchoolLastAttended,
        schoolYear: derivedSchoolYear,
        supporterName: cleanValue(student?.supporter).toUpperCase(),
        supporterRelation: '',
        supporterContact: cleanValue(student?.supporter_contact),
        isPwd,
        pwdSpecify: pwdSpecify.toUpperCase(),
        isIndigenous,
        indigenousSpecify: indigenousSpecify.toUpperCase(),
        isSoloParent,
        isDependentOfSoloParent,
        fatherName: buildParentName(
            student?.father_given_name,
            student?.father_middle_name,
            student?.father_last_name,
            student?.father_name
        ),
        fatherOccupation: cleanValue(student?.father_occupation).toUpperCase(),
        fatherContact: cleanValue(student?.father_contact),
        motherName: buildParentName(
            student?.mother_given_name,
            student?.mother_middle_name,
            student?.mother_last_name,
            student?.mother_name
        ),
        motherOccupation: cleanValue(student?.mother_occupation).toUpperCase(),
        motherContact: cleanValue(student?.mother_contact),
        parentAddress: (
            cleanValue(student?.parent_address) ||
            cleanValue(student?.father_address) ||
            cleanValue(student?.mother_address)
        ).toUpperCase(),
        parentsNumChildren: cleanCountValue(student?.parents_num_children),
        birthOrder: birthOrder.toUpperCase(),
        spouseName: cleanValue(student?.spouse_name).toUpperCase(),
        spouseOccupation: cleanValue(student?.spouse_occupation).toUpperCase(),
        numChildren: cleanCountValue(student?.num_children),
        guardianFullName: cleanValue(student?.guardian_name).toUpperCase(),
        guardianAddress: cleanValue(student?.guardian_address).toUpperCase(),
        guardianContact: cleanValue(student?.guardian_contact),
        guardianRelation: cleanValue(student?.guardian_relation).toUpperCase(),
        emergencyFullName: cleanValue(student?.emergency_name).toUpperCase(),
        emergencyAddress: (cleanValue(student?.emergency_address) || cleanValue(student?.guardian_address)).toUpperCase(),
        emergencyContact: cleanValue(student?.emergency_number) || cleanValue(student?.emergency_contact),
        emergencyRelation: cleanValue(student?.emergency_relationship).toUpperCase(),
        elementarySchool,
        elementaryYearGraduated,
        highSchool,
        highSchoolYearGraduated,
        collegeSchool,
        collegeYearGraduated,
        honorAwardReceived: cleanValue(student?.honors_awards).toUpperCase(),
        extracurricularActivities: uniqueActivities.join(', ').toUpperCase(),
        scholarshipsAvailed,
        profilePictureRaw: String(student?.profile_picture_url || '').trim()
    };
};

export const resolveStudentProfilePhotoUrl = async (student: any): Promise<string | null> => {
    const raw = String(student?.profile_picture_url || '').trim();
    if (!raw) return null;
    if (raw.startsWith('data:') || raw.startsWith('blob:') || raw.startsWith('/')) return raw;
    try {
        const resolved = await resolveStoredAssetUrl('profile-pictures', raw, 300, {
            category: 'profile-photo',
            studentId: String(student?.student_id || '').trim()
        });
        return resolved ? getValidProfileImageUrl(resolved) : null;
    } catch {
        return getValidProfileImageUrl(raw) || null;
    }
};

export const isActiveStudentRecord = (student: any): boolean =>
    student?.is_archived !== true &&
    student?.status === 'Active' &&
    student?.profile_completed === true;

export const filterAndSortActiveStudents = (
    students: any[],
    filters?: { course?: string; yearLevel?: string }
): any[] => {
    const courseFilter = filters?.course && filters.course !== 'All' ? filters.course : '';
    const yearFilter = filters?.yearLevel && filters.yearLevel !== 'All' ? filters.yearLevel : '';

    return (students || [])
        .filter((student) => {
            if (!isActiveStudentRecord(student)) return false;
            if (courseFilter && String(student?.course || '') !== courseFilter) return false;
            if (yearFilter && String(student?.year_level || '') !== yearFilter) return false;
            return true;
        })
        .sort((a, b) => {
            const lastCmp = String(a?.last_name || '').localeCompare(String(b?.last_name || ''), undefined, {
                sensitivity: 'base'
            });
            if (lastCmp !== 0) return lastCmp;
            const firstCmp = String(a?.first_name || '').localeCompare(String(b?.first_name || ''), undefined, {
                sensitivity: 'base'
            });
            if (firstCmp !== 0) return firstCmp;
            return String(a?.student_id || '').localeCompare(String(b?.student_id || ''));
        });
};

export interface BulkStudentProfilePdfProgress {
    phase: 'preparing' | 'rendering' | 'saving';
    completed: number;
    total: number;
    photosLoaded: number;
    currentStudentName?: string;
}

export interface BulkStudentProfilePdfResult {
    exportedCount: number;
    photosLoaded: number;
    fileName: string;
    cancelled: boolean;
}

type ImageOutputFormat = 'png' | 'jpeg';

const drawElementToCroppedDataUrl = (
    source: CanvasImageSource,
    sourceWidth: number,
    sourceHeight: number,
    targetWidth = 360,
    targetHeight = 360,
    outputFormat: ImageOutputFormat = 'png',
    jpegQuality = 0.82
): string | null => {
    try {
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetWidth, targetHeight);

        const imgRatio = sourceWidth / sourceHeight;
        const targetRatio = targetWidth / targetHeight;
        let drawWidth = targetWidth;
        let drawHeight = targetHeight;
        let offsetX = 0;
        let offsetY = 0;

        if (imgRatio > targetRatio) {
            drawWidth = targetHeight * imgRatio;
            offsetX = -(drawWidth - targetWidth) / 2;
        } else {
            drawHeight = targetWidth / imgRatio;
            offsetY = -(drawHeight - targetHeight) / 2;
        }

        ctx.drawImage(source, offsetX, offsetY, drawWidth, drawHeight);
        return outputFormat === 'jpeg'
            ? canvas.toDataURL('image/jpeg', jpegQuality)
            : canvas.toDataURL('image/png');
    } catch {
        return null;
    }
};

const blobToCroppedDataUrl = async (
    blob: Blob,
    targetWidth = 360,
    targetHeight = 360,
    outputFormat: ImageOutputFormat = 'png',
    jpegQuality = 0.82
): Promise<string | null> => {
    if (!blob || blob.size === 0) return null;

    if (typeof createImageBitmap === 'function') {
        try {
            const bitmap = await createImageBitmap(blob);
            const dataUrl = drawElementToCroppedDataUrl(
                bitmap,
                bitmap.width,
                bitmap.height,
                targetWidth,
                targetHeight,
                outputFormat,
                jpegQuality
            );
            bitmap.close();
            if (dataUrl) return dataUrl;
        } catch {
            // Fall through to Object URL + Image loader
        }
    }

    const objectUrl = URL.createObjectURL(blob);
    try {
        return await new Promise<string | null>((resolve) => {
            const img = new Image();
            img.onload = () => {
                resolve(
                    drawElementToCroppedDataUrl(
                        img,
                        img.naturalWidth || img.width,
                        img.naturalHeight || img.height,
                        targetWidth,
                        targetHeight,
                        outputFormat,
                        jpegQuality
                    )
                );
            };
            img.onerror = () => resolve(null);
            img.src = objectUrl;
        });
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
};

const fetchWithTimeout = async (
    url: string,
    init: RequestInit,
    timeoutMs: number,
    externalSignal?: AbortSignal
): Promise<Response> => {
    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
        if (externalSignal.aborted) {
            controller.abort();
        } else {
            externalSignal.addEventListener('abort', onExternalAbort, { once: true });
        }
    }
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...init, signal: controller.signal });
    } finally {
        window.clearTimeout(timer);
        if (externalSignal) {
            externalSignal.removeEventListener('abort', onExternalAbort);
        }
    }
};

export const loadImageAsDataUrl = async (
    url: string | null | undefined,
    targetWidth = 300,
    targetHeight = 300,
    opts?: {
        outputFormat?: ImageOutputFormat;
        jpegQuality?: number;
        timeoutMs?: number;
        signal?: AbortSignal;
    }
): Promise<string | null> => {
    if (!url || opts?.signal?.aborted) return null;
    if (url.startsWith('data:')) return url;

    const outputFormat = opts?.outputFormat ?? 'png';
    const jpegQuality = opts?.jpegQuality ?? 0.82;
    const timeoutMs = opts?.timeoutMs ?? 8000;

    // 1. Try direct fetch with cache: 'no-store' so we never hit a non-CORS <img> cache entry
    let directReturnedMissing = false;
    try {
        const response = await fetchWithTimeout(
            url,
            {
                mode: url.startsWith('/') ? 'same-origin' : 'cors',
                credentials: url.startsWith('/') ? 'same-origin' : 'omit',
                cache: 'no-store',
                referrerPolicy: 'no-referrer'
            },
            timeoutMs,
            opts?.signal
        );
        if (response.ok) {
            const blob = await response.blob();
            const cropped = await blobToCroppedDataUrl(blob, targetWidth, targetHeight, outputFormat, jpegQuality);
            if (cropped) return cropped;
        } else if (response.status === 404 || response.status === 410) {
            directReturnedMissing = true;
        }
    } catch {
        if (opts?.signal?.aborted) return null;
        // Proceed to fallbacks when direct CORS fetch is blocked by bucket/host headers
    }

    if (directReturnedMissing || opts?.signal?.aborted) return null;

    // 2. For external URLs (e.g. R2 presigned GET URLs or Google Drive links where bucket CORS blocks canvas),
    // fetch via CORS-enabled image proxy so jsPDF can embed the photo bytes.
    if (/^https?:\/\//i.test(url)) {
        const wsrvOutput = outputFormat === 'jpeg' ? 'jpg' : 'png';
        const proxyCandidates = [
            `https://wsrv.nl/?url=${encodeURIComponent(url)}&w=${targetWidth}&h=${targetHeight}&fit=cover&output=${wsrvOutput}`,
            `https://corsproxy.io/?${encodeURIComponent(url)}`
        ];

        for (const proxyUrl of proxyCandidates) {
            if (opts?.signal?.aborted) return null;
            try {
                const resp = await fetchWithTimeout(
                    proxyUrl,
                    {
                        mode: 'cors',
                        credentials: 'omit',
                        cache: 'no-store',
                        referrerPolicy: 'no-referrer'
                    },
                    timeoutMs,
                    opts?.signal
                );
                if (resp.ok) {
                    const blob = await resp.blob();
                    const cropped = await blobToCroppedDataUrl(blob, targetWidth, targetHeight, outputFormat, jpegQuality);
                    if (cropped) return cropped;
                }
            } catch {
                if (opts?.signal?.aborted) return null;
                // Try next candidate
            }
        }
    }

    if (opts?.signal?.aborted) return null;

    // 3. Final fallback: HTMLImageElement
    return new Promise((resolve) => {
        const img = new Image();
        let settled = false;
        const finish = (value: string | null) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(imgTimer);
            resolve(value);
        };
        const imgTimer = window.setTimeout(() => finish(null), timeoutMs);

        if (!url.startsWith('/')) {
            img.crossOrigin = 'anonymous';
        }
        img.referrerPolicy = 'no-referrer';
        img.onload = () => {
            finish(
                drawElementToCroppedDataUrl(
                    img,
                    img.naturalWidth || img.width,
                    img.naturalHeight || img.height,
                    targetWidth,
                    targetHeight,
                    outputFormat,
                    jpegQuality
                )
            );
        };
        img.onerror = () => finish(null);
        img.src = url;
    });
};

export const loadStudentPhotoDataUrl = async (
    student: any,
    resolvedPhotoUrl?: string | null,
    targetWidth = 360,
    targetHeight = 360,
    opts?: {
        outputFormat?: ImageOutputFormat;
        jpegQuality?: number;
        timeoutMs?: number;
        signal?: AbortSignal;
        skipIndividualResolve?: boolean;
    }
): Promise<string | null> => {
    if (opts?.signal?.aborted) return null;
    const raw = String(student?.profile_picture_url || '').trim();
    const outputFormat = opts?.outputFormat ?? 'png';
    const jpegQuality = opts?.jpegQuality ?? 0.82;

    // If stored in Supabase Storage 'profile-pictures' bucket, try downloading via authenticated SDK first
    if (raw && !raw.startsWith('/') && !raw.startsWith('data:') && !raw.startsWith('blob:') && !isR2Reference(raw)) {
        const extractedPath = getStoredAssetPath('profile-pictures', raw) || (!/^https?:\/\//i.test(raw) ? raw.replace(/^\/+/, '') : '');
        if (extractedPath) {
            try {
                const { data: blob, error } = await supabase.storage.from('profile-pictures').download(extractedPath);
                if (!error && blob) {
                    const dataUrl = await blobToCroppedDataUrl(blob, targetWidth, targetHeight, outputFormat, jpegQuality);
                    if (dataUrl) return dataUrl;
                }
            } catch {
                // Fall back to URL resolution
            }
        }
    }

    if (opts?.signal?.aborted) return null;

    const urlToLoad =
        resolvedPhotoUrl ||
        (opts?.skipIndividualResolve ? null : await resolveStudentProfilePhotoUrl(student));
    if (!urlToLoad) return null;

    return loadImageAsDataUrl(urlToLoad, targetWidth, targetHeight, opts);
};

const renderStudentProfileSheetPage = (
    doc: any,
    data: StudentProfileSheetData,
    assets: {
        logoDataUrl?: string | null;
        photoDataUrl?: string | null;
        photoFormat?: 'PNG' | 'JPEG';
    }
): void => {
    const { logoDataUrl, photoDataUrl, photoFormat = 'JPEG' } = assets;

    const marginX = 10;
    const totalW = 190; // 10mm to 200mm on 210mm A4

    // Colors matching the sample image
    const COLOR_BEIGE: [number, number, number] = [238, 236, 225]; // #EEECE1
    const COLOR_PINK: [number, number, number] = [230, 184, 183];  // #E6B8B7
    const COLOR_NAVY: [number, number, number] = [0, 32, 96];      // #002060
    const COLOR_BLUE_LINE: [number, number, number] = [0, 176, 240]; // #00B0F0
    const COLOR_GRAY_LINE: [number, number, number] = [208, 215, 222];
    const COLOR_BLACK: [number, number, number] = [17, 24, 39];
    const COLOR_TEAL: [number, number, number] = [15, 118, 110];

    // ─── HEADER AREA (y = 8 to 37; 1:1 square photo + unstretched title block) ───
    const headerTop = 8;
    const photoSize = 29; // Exact 1:1 square (29mm x 29mm)
    const photoX = marginX + totalW - photoSize;

    // Measure natural width of "Negros Oriental State University" so header never stretches
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    const titleSegments: Array<{ text: string; color: [number, number, number] }> = [
        { text: 'N', color: [204, 0, 0] },
        { text: 'egros ', color: [0, 51, 153] },
        { text: 'O', color: [204, 0, 0] },
        { text: 'riental ', color: [0, 51, 153] },
        { text: 'S', color: [204, 0, 0] },
        { text: 'tate ', color: [0, 51, 153] },
        { text: 'U', color: [204, 0, 0] },
        { text: 'niversity', color: [0, 51, 153] }
    ];
    const totalTitleW = titleSegments.reduce((sum, seg) => sum + doc.getTextWidth(seg.text), 0);
    const titleBlockW = totalTitleW + 4; // Tight 2mm padding on each side, never stretched
    const logoSize = 21; // Exact 1:1 square seal (21mm x 21mm)
    const logoGap = 3.5;

    // Center the [Seal + Title Block] cleanly in the space left of the 1:1 student photo
    const headerAreaW = photoX - marginX - 4;
    const combinedHeaderW = logoSize + logoGap + titleBlockW;
    const groupLeftX = marginX + (headerAreaW - combinedHeaderW) / 2;
    const titleLeftX = groupLeftX + logoSize + logoGap;
    const titleRightX = titleLeftX + titleBlockW;
    const headerCenterX = titleLeftX + titleBlockW / 2;

    // University Seal (1:1 aspect ratio, deduplicated across multi-page PDF via alias)
    if (logoDataUrl) {
        try {
            doc.addImage(
                logoDataUrl,
                'PNG',
                groupLeftX,
                headerTop + 1.5,
                logoSize,
                logoSize,
                'norsu-seal-logo',
                'FAST'
            );
        } catch {
            // Fallback if image fails
        }
    }

    // Top metadata line aligned strictly to titleBlockW
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.4);
    doc.text('RA 9299', titleLeftX, headerTop + 4.2);
    doc.setFont('helvetica', 'bold');
    doc.text('Republic of the Philippines', headerCenterX, headerTop + 4.2, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.text('June 25, 2004', titleRightX, headerTop + 4.2, { align: 'right' });

    // Negros Oriental State University title with red N-O-S-U initials and blue text
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    let titleCurX = headerCenterX - totalTitleW / 2;
    titleSegments.forEach((seg) => {
        doc.setTextColor(...seg.color);
        doc.text(seg.text, titleCurX, headerTop + 10.2);
        titleCurX += doc.getTextWidth(seg.text);
    });

    // Horizontal rule matching the exact natural width of the university title
    doc.setDrawColor(40, 40, 40);
    doc.setLineWidth(0.35);
    doc.line(titleLeftX, headerTop + 11.6, titleRightX, headerTop + 11.6);

    // Sub-line evenly distributed inside [titleLeftX .. titleRightX]
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.8);
    doc.setTextColor(30, 30, 30);
    doc.text('NOPS (1907)', titleLeftX, headerTop + 14.6);
    doc.text('NOTS (1927)', titleLeftX + titleBlockW * 0.35, headerTop + 14.6, { align: 'center' });
    doc.text('EVSAT (1956)', titleLeftX + titleBlockW * 0.67, headerTop + 14.6, { align: 'center' });
    doc.text('CVPC (1983)', titleRightX, headerTop + 14.6, { align: 'right' });

    // Campus line centered directly beneath the title block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.text(
        'Guihulngan Campus, Guihulngan City, Negros Oriental, Philippines 6214',
        headerCenterX,
        headerTop + 18.2,
        { align: 'center' }
    );

    // STUDENT'S PROFILE title centered under the university header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(...COLOR_TEAL);
    doc.text("STUDENT'S PROFILE", headerCenterX, headerTop + 25.8, { align: 'center' });

    // Top-Right Student Photo Box (Exact 1:1 square — zero image stretching)
    doc.setDrawColor(120, 120, 120);
    doc.setLineWidth(0.35);
    doc.rect(photoX, headerTop, photoSize, photoSize);
    if (photoDataUrl) {
        try {
            const innerSize = photoSize - 0.8;
            const detectedFormat = photoDataUrl.startsWith('data:image/png') ? 'PNG' : photoFormat;
            doc.addImage(
                photoDataUrl,
                detectedFormat,
                photoX + 0.4,
                headerTop + 0.4,
                innerSize,
                innerSize,
                undefined,
                detectedFormat === 'JPEG' ? 'NONE' : 'FAST'
            );
        } catch {
            // Leave empty box if image embedding fails
        }
    } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(150, 150, 150);
        doc.text('2x2 PHOTO', photoX + photoSize / 2, headerTop + photoSize / 2 + 1, { align: 'center' });
    }

    // ─── HELPER FUNCTIONS FOR FORM CELLS ─────────────────────────
    let y = 39;

    const fitText = (text: string, maxWidth: number, fontSize = 7.5): string => {
        const clean = String(text || '').trim();
        if (!clean) return '';
        doc.setFontSize(fontSize);
        if (doc.getTextWidth(clean) <= maxWidth) return clean;
        let truncated = clean;
        while (truncated.length > 1 && doc.getTextWidth(`${truncated}…`) > maxWidth) {
            truncated = truncated.slice(0, -1);
        }
        return `${truncated}…`;
    };

    const drawLabelCell = (x: number, rowY: number, w: number, h: number, lines: string[], fontSize = 7) => {
        doc.setFillColor(...COLOR_BEIGE);
        doc.rect(x, rowY, w, h, 'F');
        doc.setDrawColor(...COLOR_GRAY_LINE);
        doc.setLineWidth(0.15);
        doc.rect(x, rowY, w, h, 'S');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(fontSize);
        doc.setTextColor(...COLOR_NAVY);

        const lineHeight = fontSize * 0.38;
        const totalTextH = lines.length * lineHeight;
        let startTextY = rowY + (h - totalTextH) / 2 + lineHeight * 0.82;

        lines.forEach((line) => {
            doc.text(line, x + 1.4, startTextY);
            startTextY += lineHeight;
        });
    };

    const drawValueCell = (
        x: number,
        rowY: number,
        w: number,
        h: number,
        value: string,
        opts?: { align?: 'left' | 'center' | 'right'; isLink?: boolean; fontSize?: number }
    ) => {
        doc.setDrawColor(...COLOR_GRAY_LINE);
        doc.setLineWidth(0.15);
        doc.rect(x, rowY, w, h, 'S');

        // Bottom cyan/blue line like the sample spreadsheet
        doc.setDrawColor(...COLOR_BLUE_LINE);
        doc.setLineWidth(0.35);
        doc.line(x, rowY + h, x + w, rowY + h);

        const fontSize = opts?.fontSize ?? 7.5;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(fontSize);
        if (opts?.isLink) {
            doc.setTextColor(124, 58, 237);
        } else {
            doc.setTextColor(...COLOR_NAVY);
        }

        const fitted = fitText(value, w - 3, fontSize);
        const textY = rowY + h / 2 + fontSize * 0.13;
        const align = opts?.align ?? 'left';
        if (align === 'center') {
            doc.text(fitted, x + w / 2, textY, { align: 'center' });
        } else if (align === 'right') {
            doc.text(fitted, x + w - 1.8, textY, { align: 'right' });
        } else {
            doc.text(fitted, x + 1.8, textY);
        }
    };

    const drawMultilineValueCell = (
        x: number,
        rowY: number,
        w: number,
        h: number,
        value: string,
        opts?: {
            align?: 'left' | 'center' | 'right';
            maxLines?: number;
            fontSize?: number;
            showMidLine?: boolean;
            isLink?: boolean;
        }
    ) => {
        doc.setDrawColor(...COLOR_GRAY_LINE);
        doc.setLineWidth(0.15);
        doc.rect(x, rowY, w, h, 'S');

        if (opts?.showMidLine) {
            doc.setDrawColor(...COLOR_BLUE_LINE);
            doc.setLineWidth(0.25);
            doc.line(x, rowY + h / 2, x + w, rowY + h / 2);
        }

        // Bottom cyan/blue line
        doc.setDrawColor(...COLOR_BLUE_LINE);
        doc.setLineWidth(0.35);
        doc.line(x, rowY + h, x + w, rowY + h);

        const clean = String(value || '').trim();
        if (!clean) return;

        const maxLines = opts?.maxLines ?? 2;
        let fontSize = opts?.fontSize ?? 7.2;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(fontSize);
        if (opts?.isLink) {
            doc.setTextColor(124, 58, 237);
        } else {
            doc.setTextColor(...COLOR_NAVY);
        }

        let lines: string[] = doc.splitTextToSize(clean, w - 3.2);
        while (lines.length > maxLines && fontSize > 5.5) {
            fontSize = Number((fontSize - 0.4).toFixed(1));
            doc.setFontSize(fontSize);
            lines = doc.splitTextToSize(clean, w - 3.2);
        }

        // If still longer than maxLines after stepping down font, join remaining into last line
        const visibleLines =
            lines.length > maxLines
                ? [...lines.slice(0, maxLines - 1), lines.slice(maxLines - 1).join(' ')]
                : lines;

        const align = opts?.align ?? 'left';

        if (opts?.showMidLine && maxLines === 2) {
            const halfH = h / 2;
            visibleLines.forEach((lineText, idx) => {
                const lineY = rowY + idx * halfH + halfH / 2 + fontSize * 0.13;
                if (align === 'center') {
                    doc.text(lineText, x + w / 2, lineY, { align: 'center' });
                } else if (align === 'right') {
                    doc.text(lineText, x + w - 1.8, lineY, { align: 'right' });
                } else {
                    doc.text(lineText, x + 1.8, lineY);
                }
            });
        } else {
            const lineHeight = fontSize * 0.42;
            const totalTextH = visibleLines.length * lineHeight;
            let startTextY = rowY + (h - totalTextH) / 2 + lineHeight * 0.82;
            visibleLines.forEach((lineText) => {
                if (align === 'center') {
                    doc.text(lineText, x + w / 2, startTextY, { align: 'center' });
                } else if (align === 'right') {
                    doc.text(lineText, x + w - 1.8, startTextY, { align: 'right' });
                } else {
                    doc.text(lineText, x + 1.8, startTextY);
                }
                startTextY += lineHeight;
            });
        }
    };

    const drawYesNoCell = (x: number, rowY: number, w: number, h: number, isYes: boolean) => {
        doc.setDrawColor(...COLOR_GRAY_LINE);
        doc.setLineWidth(0.15);
        doc.rect(x, rowY, w, h, 'S');
        doc.setDrawColor(...COLOR_BLUE_LINE);
        doc.setLineWidth(0.35);
        doc.line(x, rowY + h, x + w, rowY + h);

        const centerY = rowY + h * 0.38;
        const centerX = x + w / 2;
        const circleOffset = Math.min(4.8, w * 0.22);
        const noCenterX = centerX - circleOffset;
        const yesCenterX = centerX + circleOffset;
        const r = 2.3;

        // (NO) circle
        doc.setDrawColor(60, 60, 60);
        doc.setLineWidth(0.35);
        if (!isYes) {
            doc.setFillColor(226, 232, 240);
            doc.circle(noCenterX, centerY, r, 'FD');
        } else {
            doc.circle(noCenterX, centerY, r, 'S');
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(4.8);
        doc.setTextColor(20, 20, 20);
        doc.text('NO', noCenterX, centerY + 0.6, { align: 'center' });

        // (YES) circle
        if (isYes) {
            doc.setFillColor(226, 232, 240);
            doc.circle(yesCenterX, centerY, r, 'FD');
        } else {
            doc.circle(yesCenterX, centerY, r, 'S');
        }
        doc.text('YES', yesCenterX, centerY + 0.6, { align: 'center' });

        // Text value below circles ("No" or "Yes")
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(...COLOR_NAVY);
        doc.text(isYes ? 'Yes' : 'No', isYes ? yesCenterX : noCenterX, rowY + h - 0.8, { align: 'center' });
    };

    const drawSectionBanner = (rowY: number, h: number, title: string) => {
        doc.setFillColor(...COLOR_PINK);
        doc.rect(marginX, rowY, totalW, h, 'F');
        doc.setDrawColor(...COLOR_BLUE_LINE);
        doc.setLineWidth(0.3);
        doc.line(marginX, rowY, marginX + totalW, rowY);
        doc.line(marginX, rowY + h, marginX + totalW, rowY + h);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...COLOR_BLACK);
        const textY = rowY + h / 2 + 1.1;
        doc.text(title, marginX + totalW / 2, textY, { align: 'center' });

        // Underline the section banner text
        const textW = doc.getTextWidth(title);
        doc.setDrawColor(...COLOR_BLACK);
        doc.setLineWidth(0.3);
        doc.line(
            marginX + (totalW - textW) / 2,
            textY + 0.6,
            marginX + (totalW + textW) / 2,
            textY + 0.6
        );
    };

    // ─── PERSONAL INFORMATION ROWS (Compact, space-efficient grid) ───
    const pct = (percent: number) => (totalW * percent) / 100;
    const drawRowCells = (
        rowH: number,
        cells: Array<{
            wPct: number;
            draw: (x: number, rowY: number, w: number, h: number) => void;
        }>
    ) => {
        let curX = marginX;
        cells.forEach((cell) => {
            const w = pct(cell.wPct);
            cell.draw(curX, y, w, rowH);
            curX += w;
        });
        y += rowH;
    };

    // Row 1: STUDENT'S I.D. NO. | FULL NAME
    drawRowCells(6.8, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ["STUDENT'S I.D. NO.:"], 6.6) },
        { wPct: 18, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.studentId) },
        { wPct: 14, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['FULL NAME:'], 6.6) },
        { wPct: 50, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.fullName, { maxLines: 2, fontSize: 7.4 }) }
    ]);

    // Row 2: COURSE (Full width so long degree + major + year level fit on 1 row)
    drawRowCells(7.6, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['COURSE:'], 6.8) },
        { wPct: 82, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.course, { maxLines: 2, fontSize: 7.2 }) }
    ]);

    // Row 3: ADDRESS (Full width with generous 2-line wrap so long addresses never truncate)
    drawRowCells(9.2, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['ADDRESS:'], 6.8) },
        { wPct: 82, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.address, { maxLines: 2, fontSize: 7.3 }) }
    ]);

    // Row 4: EMAIL ADDRESS | FB ACCOUNT
    drawRowCells(7.0, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['EMAIL ADDRESS:'], 6.6) },
        { wPct: 32, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.email, { maxLines: 2, fontSize: 7.1, isLink: true }) },
        { wPct: 12, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['FB ACCOUNT:'], 6.2) },
        { wPct: 38, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.fbAccount, { maxLines: 2, fontSize: 7.1 }) }
    ]);

    // Row 5: DATE OF BIRTH | AGE | SEX | CONTACT NO
    drawRowCells(6.8, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['DATE OF BIRTH:'], 6.6) },
        { wPct: 18, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.dateOfBirth) },
        { wPct: 6, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['AGE:'], 6.3) },
        { wPct: 8, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.age) },
        { wPct: 6, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['SEX:'], 6.3) },
        { wPct: 12, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.sex) },
        { wPct: 13, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['CONTACT NO:'], 6.2) },
        { wPct: 19, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.contactNo) }
    ]);

    // Row 6: PLACE OF BIRTH | CIVIL STATUS | RELIGION
    drawRowCells(7.4, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['PLACE OF BIRTH:'], 6.5) },
        { wPct: 32, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.placeOfBirth, { maxLines: 2, fontSize: 7.1 }) },
        { wPct: 12, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['CIVIL STATUS:'], 6.0) },
        { wPct: 13, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.civilStatus, { maxLines: 2, fontSize: 7.0 }) },
        { wPct: 10, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['RELIGION:'], 6.0) },
        { wPct: 15, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.religion, { maxLines: 2, fontSize: 7.0 }) }
    ]);

    // Row 7: SCHOOL LAST ATTENDED | SCHOOL YEAR
    drawRowCells(7.4, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['SCHOOL LAST', 'ATTENDED:'], 6.0) },
        { wPct: 52, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.schoolLastAttended, { maxLines: 2, fontSize: 7.2 }) },
        { wPct: 13, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['SCHOOL YEAR:'], 6.2) },
        { wPct: 17, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.schoolYear) }
    ]);

    // Row 8: PERSON WHO SUPPORTED STUDIES | CONTACT NO
    drawRowCells(9.4, [
        {
            wPct: 18,
            draw: (x, ry, w, h) =>
                drawLabelCell(x, ry, w, h, ['PERSON SUPPORTING', 'STUDIES (ASIDE', 'FROM PARENTS):'], 5.6)
        },
        { wPct: 52, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.supporterName, { maxLines: 2, fontSize: 7.2 }) },
        { wPct: 13, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['CONTACT NO:'], 6.2) },
        { wPct: 17, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.supporterContact, { maxLines: 2, fontSize: 7.1 }) }
    ]);

    // Row 9: PWD | IF YES, PLEASE SPECIFY
    drawRowCells(8.4, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['PERSON WITH', 'DISABILITY (PWD)?'], 5.9) },
        { wPct: 18, draw: (x, ry, w, h) => drawYesNoCell(x, ry, w, h, data.isPwd) },
        { wPct: 14, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['IF YES,', 'PLEASE SPECIFY:'], 5.8) },
        { wPct: 50, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.pwdSpecify, { maxLines: 2, fontSize: 7.1 }) }
    ]);

    // Row 10: INDIGENOUS GROUP | IF YES, PLEASE SPECIFY
    drawRowCells(8.4, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['MEMBER OF ANY', 'INDIGENOUS GROUP?'], 5.8) },
        { wPct: 18, draw: (x, ry, w, h) => drawYesNoCell(x, ry, w, h, data.isIndigenous) },
        { wPct: 14, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['IF YES,', 'PLEASE SPECIFY:'], 5.8) },
        { wPct: 50, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.indigenousSpecify, { maxLines: 2, fontSize: 7.1 }) }
    ]);

    // Row 11: SOLO PARENT | DEPENDENT OF A SOLO PARENT (Paired on 1 row — no wasted space!)
    drawRowCells(8.2, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['ARE YOU A SOLO', 'PARENT?'], 6.0) },
        { wPct: 18, draw: (x, ry, w, h) => drawYesNoCell(x, ry, w, h, data.isSoloParent) },
        {
            wPct: 42,
            draw: (x, ry, w, h) =>
                drawLabelCell(x, ry, w, h, ['ARE YOU A DEPENDENT OF A SOLO PARENT?'], 6.1)
        },
        { wPct: 22, draw: (x, ry, w, h) => drawYesNoCell(x, ry, w, h, data.isDependentOfSoloParent) }
    ]);

    // ─── SECTION: FAMILY BACKGROUND ──────────────────────────────
    const hBanner = 6.6;
    drawSectionBanner(y, hBanner, 'FAMILY BACKGROUND');
    y += hBanner;

    // Row 12: FATHER'S NAME | OCCUPATION | CONTACT NO
    drawRowCells(6.8, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ["FATHER'S NAME:"], 6.6) },
        { wPct: 32, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.fatherName, { maxLines: 2, fontSize: 7.2 }) },
        { wPct: 12, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['OCCUPATION:'], 6.0) },
        { wPct: 13, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.fatherOccupation, { maxLines: 2, fontSize: 7.0 }) },
        { wPct: 11, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['CONTACT NO:'], 5.8) },
        { wPct: 14, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.fatherContact) }
    ]);

    // Row 13: MOTHER'S NAME | OCCUPATION | CONTACT NO
    drawRowCells(6.8, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ["MOTHER'S NAME:"], 6.6) },
        { wPct: 32, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.motherName, { maxLines: 2, fontSize: 7.2 }) },
        { wPct: 12, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['OCCUPATION:'], 6.0) },
        { wPct: 13, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.motherOccupation, { maxLines: 2, fontSize: 7.0 }) },
        { wPct: 11, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['CONTACT NO:'], 5.8) },
        { wPct: 14, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.motherContact) }
    ]);

    // Row 14: PARENT'S ADDRESS (Full width)
    drawRowCells(8.4, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ["PARENT'S ADDRESS:"], 6.4) },
        { wPct: 82, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.parentAddress, { maxLines: 2, fontSize: 7.2 }) }
    ]);

    // Row 15: NUMBER OF CHILDREN YOUR PARENTS HAVE | YOUR BIRTH ORDER IN THE FAMILY
    drawRowCells(7.4, [
        { wPct: 24, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['NUMBER OF CHILDREN', 'YOUR PARENTS HAVE:'], 5.9) },
        { wPct: 26, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.parentsNumChildren) },
        { wPct: 24, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['YOUR BIRTH ORDER', 'IN THE FAMILY:'], 5.9) },
        { wPct: 26, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.birthOrder) }
    ]);

    // Row 16: IF MARRIED, NAME OF SPOUSE | OCCUPATION | NO. OF CHILDREN
    drawRowCells(7.0, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['IF MARRIED,', 'NAME OF SPOUSE:'], 5.8) },
        { wPct: 32, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.spouseName, { maxLines: 2, fontSize: 7.1 }) },
        { wPct: 12, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['OCCUPATION:'], 6.0) },
        { wPct: 14, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.spouseOccupation, { maxLines: 2, fontSize: 7.0 }) },
        { wPct: 14, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['NO. OF CHILDREN:'], 5.8) },
        { wPct: 10, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.numChildren) }
    ]);

    // ─── SECTION: GUARDIAN (Compact 2-row layout) ────────────────
    drawSectionBanner(y, hBanner, 'GUARDIAN');
    y += hBanner;

    // Row 17: FULL NAME | RELATION | CONTACT NO
    drawRowCells(6.8, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['FULL NAME:'], 6.6) },
        { wPct: 32, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.guardianFullName, { maxLines: 2, fontSize: 7.2 }) },
        { wPct: 11, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['RELATION:'], 6.0) },
        { wPct: 14, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.guardianRelation) },
        { wPct: 11, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['CONTACT NO:'], 5.8) },
        { wPct: 14, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.guardianContact) }
    ]);

    // Row 18: GUARDIAN ADDRESS (Full width)
    drawRowCells(8.4, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['ADDRESS:'], 6.6) },
        { wPct: 82, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.guardianAddress, { maxLines: 2, fontSize: 7.2 }) }
    ]);

    // ─── SECTION: PERSON TO CONTACT (IN CASE OF EMERGENCY) ──────
    drawSectionBanner(y, hBanner, 'PERSON TO CONTACT (IN CASE OF EMERGENCY)');
    y += hBanner;

    // Row 19: FULL NAME | RELATION | CONTACT NO
    drawRowCells(6.8, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['FULL NAME:'], 6.6) },
        { wPct: 32, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.emergencyFullName, { maxLines: 2, fontSize: 7.2 }) },
        { wPct: 11, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['RELATION:'], 6.0) },
        { wPct: 14, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.emergencyRelation) },
        { wPct: 11, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['CONTACT NO:'], 5.8) },
        { wPct: 14, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.emergencyContact) }
    ]);

    // Row 20: EMERGENCY ADDRESS (Full width)
    drawRowCells(8.4, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['ADDRESS:'], 6.6) },
        { wPct: 82, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.emergencyAddress, { maxLines: 2, fontSize: 7.2 }) }
    ]);

    // ─── SECTION: EDUCATIONAL BACKGROUND ────────────────────────
    drawSectionBanner(y, hBanner, 'EDUCATIONAL BACKGROUND');
    y += hBanner;

    // Row 21: ELEMENTARY | YEAR GRADUATED
    drawRowCells(6.8, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['ELEMENTARY:'], 6.6) },
        { wPct: 54, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.elementarySchool, { maxLines: 2, fontSize: 7.2 }) },
        { wPct: 14, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['YEAR GRADUATED:'], 5.8) },
        { wPct: 14, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.elementaryYearGraduated) }
    ]);

    // Row 22: HIGH SCHOOL | YEAR GRADUATED
    drawRowCells(6.8, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['HIGH SCHOOL:'], 6.6) },
        { wPct: 54, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.highSchool, { maxLines: 2, fontSize: 7.2 }) },
        { wPct: 14, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['YEAR GRADUATED:'], 5.8) },
        { wPct: 14, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.highSchoolYearGraduated) }
    ]);

    // Row 23: COLLEGE | YEAR GRADUATED
    drawRowCells(6.8, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['COLLEGE:'], 6.6) },
        { wPct: 54, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.collegeSchool, { maxLines: 2, fontSize: 7.2 }) },
        { wPct: 14, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['YEAR GRADUATED:'], 5.8) },
        { wPct: 14, draw: (x, ry, w, h) => drawValueCell(x, ry, w, h, data.collegeYearGraduated) }
    ]);

    // Row 24: HONOR/AWARD RECEIVED (Full width, up to 3 lines)
    drawRowCells(11.0, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['HONOR/AWARD', 'RECEIVED:'], 6.0) },
        { wPct: 82, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.honorAwardReceived, { maxLines: 3, fontSize: 6.9 }) }
    ]);

    // ─── SECTION: EXTRA-CURRICULAR INVOLVEMENT ──────────────────
    drawSectionBanner(y, hBanner, 'EXTRA-CURRICULAR INVOLVEMENT');
    y += hBanner;

    // Row 25: NAME OF ACTIVITIES (Full width, 2 lines)
    drawRowCells(9.0, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['NAME OF ACTIVITIES:'], 6.0) },
        { wPct: 82, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.extracurricularActivities, { maxLines: 2, fontSize: 7.2 }) }
    ]);

    // ─── SECTION: SCHOLARSHIPS ──────────────────────────────────
    drawSectionBanner(y, hBanner, 'SCHOLARSHIPS');
    y += hBanner;

    // Row 26: NAME OF SCHOLARSHIP AVAILED (Full width, 2 lines)
    drawRowCells(9.0, [
        { wPct: 18, draw: (x, ry, w, h) => drawLabelCell(x, ry, w, h, ['NAME OF SCHOLARSHIP', 'AVAILED:'], 5.7) },
        { wPct: 82, draw: (x, ry, w, h) => drawMultilineValueCell(x, ry, w, h, data.scholarshipsAvailed, { maxLines: 2, fontSize: 7.2 }) }
    ]);
};

const yieldToMainThread = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));

const saveJsPdfBlob = (doc: any, fileName: string) => {
    const blob: Blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

export const exportStudentProfileSheetPdf = async (
    data: StudentProfileSheetData,
    options?: {
        studentRecord?: any;
        photoUrl?: string | null;
        logoUrl?: string;
    }
): Promise<void> => {
    const jsPDF = await loadJsPdf();
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
    });

    const [logoDataUrl, photoDataUrl] = await Promise.all([
        loadImageAsDataUrl(options?.logoUrl || '/norsu.png', 240, 240, { outputFormat: 'png' }),
        options?.studentRecord
            ? loadStudentPhotoDataUrl(options.studentRecord, options?.photoUrl, 360, 360, {
                outputFormat: 'jpeg',
                jpegQuality: 0.9
            })
            : loadImageAsDataUrl(options?.photoUrl || null, 360, 360, {
                outputFormat: 'jpeg',
                jpegQuality: 0.9
            })
    ]);

    renderStudentProfileSheetPage(doc, data, {
        logoDataUrl,
        photoDataUrl,
        photoFormat: 'JPEG'
    });

    const safeId = (data.studentId || 'Sample').replace(/[^a-zA-Z0-9_-]/g, '_');
    saveJsPdfBlob(doc, `Student_Profile_${safeId}.pdf`);
};

export const exportAllActiveStudentsProfilePdf = async (
    students: any[],
    options?: {
        includePhotos?: boolean;
        logoUrl?: string;
        fileName?: string;
        batchSize?: number;
        photoConcurrency?: number;
        signal?: AbortSignal;
        onProgress?: (progress: BulkStudentProfilePdfProgress) => void;
    }
): Promise<BulkStudentProfilePdfResult> => {
    const total = students.length;
    const dateStamp = new Date().toISOString().slice(0, 10);
    const fileName = options?.fileName || `Student_Profiles_Active_All_${dateStamp}.pdf`;
    if (total === 0) {
        return { exportedCount: 0, photosLoaded: 0, fileName, cancelled: false };
    }

    const includePhotos = options?.includePhotos !== false;
    const batchSize = Math.max(10, Math.min(80, options?.batchSize ?? 40));
    const photoConcurrency = Math.max(2, Math.min(12, options?.photoConcurrency ?? 8));
    const signal = options?.signal;

    options?.onProgress?.({
        phase: 'preparing',
        completed: 0,
        total,
        photosLoaded: 0
    });

    const jsPDF = await loadJsPdf();
    if (signal?.aborted) {
        return { exportedCount: 0, photosLoaded: 0, fileName, cancelled: true };
    }

    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
    });

    // Load NORSU seal once; renderStudentProfileSheetPage deduplicates it via alias across every page
    const logoDataUrl = await loadImageAsDataUrl(options?.logoUrl || '/norsu.png', 200, 200, {
        outputFormat: 'png',
        signal
    });
    if (signal?.aborted) {
        return { exportedCount: 0, photosLoaded: 0, fileName, cancelled: true };
    }

    let completed = 0;
    let photosLoaded = 0;

    for (let start = 0; start < total; start += batchSize) {
        if (signal?.aborted) {
            return { exportedCount: completed, photosLoaded, fileName, cancelled: true };
        }

        const chunk = students.slice(start, start + batchSize);
        let chunkPhotoDataUrls: Array<string | null> = new Array(chunk.length).fill(null);

        if (includePhotos) {
            // 1. Bulk-sign all remote/R2/Storage photo URLs in this chunk in a single batch call
            const valuesToResolve: string[] = [];
            const r2Entries: Record<string, R2BulkLocatorEntry> = {};

            chunk.forEach((student) => {
                const raw = String(student?.profile_picture_url || '').trim();
                if (!raw || raw.startsWith('/') || raw.startsWith('data:') || raw.startsWith('blob:')) return;
                valuesToResolve.push(raw);
                if (isR2Reference(raw)) {
                    const studentId = String(student?.student_id || '').trim();
                    if (studentId) {
                        r2Entries[raw] = {
                            key: studentId,
                            locator: { category: 'profile-photo', studentId }
                        };
                    }
                }
            });

            let bulkResolvedMap: Record<string, string | null> = {};
            if (valuesToResolve.length > 0) {
                try {
                    bulkResolvedMap = await resolveStoredAssetUrlsBulk(
                        'profile-pictures',
                        valuesToResolve,
                        300,
                        r2Entries
                    );
                } catch {
                    bulkResolvedMap = {};
                }
            }

            if (signal?.aborted) {
                return { exportedCount: completed, photosLoaded, fileName, cancelled: true };
            }

            // 2. Fetch & center-crop photos to compact 180x180 1:1 JPEG (~6-9KB each) with bounded concurrency
            let cursor = 0;
            const workerCount = Math.min(photoConcurrency, chunk.length);
            const workers = Array.from({ length: workerCount }, async () => {
                while (cursor < chunk.length) {
                    if (signal?.aborted) return;
                    const idx = cursor++;
                    const student = chunk[idx];
                    const raw = String(student?.profile_picture_url || '').trim();
                    if (!raw) continue;

                    const directUrl =
                        raw.startsWith('/') || raw.startsWith('data:') || raw.startsWith('blob:')
                            ? raw
                            : bulkResolvedMap[raw]
                                ? getValidProfileImageUrl(bulkResolvedMap[raw])
                                : null;

                    chunkPhotoDataUrls[idx] = await loadStudentPhotoDataUrl(
                        student,
                        directUrl,
                        180,
                        180,
                        {
                            outputFormat: 'jpeg',
                            jpegQuality: 0.74,
                            timeoutMs: 6000,
                            signal,
                            skipIndividualResolve: true
                        }
                    );
                }
            });
            await Promise.all(workers);
        }

        if (signal?.aborted) {
            return { exportedCount: completed, photosLoaded, fileName, cancelled: true };
        }

        // 3. Draw each student profile onto its own 1-page A4 sheet in the single PDF
        for (let i = 0; i < chunk.length; i++) {
            if (signal?.aborted) {
                return { exportedCount: completed, photosLoaded, fileName, cancelled: true };
            }

            const student = chunk[i];
            const sheetData = mapStudentToProfileSheetData(student);
            const photoDataUrl = chunkPhotoDataUrls[i];
            if (photoDataUrl) photosLoaded += 1;

            if (completed > 0) {
                doc.addPage('a4', 'portrait');
            }

            renderStudentProfileSheetPage(doc, sheetData, {
                logoDataUrl,
                photoDataUrl,
                photoFormat: 'JPEG'
            });

            // Immediately drop data URL reference to minimize peak browser RAM
            chunkPhotoDataUrls[i] = null;
            completed += 1;

            options?.onProgress?.({
                phase: 'rendering',
                completed,
                total,
                photosLoaded,
                currentStudentName: sheetData.fullName || sheetData.studentId
            });
        }

        // Release chunk references and yield to keep progress UI responsive
        chunkPhotoDataUrls = [];
        await yieldToMainThread();
    }

    if (signal?.aborted) {
        return { exportedCount: completed, photosLoaded, fileName, cancelled: true };
    }

    options?.onProgress?.({
        phase: 'saving',
        completed: total,
        total,
        photosLoaded
    });
    await yieldToMainThread();

    saveJsPdfBlob(doc, fileName);

    return {
        exportedCount: completed,
        photosLoaded,
        fileName,
        cancelled: false
    };
};
