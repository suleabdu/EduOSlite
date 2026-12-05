-- SchoolOS multi-tenant SMS/LMS schema
-- Apply this migration to a new Supabase project using the SQL Editor or Supabase CLI.
-- All school-owned tables are tenant-scoped and protected by Row Level Security.

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Core identity and tenancy
-- -----------------------------------------------------------------------------
create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  status text not null default 'pending' check (status in ('pending','active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.school_memberships (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('school_admin','director','principal','vice_principal','teacher','parent')),
  status text not null default 'invited' check (status in ('invited','active','suspended')),
  created_at timestamptz not null default now(),
  unique (school_id, user_id, role)
);
create index if not exists school_memberships_user_idx on public.school_memberships(user_id, status);
create index if not exists school_memberships_school_idx on public.school_memberships(school_id, role, status);

create table if not exists public.school_public_sites (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null unique references public.schools(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  display_name text not null,
  motto text,
  description text,
  background text,
  values_text text,
  address text,
  public_email text,
  public_phone text,
  website_url text,
  logo_url text,
  hero_image_url text,
  admissions_open boolean not null default false,
  admission_message text,
  services jsonb not null default '[]'::jsonb,
  facilities jsonb not null default '[]'::jsonb,
  subject_highlights jsonb not null default '[]'::jsonb,
  staff_highlights jsonb not null default '[]'::jsonb,
  student_highlights jsonb not null default '[]'::jsonb,
  public_statistics jsonb not null default '{}'::jsonb,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists school_public_sites_slug_idx on public.school_public_sites(slug) where published = true;

-- -----------------------------------------------------------------------------
-- Dynamic academic structure. No section/class list is defined in application code.
-- -----------------------------------------------------------------------------
create table if not exists public.sections (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (school_id, name),
  unique (id, school_id)
);

create table if not exists public.grade_levels (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  section_id uuid not null,
  name text not null,
  code text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  foreign key (section_id, school_id) references public.sections(id, school_id) on delete cascade,
  unique (school_id, section_id, name),
  unique (school_id, code),
  unique (id, school_id)
);

create table if not exists public.academic_sessions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  start_date date,
  end_date date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  check (start_date is null or end_date is null or start_date <= end_date),
  unique (school_id, name),
  unique (id, school_id)
);
create unique index if not exists one_current_session_per_school on public.academic_sessions(school_id) where is_current;

create table if not exists public.terms (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  session_id uuid not null,
  name text not null,
  sort_order integer not null default 0,
  start_date date,
  end_date date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (session_id, school_id) references public.academic_sessions(id, school_id) on delete cascade,
  check (start_date is null or end_date is null or start_date <= end_date),
  unique (school_id, session_id, name),
  unique (id, school_id)
);
create unique index if not exists one_current_term_per_school on public.terms(school_id) where is_current;

create table if not exists public.classrooms (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  grade_level_id uuid not null,
  academic_session_id uuid not null,
  name text not null,
  room_label text,
  capacity integer check (capacity is null or capacity > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  foreign key (grade_level_id, school_id) references public.grade_levels(id, school_id) on delete restrict,
  foreign key (academic_session_id, school_id) references public.academic_sessions(id, school_id) on delete restrict,
  unique (school_id, academic_session_id, name),
  unique (id, school_id)
);
create index if not exists classrooms_school_level_idx on public.classrooms(school_id, grade_level_id, academic_session_id);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  code text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (school_id, code),
  unique (id, school_id)
);

create table if not exists public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  teacher_user_id uuid not null references public.profiles(id) on delete cascade,
  classroom_id uuid not null,
  subject_id uuid,
  assignment_type text not null check (assignment_type in ('class','subject')),
  academic_session_id uuid not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (classroom_id, school_id) references public.classrooms(id, school_id) on delete cascade,
  foreign key (subject_id, school_id) references public.subjects(id, school_id) on delete cascade,
  foreign key (academic_session_id, school_id) references public.academic_sessions(id, school_id) on delete cascade,
  check ((assignment_type = 'class' and subject_id is null) or (assignment_type = 'subject' and subject_id is not null)),
  unique nulls not distinct (teacher_user_id, classroom_id, academic_session_id, assignment_type, subject_id)
);
create index if not exists teacher_assignments_teacher_idx on public.teacher_assignments(teacher_user_id, academic_session_id);
create index if not exists teacher_assignments_class_idx on public.teacher_assignments(classroom_id, subject_id);

-- -----------------------------------------------------------------------------
-- Students, enrolments, parents and controlled teacher registration
-- -----------------------------------------------------------------------------
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id text not null unique,
  admission_number text not null,
  first_name text not null,
  last_name text not null,
  other_names text,
  date_of_birth date,
  gender text,
  photo_url text,
  status text not null default 'active' check (status in ('active','withdrawn','graduated','suspended')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, admission_number),
  unique (id, school_id)
);
create index if not exists students_school_name_idx on public.students(school_id, last_name, first_name);

create table if not exists public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  classroom_id uuid not null,
  academic_session_id uuid not null,
  status text not null default 'active' check (status in ('active','transferred','completed','withdrawn')),
  enrolled_at date not null default current_date,
  created_at timestamptz not null default now(),
  foreign key (student_id, school_id) references public.students(id, school_id) on delete cascade,
  foreign key (classroom_id, school_id) references public.classrooms(id, school_id) on delete restrict,
  foreign key (academic_session_id, school_id) references public.academic_sessions(id, school_id) on delete restrict,
  unique (student_id, academic_session_id),
  unique (id, school_id)
);
create index if not exists student_enrollments_class_idx on public.student_enrollments(classroom_id, status);

create table if not exists public.parent_student_links (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  parent_user_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null,
  relationship text not null default 'Parent',
  status text not null default 'active' check (status in ('active','pending','revoked')),
  created_at timestamptz not null default now(),
  foreign key (student_id, school_id) references public.students(id, school_id) on delete cascade,
  unique (school_id, parent_user_id, student_id)
);
create index if not exists parent_student_parent_idx on public.parent_student_links(parent_user_id, status);

create table if not exists public.student_registration_requests (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  requested_classroom_id uuid not null,
  first_name text not null,
  last_name text not null,
  other_names text,
  date_of_birth date,
  gender text,
  guardian_name text,
  guardian_phone text,
  guardian_email text,
  notes text,
  submitted_by uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_student_id uuid references public.students(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (requested_classroom_id, school_id) references public.classrooms(id, school_id) on delete restrict
);
create index if not exists student_registration_queue_idx on public.student_registration_requests(school_id, status, created_at desc);

-- -----------------------------------------------------------------------------
-- Attendance: class register and subject-period register are distinct.
-- -----------------------------------------------------------------------------
create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  classroom_id uuid not null,
  student_id uuid not null,
  attendance_date date not null,
  session_type text not null check (session_type in ('class','subject')),
  subject_id uuid,
  status text not null check (status in ('present','absent','late','excused')),
  note text,
  recorded_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (classroom_id, school_id) references public.classrooms(id, school_id) on delete cascade,
  foreign key (student_id, school_id) references public.students(id, school_id) on delete cascade,
  foreign key (subject_id, school_id) references public.subjects(id, school_id) on delete restrict,
  check ((session_type = 'class' and subject_id is null) or (session_type = 'subject' and subject_id is not null)),
  unique nulls not distinct (school_id, classroom_id, student_id, attendance_date, session_type, subject_id)
);
create index if not exists attendance_class_date_idx on public.attendance_records(school_id, classroom_id, attendance_date, session_type);
create index if not exists attendance_student_date_idx on public.attendance_records(student_id, attendance_date desc);

