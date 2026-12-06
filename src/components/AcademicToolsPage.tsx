import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle, ArrowDownToLine, BookOpen, CheckCircle2, FileSpreadsheet,
  GraduationCap, RefreshCw, Save, UploadCloud, Users, ClipboardList,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

type NoticeKind = 'success' | 'error' | 'info';
type NoticeFn = (kind: NoticeKind, text: string) => void;
type ClassRow = { id: string; name: string; academic_session_id: string; grade_level_id: string; grade_levels?: { name?: string; sections?: { name?: string } } | null };
type StudentRow = { id: string; student_id: string; first_name: string; last_name: string; other_names?: string | null; gender?: string | null; date_of_birth?: string | null };
type SubjectRow = { id: string; name: string; code: string; is_active: boolean };
type OfferingRow = { id: string; classroom_id: string; subject_id: string; academic_session_id: string; is_compulsory: boolean; is_active: boolean; subjects?: SubjectRow | null };
type TermRow = { id: string; name: string; session_id: string; start_date?: string | null; end_date?: string | null; is_current: boolean; academic_sessions?: { name: string; start_date?: string | null; end_date?: string | null } | null };
type ImportRow = { first_name: string; last_name: string; other_names?: string; gender?: string; date_of_birth?: string; admission_number?: string };

export function AcademicToolsPage({ page, schoolId, demo, onNotice }: { page: string; schoolId: string; demo: boolean; onNotice: NoticeFn }) {
  if (page === 'subject-enrolments') return <SubjectEnrolmentPage schoolId={schoolId} demo={demo} onNotice={onNotice} />;
  if (page === 'bulk-import') return <StudentImportPage schoolId={schoolId} demo={demo} onNotice={onNotice} />;
  if (page === 'reports') return <AcademicReportsPage schoolId={schoolId} demo={demo} onNotice={onNotice} />;
  return null;
}

