export type AppRole =
  | 'platform_admin'
  | 'school_admin'
  | 'director'
  | 'principal'
  | 'vice_principal'
  | 'teacher'
  | 'parent';

export type RoleMembership = {
  id: string;
  school_id: string;
  user_id: string;
  role: Exclude<AppRole, 'platform_admin'>;
  status: 'active' | 'invited' | 'suspended';
  schools?: { id: string; name: string; slug: string; status: string } | null;
};

export type School = {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'pending' | 'suspended';
  created_at?: string;
};

export type Section = { id: string; name: string; sort_order: number; is_active: boolean };
export type GradeLevel = { id: string; section_id: string; name: string; code: string; sort_order: number; is_active: boolean; sections?: { name: string } };
export type Classroom = { id: string; name: string; grade_level_id: string; academic_session_id: string; grade_levels?: { name: string; sections?: { name: string } } };
export type Subject = { id: string; name: string; code: string; is_active: boolean };
export type Student = { id: string; student_id: string; admission_number: string; first_name: string; last_name: string; other_names?: string | null; gender?: string | null; status: string };
export type TeacherAssignment = {
  id: string;
  teacher_user_id: string;
  classroom_id: string;
  subject_id: string | null;
  assignment_type: 'class' | 'subject';
  classrooms?: Classroom;
  subjects?: Subject | null;
  profiles?: { full_name: string; email: string };
};
export type AssessmentComponent = { id: string; code: 'CA1' | 'CA2' | 'EXAM'; label: string; max_score: number; weight_percent: number; sort_order: number };
export type ResultLookup = {
  student: { student_id: string; full_name: string; admission_number: string };
  school: { name: string; logo_url?: string | null };
  class: string;
  session: string;
  term: string;
  subjects: Array<{ subject: string; components: Array<{ code: string; score: number; max_score: number; weight_percent: number }>; total: number; grade: string; remark: string }>;
  attendance: { present: number; absent: number; late: number; total: number };
};

export const ROLE_LABELS: Record<AppRole, string> = {
  platform_admin: 'Platform Super Admin',
  school_admin: 'School Central Admin',
  director: 'Director',
  principal: 'Principal',
  vice_principal: 'Vice Principal',
  teacher: 'Teacher',
  parent: 'Parent',
};