-- -----------------------------------------------------------------------------
-- Assessment governance, scores, publication and grade bands
-- -----------------------------------------------------------------------------
create table if not exists public.assessment_schemes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  term_id uuid not null,
  grade_level_id uuid not null,
  total_weight numeric(5,2) not null default 100 check (total_weight = 100),
  is_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (term_id, school_id) references public.terms(id, school_id) on delete cascade,
  foreign key (grade_level_id, school_id) references public.grade_levels(id, school_id) on delete cascade,
  unique (term_id, grade_level_id),
  unique (id, school_id)
);

create table if not exists public.assessment_components (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  scheme_id uuid not null,
  code text not null check (code in ('CA1','CA2','EXAM')),
  label text not null,
  max_score numeric(7,2) not null check (max_score > 0 and max_score <= 1000),
  weight_percent numeric(5,2) not null check (weight_percent >= 0 and weight_percent <= 100),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  foreign key (scheme_id, school_id) references public.assessment_schemes(id, school_id) on delete cascade,
  unique (scheme_id, code),
  unique (id, school_id)
);

create or replace function public.validate_assessment_scheme_weights()
returns trigger language plpgsql set search_path = public as $$
begin
  -- Temporary totals are allowed while the three components are saved.
  -- publish_class_results enforces an exact 100% total before release.
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists trg_validate_assessment_weights on public.assessment_components;
create trigger trg_validate_assessment_weights before insert or update or delete on public.assessment_components
for each row execute function public.validate_assessment_scheme_weights();

create table if not exists public.grade_bands (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  label text not null,
  min_score numeric(5,2) not null check (min_score >= 0 and min_score <= 100),
  max_score numeric(5,2) not null check (max_score >= 0 and max_score <= 100),
  remark text not null,
  sort_order integer not null default 0,
  unique (school_id, label),
  check (min_score <= max_score)
);

create table if not exists public.student_scores (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  term_id uuid not null,
  student_id uuid not null,
  subject_id uuid not null,
  component_id uuid not null,
  score numeric(7,2) not null check (score >= 0),
  recorded_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (term_id, school_id) references public.terms(id, school_id) on delete cascade,
  foreign key (student_id, school_id) references public.students(id, school_id) on delete cascade,
  foreign key (subject_id, school_id) references public.subjects(id, school_id) on delete restrict,
  foreign key (component_id, school_id) references public.assessment_components(id, school_id) on delete restrict,
  unique (term_id, subject_id, student_id, component_id)
);
create index if not exists student_scores_lookup_idx on public.student_scores(school_id, term_id, subject_id, student_id);

create or replace function public.enforce_assessment_score_cap()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_max numeric(7,2); v_scheme uuid; v_grade uuid; v_student_school uuid;
begin
  select ac.max_score, ac.scheme_id into v_max, v_scheme
  from public.assessment_components ac where ac.id = new.component_id and ac.school_id = new.school_id and ac.is_active = true;
  if v_max is null then raise exception 'Assessment component is unavailable.'; end if;
  if new.score > v_max then raise exception 'Score exceeds the configured maximum of %.', v_max; end if;
  select gl.id into v_grade
  from public.student_enrollments e
  join public.classrooms c on c.id = e.classroom_id and c.school_id = e.school_id
  join public.grade_levels gl on gl.id = c.grade_level_id and gl.school_id = c.school_id
  where e.student_id = new.student_id and e.school_id = new.school_id and e.academic_session_id = (select session_id from public.terms where id = new.term_id and school_id = new.school_id) and e.status = 'active'
  limit 1;
  if v_grade is null or not exists (select 1 from public.assessment_schemes s where s.id = v_scheme and s.grade_level_id = v_grade and s.term_id = new.term_id and s.school_id = new.school_id) then
    raise exception 'Student is not enrolled in the class level configured for this assessment scheme.';
  end if;
  return new;
end $$;
drop trigger if exists trg_enforce_assessment_score_cap on public.student_scores;
create trigger trg_enforce_assessment_score_cap before insert or update on public.student_scores
for each row execute function public.enforce_assessment_score_cap();

create table if not exists public.result_publications (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  term_id uuid not null,
  classroom_id uuid not null,
  is_published boolean not null default false,
  published_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (term_id, school_id) references public.terms(id, school_id) on delete cascade,
  foreign key (classroom_id, school_id) references public.classrooms(id, school_id) on delete cascade,
  unique (term_id, classroom_id)
);

create table if not exists public.student_result_pins (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  pin_hash text not null,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (student_id, school_id) references public.students(id, school_id) on delete cascade,
  unique (student_id)
);

create table if not exists public.result_lookup_attempts (
  id bigint generated always as identity primary key,
  student_id text not null,
  client_key text not null,
  attempted_at timestamptz not null default now(),
  successful boolean not null default false
);
create index if not exists result_lookup_throttle_idx on public.result_lookup_attempts(student_id, client_key, attempted_at desc);