function SubjectEnrolmentPage({ schoolId, demo, onNotice }: { schoolId: string; demo: boolean; onNotice: NoticeFn }) {
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [roster, setRoster] = useState<StudentRow[]>([]);
  const [offerings, setOfferings] = useState<OfferingRow[]>([]);
  const [activeSubjectIds, setActiveSubjectIds] = useState<string[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedOfferingId, setSelectedOfferingId] = useState('');
  const [newSubjectId, setNewSubjectId] = useState('');
  const [newCompulsory, setNewCompulsory] = useState(true);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const currentClass = classes.find((item) => item.id === selectedClass);
  const selectedOffering = offerings.find((item) => item.id === selectedOfferingId);

  const loadBase = useCallback(async () => {
    if (demo || !supabase) {
      const previewClass: ClassRow = { id: 'demo-class', name: 'Basic 4A', academic_session_id: 'demo-session', grade_level_id: 'demo-level', grade_levels: { name: 'Basic 4', sections: { name: 'Primary' } } };
      const previewSubjects: SubjectRow[] = [
        { id: 'demo-eng', name: 'English Language', code: 'ENG', is_active: true },
        { id: 'demo-math', name: 'Mathematics', code: 'MTH', is_active: true },
        { id: 'demo-science', name: 'Basic Science', code: 'BSC', is_active: true },
      ];
      setClasses([previewClass]); setSubjects(previewSubjects); setSelectedClass((value) => value || previewClass.id);
      setOfferings([
        { id: 'demo-offer-eng', classroom_id: previewClass.id, subject_id: previewSubjects[0].id, academic_session_id: previewClass.academic_session_id, is_compulsory: true, is_active: true, subjects: previewSubjects[0] },
        { id: 'demo-offer-math', classroom_id: previewClass.id, subject_id: previewSubjects[1].id, academic_session_id: previewClass.academic_session_id, is_compulsory: false, is_active: true, subjects: previewSubjects[1] },
      ]);
      setRoster([
        { id: 'demo-stu-1', student_id: 'GFA-2026-001', first_name: 'Amina', last_name: 'Yusuf' },
        { id: 'demo-stu-2', student_id: 'GFA-2026-002', first_name: 'Ibrahim', last_name: 'Musa' },
        { id: 'demo-stu-3', student_id: 'GFA-2026-003', first_name: 'Maryam', last_name: 'Sani' },
      ]);
      setSelectedOfferingId((value) => value || 'demo-offer-eng'); setActiveSubjectIds(['demo-stu-1', 'demo-stu-2', 'demo-stu-3']);
      return;
    }
    const [classResult, subjectResult] = await Promise.all([
      supabase.from('classrooms').select('id,name,academic_session_id,grade_level_id,grade_levels(name,sections(name))').eq('school_id', schoolId).eq('is_active', true).order('name'),
      supabase.from('subjects').select('id,name,code,is_active').eq('school_id', schoolId).eq('is_active', true).order('name'),
    ]);
    if (classResult.error || subjectResult.error) {
      onNotice('error', classResult.error?.message ?? subjectResult.error?.message ?? 'Could not load academic structure.');
      return;
    }
    setClasses((classResult.data ?? []) as unknown as ClassRow[]);
    setSubjects((subjectResult.data ?? []) as SubjectRow[]);
    setSelectedClass((value) => value || classResult.data?.[0]?.id || '');
  }, [demo, schoolId, onNotice]);
  useEffect(() => { void loadBase(); }, [loadBase]);

  const loadClass = useCallback(async () => {
    if (!selectedClass) { setRoster([]); setOfferings([]); return; }
    if (demo || !supabase) return;
    setLoading(true);
    const [rosterResult, offeringResult] = await Promise.all([
      supabase.from('student_enrollments').select('student_id,students(id,student_id,first_name,last_name,other_names,gender,date_of_birth)').eq('school_id', schoolId).eq('classroom_id', selectedClass).eq('status', 'active').order('created_at'),
      supabase.from('class_subjects').select('id,classroom_id,subject_id,academic_session_id,is_compulsory,is_active,subjects(id,name,code,is_active)').eq('school_id', schoolId).eq('classroom_id', selectedClass).eq('is_active', true).order('created_at'),
    ]);
    setLoading(false);
    if (rosterResult.error || offeringResult.error) {
      onNotice('error', rosterResult.error?.message ?? offeringResult.error?.message ?? 'Could not load class enrolments.');
      return;
    }
    setRoster((rosterResult.data ?? []).map((row: any) => row.students).filter(Boolean) as StudentRow[]);
    setOfferings((offeringResult.data ?? []) as unknown as OfferingRow[]);
  }, [selectedClass, schoolId, demo, onNotice]);
  useEffect(() => { void loadClass(); }, [loadClass]);

  const loadSubjectRoster = useCallback(async () => {
    if (!selectedOffering) { setActiveSubjectIds([]); setSelectedStudentIds([]); return; }
    if (selectedOffering.is_compulsory) {
      const allIds = roster.map((student) => student.id);
      setActiveSubjectIds(allIds); setSelectedStudentIds(allIds);
      return;
    }
    if (demo || !supabase) {
      const initial = selectedOffering.subject_id === 'demo-math' ? ['demo-stu-1', 'demo-stu-3'] : roster.map((student) => student.id);
      setActiveSubjectIds(initial); setSelectedStudentIds(initial);
      return;
    }
    const { data, error } = await supabase.from('subject_enrollments').select('student_id').eq('school_id', schoolId)
      .eq('classroom_id', selectedClass).eq('subject_id', selectedOffering.subject_id)
      .eq('academic_session_id', selectedOffering.academic_session_id).eq('status', 'active');
    if (error) { onNotice('error', error.message); return; }
    const ids = (data ?? []).map((row: any) => row.student_id as string);
    setActiveSubjectIds(ids); setSelectedStudentIds(ids);
  }, [selectedOffering, roster, demo, supabase, schoolId, selectedClass, onNotice]);
  useEffect(() => { void loadSubjectRoster(); }, [loadSubjectRoster]);

  const addOffering = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!currentClass || !newSubjectId) { onNotice('error', 'Select a class and subject.'); return; }
    if (demo || !supabase) { onNotice('info', 'Demo preview: class subject offerings are not saved.'); return; }
    setSaving(true);
    const { error } = await supabase.from('class_subjects').upsert({
      school_id: schoolId, classroom_id: currentClass.id, subject_id: newSubjectId,
      academic_session_id: currentClass.academic_session_id, is_compulsory: newCompulsory,
      is_active: true,
    }, { onConflict: 'school_id,classroom_id,subject_id,academic_session_id' });
    setSaving(false);
    if (error) onNotice('error', error.message);
    else {
      onNotice('success', newCompulsory ? 'Compulsory subject offering saved. Active students have been enrolled automatically.' : 'Optional subject offering saved. Select the students who take this subject.');
      setNewSubjectId(''); void loadClass();
    }
  };

  const toggleOfferingRequirement = async () => {
    if (!selectedOffering) return;
    const nextCompulsory = !selectedOffering.is_compulsory;
    if (demo || !supabase) {
      setOfferings((current) => current.map((item) => item.id === selectedOffering.id ? { ...item, is_compulsory: nextCompulsory } : item));
      onNotice('info', nextCompulsory ? 'Demo offering marked compulsory; all students will be included.' : 'Demo offering marked optional; choose the learners who take it.');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('class_subjects').update({ is_compulsory: nextCompulsory })
      .eq('school_id', schoolId).eq('id', selectedOffering.id);
    setSaving(false);
    if (error) onNotice('error', error.message);
    else {
      onNotice('success', nextCompulsory ? 'Subject is now compulsory; active students have been enrolled.' : 'Subject is now optional. Review the students who take it.');
      void loadClass();
    }
  };

  const saveEnrolments = async () => {
    if (!selectedOffering) { onNotice('error', 'Select a subject offering first.'); return; }
    if (selectedOffering.is_compulsory) { onNotice('info', 'All active students are enrolled because this subject is compulsory.'); return; }
    if (demo || !supabase) { onNotice('info', `${selectedStudentIds.length} demo subject enrolments prepared; preview changes are not saved.`); return; }
    setSaving(true);
    const selected = new Set(selectedStudentIds);
    const rows = roster.filter((student) => selected.has(student.id)).map((student) => ({
      school_id: schoolId, student_id: student.id, classroom_id: selectedClass,
      subject_id: selectedOffering.subject_id, academic_session_id: selectedOffering.academic_session_id,
      status: 'active', enrollment_source: 'admin',
    }));
    const existingActive = new Set(activeSubjectIds);
    const removals = Array.from(existingActive).filter((id) => !selected.has(id));
    let error: any = null;
    if (rows.length) {
      const result = await supabase.from('subject_enrollments').upsert(rows, { onConflict: 'school_id,student_id,subject_id,academic_session_id' });
      error = result.error;
    }
    if (!error && removals.length) {
      const result = await supabase.from('subject_enrollments').update({ status: 'withdrawn' })
        .eq('school_id', schoolId).eq('classroom_id', selectedClass)
        .eq('subject_id', selectedOffering.subject_id).eq('academic_session_id', selectedOffering.academic_session_id)
        .eq('status', 'active').in('student_id', removals);
      error = result.error;
    }
    setSaving(false);
    if (error) onNotice('error', error.message);
    else {
      onNotice('success', `Subject enrolment updated for ${rows.length} student(s).`);
      setActiveSubjectIds(selectedStudentIds); void loadSubjectRoster();
    }
  };

  const toggleStudent = (studentId: string, checked: boolean) => {
    setSelectedStudentIds((current) => checked ? [...new Set([...current, studentId])] : current.filter((id) => id !== studentId));
  };
  const availableSubjects = subjects.filter((subject) => !offerings.some((offering) => offering.subject_id === subject.id));

  return <div className="academic-tools-page">
    <div className="page-heading"><div><span className="eyebrow">ACADEMIC OPERATIONS · RELEASE 1.2</span><h1>Subject enrolments</h1><p>Define the subjects offered in each class and maintain each student's actual subject combination.</p></div><button className="btn btn-outline btn-small" onClick={() => void loadClass()}><RefreshCw size={14} /> Refresh</button></div>
    <div className="academic-tools-grid">
      <section className="panel academic-tools-panel">
        <div className="panel-heading"><div><h2>Class and subject offering</h2><p>Compulsory subjects automatically enrol the active class roster.</p></div></div>
        <div className="stack-form">
          <label className="form-field"><span>Class group</span><select value={selectedClass} onChange={(event) => { setSelectedClass(event.target.value); setSelectedOfferingId(''); }}><option value="">Select class</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.grade_levels?.name ?? ''}</option>)}</select></label>
          <form onSubmit={addOffering} className="stack-form">
            <label className="form-field"><span>Add subject to this class</span><select value={newSubjectId} onChange={(event) => setNewSubjectId(event.target.value)}><option value="">Select subject</option>{availableSubjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name} ({subject.code})</option>)}</select></label>
            <label className="settings-toggle"><span><b>Compulsory for every student</b><small>Turn off for electives and optional subject combinations.</small></span><input type="checkbox" checked={newCompulsory} onChange={(event) => setNewCompulsory(event.target.checked)} /></label>
            <button className="btn btn-primary" type="submit" disabled={saving || !selectedClass || !newSubjectId}><BookOpen size={15} /> Add subject offering</button>
          </form>
        </div>
        <div className="academic-offering-list">
          <div className="academic-subhead"><b>Subjects offered to this class</b><span>{offerings.length} subjects</span></div>
          {offerings.map((offering) => <button key={offering.id} className={`academic-offering ${selectedOfferingId === offering.id ? 'selected' : ''}`} onClick={() => setSelectedOfferingId(offering.id)}><span className="subject-symbol"><BookOpen size={16} /></span><span><b>{offering.subjects?.name ?? 'Subject'}</b><small>{offering.subjects?.code ?? ''}</small></span><em>{offering.is_compulsory ? 'Compulsory' : 'Optional'}</em></button>)}
          {!offerings.length && <p className="academic-empty">No subject offerings have been added to this class yet.</p>}
        </div>
      </section>
      <section className="panel academic-tools-panel">
        <div className="panel-heading"><div><h2>Student subject roster</h2><p>{selectedOffering?.subjects?.name ?? 'Choose a subject'} · {roster.length} active class students</p></div><span className="cap-badge">{selectedOffering?.is_compulsory ? 'Compulsory' : selectedOffering ? 'Optional' : 'Not selected'}</span></div>
        {selectedOffering && <>
          <div className="academic-subhead"><span>{selectedStudentIds.length} of {roster.length} selected</span><button type="button" className="text-button" onClick={() => void toggleOfferingRequirement()} disabled={saving}>Make {selectedOffering.is_compulsory ? 'optional' : 'compulsory'}</button>{!selectedOffering.is_compulsory && <button type="button" className="text-button" onClick={() => setSelectedStudentIds(selectedStudentIds.length === roster.length ? [] : roster.map((student) => student.id))}>{selectedStudentIds.length === roster.length ? 'Clear selection' : 'Select all students'}</button>}</div>
          <div className="academic-roster">{roster.map((student) => <label key={student.id} className="academic-roster-row"><input type="checkbox" checked={selectedStudentIds.includes(student.id)} disabled={selectedOffering.is_compulsory} onChange={(event) => toggleStudent(student.id, event.target.checked)} /><span className="student-avatar">{student.first_name.slice(0, 1)}{student.last_name.slice(0, 1)}</span><span><b>{student.first_name} {student.last_name}</b><small>{student.student_id}</small></span>{selectedStudentIds.includes(student.id) ? <CheckCircle2 size={16} className="academic-check" /> : <span className="academic-unselected">Not enrolled</span>}</label>)}{!roster.length && <p className="academic-empty">No active students are enrolled in this class.</p>}</div>
          <button className="btn btn-primary btn-block" onClick={() => void saveEnrolments()} disabled={saving || selectedOffering.is_compulsory}><Save size={15} /> {saving ? 'Saving enrolments…' : 'Save subject enrolments'}</button>
        </>}
        {!selectedOffering && <div className="academic-empty-state"><BookOpen size={27} /><b>Select a subject offering</b><span>The student roster will show who is enrolled in the selected subject.</span></div>}
      </section>
    </div>
    {demo && <div className="academic-note"><AlertCircle size={16} /> Preview data only. Connect Supabase and apply the Release 1.2 migration to save real enrolments.</div>}
    {loading && <div className="academic-loading">Loading class enrolments…</div>}
  </div>;
}

