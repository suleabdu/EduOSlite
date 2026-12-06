-- SchoolOS Release 1.2: academic operations hardening
-- Adds class subject offerings, per-student subject enrolment, assignment checks,
-- safer score/attendance policies, controlled CSV student import and publication checks.

-- -----------------------------------------------------------------------------
-- 1. Class subject offerings and student subject enrolments
-- -----------------------------------------------------------------------------
create table if not exists public.class_subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  classroom_id uuid not null,
  subject_id uuid not null,
  academic_session_id uuid not null,
  is_compulsory boolean not null default true,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (classroom_id, school_id) references public.classrooms(id, school_id) on delete cascade,
  foreign key (subject_id, school_id) references public.subjects(id, school_id) on delete restrict,
  foreign key (academic_session_id, school_id) references public.academic_sessions(id, school_id) on delete cascade,
  unique (school_id, classroom_id, subject_id, academic_session_id)
);
create index if not exists class_subjects_class_idx
  on public.class_subjects(school_id, classroom_id, academic_session_id, is_active);

create or replace function public.validate_class_subject_offering_release_12()
returns trigger language plpgsql security definer set search_path = public set row_security = off as $$
declare
  v_class_session uuid;
begin
  select c.academic_session_id into v_class_session
  from public.classrooms c
  where c.id = new.classroom_id and c.school_id = new.school_id and c.is_active;
  if v_class_session is null then
    raise exception 'The subject offering must belong to an active classroom in this school.';
  end if;
  if new.academic_session_id <> v_class_session then
    raise exception 'The subject offering session must match the classroom academic session.';
  end if;
  if not exists (
    select 1 from public.subjects s
    where s.id = new.subject_id and s.school_id = new.school_id and s.is_active
  ) then
    raise exception 'The selected subject is unavailable or inactive.';
  end if;
  return new;
end $$;
drop trigger if exists trg_validate_class_subject_offering_release_12 on public.class_subjects;
create trigger trg_validate_class_subject_offering_release_12
before insert or update on public.class_subjects
for each row execute function public.validate_class_subject_offering_release_12();

-- A subject enrolment must point at the student's authoritative class enrolment.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'student_enrollments_subject_scope_uniq'
      and conrelid = 'public.student_enrollments'::regclass
  ) then
    alter table public.student_enrollments
      add constraint student_enrollments_subject_scope_uniq
      unique (school_id, student_id, classroom_id, academic_session_id);
  end if;
end $$;

create table if not exists public.subject_enrollments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  classroom_id uuid not null,
  subject_id uuid not null,
  academic_session_id uuid not null,
  status text not null default 'active' check (status in ('active','withdrawn','completed')),
  enrollment_source text not null default 'admin' check (enrollment_source in ('admin','compulsory','import','transfer')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (school_id, student_id, classroom_id, academic_session_id)
    references public.student_enrollments(school_id, student_id, classroom_id, academic_session_id) on delete cascade,
  foreign key (school_id, classroom_id, subject_id, academic_session_id)
    references public.class_subjects(school_id, classroom_id, subject_id, academic_session_id) on delete cascade,
  unique (school_id, student_id, subject_id, academic_session_id)
);
create index if not exists subject_enrollments_class_subject_idx
  on public.subject_enrollments(school_id, classroom_id, subject_id, academic_session_id, status);
create index if not exists subject_enrollments_student_idx
  on public.subject_enrollments(school_id, student_id, academic_session_id, status);

-- Remove the former subject roster when a student is transferred to another class
-- or academic session. This runs before the parent enrolment row is changed, avoiding
-- a composite-FK conflict. Optional subjects must be selected again in the new class.
create or replace function public.clear_subject_enrolments_before_class_transfer()
returns trigger language plpgsql security definer set search_path = public set row_security = off as $$
begin
  if old.classroom_id is distinct from new.classroom_id
     or old.academic_session_id is distinct from new.academic_session_id then
    delete from public.subject_enrollments
    where school_id = old.school_id and student_id = old.student_id
      and classroom_id = old.classroom_id and academic_session_id = old.academic_session_id;
  end if;
  return new;
end $$;
drop trigger if exists trg_clear_subject_enrolments_before_class_transfer on public.student_enrollments;
create trigger trg_clear_subject_enrolments_before_class_transfer
before update of classroom_id, academic_session_id on public.student_enrollments
for each row execute function public.clear_subject_enrolments_before_class_transfer();

