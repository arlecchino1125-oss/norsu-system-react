import { describe, expect, it } from 'vitest';
import {
    SAMPLE_IMAGE_STUDENT_RECORD,
    filterAndSortActiveStudents,
    formatMiddleInitial,
    isActiveStudentRecord,
    mapStudentToProfileSheetData,
    normalizeStudentSuffix
} from './studentProfileSheetPdf';

describe('mapStudentToProfileSheetData', () => {
    it('maps the sample image student record to the 1-page profile sheet fields', () => {
        const result = mapStudentToProfileSheetData(SAMPLE_IMAGE_STUDENT_RECORD);

        expect(result.studentId).toBe('420000000');
        expect(result.fullName).toBe('MECHELLENE C. VERGARA');
        expect(result.address).toBe('PANGLAYA-AN, JIMALALUD, NEGROS ORIENTAL');
        expect(result.course).toBe('BSIT4 (COMPUTER TECHNOLOGY)');
        expect(result.contactNo).toBe('9692401341');
        expect(result.email).toBe('mechellenevergara12@gmail.com');
        expect(result.fbAccount).toBe('Mechellene C. Vergara');
        expect(result.dateOfBirth).toBe('December 31, 2001');
        expect(result.age).toBe('22');
        expect(result.placeOfBirth).toBe('CEBU CITY');
        expect(result.civilStatus).toBe('Single');
        expect(result.sex).toBe('FEMALE');
        expect(result.religion).toBe('ROMAN CATHOLIC');
        expect(result.isPwd).toBe(false);
        expect(result.isIndigenous).toBe(false);
        expect(result.isSoloParent).toBe(false);
        expect(result.isDependentOfSoloParent).toBe(false);
        expect(result.fatherName).toBe('JOSELITO VERGARA');
        expect(result.fatherOccupation).toBe('FARMER');
        expect(result.fatherContact).toBe('9364469171');
        expect(result.motherName).toBe('MARY JANE VERGARA');
        expect(result.motherOccupation).toBe('HOUSEWIFE');
        expect(result.motherContact).toBe('9364469171');
        expect(result.guardianFullName).toBe('ARSENIA VERGARA');
        expect(result.guardianAddress).toBe('PANGLAYA-AN, JIMALALUD NEGROS ORIENTAL');
        expect(result.guardianContact).toBe('9976428174');
        expect(result.guardianRelation).toBe('GRANDMOTHER');
        expect(result.emergencyFullName).toBe('ARSENIA VERGARA');
        expect(result.emergencyAddress).toBe('PANGLAYA-AN, JIMALALUD NEGROS ORIENTAL');
        expect(result.emergencyContact).toBe('9976428174');
        expect(result.elementarySchool).toBe('BAE ELEMENTARY SCHOOL');
        expect(result.elementaryYearGraduated).toBe('2014-2015');
        expect(result.highSchool).toBe('JIMALALUD NATIONAL HIGH SCHOOL');
        expect(result.highSchoolYearGraduated).toBe('2020-2021');
        expect(result.collegeSchool).toBe('NORSU - GUIHULNGAN CAMPUS');
        expect(result.collegeYearGraduated).toBe('ONGOING');
        expect(result.honorAwardReceived).toBe('WITH HONOR');
        expect(result.extracurricularActivities).toBe('VOLLEYBALL');
        expect(result.scholarshipsAvailed).toBe('NA');
    });

    it('cleans placeholder "0" and "N/A" values from database student records', () => {
        const dbRow = {
            student_id: '2023-00123',
            first_name: 'Juan',
            middle_name: '0',
            last_name: 'Dela Cruz',
            suffix: '0',
            street: 'Poblacion',
            city: 'Guihulngan City',
            province: 'Negros Oriental',
            course: 'Bachelor of Science in Computer Science',
            year_level: '3rd Year',
            father_given_name: 'Pedro',
            father_middle_name: '0',
            father_last_name: 'Dela Cruz',
            parents_num_children: '6',
            birth_order: '3',
            senior_high_school: 'Guihulngan National High School',
            senior_high_year_graduated: '2021-2022',
            college_school: '0',
            college_year_graduated: '0',
            scholarships_availed: '0'
        };

        const mapped = mapStudentToProfileSheetData(dbRow);
        expect(mapped.fullName).toBe('JUAN DELA CRUZ');
        expect(mapped.fatherName).toBe('PEDRO DELA CRUZ');
        expect(mapped.parentsNumChildren).toBe('6');
        expect(mapped.birthOrder).toBe('3');
        expect(mapped.schoolLastAttended).toBe('GUIHULNGAN NATIONAL HIGH SCHOOL');
        expect(mapped.schoolYear).toBe('2021-2022');
        expect(mapped.collegeSchool).toBe('NORSU - GUIHULNGAN CAMPUS');
        expect(mapped.collegeYearGraduated).toBe('ONGOING');
        expect(mapped.scholarshipsAvailed).toBe('NA');
    });

    it('uses high school (not college) for school last attended and keeps 4Ps separate from solo parent dependent', () => {
        const mapped = mapStudentToProfileSheetData({
            student_id: '2023-00456',
            first_name: 'Ana',
            last_name: 'Santos',
            is_four_ps_member: true,
            is_child_of_solo_parent: false,
            parents_num_children: '4',
            senior_high_school: 'Vallehermoso High School',
            senior_high_year_graduated: '2019-2020',
            college_school: 'Foundation University',
            college_year_graduated: '2020-2021'
        });

        expect(mapped.isDependentOfSoloParent).toBe(false);
        expect(mapped.parentsNumChildren).toBe('4');
        expect(mapped.schoolLastAttended).toBe('VALLEHERMOSO HIGH SCHOOL');
        expect(mapped.schoolYear).toBe('2019-2020');
        expect(mapped.collegeSchool).toBe('FOUNDATION UNIVERSITY');
        expect(mapped.collegeYearGraduated).toBe('2020-2021');
    });

    it('formats student and parent middle names as initials and restricts student suffixes to the allowed list', () => {
        const mapped = mapStudentToProfileSheetData({
            student_id: '2024-00789',
            first_name: 'Maria',
            middle_name: 'Crampatana.',
            last_name: 'Aba',
            suffix: 'NA',
            father_given_name: 'Graciano',
            father_middle_name: 'Crampatana',
            father_last_name: 'Aba',
            mother_given_name: 'Elma',
            mother_middle_name: 'Recabo',
            mother_last_name: 'Jose'
        });

        expect(mapped.fullName).toBe('MARIA C. ABA');
        expect(mapped.fatherName).toBe('GRACIANO C. ABA');
        expect(mapped.motherName).toBe('ELMA R. JOSE');

        expect(formatMiddleInitial('Crampatana')).toBe('C.');
        expect(formatMiddleInitial('c.')).toBe('C.');
        expect(formatMiddleInitial('0')).toBe('');
        expect(formatMiddleInitial('N.A.')).toBe('');

        expect(normalizeStudentSuffix('Sr.')).toBe('Sr.');
        expect(normalizeStudentSuffix('Senior')).toBe('Sr.');
        expect(normalizeStudentSuffix('jr')).toBe('Jr.');
        expect(normalizeStudentSuffix('Junior')).toBe('Jr.');
        expect(normalizeStudentSuffix('II')).toBe('II');
        expect(normalizeStudentSuffix('The Second')).toBe('II');
        expect(normalizeStudentSuffix('iii')).toBe('III');
        expect(normalizeStudentSuffix('IV')).toBe('IV');
        expect(normalizeStudentSuffix('V')).toBe('V');
        expect(normalizeStudentSuffix('VI')).toBe('VI');

        expect(normalizeStudentSuffix('0')).toBe('');
        expect(normalizeStudentSuffix('NA')).toBe('');
        expect(normalizeStudentSuffix('N/A')).toBe('');
        expect(normalizeStudentSuffix('None')).toBe('');
        expect(normalizeStudentSuffix('I')).toBe('');
        expect(normalizeStudentSuffix('VII')).toBe('');
        expect(normalizeStudentSuffix('PhD')).toBe('');

        const withValidSuffix = mapStudentToProfileSheetData({
            student_id: '2024-00790',
            first_name: 'Juan',
            middle_name: 'Santos',
            last_name: 'Dela Cruz',
            suffix: 'Jr'
        });
        expect(withValidSuffix.fullName).toBe('JUAN S. DELA CRUZ JR.');
    });

    it('filters active completed students and sorts them alphabetically for bulk PDF export', () => {
        const sampleRows = [
            { student_id: '1', last_name: 'Zulueta', first_name: 'Ana', status: 'Active', profile_completed: true, is_archived: false, course: 'BSIT', year_level: '3rd Year' },
            { student_id: '2', last_name: 'Aba', first_name: 'Evalyn', status: 'Active', profile_completed: true, is_archived: false, course: 'BSBA', year_level: '3rd Year' },
            { student_id: '3', last_name: 'Bautista', first_name: 'Carl', status: 'Inactive', profile_completed: true, is_archived: false, course: 'BSIT', year_level: '3rd Year' },
            { student_id: '4', last_name: 'Cruz', first_name: 'Dan', status: 'Active', profile_completed: false, is_archived: false, course: 'BSIT', year_level: '3rd Year' },
            { student_id: '5', last_name: 'Diaz', first_name: 'Eli', status: 'Active', profile_completed: true, is_archived: true, course: 'BSIT', year_level: '3rd Year' },
            { student_id: '6', last_name: 'Aba', first_name: 'Ben', status: 'Active', profile_completed: true, is_archived: false, course: 'BSIT', year_level: '2nd Year' }
        ];

        expect(isActiveStudentRecord(sampleRows[0])).toBe(true);
        expect(isActiveStudentRecord(sampleRows[2])).toBe(false);
        expect(isActiveStudentRecord(sampleRows[3])).toBe(false);
        expect(isActiveStudentRecord(sampleRows[4])).toBe(false);

        const allActive = filterAndSortActiveStudents(sampleRows);
        expect(allActive.map((s) => s.student_id)).toEqual(['6', '2', '1']);

        const bsitOnly = filterAndSortActiveStudents(sampleRows, { course: 'BSIT' });
        expect(bsitOnly.map((s) => s.student_id)).toEqual(['6', '1']);

        const thirdYearOnly = filterAndSortActiveStudents(sampleRows, { yearLevel: '3rd Year' });
        expect(thirdYearOnly.map((s) => s.student_id)).toEqual(['2', '1']);
    });
});