function StudentImportPage({ schoolId, demo, onNotice }: { schoolId: string; demo: boolean; onNotice: NoticeFn }) {
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    if (demo || !supabase) {
      setClasses([{ id: 'demo-class', name: 'Basic 4A', academic_session_id: 'demo-session', grade_level_id: 'demo-level' }]);
      setSelectedClass('demo-class'); return;
    }
    void supabase.from('classrooms').select('id,name,academic_session_id,grade_level_id').eq('school_id', schoolId).eq('is_active', true).order('name')
      .then(({ data, error }) => { if (error) onNotice('error', error.message); else { setClasses((data ?? []) as ClassRow[]); setSelectedClass((value) => value || data?.[0]?.id || ''); } });
  }, [schoolId, demo, onNotice]);

  const downloadTemplate = () => downloadCsv('schoolos-student-import-template.csv', [
    ['first_name', 'last_name', 'other_names', 'gender', 'date_of_birth', 'admission_number'],
    ['Amina', 'Yusuf', '', 'Female', '2016-04-18', 'ADM-2026-001'],
    ['Ibrahim', 'Musa', 'Abdullahi', 'Male', '2015-11-03', ''],
  ]);

  const readFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { onNotice('error', 'CSV file must be 2 MB or smaller.'); return; }
    const parsed = parseCsv(await file.text());
    if (parsed.length < 2) { onNotice('error', 'The CSV file must contain a header row and at least one student.'); return; }
    const headers = parsed[0].map((header) => header.trim().toLowerCase().replace(/\s+/g, '_'));
    const required = ['first_name', 'last_name'];
    if (required.some((key) => !headers.includes(key))) { onNotice('error', 'CSV must include first_name and last_name columns. Download the template for the full format.'); return; }
    const parsedRows = parsed.slice(1).filter((cells) => cells.some((cell) => cell.trim() !== '')).map((cells) => {
      const value = (key: string) => { const index = headers.indexOf(key); return index >= 0 ? (cells[index] ?? '').trim() : ''; };
      return { first_name: value('first_name'), last_name: value('last_name'), other_names: value('other_names'), gender: value('gender'), date_of_birth: value('date_of_birth'), admission_number: value('admission_number') };
    });
    if (parsedRows.length > 500) { onNotice('error', 'Import is limited to 500 students per batch. Split the CSV into smaller files.'); return; }
    setRows(parsedRows); setResult(null); setFileName(file.name);
    onNotice('success', `${parsedRows.length} student rows loaded for validation.`);
  };

  const validateOrImport = async (commit: boolean) => {
    if (commit && (!result || result.committed || result.total !== rows.length)) { onNotice('info', 'Validate the current CSV and review its row results before importing.'); return; }
    if (!selectedClass || !rows.length) { onNotice('error', 'Select a class and upload a student CSV first.'); return; }
    if (demo || !supabase) {
      const invalid = rows.filter((row) => !row.first_name || !row.last_name);
      setResult({ committed: false, total: rows.length, created: rows.length - invalid.length, skipped: invalid.length, rows: rows.map((row, index) => ({ row: index + 1, status: !row.first_name || !row.last_name ? 'invalid' : 'valid', message: !row.first_name || !row.last_name ? 'First name and last name are required.' : 'Ready to import in a connected school.' })) });
      onNotice('info', 'Demo preview only. No student records were created.'); return;
    }
    setLoading(true); setResult(null);
    const { data, error } = await supabase.rpc('bulk_import_students', {
      p_school_id: schoolId, p_classroom_id: selectedClass, p_rows: rows, p_commit: commit,
    });
    setLoading(false);
    if (error) { onNotice('error', error.message); return; }
    setResult(data);
    if (commit) onNotice('success', `${data?.created ?? 0} student(s) imported; ${data?.skipped ?? 0} row(s) skipped.`);
    else onNotice('success', `${data?.created ?? 0} valid row(s) are ready; ${data?.skipped ?? 0} need correction.`);
  };

  return <div className="academic-tools-page">
    <div className="page-heading"><div><span className="eyebrow">STUDENT RECORDS · RELEASE 1.2</span><h1>Bulk student import</h1><p>Import a class list using CSV with a validation preview before creating student records.</p></div><button className="btn btn-outline btn-small" onClick={downloadTemplate}><ArrowDownToLine size={14} /> Download CSV template</button></div>
    <div className="academic-tools-grid import-grid">
      <section className="panel academic-tools-panel">
        <div className="panel-heading"><div><h2>Import student list</h2><p>Maximum 500 students per batch · CSV only · 2 MB maximum</p></div><FileSpreadsheet size={20} /></div>
        <div className="stack-form">
          <label className="form-field"><span>Destination class</span><select value={selectedClass} onChange={(event) => setSelectedClass(event.target.value)}><option value="">Select class</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label className="file-drop-zone import-drop"><UploadCloud size={24} /><b>{fileName || 'Choose a student CSV file'}</b><small>CSV columns: first_name, last_name, other_names, gender, date_of_birth, admission_number</small><input type="file" accept=".csv,text/csv" onChange={(event) => void readFile(event.target.files?.[0])} /></label>
          <div className="import-count-row"><span>{rows.length} student rows loaded</span><button className="text-button" onClick={() => { setRows([]); setResult(null); setFileName(''); }}>Clear file</button></div>
          <div className="import-actions"><button className="btn btn-outline" onClick={() => void validateOrImport(false)} disabled={loading || !rows.length}><ClipboardList size={15} /> {loading ? 'Validating…' : 'Validate import'}</button><button className="btn btn-primary" onClick={() => void validateOrImport(true)} disabled={loading || !rows.length}><Users size={15} /> {loading ? 'Importing…' : 'Import valid students'}</button></div>
          <p className="form-help">Student IDs are generated by SchoolOS. Admission number is optional; when omitted, SchoolOS uses the generated student ID. Existing admission numbers are not overwritten.</p>
        </div>
      </section>
      <section className="panel academic-tools-panel">
        <div className="panel-heading"><div><h2>Import rules</h2><p>How your file is processed</p></div><AlertCircle size={20} /></div>
        <div className="rule-list">
          <div><CheckCircle2 size={18} /><span><b>Preview before commit</b><small>Validation does not write to the database. Review the row-level feedback first.</small></span></div>
          <div><CheckCircle2 size={18} /><span><b>Automatic student IDs</b><small>Student identifiers are generated by the database to avoid client-side collisions.</small></span></div>
          <div><CheckCircle2 size={18} /><span><b>Class enrolment</b><small>Each successfully imported student is enrolled in the selected class and academic session.</small></span></div>
          <div><CheckCircle2 size={18} /><span><b>Subject enrolment</b><small>Compulsory subjects for the selected class are assigned automatically.</small></span></div>
        </div>
      </section>
    </div>
    {result && <section className="panel academic-tools-panel import-results"><div className="panel-heading"><div><h2>{result.committed ? 'Import results' : 'Validation results'}</h2><p>{result.total} total rows · {result.created} {result.committed ? 'created' : 'valid'} · {result.skipped} skipped</p></div><span className={`status-pill ${result.skipped ? 'status-pending' : 'status-active'}`}>{result.committed ? 'Committed' : 'Preview'}</span></div><div className="table-wrap"><table><thead><tr><th>CSV row</th><th>Status</th><th>Student ID</th><th>Admission number</th><th>Message</th></tr></thead><tbody>{(result.rows ?? []).map((item: any, index: number) => <tr key={`${item.row}-${index}`}><td>{item.row}</td><td><span className={`status-pill status-${item.status === 'created' || item.status === 'valid' ? 'active' : 'pending'}`}>{item.status}</span></td><td className="mono-text">{item.student_id ?? '—'}</td><td className="mono-text">{item.admission_number ?? '—'}</td><td>{item.message}</td></tr>)}</tbody></table></div></section>}
    {demo && <div className="academic-note"><AlertCircle size={16} /> Demo mode cannot create real student records. Apply the Release 1.2 migration before using live imports.</div>}
  </div>;
}