-- Existing subject-teacher allocations become class subject offerings. Existing
-- students are enrolled into these offerings as compulsory for backward compatibility.
insert into public.class_subjects(
  school_id, classroom_id, subject_id, academic_session_id, is_compulsory, is_active
)
select distinct ta.school_id, ta.classroom_id, ta.subject_id, ta.academic_session_id, true, true
from public.teacher_assignments ta
join public.classrooms c on c.id = ta.classroom_id and c.school_id = ta.school_id
  and c.academic_session_id = ta.academic_session_id and c.is_active
join public.subjects s on s.id = ta.subject_id and s.school_id = ta.school_id and s.is_active
where ta.assignment_type = 'subject' and ta.subject_id is not null
on conflict (school_id, classroom_id, subject_id, academic_session_id) do nothing;

insert into public.subject_enrollments(
  school_id, student_id, classroom_id, subject_id, academic_session_id, status, enrollment_source
)
select e.school_id, e.student_id, cs.classroom_id, cs.subject_id, e.academic_session_id, 'active', 'compulsory'
from public.student_enrollments e
join public.class_subjects cs
  on cs.school_id = e.school_id
 and cs.classroom_id = e.classroom_id
 and cs.academic_session_id = e.academic_session_id
where e.status = 'active' and cs.is_active and cs.is_compulsory
on conflict (school_id, student_id, subject_id, academic_session_id)
do update set status = 'active', enrollment_source = 'compulsory', updated_at = now();

-- -----------------------------------------------------------------------------
-- 2. Assignment and automatic compulsory-enrolment validation
-- -----------------------------------------------------------------------------
create or replace function public.validate_teacher_assignment_release_12()
returns trigger language plpgsql security definer set search_path = public set row_security = off as $$
declare
  v_class_session uuid;
begin
  select c.academic_session_id into v_class_session
  from public.classrooms c
  where c.id = new.classroom_id and c.school_id = new.school_id;
  if v_class_session is null then
    raise exception 'The selected classroom does not belong to this school.';
  end if;
  if new.academic_session_id <> v_class_session then
    raise exception 'Teacher assignment session must match the classroom academic session.';
  end if;
  if not exists (
    select 1 from public.school_memberships m
    where m.school_id = new.school_id and m.user_id = new.teacher_user_id
      and m.role = 'teacher' and m.status = 'active'
  ) and not public.is_platform_admin() then
    raise exception 'Only an active teacher account in this school can receive a teaching assignment.';
  end if;

  if new.assignment_type = 'class' then
    if new.subject_id is not null then
      raise exception 'A class-teacher assignment cannot include a subject.';
    end if;
    -- Serialize class-teacher allocation to prevent concurrent duplicate leads.
    perform pg_advisory_xact_lock(hashtext(new.school_id::text || ':' || new.classroom_id::text));
    if exists (
      select 1 from public.teacher_assignments a
      where a.school_id = new.school_id and a.classroom_id = new.classroom_id
        and a.academic_session_id = new.academic_session_id
        and a.assignment_type = 'class'
        and a.teacher_user_id <> new.teacher_user_id
        and a.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) then
      raise exception 'This class already has a class teacher. Reassign the existing class teacher before adding another.';
    end if;
  elsif new.assignment_type = 'subject' then
    if new.subject_id is null then
      raise exception 'Select a subject for a subject-teacher assignment.';
    end if;
    if not exists (
      select 1 from public.subjects s
      where s.id = new.subject_id and s.school_id = new.school_id and s.is_active
    ) then
      raise exception 'The selected subject is unavailable or inactive.';
    end if;
  else
    raise exception 'Unsupported teacher assignment type.';
  end if;
  return new;
end $$;
drop trigger if exists trg_validate_teacher_assignment_release_12 on public.teacher_assignments;
create trigger trg_validate_teacher_assignment_release_12
before insert or update on public.teacher_assignments
for each row execute function public.validate_teacher_assignment_release_12();

create or replace function public.ensure_subject_offering_for_assignment()
returns trigger language plpgsql security definer set search_path = public set row_security = off as $$
begin
  if new.assignment_type = 'subject' and new.subject_id is not null then
    insert into public.class_subjects(
      school_id, classroom_id, subject_id, academic_session_id, is_compulsory, is_active, created_by
    ) values (
      new.school_id, new.classroom_id, new.subject_id, new.academic_session_id, true, true, auth.uid()
    )
    on conflict (school_id, classroom_id, subject_id, academic_session_id)
    do update set is_active = true, updated_at = now();
  end if;
  return new;
