begin;

create table if not exists public.campus_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  is_complete boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.campus_tasks enable row level security;
grant select, insert, update, delete on public.campus_tasks to authenticated;

do $policies$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'campus_tasks'
      and policyname = 'Users can read their own tasks'
  ) then
    execute $policy$
      create policy "Users can read their own tasks"
      on public.campus_tasks for select
      to authenticated
      using ((select auth.uid()) = user_id)
    $policy$;
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'campus_tasks'
      and policyname = 'Users can create their own tasks'
  ) then
    execute $policy$
      create policy "Users can create their own tasks"
      on public.campus_tasks for insert
      to authenticated
      with check ((select auth.uid()) = user_id)
    $policy$;
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'campus_tasks'
      and policyname = 'Users can update their own tasks'
  ) then
    execute $policy$
      create policy "Users can update their own tasks"
      on public.campus_tasks for update
      to authenticated
      using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id)
    $policy$;
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'campus_tasks'
      and policyname = 'Users can delete their own tasks'
  ) then
    execute $policy$
      create policy "Users can delete their own tasks"
      on public.campus_tasks for delete
      to authenticated
      using ((select auth.uid()) = user_id)
    $policy$;
  end if;
end
$policies$;

notify pgrst, 'reload schema';
commit;