function AcademicReportsPage({ schoolId, demo, onNotice }: { schoolId: string; demo: boolean; onNotice: NoticeFn }) {
  const [terms, setTerms] = useState<TermRow[]>([]);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [selectedTerm, setSelectedTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (demo || !supabase) {
      setTerms([{ id: 'demo-term', name: 'First Term', session_id: 'demo-session', is_current: true, academic_sessions: { name: '2026 / 2027' } }]);
      setClasses([{ id: 'demo-class', name: 'Basic 4A', academic_session_id: 'demo-session', grade_level_id: 'demo-level', grade_levels: { name: 'Basic 4', sections: { name: 'Primary' } } }]);
      setSelectedTerm('demo-term'); setSelectedClass('demo-class'); return;
    }
    void Promise.all([
      supabase.from('terms').select('id,name,session_id,start_date,end_date,is_current,academic_sessions(name,start_date,end_date)').eq('school_id', schoolId).order('sort_order'),
      supabase.from('classrooms').select('id,name,academic_session_id,grade_level_id,grade_levels(name,sections(name))').eq('school_id', schoolId).eq('is_active', true).order('name'),
    ]).then(([termResult, classResult]) => {
      if (termResult.error || classResult.error) { onNotice('error', termResult.error?.message ?? classResult.error?.message ?? 'Could not load report filters.'); return; }
      const termRows = (termResult.data ?? []) as unknown as TermRow[];
      setTerms(termRows); setClasses((classResult.data ?? []) as unknown as ClassRow[]);
      const currentTerm = termRows.find((term) => term.is_current) ?? termRows[0];
      setSelectedTerm(currentTerm?.id ?? '');
      const currentClass = (classResult.data ?? []).find((item: any) => item.academic_session_id === currentTerm?.session_id) ?? classResult.data?.[0];
      setSelectedClass(currentClass?.id ?? '');
    });
  }, [schoolId, demo, onNotice]);

  const generate = async () => {
    const term = terms.find((item) => item.id === selectedTerm);
    const room = classes.find((item) => item.id === selectedClass);
    if (!term || !room) { onNotice('error', 'Select an academic term and class.'); return; }
    if (room.academic_session_id !== term.session_id) { onNotice('error', 'The selected class and term belong to different academic sessions.'); return; }
    const client = supabase;
    if (demo || !client) {
      setReport(buildDemoReport(term, room)); return;
    }
    setLoading(true); setReport(null);
    const [enrolmentResult, subjectResult, scoreResult, attendanceResult, publicationResult, bandsResult] = await Promise.all([
      fetchAllRows((from, to) => client.from('student_enrollments').select('student_id,students(id,student_id,first_name,last_name,other_names)').eq('school_id', schoolId).eq('classroom_id', room.id).eq('academic_session_id', term.session_id).eq('status', 'active').order('id').range(from, to)),
      fetchAllRows((from, to) => client.from('subject_enrollments').select('student_id,subject_id,subjects(name,code)').eq('school_id', schoolId).eq('classroom_id', room.id).eq('academic_session_id', term.session_id).eq('status', 'active').order('id').range(from, to)),
      fetchAllRows((from, to) => client.from('student_scores').select('student_id,subject_id,score,assessment_components(code,max_score,weight_percent)').eq('school_id', schoolId).eq('term_id', term.id).order('id').range(from, to)),
      fetchAllRows((from, to) => { let query = client.from('attendance_records').select('student_id,status,attendance_date').eq('school_id', schoolId).eq('classroom_id', room.id).eq('session_type', 'class'); if (term.start_date) query = query.gte('attendance_date', term.start_date); if (term.end_date) query = query.lte('attendance_date', term.end_date); return query.order('id').range(from, to); }),
      client.from('result_publications').select('is_published,published_at').eq('school_id', schoolId).eq('term_id', term.id).eq('classroom_id', room.id).maybeSingle(),
      client.from('grade_bands').select('label,min_score,max_score,remark,sort_order').eq('school_id', schoolId).order('sort_order'),
    ]);
    setLoading(false);
    const failure = enrolmentResult.error ?? subjectResult.error ?? scoreResult.error ?? attendanceResult.error ?? publicationResult.error ?? bandsResult.error;
    if (failure) { onNotice('error', failure.message); return; }
    const studentRows: StudentRow[] = (enrolmentResult.data ?? []).map((row: any) => row.students).filter(Boolean);
    const subjectRows: any[] = subjectResult.data ?? [];
    const scoreRows: any[] = scoreResult.data ?? [];
    const attendanceRows: any[] = attendanceResult.data ?? [];
    const gradeBands: any[] = bandsResult.data ?? [];
    const students = studentRows.map((student) => {
      const subjectEnrolments = subjectRows.filter((row) => row.student_id === student.id);
      const subjectResults = subjectEnrolments.map((row) => {
        const scoreParts = scoreRows.filter((score) => score.student_id === student.id && score.subject_id === row.subject_id);
        const byCode = new Map<string, any>();
        scoreParts.forEach((part) => { const component = part.assessment_components; if (component?.code) byCode.set(component.code, component && { score: Number(part.score), max_score: Number(component.max_score), weight_percent: Number(component.weight_percent) }); });
        const total = Array.from(byCode.values()).reduce((sum, part) => sum + (part.max_score > 0 ? part.score / part.max_score * part.weight_percent : 0), 0);
        const complete = ['CA1', 'CA2', 'EXAM'].every((code) => byCode.has(code));
        const grade = gradeBands.find((band) => total >= Number(band.min_score) && total <= Number(band.max_score));
        return { subject: row.subjects?.name ?? 'Subject', subjectId: row.subject_id, total, complete, grade: grade?.label ?? '—', remark: grade?.remark ?? '' };
      });
      const completeResults = subjectResults.filter((item) => item.complete);
      const studentAttendance = attendanceRows.filter((row) => row.student_id === student.id);
      const present = studentAttendance.filter((row) => row.status === 'present').length;
      const absent = studentAttendance.filter((row) => row.status === 'absent').length;
      const late = studentAttendance.filter((row) => row.status === 'late').length;
      const excused = studentAttendance.filter((row) => row.status === 'excused').length;
      const countedAttendance = present + absent + late;
      return {
        ...student, subject_count: subjectEnrolments.length, complete_subjects: completeResults.length,
        average: completeResults.length ? completeResults.reduce((sum, item) => sum + item.total, 0) / completeResults.length : null,
        subjects: subjectResults, present, absent, late, excused, attendance_total: countedAttendance,
        attendance_rate: countedAttendance ? ((present + late) / countedAttendance) * 100 : null,
      };
    }).sort((a, b) => (b.average ?? -1) - (a.average ?? -1));
    const subjectIds = Array.from(new Set(subjectRows.map((row) => row.subject_id)));
    const subjectStats = subjectIds.map((subjectId) => {
      const enrolled = students.flatMap((student) => student.subjects.filter((subject: any) => subject.subjectId === subjectId));
      const complete = enrolled.filter((item: any) => item.complete);
      const name = subjectRows.find((row) => row.subject_id === subjectId)?.subjects?.name ?? 'Subject';
      return { subject: name, enrolled: enrolled.length, complete: complete.length, average: complete.length ? complete.reduce((sum: number, item: any) => sum + item.total, 0) / complete.length : null };
    }).sort((a, b) => a.subject.localeCompare(b.subject));
    const completedAverages = students.filter((student) => student.average !== null).map((student) => student.average as number);
    const countedAttendanceRows = attendanceRows.filter((row) => ['present', 'absent', 'late'].includes(row.status));
    const attendanceTotal = countedAttendanceRows.length;
    const attendancePresent = countedAttendanceRows.filter((row) => row.status === 'present' || row.status === 'late').length;
    setReport({
      term: term.name, session: term.academic_sessions?.name ?? 'Academic session', classroom: room.name,
      section: room.grade_levels?.sections?.name ?? '', level: room.grade_levels?.name ?? '',
      students, subjects: subjectStats, enrolled_students: students.length,
      class_average: completedAverages.length ? completedAverages.reduce((sum, value) => sum + value, 0) / completedAverages.length : null,
      attendance_rate: attendanceTotal ? attendancePresent / attendanceTotal * 100 : null,
      published: Boolean(publicationResult.data?.is_published), published_at: publicationResult.data?.published_at ?? null, gradeBands,
    });
    onNotice('success', 'Academic report generated.');
  };

  const exportReport = () => {
    if (!report) return;
    const data = [
      ['Student ID', 'Student name', 'Subjects enrolled', 'Subjects complete', 'Average (%)', 'Present', 'Absent', 'Late', 'Attendance (%)', 'Grade'],
      ...report.students.map((student: any) => [student.student_id, `${student.first_name} ${student.last_name}`, student.subject_count, student.complete_subjects, student.average === null ? '' : student.average.toFixed(2), student.present, student.absent, student.late, student.attendance_rate === null ? '' : student.attendance_rate.toFixed(1), getGrade(student.average, report.gradeBands)]),
    ];
    downloadCsv(`schoolos-${slugify(report.classroom)}-${slugify(report.term)}-academic-report.csv`, data);
  };

  return <div className="academic-tools-page">
    <div className="page-heading"><div><span className="eyebrow">ACADEMIC INTELLIGENCE · RELEASE 1.2</span><h1>Academic reports</h1><p>Review class performance, subject completion, student rankings and attendance for a selected term.</p></div>{report && <button className="btn btn-outline btn-small" onClick={exportReport}><ArrowDownToLine size={14} /> Export CSV</button>}</div>
    <section className="panel academic-tools-panel report-filters"><div className="form-grid"><label className="form-field"><span>Academic term</span><select value={selectedTerm} onChange={(event) => { setSelectedTerm(event.target.value); setReport(null); }}><option value="">Select term</option>{terms.map((term) => <option key={term.id} value={term.id}>{term.academic_sessions?.name ?? 'Session'} · {term.name}</option>)}</select></label><label className="form-field"><span>Class group</span><select value={selectedClass} onChange={(event) => { setSelectedClass(event.target.value); setReport(null); }}><option value="">Select class</option>{classes.filter((room) => !selectedTerm || room.academic_session_id === terms.find((term) => term.id === selectedTerm)?.session_id).map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label></div><button className="btn btn-primary" onClick={() => void generate()} disabled={loading || !selectedTerm || !selectedClass}><ChartNoAxesCombinedIcon /> {loading ? 'Generating report…' : 'Generate academic report'}</button></section>
    {report && <>
      <div className="report-summary-heading"><div><span className="eyebrow">{report.session} · {report.term}</span><h2>{report.classroom}</h2><p>{report.section}{report.level ? ` · ${report.level}` : ''}</p></div><span className={`status-pill ${report.published ? 'status-active' : 'status-pending'}`}>{report.published ? 'Results published' : 'Results not published'}</span></div>
      <div className="stat-grid academic-report-stats"><Stat label="Active students" value={report.enrolled_students} caption="Current class enrolment" icon={<Users size={18} />} /><Stat label="Class average" value={report.class_average === null ? '—' : `${report.class_average.toFixed(1)}%`} caption="Completed subject results" icon={<GraduationCap size={18} />} /><Stat label="Subject coverage" value={`${report.subjects.length}`} caption="Subjects with student enrolments" icon={<BookOpen size={18} />} /><Stat label="Attendance rate" value={report.attendance_rate === null ? '—' : `${report.attendance_rate.toFixed(1)}%`} caption="Present and late records" icon={<CheckCircle2 size={18} />} /></div>
      <section className="panel academic-tools-panel"><div className="panel-heading"><div><h2>Student performance</h2><p>Ranked by average across completed subjects</p></div><span className="cap-badge">{report.students.length} students</span></div><div className="table-wrap"><table><thead><tr><th>Rank</th><th>Student</th><th>Subjects</th><th>Complete</th><th>Average</th><th>Attendance</th><th>Grade</th></tr></thead><tbody>{report.students.map((student: any, index: number) => <tr key={student.id}><td><b>{index + 1}</b></td><td><b>{student.first_name} {student.last_name}</b><small className="sub-cell">{student.student_id}</small></td><td>{student.subject_count}</td><td>{student.complete_subjects}/{student.subject_count}</td><td><b>{student.average === null ? '—' : `${student.average.toFixed(1)}%`}</b></td><td>{student.attendance_rate === null ? '—' : `${student.attendance_rate.toFixed(1)}%`}</td><td><span className="grade-pill">{student.average === null ? '—' : getGrade(student.average, report.gradeBands) || '—'}</span></td></tr>)}</tbody></table></div>{!report.students.length && <p className="academic-empty">No active students were enrolled in this class for the selected session.</p>}</section>
      <section className="panel academic-tools-panel"><div className="panel-heading"><div><h2>Subject performance</h2><p>Enrolment counts and completed assessment averages</p></div></div><div className="table-wrap"><table><thead><tr><th>Subject</th><th>Enrolled</th><th>Complete results</th><th>Average</th></tr></thead><tbody>{report.subjects.map((subject: any) => <tr key={subject.subject}><td><b>{subject.subject}</b></td><td>{subject.enrolled}</td><td>{subject.complete}/{subject.enrolled}</td><td><b>{subject.average === null ? '—' : `${subject.average.toFixed(1)}%`}</b></td></tr>)}</tbody></table></div>{!report.subjects.length && <p className="academic-empty">There are no active subject enrolments in this class.</p>}</section>
      <div className="academic-note"><AlertCircle size={16} /> Reports are calculated from the current source records. For published results, use the official publication status above; the report preview does not publish or alter scores.</div>
    </>}
    {demo && !report && <div className="academic-note"><AlertCircle size={16} /> Demo mode uses sample records. Live reports require the Release 1.2 database migration.</div>}
  </div>;
}