end $$;
drop trigger if exists trg_ensure_subject_offering_for_assignment on public.teacher_assignments;
create trigger trg_ensure_subject_offering_for_assignment
after insert or update on public.teacher_assignments
for each row execute function public.ensure_subject_offering_for_assignment();

create or replace function public.sync_compulsory_subjects_for_student()
returns trigger language plpgsql security definer set search_path = public set row_security = off as $$
begin
  if new.status = 'active' then
    insert into public.subject_enrollments(
      school_id, student_id, classroom_id, subject_id, academic_session_id, status, enrollment_source
    )
    select new.school_id, new.student_id, cs.classroom_id, cs.subject_id, new.academic_session_id, 'active', 'compulsory'
    from public.class_subjects cs
    where cs.school_id = new.school_id and cs.classroom_id = new.classroom_id
      and cs.academic_session_id = new.academic_session_id
      and cs.is_active and cs.is_compulsory
    on conflict (school_id, student_id, subject_id, academic_session_id)
    do update set status = 'active', enrollment_source = 'compulsory', updated_at = now();
  else
    update public.subject_enrollments
    set status = case when new.status = 'completed' then 'completed' else 'withdrawn' end,
        updated_at = now()
    where school_id = new.school_id and student_id = new.student_id
      and classroom_id = new.classroom_id and academic_session_id = new.academic_session_id
      and status = 'active';
  end if;
  return new;
end $$;
drop trigger if exists trg_sync_compulsory_subjects_for_student on public.student_enrollments;
create trigger trg_sync_compulsory_subjects_for_student
after insert or update of status, classroom_id, academic_session_id on public.student_enrollments
for each row execute function public.sync_compulsory_subjects_for_student();

create or replace function public.sync_compulsory_subjects_for_offering()
returns trigger language plpgsql security definer set search_path = public set row_security = off as $$
begin
  if new.is_active and new.is_compulsory then
    insert into public.subject_enrollments(
      school_id, student_id, classroom_id, subject_id, academic_session_id, status, enrollment_source
    )
    select e.school_id, e.student_id, new.classroom_id, new.subject_id, new.academic_session_id, 'active', 'compulsory'
    from public.student_enrollments e
    where e.school_id = new.school_id and e.classroom_id = new.classroom_id
      and e.academic_session_id = new.academic_session_id and e.status = 'active'
    on conflict (school_id, student_id, subject_id, academic_session_id)
    do update set status = 'active', enrollment_source = 'compulsory', updated_at = now();
  elsif not new.is_active then
    update public.subject_enrollments
    set status = 'withdrawn', updated_at = now()
    where school_id = new.school_id and classroom_id = new.classroom_id
      and subject_id = new.subject_id and academic_session_id = new.academic_session_id
      and status = 'active';
  end if;
  return new;
end $$;
drop trigger if exists trg_sync_compulsory_subjects_for_offering on public.class_subjects;
create trigger trg_sync_compulsory_subjects_for_offering
after insert or update of is_compulsory, is_active on public.class_subjects
for each row execute function public.sync_compulsory_subjects_for_offering();

create or replace function public.validate_subject_enrollment_release_12()
returns trigger language plpgsql security definer set search_path = public set row_security = off as $$
declare v_compulsory boolean; v_offering_active boolean;
begin
  select cs.is_compulsory, cs.is_active into v_compulsory, v_offering_active
  from public.class_subjects cs
  where cs.school_id = new.school_id and cs.classroom_id = new.classroom_id
    and cs.subject_id = new.subject_id and cs.academic_session_id = new.academic_session_id;
  if not found then
    raise exception 'The subject is not offered to this class in the selected academic session.';
  end if;
  if new.status = 'active' and not v_offering_active then
    raise exception 'The subject offering is inactive for this class.';
  end if;
  if new.status = 'active' and not exists (
    select 1 from public.student_enrollments e
    where e.school_id = new.school_id and e.student_id = new.student_id
      and e.classroom_id = new.classroom_id and e.academic_session_id = new.academic_session_id
      and e.status = 'active'
  ) then
    raise exception 'The student must have an active enrolment in this class before subject enrolment.';
  end if;
  if v_compulsory and v_offering_active and new.status <> 'active' and exists (
    select 1 from public.student_enrollments e
    where e.school_id = new.school_id and e.student_id = new.student_id
      and e.classroom_id = new.classroom_id and e.academic_session_id = new.academic_session_id
      and e.status = 'active'
  ) then
    raise exception 'A compulsory subject cannot be withdrawn while it remains compulsory for an active student.';
  end if;
  return new;
