import type { AppRole, Classroom, GradeLevel, Section, Student, Subject } from './types';

// Preview fixtures only. Real school sections and levels are read from PostgreSQL.
export const demoSchool = {
  id: 'demo-school',
  name: 'Greenfield Academy',
  slug: 'greenfield-academy',
  motto: 'Learning today. Leading tomorrow.',
  address: '12 Unity Road, Katsina, Nigeria',
  email: 'hello@greenfield.example',
  phone: '+234 800 000 0000',
  description: 'A caring, ambitious learning community focused on strong foundations, creativity and character.',
};

export const demoSections: Section[] = [
  { id: 'sec-pre', name: 'Pre-Nursery', sort_order: 1, is_active: true },
  { id: 'sec-nur', name: 'Nursery', sort_order: 2, is_active: true },
  { id: 'sec-pri', name: 'Primary', sort_order: 3, is_active: true },
  { id: 'sec-jss', name: 'Junior Secondary', sort_order: 4, is_active: true },
  { id: 'sec-sss', name: 'Senior Secondary', sort_order: 5, is_active: true },
];
export const demoLevels: GradeLevel[] = [
  { id: 'lvl-pre', section_id: 'sec-pre', name: 'Pre-Nursery', code: 'PN', sort_order: 1, is_active: true },
  { id: 'lvl-n1', section_id: 'sec-nur', name: 'Nursery 1', code: 'N1', sort_order: 1, is_active: true },
  { id: 'lvl-n2', section_id: 'sec-nur', name: 'Nursery 2', code: 'N2', sort_order: 2, is_active: true },
  ...['1', '2', '3', '4', '5'].map((v, i) => ({ id: `lvl-b${v}`, section_id: 'sec-pri', name: `Basic ${v}`, code: `B${v}`, sort_order: i + 1, is_active: true })),
  ...['7', '8', '9'].map((v, i) => ({ id: `lvl-b${v}`, section_id: 'sec-jss', name: `Basic ${v}`, code: `B${v}`, sort_order: i + 1, is_active: true })),
  ...['1', '2', '3'].map((v, i) => ({ id: `lvl-u${v}`, section_id: 'sec-sss', name: `Upper Basic ${v}`, code: `UB${v}`, sort_order: i + 1, is_active: true })),
];
export const demoClasses: Classroom[] = [
  { id: 'class-basic4a', name: 'Basic 4A', grade_level_id: 'lvl-b4', academic_session_id: 'session-demo', grade_levels: { name: 'Basic 4', sections: { name: 'Primary' } } },
  { id: 'class-basic7a', name: 'Basic 7A', grade_level_id: 'lvl-b7', academic_session_id: 'session-demo', grade_levels: { name: 'Basic 7', sections: { name: 'Junior Secondary' } } },
  { id: 'class-upper1a', name: 'Upper Basic 1A', grade_level_id: 'lvl-u1', academic_session_id: 'session-demo', grade_levels: { name: 'Upper Basic 1', sections: { name: 'Senior Secondary' } } },
];
export const demoSubjects: Subject[] = [
  { id: 'sub-eng', name: 'English Language', code: 'ENG', is_active: true },
  { id: 'sub-math', name: 'Mathematics', code: 'MTH', is_active: true },
  { id: 'sub-basic', name: 'Basic Science', code: 'BSC', is_active: true },
  { id: 'sub-civic', name: 'Civic Education', code: 'CVE', is_active: true },
];
export const demoStudents: Student[] = [
  { id: 'stu-1', student_id: 'GFA-2026-001', admission_number: 'ADM-001', first_name: 'Amina', last_name: 'Yusuf', gender: 'Female', status: 'active' },
  { id: 'stu-2', student_id: 'GFA-2026-002', admission_number: 'ADM-002', first_name: 'Ibrahim', last_name: 'Musa', gender: 'Male', status: 'active' },
  { id: 'stu-3', student_id: 'GFA-2026-003', admission_number: 'ADM-003', first_name: 'Maryam', last_name: 'Sani', gender: 'Female', status: 'active' },
  { id: 'stu-4', student_id: 'GFA-2026-004', admission_number: 'ADM-004', first_name: 'Abdullahi', last_name: 'Bello', gender: 'Male', status: 'active' },
  { id: 'stu-5', student_id: 'GFA-2026-005', admission_number: 'ADM-005', first_name: 'Fatima', last_name: 'Garba', gender: 'Female', status: 'active' },
];
export const demoScores: Record<string, Record<string, number>> = {
  'stu-1': { CA1: 8, CA2: 9, EXAM: 66 },
  'stu-2': { CA1: 7, CA2: 8, EXAM: 59 },
  'stu-3': { CA1: 9, CA2: 10, EXAM: 72 },
  'stu-4': { CA1: 6, CA2: 7, EXAM: 54 },
  'stu-5': { CA1: 10, CA2: 9, EXAM: 76 },
};
export const demoComponents = [
  { id: 'comp-ca1', code: 'CA1' as const, label: 'Continuous Assessment 1', max_score: 10, weight_percent: 10, sort_order: 1 },
  { id: 'comp-ca2', code: 'CA2' as const, label: 'Continuous Assessment 2', max_score: 10, weight_percent: 10, sort_order: 2 },
  { id: 'comp-exam', code: 'EXAM' as const, label: 'Examination', max_score: 80, weight_percent: 80, sort_order: 3 },
];
export const demoRole: AppRole = 'school_admin';