-- -----------------------------------------------------------------------------
-- Curriculum resources / lesson notes and audit
-- -----------------------------------------------------------------------------
create table if not exists public.subject_resources (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  subject_id uuid not null,
  grade_level_id uuid,
  title text not null,
  resource_type text not null default 'lesson_note' check (resource_type in ('curriculum','lesson_note','worksheet','reference')),
  content text,
  file_path text,
  lesson_date date,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (subject_id, school_id) references public.subjects(id, school_id) on delete cascade,
  foreign key (grade_level_id, school_id) references public.grade_levels(id, school_id) on delete cascade
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  school_id uuid references public.schools(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_school_date_idx on public.audit_logs(school_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Identity helper functions. SECURITY DEFINER functions avoid RLS recursion.
-- -----------------------------------------------------------------------------
create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select exists(select 1 from public.platform_admins p where p.user_id = auth.uid());
$$;

create or replace function public.has_school_role(p_school_id uuid, p_roles text[])
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select exists(
    select 1 from public.school_memberships m
    where m.school_id = p_school_id and m.user_id = auth.uid()
      and m.status = 'active' and m.role = any(p_roles)
  );
$$;

create or replace function public.is_school_member(p_school_id uuid)
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select public.is_platform_admin() or exists(
    select 1 from public.school_memberships m
    where m.school_id = p_school_id and m.user_id = auth.uid() and m.status = 'active'
  );
$$;

create or replace function public.is_assigned_teacher(p_school_id uuid, p_classroom_id uuid, p_subject_id uuid default null)
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select exists(
    select 1 from public.teacher_assignments a
    where a.school_id = p_school_id and a.teacher_user_id = auth.uid() and a.classroom_id = p_classroom_id
      and a.academic_session_id = (select academic_session_id from public.classrooms where id = p_classroom_id and school_id = p_school_id)
      and (
        (p_subject_id is null and a.assignment_type = 'class' and a.subject_id is null)
        or (p_subject_id is not null and a.assignment_type = 'subject' and a.subject_id = p_subject_id)
      )
  );
$$;

create or replace function public.is_assigned_to_class(p_school_id uuid, p_classroom_id uuid)
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select exists(
    select 1 from public.teacher_assignments a
    where a.school_id = p_school_id and a.teacher_user_id = auth.uid() and a.classroom_id = p_classroom_id
      and a.academic_session_id = (select academic_session_id from public.classrooms where id = p_classroom_id and school_id = p_school_id)
  );
$$;

create or replace function public.parent_can_access_student(p_school_id uuid, p_student_id uuid)
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select exists(
    select 1 from public.parent_student_links l
    where l.school_id = p_school_id and l.student_id = p_student_id
      and l.parent_user_id = auth.uid() and l.status = 'active'
  );
$$;

create or replace function public.can_manage_school(p_school_id uuid)
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select public.has_school_role(p_school_id, array['school_admin','director','principal','vice_principal']) or public.is_platform_admin();
$$;

create or replace function public.can_review_student_requests(p_school_id uuid)
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select public.has_school_role(p_school_id, array['school_admin','director','principal']) or public.is_platform_admin();
$$;

create or replace function public.can_edit_academics(p_school_id uuid)
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select public.has_school_role(p_school_id, array['school_admin','vice_principal','principal']) or public.is_platform_admin();
$$;

create or replace function public.can_edit_attendance(p_school_id uuid, p_classroom_id uuid, p_subject_id uuid, p_session_type text)
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select public.is_platform_admin()
    or public.has_school_role(p_school_id, array['school_admin','principal','vice_principal'])
    or (p_session_type = 'class' and public.is_assigned_teacher(p_school_id, p_classroom_id, null))
    or (p_session_type = 'subject' and public.is_assigned_teacher(p_school_id, p_classroom_id, p_subject_id));
$$;

create or replace function public.parent_can_view_published_result(p_school_id uuid, p_student_id uuid, p_term_id uuid)
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select exists(
    select 1 from public.parent_student_links l
    join public.student_enrollments e on e.student_id = l.student_id and e.school_id = l.school_id
    join public.result_publications rp on rp.classroom_id = e.classroom_id and rp.school_id = e.school_id and rp.term_id = p_term_id and rp.is_published
    where l.parent_user_id = auth.uid() and l.status = 'active'
      and l.school_id = p_school_id and l.student_id = p_student_id
  );
$$;

-- School administrators can switch the active session/term atomically.
create or replace function public.set_current_session(p_session_id uuid)
returns void language plpgsql security definer set search_path = public set row_security = off as $$
declare v_school uuid;
begin
  select school_id into v_school from public.academic_sessions where id = p_session_id;
  if v_school is null then raise exception 'Academic session not found.'; end if;
  if not public.has_school_role(v_school, array['school_admin']) and not public.is_platform_admin() then
    raise exception 'Only the school central administrator can change the current session.';
  end if;
  update public.academic_sessions set is_current = false where school_id = v_school;
  update public.academic_sessions set is_current = true where id = p_session_id;
  update public.terms set is_current = false where school_id = v_school;
end $$;

create or replace function public.set_current_term(p_term_id uuid)
returns void language plpgsql security definer set search_path = public set row_security = off as $$
declare v_school uuid; v_session uuid;
begin
  select school_id, session_id into v_school, v_session from public.terms where id = p_term_id;
  if v_school is null then raise exception 'Academic term not found.'; end if;
  if not public.has_school_role(v_school, array['school_admin']) and not public.is_platform_admin() then
    raise exception 'Only the school central administrator can change the current term.';
  end if;
  update public.academic_sessions set is_current = false where school_id = v_school;
  update public.academic_sessions set is_current = true where id = v_session;
  update public.terms set is_current = false where school_id = v_school;
  update public.terms set is_current = true where id = p_term_id;
end $$;

-- Keep profiles synchronized with Auth metadata when invitees accept invitations.
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, email, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name',''),
    coalesce(new.email,''),
    new.raw_user_meta_data->>'phone'
  )
  on conflict (id) do update set
    full_name = case when excluded.full_name <> '' then excluded.full_name else public.profiles.full_name end,
    email = excluded.email,
    phone = coalesce(excluded.phone, public.profiles.phone),
    updated_at = now();
  return new;
end $$;
drop trigger if exists on_auth_user_created_schoolos on auth.users;
create trigger on_auth_user_created_schoolos after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- Updated timestamps.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
do $$
declare t text;
begin
  foreach t in array array['schools','profiles','students','attendance_records','assessment_schemes','school_public_sites','student_scores','subject_resources'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- Central-admin approval creates the authoritative student and enrolment.
-- -----------------------------------------------------------------------------
create or replace function public.approve_student_registration(p_request_id uuid)
returns uuid language plpgsql security definer set search_path = public set row_security = off as $$
declare
  r public.student_registration_requests%rowtype;
  v_school public.schools%rowtype;
  v_class public.classrooms%rowtype;
  v_student uuid;
  v_code text;
  v_next integer;
begin
  select * into r from public.student_registration_requests where id = p_request_id for update;
  if not found then raise exception 'Registration request not found.'; end if;
  if not public.can_review_student_requests(r.school_id) then raise exception 'You do not have permission to approve registrations.'; end if;
  if r.status <> 'pending' then raise exception 'This registration request has already been reviewed.'; end if;
  select * into v_school from public.schools where id = r.school_id;
  select * into v_class from public.classrooms where id = r.requested_classroom_id and school_id = r.school_id;
  if not found then raise exception 'Requested class is no longer available.'; end if;
  perform pg_advisory_xact_lock(hashtext(r.school_id::text));
  select count(*) + 1 into v_next from public.students where school_id = r.school_id and created_at >= date_trunc('year', now());
  v_code := upper(regexp_replace(v_school.slug, '[^a-zA-Z0-9]', '', 'g')) || '-' || to_char(current_date, 'YYYY') || '-' || lpad(v_next::text, 4, '0');
  insert into public.students(school_id, student_id, admission_number, first_name, last_name, other_names, date_of_birth, gender, created_by)
  values (r.school_id, v_code, v_code, r.first_name, r.last_name, r.other_names, r.date_of_birth, r.gender, auth.uid())
  returning id into v_student;
  insert into public.student_enrollments(school_id, student_id, classroom_id, academic_session_id, status)
  values (r.school_id, v_student, v_class.id, v_class.academic_session_id, 'active');
  update public.student_registration_requests
    set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(), created_student_id = v_student
    where id = p_request_id;
  insert into public.audit_logs(school_id, actor_user_id, action, entity_type, entity_id, details)
  values (r.school_id, auth.uid(), 'approve', 'student_registration_request', p_request_id::text, jsonb_build_object('student_id', v_student, 'assigned_student_code', v_code));
  return v_student;
end $$;

create or replace function public.reject_student_registration(p_request_id uuid)
returns void language plpgsql security definer set search_path = public set row_security = off as $$
declare r public.student_registration_requests%rowtype;
begin
  select * into r from public.student_registration_requests where id = p_request_id for update;
  if not found then raise exception 'Registration request not found.'; end if;
  if not public.can_review_student_requests(r.school_id) then raise exception 'You do not have permission to review registrations.'; end if;
  if r.status <> 'pending' then raise exception 'This registration request has already been reviewed.'; end if;
  update public.student_registration_requests set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now() where id = p_request_id;
  insert into public.audit_logs(school_id, actor_user_id, action, entity_type, entity_id)
  values (r.school_id, auth.uid(), 'reject', 'student_registration_request', p_request_id::text);
end $$;

create or replace function public.register_student_direct(
  p_classroom_id uuid,
  p_first_name text,
  p_last_name text,
  p_other_names text default null,
  p_gender text default null,
  p_date_of_birth date default null
)
returns jsonb language plpgsql security definer set search_path = public set row_security = off as $$
declare
  v_school uuid;
  v_slug text;
  v_class public.classrooms%rowtype;
  v_student uuid;
  v_code text;
begin
  select * into v_class from public.classrooms where id = p_classroom_id;
  if not found then raise exception 'Selected class is not available.'; end if;
  v_school := v_class.school_id;
  if not public.has_school_role(v_school, array['school_admin','principal']) and not public.is_platform_admin() then
    raise exception 'You do not have permission to register students directly.';
  end if;
  if length(trim(coalesce(p_first_name,''))) < 1 or length(trim(coalesce(p_last_name,''))) < 1 then
    raise exception 'Student first name and last name are required.';
  end if;
  select slug into v_slug from public.schools where id = v_school;
  v_code := upper(left(regexp_replace(coalesce(v_slug,'SCH'), '[^a-zA-Z0-9]', '', 'g'), 10))
    || '-' || to_char(current_date, 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  insert into public.students(school_id, student_id, admission_number, first_name, last_name, other_names, date_of_birth, gender, created_by)
  values (v_school, v_code, v_code, trim(p_first_name), trim(p_last_name), nullif(trim(coalesce(p_other_names,'')),''), p_date_of_birth, nullif(trim(coalesce(p_gender,'')),''), auth.uid())
  returning id into v_student;
  insert into public.student_enrollments(school_id, student_id, classroom_id, academic_session_id, status)
  values (v_school, v_student, v_class.id, v_class.academic_session_id, 'active');
  insert into public.audit_logs(school_id, actor_user_id, action, entity_type, entity_id, details)
  values (v_school, auth.uid(), 'register_student', 'student', v_student::text, jsonb_build_object('student_id',v_code,'classroom_id',v_class.id));
  return jsonb_build_object('id',v_student,'student_id',v_code,'admission_number',v_code);
end $$;

create or replace function public.set_student_result_pin(p_student_id uuid, p_pin text)
returns void language plpgsql security definer set search_path = public set row_security = off as $$
declare v_school uuid;
begin
  if p_pin is null or p_pin !~ '^[0-9]{4,12}$' then raise exception 'PIN must contain 4 to 12 digits.'; end if;
  select school_id into v_school from public.students where id = p_student_id;
  if v_school is null then raise exception 'Student not found.'; end if;
  if not public.has_school_role(v_school, array['school_admin','principal']) and not public.is_platform_admin() then
    raise exception 'You do not have permission to set result PINs.';
  end if;
  insert into public.student_result_pins(school_id, student_id, pin_hash, is_active, created_by)
  values (v_school, p_student_id, crypt(p_pin, gen_salt('bf')), true, auth.uid())
  on conflict (student_id) do update set pin_hash = excluded.pin_hash, is_active = true, expires_at = null, created_by = auth.uid(), created_at = now();
  insert into public.audit_logs(school_id, actor_user_id, action, entity_type, entity_id)
  values (v_school, auth.uid(), 'reset_pin', 'student_result_pin', p_student_id::text);
end $$;

-- Public result lookup: ID + PIN + class; only published reports are returned.
-- It returns a single JSON object and never exposes a PIN hash or unpublished score.
create or replace function public.lookup_student_results(p_student_id text, p_pin text, p_class_name text, p_client_key text)
returns jsonb language plpgsql security definer set search_path = public set row_security = off as $$
declare
  v_student public.students%rowtype;
  v_enrollment public.student_enrollments%rowtype;
  v_class public.classrooms%rowtype;
  v_session public.academic_sessions%rowtype;
  v_term public.terms%rowtype;
  v_site public.school_public_sites%rowtype;
  v_pin_hash text;
  v_client text := left(coalesce(nullif(trim(p_client_key), ''), 'unknown'), 128);
  v_failures integer;
  v_subjects jsonb;
  v_attendance jsonb;
  v_result jsonb;
begin
  if coalesce(length(trim(p_student_id)),0) < 3 or coalesce(length(trim(p_pin)),0) < 4 or coalesce(length(trim(p_class_name)),0) < 1 then
    return jsonb_build_object('error', 'Unable to verify these details.');
  end if;
  select count(*) into v_failures from public.result_lookup_attempts
    where student_id = upper(trim(p_student_id)) and client_key = v_client
      and successful = false and attempted_at > now() - interval '15 minutes';
  if v_failures >= 6 then
    return jsonb_build_object('error', 'Too many unsuccessful attempts. Please contact your school.');
  end if;

  select st.* into v_student
  from public.students st join public.schools sch on sch.id = st.school_id and sch.status = 'active'
  where st.student_id = upper(trim(p_student_id)) and st.status = 'active' limit 1;
  if not found then
    insert into public.result_lookup_attempts(student_id, client_key, successful) values (upper(trim(p_student_id)), v_client, false);
    return jsonb_build_object('error', 'Unable to verify these details or no result has been published.');
  end if;
  select pin_hash into v_pin_hash from public.student_result_pins
    where student_id = v_student.id and school_id = v_student.school_id and is_active = true
      and (expires_at is null or expires_at > now());
  if v_pin_hash is null or crypt(p_pin, v_pin_hash) <> v_pin_hash then
    insert into public.result_lookup_attempts(student_id, client_key, successful) values (upper(trim(p_student_id)), v_client, false);
    return jsonb_build_object('error', 'Unable to verify these details or no result has been published.');
  end if;

  select e.* into v_enrollment
  from public.student_enrollments e
  join public.classrooms c on c.id = e.classroom_id and c.school_id = e.school_id
  where e.school_id = v_student.school_id and e.student_id = v_student.id
    and lower(c.name) = lower(trim(p_class_name))
    and exists (
      select 1 from public.result_publications rp
      join public.terms t on t.id = rp.term_id and t.school_id = rp.school_id
      where rp.school_id = e.school_id and rp.classroom_id = e.classroom_id
        and rp.is_published and t.session_id = e.academic_session_id
    )
  order by e.created_at desc limit 1;
  if not found then
    insert into public.result_lookup_attempts(student_id, client_key, successful) values (upper(trim(p_student_id)), v_client, false);
    return jsonb_build_object('error', 'Unable to verify these details or no result has been published.');
  end if;
  select * into v_class from public.classrooms where id = v_enrollment.classroom_id;
  select * into v_session from public.academic_sessions where id = v_enrollment.academic_session_id;
  select t.* into v_term from public.terms t
    join public.result_publications rp on rp.term_id = t.id and rp.school_id = t.school_id
    where rp.school_id = v_student.school_id and rp.classroom_id = v_class.id and rp.is_published = true
      and t.session_id = v_enrollment.academic_session_id
    order by rp.published_at desc nulls last, t.sort_order desc limit 1;
  if not found then
    insert into public.result_lookup_attempts(student_id, client_key, successful) values (upper(trim(p_student_id)), v_client, false);
    return jsonb_build_object('error', 'Unable to verify these details or no result has been published.');
  end if;
  select * into v_site from public.school_public_sites where school_id = v_student.school_id;

  select coalesce(jsonb_agg(subject_row order by subject_name), '[]'::jsonb) into v_subjects
  from (
    select sub.name as subject_name,
      jsonb_build_object(
        'subject', sub.name,
        'components', (
          select coalesce(jsonb_agg(jsonb_build_object('code', ac.code, 'score', sc.score, 'max_score', ac.max_score, 'weight_percent', ac.weight_percent) order by ac.sort_order), '[]'::jsonb)
          from public.student_scores sc
          join public.assessment_components ac on ac.id = sc.component_id and ac.school_id = sc.school_id
          where sc.school_id = v_student.school_id and sc.student_id = v_student.id and sc.subject_id = sub.id and sc.term_id = v_term.id
        ),
        'total', coalesce((
          select round(sum((sc.score / nullif(ac.max_score,0)) * ac.weight_percent), 2)
          from public.student_scores sc
          join public.assessment_components ac on ac.id = sc.component_id and ac.school_id = sc.school_id
          where sc.school_id = v_student.school_id and sc.student_id = v_student.id and sc.subject_id = sub.id and sc.term_id = v_term.id
        ),0),
        'grade', coalesce((
          select gb.label from public.grade_bands gb
          where gb.school_id = v_student.school_id
            and gb.min_score <= coalesce((select sum((sc.score / nullif(ac.max_score,0)) * ac.weight_percent) from public.student_scores sc join public.assessment_components ac on ac.id = sc.component_id and ac.school_id = sc.school_id where sc.school_id = v_student.school_id and sc.student_id = v_student.id and sc.subject_id = sub.id and sc.term_id = v_term.id),0)
            and gb.max_score >= coalesce((select sum((sc.score / nullif(ac.max_score,0)) * ac.weight_percent) from public.student_scores sc join public.assessment_components ac on ac.id = sc.component_id and ac.school_id = sc.school_id where sc.school_id = v_student.school_id and sc.student_id = v_student.id and sc.subject_id = sub.id and sc.term_id = v_term.id),0)
          order by gb.sort_order limit 1
        ), '—'),
        'remark', coalesce((
          select gb.remark from public.grade_bands gb
          where gb.school_id = v_student.school_id
            and gb.min_score <= coalesce((select sum((sc.score / nullif(ac.max_score,0)) * ac.weight_percent) from public.student_scores sc join public.assessment_components ac on ac.id = sc.component_id and ac.school_id = sc.school_id where sc.school_id = v_student.school_id and sc.student_id = v_student.id and sc.subject_id = sub.id and sc.term_id = v_term.id),0)
            and gb.max_score >= coalesce((select sum((sc.score / nullif(ac.max_score,0)) * ac.weight_percent) from public.student_scores sc join public.assessment_components ac on ac.id = sc.component_id and ac.school_id = sc.school_id where sc.school_id = v_student.school_id and sc.student_id = v_student.id and sc.subject_id = sub.id and sc.term_id = v_term.id),0)
          order by gb.sort_order limit 1
        ), '')
      ) as subject_row
    from public.subjects sub
    where sub.school_id = v_student.school_id and exists (
      select 1 from public.student_scores sc where sc.school_id = v_student.school_id and sc.student_id = v_student.id and sc.subject_id = sub.id and sc.term_id = v_term.id
    )
  ) q;

  select jsonb_build_object(
    'present', count(*) filter (where ar.status = 'present'),
    'absent', count(*) filter (where ar.status = 'absent'),
    'late', count(*) filter (where ar.status = 'late'),
    'total', count(*)
  ) into v_attendance
  from public.attendance_records ar
  where ar.school_id = v_student.school_id and ar.student_id = v_student.id
    and ar.classroom_id = v_class.id and ar.session_type = 'class'
    and ar.attendance_date >= coalesce(v_term.start_date, v_session.start_date, date_trunc('year', now())::date)
    and ar.attendance_date <= coalesce(v_term.end_date, v_session.end_date, current_date);

  insert into public.result_lookup_attempts(student_id, client_key, successful) values (upper(trim(p_student_id)), v_client, true);
  v_result := jsonb_build_object(
    'student', jsonb_build_object('student_id', v_student.student_id, 'full_name', concat_ws(' ', v_student.first_name, v_student.other_names, v_student.last_name), 'admission_number', v_student.admission_number),
    'school', jsonb_build_object('name', coalesce(v_site.display_name, (select name from public.schools where id = v_student.school_id)), 'logo_url', v_site.logo_url),
    'class', v_class.name,
    'session', v_session.name,
    'term', v_term.name,
    'subjects', v_subjects,
    'attendance', coalesce(v_attendance, jsonb_build_object('present',0,'absent',0,'late',0,'total',0))
  );
  return v_result;
end $$;

-- Publish a class result set only when the assessment scheme and all assigned
-- subjects have complete CA1, CA2 and EXAM records for the active class roster.
create or replace function public.publish_class_results(p_term_id uuid, p_classroom_id uuid)
returns uuid language plpgsql security definer set search_path = public set row_security = off as $$
declare
  v_school uuid;
  v_grade uuid;
  v_scheme uuid;
  v_weight numeric(7,2);
  v_components integer;
  v_subjects integer;
  v_missing bigint;
  v_publication uuid;
begin
  select school_id, grade_level_id into v_school, v_grade
    from public.classrooms where id = p_classroom_id;
  if v_school is null then raise exception 'Classroom not found.'; end if;
  if not public.has_school_role(v_school, array['school_admin','principal']) and not public.is_platform_admin() then
    raise exception 'Only the school central administrator or principal can publish results.';
  end if;
  if not exists(select 1 from public.terms where id = p_term_id and school_id = v_school) then
    raise exception 'The selected term does not belong to this school.';
  end if;
  select id into v_scheme from public.assessment_schemes
    where school_id = v_school and term_id = p_term_id and grade_level_id = v_grade;
  if v_scheme is null then raise exception 'Assessment scheme is not configured for this class level and term.'; end if;
  select coalesce(sum(weight_percent),0), count(*) filter (where code in ('CA1','CA2','EXAM'))
    into v_weight, v_components from public.assessment_components
    where scheme_id = v_scheme and is_active = true;
  if v_weight <> 100 or v_components <> 3 then
    raise exception 'Configure CA1, CA2 and EXAM so their active weights total exactly 100%% before publishing.';
  end if;
  if not exists(select 1 from public.student_enrollments where school_id = v_school and classroom_id = p_classroom_id and academic_session_id = (select session_id from public.terms where id = p_term_id) and status = 'active') then
    raise exception 'There are no active students enrolled in this class.';
  end if;
  select count(distinct subject_id) into v_subjects from public.teacher_assignments
    where school_id = v_school and classroom_id = p_classroom_id and assignment_type = 'subject'
      and academic_session_id = (select session_id from public.terms where id = p_term_id);
  if v_subjects = 0 then raise exception 'No subjects have been assigned to this class.'; end if;
  select count(*) into v_missing
  from public.student_enrollments e
  cross join (select distinct subject_id from public.teacher_assignments where school_id = v_school and classroom_id = p_classroom_id and assignment_type = 'subject' and academic_session_id = (select session_id from public.terms where id = p_term_id)) sa
  where e.school_id = v_school and e.classroom_id = p_classroom_id and e.academic_session_id = (select session_id from public.terms where id = p_term_id) and e.status = 'active'
    and (select count(distinct ac.code)
      from public.student_scores sc join public.assessment_components ac on ac.id = sc.component_id and ac.school_id = sc.school_id
      where sc.school_id = v_school and sc.term_id = p_term_id and sc.student_id = e.student_id and sc.subject_id = sa.subject_id and ac.scheme_id = v_scheme and ac.is_active) < 3;
  if v_missing > 0 then raise exception 'Some students are missing one or more CA or examination scores. Complete the subject score sheets before publishing.'; end if;
  insert into public.result_publications(school_id, term_id, classroom_id, is_published, published_by, published_at)
  values (v_school, p_term_id, p_classroom_id, true, auth.uid(), now())
  on conflict (term_id, classroom_id) do update set is_published = true, published_by = auth.uid(), published_at = now()
  returning id into v_publication;
  insert into public.audit_logs(school_id, actor_user_id, action, entity_type, entity_id, details)
  values (v_school, auth.uid(), 'publish_results', 'result_publication', v_publication::text, jsonb_build_object('term_id',p_term_id,'classroom_id',p_classroom_id));
  return v_publication;
end $$;

create or replace function public.unpublish_class_results(p_term_id uuid, p_classroom_id uuid)
returns void language plpgsql security definer set search_path = public set row_security = off as $$
declare v_school uuid;
begin
  select school_id into v_school from public.classrooms where id = p_classroom_id;
  if v_school is null then raise exception 'Classroom not found.'; end if;
  if not public.has_school_role(v_school, array['school_admin','principal']) and not public.is_platform_admin() then
    raise exception 'Only the school central administrator or principal can unpublish results.';
  end if;
  update public.result_publications set is_published = false, published_by = auth.uid(), published_at = null
    where school_id = v_school and term_id = p_term_id and classroom_id = p_classroom_id;
end $$;

-- Parent dashboard returns only the authenticated parent's linked children.
create or replace function public.get_my_children_progress()
returns jsonb language sql stable security definer set search_path = public set row_security = off as $$
  select coalesce(jsonb_agg(child order by child->>'last_name', child->>'first_name'), '[]'::jsonb)
  from (
    select jsonb_build_object(
      'id', s.id,
      'student_id', s.student_id,
      'admission_number', s.admission_number,
      'first_name', s.first_name,
      'last_name', s.last_name,
      'classroom', enrol.classroom_name,
      'term', coalesce(termdata.term_name, 'No term configured'),
      'session', enrol.session_name,
      'result_published', coalesce(termdata.result_published, false),
      'school', jsonb_build_object(
        'name', coalesce(site.display_name, sch.name),
        'logo_url', site.logo_url
      ),
      'average', case when coalesce(termdata.result_published, false) then (
        select round(avg(subject_totals.total),1)
        from (
          select sum((sc.score / nullif(ac.max_score,0)) * ac.weight_percent) as total
          from public.student_scores sc
          join public.assessment_components ac on ac.id = sc.component_id and ac.school_id = sc.school_id
          where sc.school_id = s.school_id and sc.student_id = s.id and sc.term_id = termdata.term_id
          group by sc.subject_id
        ) subject_totals
      ) else null end,
      'attendance', (
        select case when count(*) = 0 then null
          else round(100.0 * count(*) filter (where ar.status in ('present','late')) / count(*),0)::text || '%'
        end
        from public.attendance_records ar
        where ar.school_id = s.school_id and ar.student_id = s.id and ar.classroom_id = enrol.classroom_id
          and ar.session_type = 'class'
          and ar.attendance_date >= coalesce(termdata.start_date, enrol.session_start_date, date_trunc('year', now())::date)
          and ar.attendance_date <= coalesce(termdata.end_date, enrol.session_end_date, current_date)
      ),
      'attendance_counts', (
        select jsonb_build_object(
          'present', count(*) filter (where ar.status = 'present'),
          'absent', count(*) filter (where ar.status = 'absent'),
          'late', count(*) filter (where ar.status = 'late'),
          'total', count(*)
        )
        from public.attendance_records ar
        where ar.school_id = s.school_id and ar.student_id = s.id and ar.classroom_id = enrol.classroom_id
          and ar.session_type = 'class'
          and ar.attendance_date >= coalesce(termdata.start_date, enrol.session_start_date, date_trunc('year', now())::date)
          and ar.attendance_date <= coalesce(termdata.end_date, enrol.session_end_date, current_date)
      ),
      'subjects', case when coalesce(termdata.result_published, false) then (
        select coalesce(jsonb_agg(
          jsonb_build_object(
            'subject', sub.name,
            'components', score_data.components,
            'total', score_data.total,
            'grade', coalesce(gb.label,'—'),
            'remark', coalesce(gb.remark,'')
          ) order by sub.name
        ), '[]'::jsonb)
        from public.subjects sub
        cross join lateral (
          select
            coalesce(jsonb_agg(jsonb_build_object(
              'code', ac.code,
              'score', sc.score,
              'max_score', ac.max_score,
              'weight_percent', ac.weight_percent
            ) order by ac.sort_order), '[]'::jsonb) as components,
            coalesce(round(sum((sc.score / nullif(ac.max_score,0)) * ac.weight_percent),2),0) as total,
            count(sc.id) as score_count
          from public.student_scores sc
          join public.assessment_components ac on ac.id = sc.component_id and ac.school_id = sc.school_id
          where sc.school_id = s.school_id and sc.student_id = s.id
            and sc.subject_id = sub.id and sc.term_id = termdata.term_id
        ) score_data
        left join lateral (
          select b.label, b.remark
          from public.grade_bands b
          where b.school_id = s.school_id and b.min_score <= score_data.total and b.max_score >= score_data.total
          order by b.sort_order limit 1
        ) gb on true
        where sub.school_id = s.school_id and score_data.score_count > 0
      ) else '[]'::jsonb end
    ) as child
    from public.parent_student_links l
    join public.students s on s.id = l.student_id and s.school_id = l.school_id
    join public.schools sch on sch.id = s.school_id
    left join public.school_public_sites site on site.school_id = s.school_id
    join lateral (
      select
        e.classroom_id,
        e.academic_session_id,
        c.name as classroom_name,
        ses.name as session_name,
        ses.start_date as session_start_date,
        ses.end_date as session_end_date
      from public.student_enrollments e
      join public.classrooms c on c.id = e.classroom_id and c.school_id = e.school_id
      join public.academic_sessions ses on ses.id = e.academic_session_id and ses.school_id = e.school_id
      where e.student_id = s.id and e.school_id = s.school_id
        and e.status in ('active','completed','transferred')
      order by ses.is_current desc, ses.start_date desc nulls last, e.created_at desc
      limit 1
    ) enrol on true
    left join lateral (
      select
        t.id as term_id,
        t.name as term_name,
        t.start_date,
        t.end_date,
        exists(
          select 1 from public.result_publications rp
          where rp.school_id = s.school_id and rp.classroom_id = enrol.classroom_id
            and rp.term_id = t.id and rp.is_published = true
        ) as result_published
      from public.terms t
      where t.school_id = s.school_id and t.session_id = enrol.academic_session_id
      order by exists(
        select 1 from public.result_publications rp
        where rp.school_id = s.school_id and rp.classroom_id = enrol.classroom_id
          and rp.term_id = t.id and rp.is_published = true
      ) desc, t.is_current desc, t.sort_order desc
      limit 1
    ) termdata on true
    where l.parent_user_id = auth.uid() and l.school_id = s.school_id and l.status = 'active'
  ) q;
$$;

-- -----------------------------------------------------------------------------
-- Row Level Security: enable on every public table.
-- -----------------------------------------------------------------------------
alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.platform_admins enable row level security;
alter table public.school_memberships enable row level security;
alter table public.school_public_sites enable row level security;
alter table public.sections enable row level security;
alter table public.grade_levels enable row level security;
alter table public.academic_sessions enable row level security;
alter table public.terms enable row level security;
alter table public.classrooms enable row level security;
alter table public.subjects enable row level security;
alter table public.teacher_assignments enable row level security;
alter table public.students enable row level security;
alter table public.student_enrollments enable row level security;
alter table public.parent_student_links enable row level security;
alter table public.student_registration_requests enable row level security;
alter table public.attendance_records enable row level security;
alter table public.assessment_schemes enable row level security;
alter table public.assessment_components enable row level security;
alter table public.grade_bands enable row level security;
alter table public.student_scores enable row level security;
alter table public.result_publications enable row level security;
alter table public.student_result_pins enable row level security;
alter table public.result_lookup_attempts enable row level security;
alter table public.subject_resources enable row level security;
alter table public.audit_logs enable row level security;

-- Drop previous named policies so this migration can be re-applied in a development project.
do $$
declare r record;
begin
  for r in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

create policy schools_select on public.schools for select to authenticated using (public.is_platform_admin() or public.is_school_member(id));
create policy schools_platform_all on public.schools for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy profiles_select on public.profiles for select to authenticated using (id = auth.uid() or public.is_platform_admin() or exists(select 1 from public.school_memberships m where m.user_id = profiles.id and public.can_manage_school(m.school_id)));
create policy profiles_update_self on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin_update on public.profiles for update to authenticated using (public.is_platform_admin());
create policy platform_admins_select on public.platform_admins for select to authenticated using (user_id = auth.uid() or public.is_platform_admin());
create policy memberships_select on public.school_memberships for select to authenticated using (user_id = auth.uid() or public.is_platform_admin() or public.can_manage_school(school_id));
create policy memberships_insert on public.school_memberships for insert to authenticated with check (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin']));
create policy memberships_update on public.school_memberships for update to authenticated using (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin'])) with check (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin']));
create policy memberships_delete on public.school_memberships for delete to authenticated using (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin']));
create policy public_site_read on public.school_public_sites for select to anon, authenticated using ((published = true and exists(select 1 from public.schools s where s.id = school_public_sites.school_id and s.status = 'active')) or public.is_platform_admin() or public.can_manage_school(school_id));
create policy public_site_manage on public.school_public_sites for all to authenticated using (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin'])) with check (public.is_platform_admin() or public.has_school_role(school_id, array['school_admin']));

-- Common academic configuration: school members read; authorised school managers write.
create policy sections_read on public.sections for select to authenticated using (public.is_school_member(school_id));
create policy sections_write on public.sections for all to authenticated using (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin());
create policy grade_levels_read on public.grade_levels for select to authenticated using (public.is_school_member(school_id));
create policy grade_levels_write on public.grade_levels for all to authenticated using (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin());
create policy sessions_read on public.academic_sessions for select to authenticated using (public.is_school_member(school_id));
create policy sessions_write on public.academic_sessions for all to authenticated using (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin());
create policy terms_read on public.terms for select to authenticated using (public.is_school_member(school_id));
create policy terms_write on public.terms for all to authenticated using (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin());
create policy classrooms_read on public.classrooms for select to authenticated using (public.is_school_member(school_id));
create policy classrooms_write on public.classrooms for all to authenticated using (public.can_edit_academics(school_id)) with check (public.can_edit_academics(school_id));
create policy subjects_read on public.subjects for select to authenticated using (public.is_school_member(school_id));
create policy subjects_write on public.subjects for all to authenticated using (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin());
create policy teacher_assignments_read on public.teacher_assignments for select to authenticated using (public.is_school_member(school_id) and (teacher_user_id = auth.uid() or public.can_manage_school(school_id)));
create policy teacher_assignments_write on public.teacher_assignments for all to authenticated using (public.can_edit_academics(school_id)) with check (public.can_edit_academics(school_id));

-- Student and parent access is constrained to school staff assignments or linked children.
create policy students_read on public.students for select to authenticated using (
  public.has_school_role(school_id, array['school_admin','director','principal','vice_principal'])
  or exists(select 1 from public.student_enrollments e where e.student_id = students.id and e.school_id = students.school_id and public.is_assigned_to_class(e.school_id,e.classroom_id))
  or public.parent_can_access_student(school_id,id)
  or public.is_platform_admin()
);
create policy students_write on public.students for all to authenticated using (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin());
create policy enrollments_read on public.student_enrollments for select to authenticated using (
  public.has_school_role(school_id, array['school_admin','director','principal','vice_principal'])
  or public.is_assigned_to_class(school_id,classroom_id)
  or public.parent_can_access_student(school_id,student_id)
  or public.is_platform_admin()
);
create policy enrollments_write on public.student_enrollments for all to authenticated using (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin());
create policy parent_links_read on public.parent_student_links for select to authenticated using (parent_user_id = auth.uid() or public.can_manage_school(school_id) or public.is_platform_admin());
create policy parent_links_write on public.parent_student_links for all to authenticated using (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin());
create policy registration_read on public.student_registration_requests for select to authenticated using (submitted_by = auth.uid() or public.can_review_student_requests(school_id));
create policy registration_insert on public.student_registration_requests for insert to authenticated with check (submitted_by = auth.uid() and public.is_assigned_teacher(school_id, requested_classroom_id, null));
create policy registration_review on public.student_registration_requests for update to authenticated using (public.can_review_student_requests(school_id)) with check (public.can_review_student_requests(school_id));

-- Attendance is writable only by the responsible class teacher / subject teacher or school leaders.
create policy attendance_read on public.attendance_records for select to authenticated using (
  public.has_school_role(school_id, array['school_admin','director','principal','vice_principal'])
  or public.can_edit_attendance(school_id,classroom_id,subject_id,session_type)
  or public.parent_can_access_student(school_id,student_id)
  or public.is_platform_admin()
);
create policy attendance_insert on public.attendance_records for insert to authenticated with check (
  recorded_by = auth.uid() and public.can_edit_attendance(school_id,classroom_id,subject_id,session_type)
);
create policy attendance_update on public.attendance_records for update to authenticated using (public.can_edit_attendance(school_id,classroom_id,subject_id,session_type)) with check (public.can_edit_attendance(school_id,classroom_id,subject_id,session_type));
create policy attendance_delete on public.attendance_records for delete to authenticated using (public.can_edit_attendance(school_id,classroom_id,subject_id,session_type));

-- Assessment definitions are visible to members; changes require school academic managers.
create policy schemes_read on public.assessment_schemes for select to authenticated using (public.is_school_member(school_id));
create policy schemes_write on public.assessment_schemes for all to authenticated using (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin());
create policy components_read on public.assessment_components for select to authenticated using (public.is_school_member(school_id));
create policy components_write on public.assessment_components for all to authenticated using (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin());
create policy grade_bands_read on public.grade_bands for select to authenticated using (public.is_school_member(school_id));
create policy grade_bands_write on public.grade_bands for all to authenticated using (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin());

create policy scores_read on public.student_scores for select to authenticated using (
  public.has_school_role(school_id, array['school_admin','director','principal','vice_principal'])
  or exists(select 1 from public.student_enrollments e where e.student_id = student_scores.student_id and e.school_id = student_scores.school_id and public.is_assigned_teacher(e.school_id,e.classroom_id,student_scores.subject_id))
  or public.parent_can_view_published_result(school_id,student_id,term_id)
  or public.is_platform_admin()
);
create policy scores_insert on public.student_scores for insert to authenticated with check (
  recorded_by = auth.uid() and exists(
    select 1 from public.student_enrollments e
    where e.student_id = student_scores.student_id and e.school_id = student_scores.school_id
      and e.academic_session_id = (select session_id from public.terms where id = student_scores.term_id and school_id = student_scores.school_id)
      and public.is_assigned_teacher(e.school_id,e.classroom_id,student_scores.subject_id)
  )
);
create policy scores_update on public.student_scores for update to authenticated using (
  exists(select 1 from public.student_enrollments e where e.student_id = student_scores.student_id and e.school_id = student_scores.school_id and public.is_assigned_teacher(e.school_id,e.classroom_id,student_scores.subject_id))
  or public.has_school_role(school_id, array['school_admin','principal'])
) with check (
  exists(select 1 from public.student_enrollments e where e.student_id = student_scores.student_id and e.school_id = student_scores.school_id and public.is_assigned_teacher(e.school_id,e.classroom_id,student_scores.subject_id))
  or public.has_school_role(school_id, array['school_admin','principal'])
);
create policy scores_delete on public.student_scores for delete to authenticated using (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin());

create policy result_publications_read on public.result_publications for select to authenticated using (public.is_school_member(school_id));
create policy result_publications_write on public.result_publications for all to authenticated using (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin());
create policy result_pins_read on public.student_result_pins for select to authenticated using (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin());
create policy result_pins_write on public.student_result_pins for all to authenticated using (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin()) with check (public.has_school_role(school_id, array['school_admin','principal']) or public.is_platform_admin());
create policy result_attempts_admin_read on public.result_lookup_attempts for select to authenticated using (public.is_platform_admin());

create policy subject_resources_read on public.subject_resources for select to authenticated using (
  public.has_school_role(school_id, array['school_admin','director','principal','vice_principal'])
  or (status = 'published' and public.is_school_member(school_id))
  or exists(select 1 from public.teacher_assignments a where a.school_id = subject_resources.school_id and a.teacher_user_id = auth.uid() and a.subject_id = subject_resources.subject_id)
  or public.is_platform_admin()
);
create policy subject_resources_insert on public.subject_resources for insert to authenticated with check (
  created_by = auth.uid() and exists(select 1 from public.teacher_assignments a where a.school_id = subject_resources.school_id and a.teacher_user_id = auth.uid() and a.subject_id = subject_resources.subject_id)
);
create policy subject_resources_update on public.subject_resources for update to authenticated using (
  created_by = auth.uid() or public.has_school_role(school_id, array['school_admin','principal','vice_principal'])
) with check (created_by = auth.uid() or public.has_school_role(school_id, array['school_admin','principal','vice_principal']));
create policy subject_resources_delete on public.subject_resources for delete to authenticated using (
  created_by = auth.uid() or public.has_school_role(school_id, array['school_admin','principal','vice_principal'])
);
create policy audit_logs_read on public.audit_logs for select to authenticated using (public.has_school_role(school_id, array['school_admin','director','principal']) or public.is_platform_admin());

-- Restrict result lookup attempt records and privileged routines.
revoke all on public.result_lookup_attempts from anon, authenticated;
revoke all on public.student_result_pins from anon;
revoke all on public.platform_admins from anon;

revoke all on function public.lookup_student_results(text,text,text,text) from public, anon, authenticated;
grant execute on function public.lookup_student_results(text,text,text,text) to service_role;
grant execute on function public.approve_student_registration(uuid) to authenticated;
grant execute on function public.reject_student_registration(uuid) to authenticated;
grant execute on function public.set_student_result_pin(uuid,text) to authenticated;
grant execute on function public.register_student_direct(uuid,text,text,text,text,date) to authenticated;
grant execute on function public.publish_class_results(uuid,uuid) to authenticated;
grant execute on function public.unpublish_class_results(uuid,uuid) to authenticated;
grant execute on function public.get_my_children_progress() to authenticated;
grant execute on function public.set_current_session(uuid) to authenticated;
grant execute on function public.set_current_term(uuid) to authenticated;

-- A basic grading scale is inserted for each new school by the create-school Edge Function.
-- Suggested defaults: A 70-100, B 60-69.99, C 50-59.99, D 45-49.99, E 40-44.99, F 0-39.99.