end $$;
drop trigger if exists trg_validate_subject_enrollment_release_12 on public.subject_enrollments;
create trigger trg_validate_subject_enrollment_release_12
before insert or update on public.subject_enrollments
for each row execute function public.validate_subject_enrollment_release_12();

-- -----------------------------------------------------------------------------
-- 3. Score and attendance rules now respect actual subject participation
-- -----------------------------------------------------------------------------
create or replace function public.enforce_assessment_score_cap()
returns trigger language plpgsql security definer set search_path = public set row_security = off as $$
declare
  v_max numeric(7,2);
  v_scheme uuid;
  v_grade uuid;
  v_session uuid;
begin
  select ac.max_score, ac.scheme_id into v_max, v_scheme
  from public.assessment_components ac
  where ac.id = new.component_id and ac.school_id = new.school_id and ac.is_active = true;
  if v_max is null then raise exception 'Assessment component is unavailable.'; end if;
  if new.score > v_max then raise exception 'Score exceeds the configured maximum of %.', v_max; end if;

  select e.academic_session_id, gl.id into v_session, v_grade
  from public.student_enrollments e
  join public.classrooms c on c.id = e.classroom_id and c.school_id = e.school_id
  join public.grade_levels gl on gl.id = c.grade_level_id and gl.school_id = c.school_id
  join public.subject_enrollments se on se.school_id = e.school_id
    and se.student_id = e.student_id and se.classroom_id = e.classroom_id
    and se.subject_id = new.subject_id and se.academic_session_id = e.academic_session_id
    and se.status = 'active'
  where e.student_id = new.student_id and e.school_id = new.school_id
    and e.status = 'active'
    and e.academic_session_id = (select t.session_id from public.terms t where t.id = new.term_id and t.school_id = new.school_id)
  limit 1;
  if v_grade is null or not exists (
    select 1 from public.assessment_schemes s
    where s.id = v_scheme and s.grade_level_id = v_grade
      and s.term_id = new.term_id and s.school_id = new.school_id
  ) then
    raise exception 'Student is not actively enrolled in this subject and assessment scheme.';
  end if;
  return new;
end $$;
drop trigger if exists trg_enforce_assessment_score_cap on public.student_scores;
create trigger trg_enforce_assessment_score_cap
before insert or update on public.student_scores
for each row execute function public.enforce_assessment_score_cap();

create or replace function public.validate_attendance_subject_enrolment()
returns trigger language plpgsql security definer set search_path = public set row_security = off as $$
begin
  if not exists (
    select 1 from public.student_enrollments e
    where e.school_id = new.school_id and e.student_id = new.student_id
      and e.classroom_id = new.classroom_id and e.status = 'active'
      and e.academic_session_id = (select c.academic_session_id from public.classrooms c where c.id = new.classroom_id and c.school_id = new.school_id)
  ) then
    raise exception 'Attendance can only be recorded for a student actively enrolled in this class.';
  end if;
  if new.session_type = 'subject' and not exists (
    select 1 from public.subject_enrollments se
    where se.school_id = new.school_id and se.student_id = new.student_id
      and se.classroom_id = new.classroom_id and se.subject_id = new.subject_id
      and se.status = 'active'
      and se.academic_session_id = (select c.academic_session_id from public.classrooms c where c.id = new.classroom_id and c.school_id = new.school_id)
  ) then
    raise exception 'Subject attendance is limited to students enrolled in that subject.';
  end if;
  return new;
end $$;
drop trigger if exists trg_validate_attendance_subject_enrolment on public.attendance_records;
create trigger trg_validate_attendance_subject_enrolment
before insert or update on public.attendance_records
for each row execute function public.validate_attendance_subject_enrolment();

-- -----------------------------------------------------------------------------
-- 4. Result publication requires complete scores for each student's actual
--    subject combination, not every subject taught in the classroom.
-- -----------------------------------------------------------------------------
create or replace function public.publish_class_results(p_term_id uuid, p_classroom_id uuid)
returns uuid language plpgsql security definer set search_path = public set row_security = off as $$
declare
  v_school uuid;
  v_session uuid;
  v_grade uuid;
  v_scheme uuid;
  v_weight numeric;
  v_components integer;
  v_missing integer;
  v_publication uuid;
  v_subjects integer;
