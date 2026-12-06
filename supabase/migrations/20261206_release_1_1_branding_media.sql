-- SchoolOS Release 1.1: platform settings and school-managed public media.
-- Apply after 20261205_initial_schema.sql in the same Supabase project.

create table if not exists public.platform_settings (
  id boolean primary key default true check (id = true),
  platform_name text not null default 'SchoolOS',
  tagline text not null default 'School management & learning',
  description text not null default 'A connected workspace for school leaders, teachers and parents.',
  home_eyebrow text not null default 'ONE PLATFORM. EVERY SCHOOL JOURNEY.',
  home_title text not null default 'Better school operations.',
  home_highlight text not null default 'Better learning.',
  footer_text text not null default 'Secure, connected and ready to grow with your school.',
  announcement_text text not null default '',
  support_email text,
  support_phone text,
  primary_color text not null default '#173b32' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  accent_color text not null default '#a8792f' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  logo_url text,
  favicon_url text,
  maintenance_mode boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id)
values (true)
on conflict (id) do nothing;

alter table public.platform_settings enable row level security;
drop policy if exists platform_settings_public_read on public.platform_settings;
drop policy if exists platform_settings_admin_write on public.platform_settings;
create policy platform_settings_public_read on public.platform_settings
  for select to anon, authenticated using (true);
create policy platform_settings_admin_write on public.platform_settings
  for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());
grant select on public.platform_settings to anon, authenticated;
grant insert, update, delete on public.platform_settings to authenticated;

create table if not exists public.school_media_assets (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  category text not null check (category in ('logo','hero','feature','section','facility')),
  section_id uuid,
  title text not null default '',
  alt_text text,
  storage_path text not null unique,
  public_url text not null,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (section_id, school_id) references public.sections(id, school_id) on delete set null (section_id),
  unique (id, school_id)
);
create index if not exists school_media_assets_public_idx
  on public.school_media_assets(school_id, is_published, category, sort_order);

alter table public.school_media_assets enable row level security;
drop policy if exists school_media_assets_read on public.school_media_assets;
drop policy if exists school_media_assets_insert on public.school_media_assets;
drop policy if exists school_media_assets_update on public.school_media_assets;
drop policy if exists school_media_assets_delete on public.school_media_assets;
create policy school_media_assets_read on public.school_media_assets
  for select to anon, authenticated
  using (is_published or public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin());
create policy school_media_assets_insert on public.school_media_assets
  for insert to authenticated
  with check (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin());
create policy school_media_assets_update on public.school_media_assets
  for update to authenticated
  using (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin())
  with check (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin());
create policy school_media_assets_delete on public.school_media_assets
  for delete to authenticated
  using (public.has_school_role(school_id, array['school_admin']) or public.is_platform_admin());
grant select on public.school_media_assets to anon, authenticated;
grant insert, update, delete on public.school_media_assets to authenticated;

-- Public buckets are intentionally limited to institutional branding and approved
-- website images. Never place confidential student records in these buckets.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('school-media', 'school-media', true, 8388608, array['image/jpeg','image/png','image/webp']),
  ('platform-branding', 'platform-branding', true, 3145728, array['image/jpeg','image/png','image/webp','image/svg+xml'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists school_media_storage_public_read on storage.objects;
drop policy if exists school_media_storage_school_admin_insert on storage.objects;
drop policy if exists school_media_storage_school_admin_update on storage.objects;
drop policy if exists school_media_storage_school_admin_delete on storage.objects;
drop policy if exists platform_branding_storage_public_read on storage.objects;
drop policy if exists platform_branding_storage_admin_insert on storage.objects;
drop policy if exists platform_branding_storage_admin_update on storage.objects;
drop policy if exists platform_branding_storage_admin_delete on storage.objects;

create policy school_media_storage_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'school-media');
create policy school_media_storage_school_admin_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'school-media'
    and exists (
      select 1 from public.schools s
      where s.id::text = (storage.foldername(name))[1]
        and (public.has_school_role(s.id, array['school_admin']) or public.is_platform_admin())
    )
  );
create policy school_media_storage_school_admin_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'school-media'
    and exists (select 1 from public.schools s where s.id::text = (storage.foldername(name))[1] and (public.has_school_role(s.id, array['school_admin']) or public.is_platform_admin()))
  )
  with check (
    bucket_id = 'school-media'
    and exists (select 1 from public.schools s where s.id::text = (storage.foldername(name))[1] and (public.has_school_role(s.id, array['school_admin']) or public.is_platform_admin()))
  );
create policy school_media_storage_school_admin_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'school-media'
    and exists (select 1 from public.schools s where s.id::text = (storage.foldername(name))[1] and (public.has_school_role(s.id, array['school_admin']) or public.is_platform_admin()))
  );

create policy platform_branding_storage_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'platform-branding');
create policy platform_branding_storage_admin_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'platform-branding' and public.is_platform_admin());
create policy platform_branding_storage_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'platform-branding' and public.is_platform_admin())
  with check (bucket_id = 'platform-branding' and public.is_platform_admin());
create policy platform_branding_storage_admin_delete on storage.objects
  for delete to authenticated using (bucket_id = 'platform-branding' and public.is_platform_admin());

-- Public school homepages may resolve the names of sections which have approved
-- image assets attached; no other unpublished academic data is exposed.
drop policy if exists sections_public_media_read on public.sections;
create policy sections_public_media_read on public.sections
  for select to anon
  using (
    exists (
      select 1 from public.school_media_assets a
      where a.school_id = sections.school_id
        and a.section_id = sections.id
        and a.is_published = true
    )
  );
