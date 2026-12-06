import type { FormEvent } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Building2, CalendarDays, ChevronRight, GraduationCap, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import type { AppRole } from '../lib/types';
import { demoClasses, demoLevels, demoSections, demoStudents } from '../lib/demo';
import { supabase } from '../lib/supabase';

type SectionRow = { id: string; name: string; sort_order: number; is_active: boolean };
type LevelRow = { id: string; section_id: string; name: string; sort_order: number; is_active: boolean };
type ClassRow = { id: string; name: string; grade_level_id: string; academic_session_id: string; is_active?: boolean };
type StudentRow = { id: string; student_id: string; first_name: string; last_name: string; other_names?: string | null; status: string };
type AssignmentRow = { classroom_id: string; subject_id: string | null; assignment_type: 'class' | 'subject'; subjects?: { name: string } | null };
type EnrollmentRow = { student_id: string; classroom_id: string; status: string };
type ObservationRow = { id: string; student_id: string; domain: string; rating: string; observation: string; observation_date: string; status: 'draft' | 'published' };

const roleCopy: Record<AppRole, { eyebrow: string; title: string; description: string; focus: string }> = {
  platform_admin: { eyebrow: 'PLATFORM VIEW', title: 'Section portals', description: 'Review academic divisions configured by each institution.', focus: 'Institution structure' },
  school_admin: { eyebrow: 'SCHOOL OPERATIONS', title: 'Section portals', description: 'Manage each academic division through its own operational overview.', focus: 'Section administration' },
  director: { eyebrow: 'LEADERSHIP WORKSPACE', title: 'Section oversight', description: 'Compare enrolment and classroom activity across your school sections.', focus: 'Leadership oversight' },
  principal: { eyebrow: 'SCHOOL LEADERSHIP', title: 'Section oversight', description: 'Review section-level classes, enrolment and teaching allocations.', focus: 'Academic supervision' },
  vice_principal: { eyebrow: 'ACADEMIC SUPERVISION', title: 'Section portals', description: 'Monitor class groups and learner distribution across school sections.', focus: 'Section supervision' },
  teacher: { eyebrow: 'TEACHING WORKSPACE', title: 'My section portals', description: 'Open only the sections and class groups connected to your teaching assignments.', focus: 'Teaching assignments' },
  parent: { eyebrow: 'FAMILY WORKSPACE', title: 'My children’s sections', description: 'See the school sections and classes your linked children currently attend.', focus: 'Linked children' },
};