begin
  select c.school_id, c.academic_session_id, c.grade_level_id
    into v_school, v_session, v_grade
  from public.classrooms c where c.id = p_classroom_id;
  if v_school is null then raise exception 'Classroom not found.'; end if;
  if not public.has_school_role(v_school, array['school_admin','principal']) and not public.is_platform_admin() then
    raise exception 'Only the school central administrator or principal can publish results.';
  end if;
  if not exists(select 1 from public.terms t where t.id = p_term_id and t.school_id = v_school and t.session_id = v_session) then
    raise exception 'The selected term does not belong to the classroom academic session.';
  end if;
  select id into v_scheme from public.assessment_schemes
    where school_id = v_school and term_id = p_term_id and grade_level_id = v_grade;
  if v_scheme is null then raise exception 'Assessment scheme is not configured for this class level and term.'; end if;
  select coalesce(sum(weight_percent),0), count(*) filter (where code in ('CA1','CA2','EXAM'))
    into v_weight, v_components
  from public.assessment_components where scheme_id = v_scheme and is_active = true;
  if v_weight <> 100 or v_components <> 3 then
    raise exception 'Configure CA1, CA2 and EXAM so their active weights total exactly 100%% before publishing.';
  end if;
  if not exists(select 1 from public.student_enrollments where school_id = v_school and classroom_id = p_classroom_id and academic_session_id = v_session and status = 'active') then
    raise exception 'There are no active students enrolled in this class.';
  end if;
  select count(distinct subject_id) into v_subjects
  from public.subject_enrollments
  where school_id = v_school and classroom_id = p_classroom_id
    and academic_session_id = v_session and status = 'active';
  if v_subjects = 0 then raise exception 'No students are enrolled in any subject for this class.'; end if;

  select count(*) into v_missing
  from public.student_enrollments e
  where e.school_id = v_school and e.classroom_id = p_classroom_id
    and e.academic_session_id = v_session and e.status = 'active'
    and not exists (
      select 1 from public.subject_enrollments se
      where se.school_id = e.school_id and se.student_id = e.student_id
        and se.classroom_id = e.classroom_id and se.academic_session_id = e.academic_session_id
        and se.status = 'active'
    );
  if v_missing > 0 then
    raise exception '% active student(s) have no subject enrolments. Complete subject enrolment before publishing.', v_missing;
  end if;

  select count(*) into v_missing
  from public.subject_enrollments se
  where se.school_id = v_school and se.classroom_id = p_classroom_id
    and se.academic_session_id = v_session and se.status = 'active'
    and (select count(distinct ac.code)
      from public.student_scores sc
      join public.assessment_components ac on ac.id = sc.component_id and ac.school_id = sc.school_id
      where sc.school_id = v_school and sc.term_id = p_term_id
        and sc.student_id = se.student_id and sc.subject_id = se.subject_id
        and ac.scheme_id = v_scheme and ac.is_active) < 3;
  if v_missing > 0 then
    raise exception '% student-subject result(s) are missing one or more CA or examination scores. Complete all assigned subject score sheets before publishing.', v_missing;
  end if;

  insert into public.result_publications(school_id, term_id, classroom_id, is_published, published_by, published_at)
  values (v_school, p_term_id, p_classroom_id, true, auth.uid(), now())
  on conflict (term_id, classroom_id) do update
    set is_published = true, published_by = auth.uid(), published_at = now()
  returning id into v_publication;
  insert into public.audit_logs(school_id, actor_user_id, action, entity_type, entity_id, details)
  values (v_school, auth.uid(), 'publish_results', 'result_publication', v_publication::text,
    jsonb_build_object('term_id',p_term_id,'classroom_id',p_classroom_id,'subject_enrolment_based',true));
  return v_publication;
end $$;

-- -----------------------------------------------------------------------------
-- 5. Bulk CSV student import. Preview is non-mutating; commit is transactional
--    per row and returns row-level success/skip information.
-- -----------------------------------------------------------------------------
create or replace function public.bulk_import_students(
  p_school_id uuid,
  p_classroom_id uuid,
  p_rows jsonb,
  p_commit boolean default false
)
returns jsonb language plpgsql security definer set search_path = public set row_security = off as $$
declare
  v_class public.classrooms%rowtype;
  v_school_slug text;
  v_item record;
  v_row jsonb;
  v_first text;
  v_last text;
  v_other text;
  v_gender text;
  v_admission text;
  v_dob_text text;
  v_dob date;
  v_code text;
  v_student uuid;
  v_index integer;
  v_total integer := 0;
  v_created integer := 0;
  v_skipped integer := 0;
  v_rows jsonb := '[]'::jsonb;
  v_seen text[] := array[]::text[];
  v_message text;
