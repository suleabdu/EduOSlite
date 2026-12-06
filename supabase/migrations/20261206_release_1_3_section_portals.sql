-- SchoolOS Release 1.3: section-aware portal foundations and early-years observations.
-- Run after 20261206_release_1_2_academic_hardening.sql.

create table if not exists public.development_observations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  classroom_id uuid not null,
  academic_session_id uuid not null,
  domain text not null check (domain in (
    'communication_language', 'physical_development', 'social_emotional',
    'early_literacy', 'early_numeracy', 'creativity_exploration', 'independence_self_care', 'other'
  )),
  rating text not null check (rating in ('emerging', 'developing', 'secure', 'exceeding')),
  observation text not null check (char_length(trim(observation)) between 5 and 2000),
  observation_date date not null default current_date,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_by uuid not null references auth.users(id) on delete restrict,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (student_id, school_id) references public.students(id, school_id) on delete cascade,
  foreign key (classroom_id, school_id) references public.classrooms(id, school_id) on delete cascade,
  foreign key (academic_session_id, school_id) references public.academic_sessions(id, school_id) on delete cascade
);

create index if not exists development_observations_student_idx
  on public.development_observations(school_id, student_id, observation_date desc);
create index if not exists development_observations_class_idx
  on public.development_observations(school_id, classroom_id, status, observation_date desc);

alter table public.development_observations enable row level security;

create or replace function public.is_early_years_class(p_school_id uuid, p_classroom_id uuid)
returns boolean language sql stable security definer set search_path = public set row_security = off as $$
  select exists (
    select 1 from public.classrooms c
    join public.grade_levels gl on gl.id = c.grade_level_id and gl.school_id = c.school_id
    join public.sections s on s.id = gl.section_id and s.school_id = gl.school_id
    where c.school_id = p_school_id and c.id = p_classroom_id
      and lower(s.name) ~ '(nursery|pre.?nursery|early.?years|early childhood|kindergarten|reception)'
  );
$$;
revoke all on function public.is_early_years_class(uuid, uuid) from public, anon;
grant execute on function public.is_early_years_class(uuid, uuid) to authenticated;

drop policy if exists development_observations_read on public.development_observations;
create policy development_observations_read on public.development_observations
for select to authenticated using (
  public.can_manage_school(school_id)
  or public.is_assigned_teacher(school_id, classroom_id, null)
  or (status = 'published' and public.parent_can_access_student(school_id, student_id))
);

drop policy if exists development_observations_insert on public.development_observations;
create policy development_observations_insert on public.development_observations
for insert to authenticated with check (
  created_by = auth.uid()
  and (
    public.can_edit_academics(school_id)
    or public.is_assigned_teacher(school_id, classroom_id, null)
  )
  and public.is_early_years_class(school_id, classroom_id)
  and exists (
    select 1 from public.student_enrollments e
    where e.school_id = development_observations.school_id
      and e.student_id = development_observations.student_id
      and e.classroom_id = development_observations.classroom_id
      and e.academic_session_id = development_observations.academic_session_id
      and e.status = 'active'
  )
);

drop policy if exists development_observations_update on public.development_observations;
create policy development_observations_update on public.development_observations
for update to authenticated using (
  public.can_edit_academics(school_id)
  or (created_by = auth.uid() and status = 'draft' and public.is_assigned_teacher(school_id, classroom_id, null))
) with check (
  (
    public.can_edit_academics(school_id)
    or (created_by = auth.uid() and status = 'draft' and public.is_assigned_teacher(school_id, classroom_id, null))
  )
  and public.is_early_years_class(school_id, classroom_id)
  and exists (
    select 1 from public.student_enrollments e
    where e.school_id = development_observations.school_id
      and e.student_id = development_observations.student_id
      and e.classroom_id = development_observations.classroom_id
      and e.academic_session_id = development_observations.academic_session_id
      and e.status = 'active'
  )
);

drop policy if exists development_observations_delete on public.development_observations;
create policy development_observations_delete on public.development_observations
for delete to authenticated using (public.can_edit_academics(school_id));

comment on table public.development_observations is
  'Early-years formative observations. Parent accounts can read only published observations for actively linked children.';