function Stat({ label, value, caption, icon }: { label: string; value: string | number; caption: string; icon: React.ReactNode }) {
  return <div className="stat-card academic-stat"><div className="stat-icon">{icon}</div><span>{label}</span><strong>{value}</strong><small>{caption}</small></div>;
}

function buildDemoReport(term: TermRow, room: ClassRow) {
  const students = [
    { id: 'demo-1', student_id: 'GFA-2026-001', first_name: 'Amina', last_name: 'Yusuf', subject_count: 3, complete_subjects: 3, average: 87.3, present: 54, absent: 2, late: 1, attendance_rate: 96.5, subjects: [] },
    { id: 'demo-2', student_id: 'GFA-2026-002', first_name: 'Ibrahim', last_name: 'Musa', subject_count: 3, complete_subjects: 3, average: 78.0, present: 51, absent: 4, late: 2, attendance_rate: 93.0, subjects: [] },
    { id: 'demo-3', student_id: 'GFA-2026-003', first_name: 'Maryam', last_name: 'Sani', subject_count: 2, complete_subjects: 2, average: 91.0, present: 55, absent: 1, late: 0, attendance_rate: 98.2, subjects: [] },
  ];
  return { term: term.name, session: term.academic_sessions?.name ?? '2026 / 2027', classroom: room.name, section: 'Primary', level: 'Basic 4', students, subjects: [{ subject: 'English Language', enrolled: 3, complete: 3, average: 86.5 }, { subject: 'Mathematics', enrolled: 3, complete: 3, average: 82.0 }, { subject: 'Basic Science', enrolled: 2, complete: 2, average: 87.8 }], enrolled_students: 3, class_average: 85.4, attendance_rate: 95.9, published: true, gradeBands: [] };
}