begin
  if not public.has_school_role(p_school_id, array['school_admin','principal']) and not public.is_platform_admin() then
    raise exception 'Only a school administrator or principal can import students.';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then raise exception 'Import data must be a JSON array.'; end if;
  if jsonb_array_length(p_rows) < 1 or jsonb_array_length(p_rows) > 500 then
    raise exception 'Import between 1 and 500 students per batch.';
  end if;
  select * into v_class from public.classrooms
  where id = p_classroom_id and school_id = p_school_id and is_active;
  if not found then raise exception 'The selected classroom is unavailable.'; end if;
  select slug into v_school_slug from public.schools where id = p_school_id;

  for v_item in
    select value as row_data, ordinality::integer as row_number
    from jsonb_array_elements(p_rows) with ordinality
  loop
    v_total := v_total + 1;
    v_row := v_item.row_data;
    v_index := v_item.row_number::integer + 1; -- CSV row number, including the header row
    v_first := trim(coalesce(v_row->>'first_name',''));
    v_last := trim(coalesce(v_row->>'last_name',''));
    v_other := nullif(trim(coalesce(v_row->>'other_names','')),'');
    v_gender := nullif(trim(coalesce(v_row->>'gender','')),'');
    v_admission := nullif(upper(trim(coalesce(v_row->>'admission_number',''))),'');
    v_dob_text := nullif(trim(coalesce(v_row->>'date_of_birth','')),'');
    v_message := null;
    v_dob := null;

    if v_first = '' or v_last = '' then
      v_message := 'First name and last name are required.';
    elsif v_gender is not null and lower(v_gender) not in ('male','female','prefer not to say') then
      v_message := 'Gender must be Male, Female or Prefer not to say.';
    elsif v_dob_text is not null then
      begin
        if v_dob_text !~ '^\d{4}-\d{2}-\d{2}$' then
          raise exception 'Invalid date format';
        end if;
        v_dob := v_dob_text::date;
        if v_dob > current_date then v_message := 'Date of birth cannot be in the future.'; end if;
      exception when others then
        v_message := 'Date of birth must use YYYY-MM-DD format.';
      end;
    end if;

    if v_message is null and v_admission is not null then
      if lower(v_admission) = any(v_seen) then
        v_message := 'Duplicate admission number within this import file.';
      elsif exists(select 1 from public.students s where s.school_id = p_school_id and lower(s.admission_number) = lower(v_admission)) then
        v_message := 'Admission number already exists in this school.';
      else
        v_seen := array_append(v_seen, lower(v_admission));
      end if;
    end if;

    if v_message is null and p_commit then
      begin
        v_code := upper(left(regexp_replace(coalesce(v_school_slug,'SCH'), '[^a-zA-Z0-9]', '', 'g'), 10))
          || '-' || to_char(current_date, 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
        insert into public.students(
          school_id, student_id, admission_number, first_name, last_name, other_names,
          date_of_birth, gender, created_by
        ) values (
          p_school_id, v_code, coalesce(v_admission, v_code), v_first, v_last, v_other,
          v_dob, v_gender, auth.uid()
        ) returning id into v_student;
        insert into public.student_enrollments(
          school_id, student_id, classroom_id, academic_session_id, status
        ) values (p_school_id, v_student, v_class.id, v_class.academic_session_id, 'active');
        v_created := v_created + 1;
        v_rows := v_rows || jsonb_build_array(jsonb_build_object(
          'row',v_index,'status','created','student_id',v_code,'admission_number',coalesce(v_admission,v_code),'message','Imported and enrolled.'
        ));
      exception when unique_violation then
        v_skipped := v_skipped + 1;
        v_rows := v_rows || jsonb_build_array(jsonb_build_object(
          'row',v_index,'status','skipped','message','A duplicate student or admission number was detected.'
        ));
      when others then
        v_skipped := v_skipped + 1;
        v_rows := v_rows || jsonb_build_array(jsonb_build_object(
          'row',v_index,'status','error','message',sqlerrm
        ));
      end;
    elsif v_message is not null then
      v_skipped := v_skipped + 1;
      v_rows := v_rows || jsonb_build_array(jsonb_build_object('row',v_index,'status','invalid','message',v_message));
    else
      v_created := v_created + 1;
      v_rows := v_rows || jsonb_build_array(jsonb_build_object('row',v_index,'status','valid','message','Ready to import.'));
    end if;
  end loop;

  if p_commit then
    insert into public.audit_logs(school_id, actor_user_id, action, entity_type, entity_id, details)
    values (p_school_id, auth.uid(), 'bulk_import_students', 'classroom', p_classroom_id::text,
      jsonb_build_object('total_rows',v_total,'created',v_created,'skipped',v_skipped));
  end if;
  return jsonb_build_object(
    'committed',p_commit,'total',v_total,'created',v_created,'skipped',v_skipped,'rows',v_rows
  );
end $$;

-- -----------------------------------------------------------------------------
-- 6. Row-level access to offerings and subject enrolments
-- -----------------------------------------------------------------------------
alter table public.class_subjects enable row level security;
alter table public.subject_enrollments enable row level security;

drop policy if exists class_subjects_read_release_12 on public.class_subjects;
create policy class_subjects_read_release_12 on public.class_subjects
for select to authenticated using (public.is_school_member(school_id));
drop policy if exists class_subjects_write_release_12 on public.class_subjects;
create policy class_subjects_write_release_12 on public.class_subjects
for all to authenticated using (public.can_edit_academics(school_id))
with check (public.can_edit_academics(school_id));

drop policy if exists subject_enrollments_read_release_12 on public.subject_enrollments;
create policy subject_enrollments_read_release_12 on public.subject_enrollments
for select to authenticated using (
  public.has_school_role(school_id, array['school_admin','director','principal','vice_principal'])
  or public.is_assigned_teacher(school_id, classroom_id, subject_id)
  or public.is_platform_admin()
);
drop policy if exists subject_enrollments_write_release_12 on public.subject_enrollments;
create policy subject_enrollments_write_release_12 on public.subject_enrollments
for all to authenticated using (public.can_edit_academics(school_id))
with check (public.can_edit_academics(school_id));

-- An old assignment does not preserve access after the teacher's school
-- membership is suspended or removed.
create or replace function public.is_assigned_teacher(p_school_id uuid, p_classroom_id uuid, p_subject_id uuid default null)
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select exists(
    select 1 from public.teacher_assignments a
    join public.school_memberships m on m.school_id = a.school_id
      and m.user_id = a.teacher_user_id and m.role = 'teacher' and m.status = 'active'
    where a.school_id = p_school_id and a.teacher_user_id = auth.uid() and a.classroom_id = p_classroom_id
      and a.academic_session_id = (select c.academic_session_id from public.classrooms c where c.id = p_classroom_id and c.school_id = p_school_id)
      and (
        (p_subject_id is null and a.assignment_type = 'class' and a.subject_id is null)
        or (p_subject_id is not null and a.assignment_type = 'subject' and a.subject_id = p_subject_id)
      )
  );
$$;

-- Restrict student and class-enrolment visibility to the actual teaching role:
-- class teachers see their full class; subject teachers see only students with an
-- active enrolment in one of their assigned subjects.
drop policy if exists students_read on public.students;
create policy students_read_release_12 on public.students for select to authenticated using (
  public.has_school_role(school_id, array['school_admin','director','principal','vice_principal'])
  or exists (
    select 1 from public.student_enrollments e
    where e.school_id = students.school_id and e.student_id = students.id
      and public.is_assigned_teacher(e.school_id,e.classroom_id,null)
  )
  or exists (
    select 1 from public.subject_enrollments se
    where se.school_id = students.school_id and se.student_id = students.id
      and se.status = 'active'
      and public.is_assigned_teacher(se.school_id,se.classroom_id,se.subject_id)
  )
  or public.parent_can_access_student(school_id,id)
  or public.is_platform_admin()
);
drop policy if exists enrollments_read on public.student_enrollments;
create policy enrollments_read_release_12 on public.student_enrollments for select to authenticated using (
  public.has_school_role(school_id, array['school_admin','director','principal','vice_principal'])
  or public.is_assigned_teacher(school_id,classroom_id,null)
  or exists (
    select 1 from public.subject_enrollments se
    where se.school_id = student_enrollments.school_id and se.student_id = student_enrollments.student_id
      and se.classroom_id = student_enrollments.classroom_id
      and se.academic_session_id = student_enrollments.academic_session_id
      and se.status = 'active'
      and public.is_assigned_teacher(se.school_id,se.classroom_id,se.subject_id)
  )
  or public.parent_can_access_student(school_id,student_id)
  or public.is_platform_admin()
);

-- Tighten score visibility and writes to the student's active subject enrolment.
drop policy if exists scores_read on public.student_scores;
drop policy if exists scores_insert on public.student_scores;
drop policy if exists scores_update on public.student_scores;
drop policy if exists scores_delete on public.student_scores;
create policy scores_read_release_12 on public.student_scores for select to authenticated using (
  public.has_school_role(school_id, array['school_admin','director','principal','vice_principal'])
  or exists (
    select 1 from public.subject_enrollments se
    where se.school_id = student_scores.school_id and se.student_id = student_scores.student_id
      and se.subject_id = student_scores.subject_id and se.status = 'active'
      and public.is_assigned_teacher(se.school_id,se.classroom_id,student_scores.subject_id)
  )
  or public.parent_can_view_published_result(school_id,student_id,term_id)
  or public.is_platform_admin()
);
create policy scores_insert_release_12 on public.student_scores for insert to authenticated with check (
  recorded_by = auth.uid() and (
    public.has_school_role(school_id, array['school_admin','principal'])
    or public.is_platform_admin()
    or exists (
      select 1 from public.subject_enrollments se
      where se.school_id = student_scores.school_id and se.student_id = student_scores.student_id
        and se.subject_id = student_scores.subject_id and se.status = 'active'
        and se.academic_session_id = (select t.session_id from public.terms t where t.id = student_scores.term_id and t.school_id = student_scores.school_id)
        and public.is_assigned_teacher(se.school_id,se.classroom_id,student_scores.subject_id)
    )
  )
);
create policy scores_update_release_12 on public.student_scores for update to authenticated using (
  public.has_school_role(school_id, array['school_admin','principal'])
  or exists (
    select 1 from public.subject_enrollments se
    where se.school_id = student_scores.school_id and se.student_id = student_scores.student_id
      and se.subject_id = student_scores.subject_id and se.status = 'active'
      and public.is_assigned_teacher(se.school_id,se.classroom_id,student_scores.subject_id)
  )
) with check (
  public.has_school_role(school_id, array['school_admin','principal'])
  or exists (
    select 1 from public.subject_enrollments se
    where se.school_id = student_scores.school_id and se.student_id = student_scores.student_id
      and se.subject_id = student_scores.subject_id and se.status = 'active'
      and public.is_assigned_teacher(se.school_id,se.classroom_id,student_scores.subject_id)
  )
);
create policy scores_delete_release_12 on public.student_scores for delete to authenticated using (
  public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin()
);

-- Subject attendance is subject-roster scoped; class attendance remains the class-teacher register.
drop policy if exists attendance_read on public.attendance_records;
drop policy if exists attendance_insert on public.attendance_records;
drop policy if exists attendance_update on public.attendance_records;
drop policy if exists attendance_delete on public.attendance_records;
create policy attendance_read_release_12 on public.attendance_records for select to authenticated using (
  public.has_school_role(school_id, array['school_admin','director','principal','vice_principal'])
  or (session_type = 'class' and public.is_assigned_teacher(school_id,classroom_id,null))
  or (session_type = 'subject' and public.is_assigned_teacher(school_id,classroom_id,subject_id))
  or public.parent_can_access_student(school_id,student_id)
  or public.is_platform_admin()
);
create policy attendance_insert_release_12 on public.attendance_records for insert to authenticated with check (
  recorded_by = auth.uid() and public.can_edit_attendance(school_id,classroom_id,subject_id,session_type)
);
create policy attendance_update_release_12 on public.attendance_records for update to authenticated
using (public.can_edit_attendance(school_id,classroom_id,subject_id,session_type))
with check (public.can_edit_attendance(school_id,classroom_id,subject_id,session_type));
create policy attendance_delete_release_12 on public.attendance_records for delete to authenticated
using (public.can_edit_attendance(school_id,classroom_id,subject_id,session_type));

-- Keep updated_at consistent for the new academic tables.
drop trigger if exists set_updated_at on public.class_subjects;
create trigger set_updated_at before update on public.class_subjects
for each row execute function public.set_updated_at();
drop trigger if exists set_updated_at on public.subject_enrollments;
create trigger set_updated_at before update on public.subject_enrollments
for each row execute function public.set_updated_at();

revoke all on function public.bulk_import_students(uuid,uuid,jsonb,boolean) from public, anon;
grant execute on function public.bulk_import_students(uuid,uuid,jsonb,boolean) to authenticated;
grant select, insert, update, delete on public.class_subjects to authenticated;
grant select, insert, update, delete on public.subject_enrollments to authenticated;

comment on table public.class_subjects is 'Subjects formally offered by a classroom in one academic session; compulsory offerings auto-enrol active students.';
comment on table public.subject_enrollments is 'The authoritative per-student subject roster used for subject attendance, assessment and result publication.';
comment on function public.bulk_import_students(uuid,uuid,jsonb,boolean) is 'Validates or imports up to 500 student rows into one classroom. Preview mode makes no writes.';
