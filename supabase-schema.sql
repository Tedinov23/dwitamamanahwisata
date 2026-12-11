create table if not exists public.portfolio_projects (
  id text primary key,
  title text not null,
  category text not null check (category in ('Tiket Pesawat', 'Hotel', 'Umrah & Haji', 'Corporate Trip')),
  date date,
  client text not null default '',
  description text not null default '',
  photo_path text not null,
  created_at timestamptz not null default now(),
  published boolean not null default true
);

create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.portfolio_projects enable row level security;
alter table public.portfolio_admins enable row level security;

create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.portfolio_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to anon, authenticated;

grant select on public.portfolio_projects to anon, authenticated;
grant insert, update, delete on public.portfolio_projects to authenticated;

drop policy if exists "Public can read published portfolio" on public.portfolio_projects;
create policy "Public can read published portfolio"
  on public.portfolio_projects for select
  to anon, authenticated
  using (published or (select public.is_portfolio_admin()));

drop policy if exists "Admins can insert portfolio" on public.portfolio_projects;
create policy "Admins can insert portfolio"
  on public.portfolio_projects for insert
  to authenticated
  with check ((select public.is_portfolio_admin()));

drop policy if exists "Admins can update portfolio" on public.portfolio_projects;
create policy "Admins can update portfolio"
  on public.portfolio_projects for update
  to authenticated
  using ((select public.is_portfolio_admin()))
  with check ((select public.is_portfolio_admin()));

drop policy if exists "Admins can delete portfolio" on public.portfolio_projects;
create policy "Admins can delete portfolio"
  on public.portfolio_projects for delete
  to authenticated
  using ((select public.is_portfolio_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dwitama-portfolio',
  'dwitama-portfolio',
  true,
  10485760,
  array['image/jpeg']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view portfolio photos" on storage.objects;
create policy "Public can view portfolio photos"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'dwitama-portfolio');

drop policy if exists "Admins can upload portfolio photos" on storage.objects;
create policy "Admins can upload portfolio photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'dwitama-portfolio'
    and (select public.is_portfolio_admin())
  );

drop policy if exists "Admins can update portfolio photos" on storage.objects;
create policy "Admins can update portfolio photos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'dwitama-portfolio'
    and (select public.is_portfolio_admin())
  )
  with check (
    bucket_id = 'dwitama-portfolio'
    and (select public.is_portfolio_admin())
  );

drop policy if exists "Admins can delete portfolio photos" on storage.objects;
create policy "Admins can delete portfolio photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'dwitama-portfolio'
    and (select public.is_portfolio_admin())
  );