async function fetchAllRows(makeRequest: (from: number, to: number) => PromiseLike<{ data: any[] | null; error: any }>) {
  const rows: any[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await makeRequest(from, from + pageSize - 1);
    if (error) return { data: null, error };
    const page = data ?? [];
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return { data: rows, error: null };
}

function parseCsv(input: string): string[][] {
  input = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (char === '"') {
      if (quoted && input[index + 1] === '"') { cell += '"'; index += 1; }
      else quoted = !quoted;
    } else if (char === ',' && !quoted) {
      row.push(cell); cell = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && input[index + 1] === '\n') index += 1;
      row.push(cell); cell = '';
      if (row.some((value) => value.trim() !== '')) rows.push(row);
      row = [];
    } else cell += char;
  }
  row.push(cell);
  if (row.some((value) => value.trim() !== '')) rows.push(row);
  return rows;
}

function downloadCsv(filename: string, data: Array<Array<string | number>>) {
  const csv = data.map((row) => row.map((value) => {
    const text = String(value ?? '');
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }).join(',')).join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click();
  URL.revokeObjectURL(url);
}
function slugify(value: string) { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function getGrade(average: number | null, bands: any[] = []) {
  if (average === null) return '';
  return bands.find((band) => average >= Number(band.min_score) && average <= Number(band.max_score))?.label ?? '';
}
function ChartNoAxesCombinedIcon() { return <ClipboardList size={15} />; }