export function SectionPortalsPage({ schoolId, userId, role, demo, onNotice, onNavigate }: { schoolId: string; userId: string | null; role: AppRole; demo: boolean; onNotice: (kind: 'success' | 'error' | 'info', message: string) => void; onNavigate: (page: string) => void }) {
  const [sections, setSections] = useState<SectionRow[]>([]);
  const [levels, setLevels] = useState<LevelRow[]>([]);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [observations, setObservations] = useState<ObservationRow[]>([]);
  const [observationForm, setObservationForm] = useState({ student_id: '', domain: 'communication_language', rating: 'developing', observation: '', observation_date: new Date().toISOString().slice(0, 10) });
  const [savingObservation, setSavingObservation] = useState(false);
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setLoadError('');
    if (demo || !supabase) {
      const demoClassesRows = [...demoClasses, { id: 'class-prea', name: 'Pre-Nursery A', grade_level_id: 'lvl-pre', academic_session_id: 'session-demo' }, { id: 'class-nur1a', name: 'Nursery 1A', grade_level_id: 'lvl-n1', academic_session_id: 'session-demo' }] as unknown as ClassRow[];
      const demoPortalStudents = [...demoStudents, { id: 'stu-6', student_id: 'GFA-2026-006', admission_number: 'ADM-006', first_name: 'Zainab', last_name: 'Aliyu', gender: 'Female', status: 'active' }, { id: 'stu-7', student_id: 'GFA-2026-007', admission_number: 'ADM-007', first_name: 'Yusuf', last_name: 'Bala', gender: 'Male', status: 'active' }] as StudentRow[];
      const demoEnrollmentRows: EnrollmentRow[] = [...demoStudents.map((student, index) => ({ student_id: student.id, classroom_id: index < 3 ? 'class-basic4a' : index === 3 ? 'class-basic7a' : 'class-upper1a', status: 'active' })), { student_id: 'stu-6', classroom_id: 'class-prea', status: 'active' }, { student_id: 'stu-7', classroom_id: 'class-nur1a', status: 'active' }];
      const visibleClassIds = role === 'teacher' ? ['class-basic4a', 'class-basic7a', 'class-nur1a'] : role === 'parent' ? ['class-basic4a', 'class-basic7a', 'class-prea', 'class-nur1a'] : demoClassesRows.map((row) => row.id);
      setSections(demoSections); setLevels(demoLevels); setClasses(demoClassesRows.filter((row) => visibleClassIds.includes(row.id)));
      setStudents(demoPortalStudents); setEnrollments(demoEnrollmentRows.filter((row) => visibleClassIds.includes(row.classroom_id) && (role !== 'parent' || ['stu-1', 'stu-3', 'stu-4', 'stu-6', 'stu-7'].includes(row.student_id))));
      setAssignments([{ classroom_id: 'class-basic4a', subject_id: null, assignment_type: 'class' }, { classroom_id: 'class-basic7a', subject_id: 'sub-eng', assignment_type: 'subject', subjects: { name: 'English Language' } }, { classroom_id: 'class-nur1a', subject_id: null, assignment_type: 'class' }]);
      setSelectedSectionId((current) => current || 'sec-pri'); setSelectedClassId(''); setLoading(false); return;
    }
    if (!schoolId) { setLoadError('No school is selected.'); setLoading(false); return; }
    try {
      const [sectionRes, levelRes, assignmentRes, linkRes] = await Promise.all([
        supabase.from('sections').select('id,name,sort_order,is_active').eq('school_id', schoolId).eq('is_active', true).order('sort_order'),
        supabase.from('grade_levels').select('id,section_id,name,sort_order,is_active').eq('school_id', schoolId).eq('is_active', true).order('sort_order'),
        role === 'teacher' ? supabase.from('teacher_assignments').select('classroom_id,subject_id,assignment_type,subjects(name)').eq('school_id', schoolId).eq('teacher_user_id', userId) : Promise.resolve({ data: [], error: null } as any),
        role === 'parent' ? supabase.from('parent_student_links').select('student_id').eq('school_id', schoolId).eq('parent_user_id', userId).eq('status', 'active') : Promise.resolve({ data: [], error: null } as any),
      ]);
      const firstError = sectionRes.error || levelRes.error || assignmentRes.error || linkRes.error;
      if (firstError) throw firstError;
      const sectionRows = (sectionRes.data ?? []) as SectionRow[];
      const levelRows = (levelRes.data ?? []) as LevelRow[];
      const assignmentRows = (assignmentRes.data ?? []) as unknown as AssignmentRow[];
      const childIds = (linkRes.data ?? []).map((row: any) => row.student_id as string);
      setSections(sectionRows); setLevels(levelRows); setAssignments(assignmentRows);

      let classQuery = supabase.from('classrooms').select('id,name,grade_level_id,academic_session_id,is_active').eq('school_id', schoolId).eq('is_active', true);
      if (role === 'teacher') {
        const ids = [...new Set(assignmentRows.map((row) => row.classroom_id))];
        classQuery = ids.length ? classQuery.in('id', ids) : classQuery.eq('id', '00000000-0000-0000-0000-000000000000');
      }
      const classRes = await classQuery.order('name');
      if (classRes.error) throw classRes.error;
      const classRows = (classRes.data ?? []) as ClassRow[];
      const classIds = classRows.map((row) => row.id);
      if (!classIds.length) { setClasses([]); setEnrollments([]); setStudents([]); setSelectedSectionId(sectionRows[0]?.id ?? ''); setLoading(false); return; }
      const enrollmentRes = await supabase.from('student_enrollments').select('student_id,classroom_id,status').eq('school_id', schoolId).eq('status', 'active').in('classroom_id', classIds);
      if (enrollmentRes.error) throw enrollmentRes.error;
      let enrollmentRows = (enrollmentRes.data ?? []) as EnrollmentRow[];
      if (role === 'parent') enrollmentRows = enrollmentRows.filter((row) => childIds.includes(row.student_id));
      const portalClassRows = role === 'parent' ? classRows.filter((row) => enrollmentRows.some((enrollment) => enrollment.classroom_id === row.id)) : classRows;
      setClasses(portalClassRows);
      const studentIds = [...new Set(enrollmentRows.map((row) => row.student_id))];
      const studentRes = studentIds.length
        ? await supabase.from('students').select('id,student_id,first_name,last_name,other_names,status').eq('school_id', schoolId).in('id', studentIds)
        : { data: [], error: null } as any;
      if (studentRes.error) throw studentRes.error;
      setEnrollments(enrollmentRows); setStudents((studentRes.data ?? []) as StudentRow[]);
      const visibleSectionIds = new Set(levelRows.filter((level) => portalClassRows.some((row) => row.grade_level_id === level.id)).map((level) => level.section_id));
      const firstVisible = sectionRows.find((section) => visibleSectionIds.has(section.id));
      setSelectedSectionId((current) => current && visibleSectionIds.has(current) ? current : firstVisible?.id ?? '');
      setSelectedClassId('');
    } catch (error: any) {
      const message = error?.message || 'Could not load section portal data.';
      setLoadError(message); onNotice('error', message);
    } finally { setLoading(false); }
  }, [schoolId, userId, role, demo, onNotice]);

  useEffect(() => { void load(); }, [load]);

  const visibleSections = useMemo(() => sections.filter((section) => {
    if (role !== 'teacher' && role !== 'parent') return true;
    const ids = new Set(levels.filter((level) => classes.some((item) => item.grade_level_id === level.id)).map((level) => level.section_id));
    return ids.has(section.id);
  }), [sections, levels, classes, role]);
  const visibleLevels = useMemo(() => levels.filter((level) => level.section_id === selectedSectionId && classes.some((item) => item.grade_level_id === level.id)), [levels, classes, selectedSectionId]);
  const visibleClasses = useMemo(() => classes.filter((item) => visibleLevels.some((level) => level.id === item.grade_level_id)), [classes, visibleLevels]);
  const selectedClass = classes.find((item) => item.id === selectedClassId);
  const selectedClassIds = new Set(visibleClasses.map((item) => item.id));
  const visibleEnrollments = enrollments.filter((row) => selectedClassIds.has(row.classroom_id));
  const visibleStudentIds = new Set(visibleEnrollments.map((row) => row.student_id));
  const visibleStudents = students.filter((student) => visibleStudentIds.has(student.id));
  const selectedClassStudents = selectedClass ? students.filter((student) => enrollments.some((row) => row.classroom_id === selectedClass.id && row.student_id === student.id)) : [];
  const selectedObservationStudentId = selectedClassStudents.some((student) => student.id === observationForm.student_id) ? observationForm.student_id : selectedClassStudents[0]?.id ?? '';
  const selectedSection = sections.find((section) => section.id === selectedSectionId);
  const isEarlyYearsSection = /nursery|pre.?nursery|early.?years|kindergarten|reception/i.test(selectedSection?.name ?? '');
  const copy = roleCopy[role];
  const sectionName = (selectedSection?.name ?? '').toLowerCase();
  const isSecondarySection = /secondary|upper.?basic|senior|junior/.test(sectionName);
  const isFoundationalSection = /primary|basic/.test(sectionName);
  const sectionExperience = isEarlyYearsSection ? 'Early-years class workspace' : isSecondarySection ? 'Subject and assessment workspace' : isFoundationalSection ? 'Foundational learning workspace' : 'School-defined section workspace';
  const shortcuts: Array<{ label: string; page: string }> = role === 'school_admin'
    ? isEarlyYearsSection ? [{ label: 'Manage structure', page: 'structure' }, { label: 'Student records', page: 'students' }, { label: 'Academic reports', page: 'reports' }]
      : isSecondarySection ? [{ label: 'Teacher assignments', page: 'assignments' }, { label: 'Subject enrolments', page: 'subject-enrolments' }, { label: 'Assessment setup', page: 'assessment' }, { label: 'Publish results', page: 'publication' }, { label: 'Academic reports', page: 'reports' }]
      : [{ label: 'Student records', page: 'students' }, { label: 'Subject enrolments', page: 'subject-enrolments' }, { label: 'Assessment setup', page: 'assessment' }, { label: 'Academic reports', page: 'reports' }]
    : role === 'teacher'
      ? isEarlyYearsSection ? [{ label: 'Class attendance', page: 'attendance' }, { label: 'My classes', page: 'my-classes' }]
        : isSecondarySection ? [{ label: 'My subjects', page: 'my-subjects' }, { label: 'Subject attendance', page: 'attendance' }, { label: 'Enter results', page: 'results' }]
        : [{ label: 'Class attendance', page: 'attendance' }, { label: 'Enter results', page: 'results' }, { label: 'My classes', page: 'my-classes' }]
      : role === 'parent' ? [{ label: 'My children', page: 'children' }, { label: 'Results & reports', page: 'parent-results' }]
        : isEarlyYearsSection ? [{ label: 'Classes & students', page: 'classes' }, { label: 'Academic reports', page: 'reports' }]
          : [{ label: 'Academic performance', page: 'performance' }, { label: 'Classes & students', page: 'classes' }, { label: 'Academic reports', page: 'reports' }];

  useEffect(() => {
    if (!selectedClassId || !isEarlyYearsSection) { setObservations([]); return; }
    if (demo || !supabase) {
      const demoObservationRows: ObservationRow[] = [
        { id: 'demo-observation-1', student_id: 'stu-1', domain: 'communication_language', rating: 'secure', observation: 'Shares ideas clearly during circle time and listens to classmates.', observation_date: new Date().toISOString().slice(0, 10), status: 'published' },
        { id: 'demo-observation-2', student_id: 'stu-3', domain: 'early_numeracy', rating: 'developing', observation: 'Counts objects accurately with occasional prompts.', observation_date: new Date().toISOString().slice(0, 10), status: 'draft' },
        { id: 'demo-observation-3', student_id: 'stu-6', domain: 'social_emotional', rating: 'secure', observation: 'Joins group play and takes turns with classmates.', observation_date: new Date().toISOString().slice(0, 10), status: 'published' },
        { id: 'demo-observation-4', student_id: 'stu-7', domain: 'physical_development', rating: 'developing', observation: 'Shows improving balance during guided movement activities.', observation_date: new Date().toISOString().slice(0, 10), status: 'draft' },
      ];
      setObservations(demoObservationRows.filter((item) => selectedClassStudents.some((student) => student.id === item.student_id) && (role !== 'parent' || item.status === 'published')));
      return;
    }
    supabase.from('development_observations').select('id,student_id,domain,rating,observation,observation_date,status')
      .eq('school_id', schoolId).eq('classroom_id', selectedClassId).order('observation_date', { ascending: false })
      .then(({ data, error }) => {
        if (error) onNotice('error', error.message);
        else setObservations((data ?? []) as ObservationRow[]);
      });
  }, [selectedClassId, isEarlyYearsSection, demo, role, schoolId, selectedClassStudents.map((student) => student.id).join('|'), onNotice]);
  const saveObservation = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedClass || !selectedObservationStudentId || observationForm.observation.trim().length < 5) { onNotice('error', 'Select a learner and enter an observation of at least five characters.'); return; }
    if (!canCreateObservation) { onNotice('error', 'Only the class teacher or authorised school academic leaders can record this observation.'); return; }
    if (demo || !supabase) {
      setObservations((current) => [{ id: `demo-${Date.now()}`, ...observationForm, student_id: selectedObservationStudentId, status: 'draft' }, ...current]);
      setObservationForm((current) => ({ ...current, observation: '' })); onNotice('success', 'Demo observation saved as a draft.'); return;
    }
    setSavingObservation(true);
    const { error } = await supabase.from('development_observations').insert({
      school_id: schoolId, student_id: selectedObservationStudentId, classroom_id: selectedClass.id,
      academic_session_id: selectedClass.academic_session_id, domain: observationForm.domain,
      rating: observationForm.rating, observation: observationForm.observation.trim(),
      observation_date: observationForm.observation_date, status: 'draft', created_by: userId,
    });
    setSavingObservation(false);
    if (error) onNotice('error', error.message);
    else { setObservationForm((current) => ({ ...current, observation: '' })); onNotice('success', 'Development observation saved as a draft.');
      const { data } = await supabase.from('development_observations').select('id,student_id,domain,rating,observation,observation_date,status').eq('school_id', schoolId).eq('classroom_id', selectedClass.id).order('observation_date', { ascending: false });
      setObservations((data ?? []) as ObservationRow[]);
    }
  };

  const publishObservation = async (item: ObservationRow) => {
    if (!canPublishObservation) return;
    if (demo || !supabase) { setObservations((current) => current.map((row) => row.id === item.id ? { ...row, status: 'published' } : row)); onNotice('success', 'Demo observation published.'); return; }
    const { error } = await supabase.from('development_observations').update({ status: 'published', reviewed_by: userId, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('school_id', schoolId).eq('id', item.id);
    if (error) onNotice('error', error.message);
    else { setObservations((current) => current.map((row) => row.id === item.id ? { ...row, status: 'published' } : row)); onNotice('success', 'Observation published to the linked parent portal.'); }
  };

  const classTeacherCount = assignments.filter((row) => row.assignment_type === 'class' && visibleClasses.some((item) => item.id === row.classroom_id)).length;
  const subjectCount = assignments.filter((row) => row.assignment_type === 'subject' && visibleClasses.some((item) => item.id === row.classroom_id)).length;
  const canCreateObservation = role === 'school_admin' || role === 'principal' || role === 'vice_principal' || (role === 'teacher' && !!selectedClass && assignments.some((row) => row.classroom_id === selectedClass.id && row.assignment_type === 'class'));
  const canPublishObservation = ['school_admin', 'principal', 'vice_principal'].includes(role);

  return <div className="section-portals-page">
    <div className="section-portals-heading"><div><span className="section-portals-eyebrow">{copy.eyebrow}</span><h1>{copy.title}</h1><p>{copy.description}</p></div><button className="section-portals-refresh" onClick={() => void load()} disabled={loading}><RefreshCw size={15} /> Refresh</button></div>
    <div className="section-portals-banner"><span><ShieldCheck size={18} /></span><div><b>{copy.focus}</b><small>{role === 'parent' ? 'Only children linked to your account are included.' : role === 'teacher' ? 'Class and subject access follows your active teaching assignments.' : 'Sections and grade levels are loaded from this school’s own academic structure.'}</small></div></div>
    {loading ? <div className="section-portals-empty">Loading your section workspace…</div> : loadError ? <div className="section-portals-empty"><b>Section workspace unavailable</b><span>{loadError}</span></div> : !visibleSections.length ? <div className="section-portals-empty"><b>No section access is available</b><span>{role === 'parent' ? 'Ask the school to link your parent account to your child.' : 'Ask the school administrator to configure sections and class assignments.'}</span></div> : <>
      <div className="section-portals-layout">
        <aside className="section-portals-list"><div className="section-portals-list-title">Academic sections <span>{visibleSections.length}</span></div>{visibleSections.map((section) => {
          const sectionLevels = levels.filter((level) => level.section_id === section.id && classes.some((item) => item.grade_level_id === level.id));
          const sectionClasses = classes.filter((item) => sectionLevels.some((level) => level.id === item.grade_level_id));
          const sectionCount = enrollments.filter((row) => sectionClasses.some((item) => item.id === row.classroom_id)).length;
          return <button key={section.id} className={`section-portals-item ${selectedSectionId === section.id ? 'active' : ''}`} onClick={() => { setSelectedSectionId(section.id); setSelectedClassId(''); }}><span className="section-portals-item-icon"><Building2 size={17} /></span><span><b>{section.name}</b><small>{sectionLevels.length} levels · {sectionClasses.length} classes</small></span><em>{sectionCount}</em><ChevronRight size={15} /></button>;
        })}</aside>
        <div className="section-portals-main">
          <div className="section-portals-summary"><div><span>{sectionExperience.toUpperCase()}</span><h2>{selectedSection?.name ?? 'Section overview'}</h2><p>{visibleLevels.length} configured levels · {visibleClasses.length} active class groups</p></div><div className="section-portals-summary-icon"><GraduationCap size={24} /></div></div>
          <div className="section-portals-stats"><div><Users size={17} /><span><b>{visibleStudents.length}</b><small>{role === 'parent' ? 'Linked children' : 'Active learners'}</small></span></div><div><Building2 size={17} /><span><b>{visibleClasses.length}</b><small>Class groups</small></span></div><div><BookOpen size={17} /><span><b>{role === 'teacher' ? subjectCount : visibleLevels.length}</b><small>{role === 'teacher' ? 'Subject allocations' : 'Grade levels'}</small></span></div><div><CalendarDays size={17} /><span><b>{role === 'teacher' ? classTeacherCount : '—'}</b><small>{role === 'teacher' ? 'Class teacher roles' : 'Academic period'}</small></span></div></div>
          <div className="section-portals-actions">{shortcuts.map((item) => <button key={item.page} onClick={() => onNavigate(item.page)}>{item.label}<ChevronRight size={13} /></button>)}</div>
          <div className="section-portals-class-grid">{visibleClasses.map((item) => {
            const level = levels.find((row) => row.id === item.grade_level_id);
            const count = enrollments.filter((row) => row.classroom_id === item.id).length;
            const teacherSubjects = assignments.filter((row) => row.classroom_id === item.id && row.assignment_type === 'subject').map((row) => row.subjects?.name).filter(Boolean);
            return <button key={item.id} className={`section-portals-class ${selectedClassId === item.id ? 'selected' : ''}`} onClick={() => setSelectedClassId((current) => current === item.id ? '' : item.id)}><span className="section-portals-class-icon"><GraduationCap size={18} /></span><b>{item.name}</b><small>{level?.name ?? 'Grade level'}</small><span className="section-portals-class-meta"><span>{count} learners</span><ChevronRight size={14} /></span>{role === 'teacher' && teacherSubjects.length > 0 && <em>{teacherSubjects.join(' · ')}</em>}</button>;
          })}</div>
          {!visibleClasses.length && <div className="section-portals-empty"><b>No class groups in this section</b><span>Configure grade levels and classes in the School Central Admin workspace.</span></div>}
          {selectedClass && <div className="section-portals-roster"><div className="section-portals-roster-heading"><div><span>CLASS WORKSPACE</span><h3>{selectedClass.name}</h3><p>{role === 'parent' ? 'Your linked child or children in this class.' : role === 'teacher' ? 'Learners visible through your active teaching allocations.' : 'Current active class enrolment.'}</p></div><span>{selectedClassStudents.length} learners</span></div><div className="section-portals-student-list">{selectedClassStudents.map((student) => <div key={student.id} className="section-portals-student"><span>{student.first_name.slice(0, 1)}{student.last_name.slice(0, 1)}</span><div><b>{student.first_name} {student.last_name} {student.other_names ?? ''}</b><small>{student.student_id}</small></div><em>{student.status}</em></div>)}</div>{!selectedClassStudents.length && <p className="section-portals-empty">No active learners are visible in this class.</p>}</div>}
          {selectedClass && isEarlyYearsSection && <div className="section-observations-panel"><div className="section-portals-roster-heading"><div><span>EARLY YEARS DEVELOPMENT</span><h3>Development observations</h3><p>Short, formative observations that help families and educators follow each child’s progress.</p></div><span>{observations.length} records</span></div>
            {canCreateObservation && <form className="section-observation-form" onSubmit={saveObservation}><label>Learner<select required value={selectedObservationStudentId} onChange={(event) => setObservationForm({ ...observationForm, student_id: event.target.value })}><option value="">Select learner</option>{selectedClassStudents.map((student) => <option key={student.id} value={student.id}>{student.first_name} {student.last_name} · {student.student_id}</option>)}</select></label><div className="section-observation-form-row"><label>Development area<select value={observationForm.domain} onChange={(event) => setObservationForm({ ...observationForm, domain: event.target.value })}><option value="communication_language">Communication & language</option><option value="physical_development">Physical development</option><option value="social_emotional">Social & emotional</option><option value="early_literacy">Early literacy</option><option value="early_numeracy">Early numeracy</option><option value="creativity_exploration">Creativity & exploration</option><option value="independence_self_care">Independence & self-care</option><option value="other">Other</option></select></label><label>Progress rating<select value={observationForm.rating} onChange={(event) => setObservationForm({ ...observationForm, rating: event.target.value })}><option value="emerging">Emerging</option><option value="developing">Developing</option><option value="secure">Secure</option><option value="exceeding">Exceeding</option></select></label><label>Date<input type="date" value={observationForm.observation_date} onChange={(event) => setObservationForm({ ...observationForm, observation_date: event.target.value })} /></label></div><label>Observation<textarea required minLength={5} maxLength={2000} rows={3} value={observationForm.observation} onChange={(event) => setObservationForm({ ...observationForm, observation: event.target.value })} placeholder="Describe what the child did, said or demonstrated." /></label><button className="section-observation-submit" type="submit" disabled={savingObservation || !selectedClassStudents.length}>{savingObservation ? 'Saving…' : 'Save observation as draft'}</button></form>}
            <div className="section-observation-list">{observations.map((item) => { const student = students.find((row) => row.id === item.student_id); return <article key={item.id} className="section-observation-card"><div className="section-observation-card-top"><div><b>{student ? `${student.first_name} ${student.last_name}` : 'Learner'}</b><small>{item.domain.replaceAll('_', ' ')} · {item.observation_date}</small></div><span className={`section-observation-status ${item.status}`}>{item.status}</span></div><p>{item.observation}</p><div className="section-observation-card-bottom"><span>{item.rating.replaceAll('_', ' ')}</span>{canPublishObservation && item.status === 'draft' && <button onClick={() => void publishObservation(item)}>Publish to parent <ChevronRight size={13} /></button>}</div></article>; })}{!observations.length && <div className="section-portals-empty">No development observations have been recorded for this class yet.</div>}</div>
            {!canCreateObservation && role === 'teacher' && <p className="section-observation-hint">Observation entry is available to the assigned class teacher. Subject-only teachers can continue using their subject workspace.</p>}
          </div>}
        </div>
      </div>
      <div className="section-portals-footnote"><ShieldCheck size={14} /> {role === 'parent' ? 'Student information is limited to active parent-child links.' : role === 'teacher' ? 'Teacher access is enforced by database policies, not only by this screen.' : 'This workspace uses the school’s configured sections and grade levels; it does not assume fixed class names.'}</div>
    </>}
  </div>;
}
