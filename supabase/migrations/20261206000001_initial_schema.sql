-- Cubix: Intelligent 3D Storage Optimization System
-- Phase 1 Initial Database Schema Migration

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. Profiles (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  full_name text,
  company text,
  role text not null default 'engineer',
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Automatically provision profile on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Containers
create table if not exists public.containers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  length double precision not null check (length > 0),
  width double precision not null check (width > 0),
  height double precision not null check (height > 0),
  max_weight double precision not null check (max_weight > 0),
  unit text not null default 'cm' check (unit in ('mm', 'cm', 'm', 'in', 'ft')),
  weight_unit text not null default 'kg' check (weight_unit in ('g', 'kg', 'lb')),
  is_template boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. Optimization Projects
create table if not exists public.optimization_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  container_id uuid references public.containers(id) on delete set null,
  name text not null,
  description text,
  status text not null default 'draft' check (status in ('draft', 'ready', 'completed', 'archived')),
  default_algorithm text not null default 'ffd' check (default_algorithm in ('ffd', 'bfd', 'greedy', 'backtracking')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 4. Objects (items to pack within a project)
create table if not exists public.objects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.optimization_projects(id) on delete cascade,
  sku text,
  name text not null,
  length double precision not null check (length > 0),
  width double precision not null check (width > 0),
  height double precision not null check (height > 0),
  weight double precision not null check (weight >= 0),
  quantity integer not null default 1 check (quantity > 0),
  color text not null default '#06b6d4',
  allow_rotation boolean not null default true,
  is_fragile boolean not null default false,
  max_stack_weight double precision check (max_stack_weight is null or max_stack_weight >= 0),
  priority integer not null default 1 check (priority >= 1 and priority <= 10),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 5. Optimization Results
create table if not exists public.optimization_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.optimization_projects(id) on delete cascade,
  container_id uuid references public.containers(id) on delete set null,
  algorithm text not null check (algorithm in ('ffd', 'bfd', 'greedy', 'backtracking')),
  space_utilization double precision not null default 0 check (space_utilization >= 0 and space_utilization <= 100),
  weight_utilization double precision not null default 0 check (weight_utilization >= 0 and weight_utilization <= 100),
  packed_count integer not null default 0 check (packed_count >= 0),
  unpacked_count integer not null default 0 check (unpacked_count >= 0),
  total_weight double precision not null default 0 check (total_weight >= 0),
  execution_time_ms double precision not null default 0 check (execution_time_ms >= 0),
  status text not null default 'completed' check (status in ('pending', 'running', 'completed', 'failed')),
  unpacked_items jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 6. Object Placements (3D coordinates and orientation per packed instance)
create table if not exists public.object_placements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  result_id uuid not null references public.optimization_results(id) on delete cascade,
  object_id uuid not null references public.objects(id) on delete cascade,
  instance_index integer not null default 0 check (instance_index >= 0),
  pos_x double precision not null check (pos_x >= 0),
  pos_y double precision not null check (pos_y >= 0),
  pos_z double precision not null check (pos_z >= 0),
  dim_x double precision not null check (dim_x > 0),
  dim_y double precision not null check (dim_y > 0),
  dim_z double precision not null check (dim_z > 0),
  rotation text not null default 'LWH',
  step_order integer not null default 0 check (step_order >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Updated-at triggers
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger set_containers_updated_at
  before update on public.containers
  for each row execute function public.set_updated_at();

create trigger set_optimization_projects_updated_at
  before update on public.optimization_projects
  for each row execute function public.set_updated_at();

create trigger set_objects_updated_at
  before update on public.objects
  for each row execute function public.set_updated_at();

create trigger set_optimization_results_updated_at
  before update on public.optimization_results
  for each row execute function public.set_updated_at();

create trigger set_object_placements_updated_at
  before update on public.object_placements
  for each row execute function public.set_updated_at();

-- Indexes
create index if not exists idx_containers_user_id on public.containers(user_id);
create index if not exists idx_projects_user_id on public.optimization_projects(user_id);
create index if not exists idx_projects_container_id on public.optimization_projects(container_id);
create index if not exists idx_objects_user_id on public.objects(user_id);
create index if not exists idx_objects_project_id on public.objects(project_id);
create index if not exists idx_results_user_id on public.optimization_results(user_id);
create index if not exists idx_results_project_id on public.optimization_results(project_id);
create index if not exists idx_placements_result_id on public.object_placements(result_id);
create index if not exists idx_placements_object_id on public.object_placements(object_id);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.containers enable row level security;
alter table public.optimization_projects enable row level security;
alter table public.objects enable row level security;
alter table public.optimization_results enable row level security;
alter table public.object_placements enable row level security;

-- RLS Policies: Profiles
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- RLS Policies: Containers
create policy "Users can view own containers"
  on public.containers for select
  using (auth.uid() = user_id);

create policy "Users can insert own containers"
  on public.containers for insert
  with check (auth.uid() = user_id);

create policy "Users can update own containers"
  on public.containers for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own containers"
  on public.containers for delete
  using (auth.uid() = user_id);

-- RLS Policies: Optimization Projects
create policy "Users can view own projects"
  on public.optimization_projects for select
  using (auth.uid() = user_id);

create policy "Users can insert own projects"
  on public.optimization_projects for insert
  with check (auth.uid() = user_id);

create policy "Users can update own projects"
  on public.optimization_projects for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own projects"
  on public.optimization_projects for delete
  using (auth.uid() = user_id);

-- RLS Policies: Objects
create policy "Users can view own objects"
  on public.objects for select
  using (auth.uid() = user_id);

create policy "Users can insert own objects"
  on public.objects for insert
  with check (auth.uid() = user_id);

create policy "Users can update own objects"
  on public.objects for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own objects"
  on public.objects for delete
  using (auth.uid() = user_id);

-- RLS Policies: Optimization Results
create policy "Users can view own optimization results"
  on public.optimization_results for select
  using (auth.uid() = user_id);

create policy "Users can insert own optimization results"
  on public.optimization_results for insert
  with check (auth.uid() = user_id);

create policy "Users can update own optimization results"
  on public.optimization_results for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own optimization results"
  on public.optimization_results for delete
  using (auth.uid() = user_id);

-- RLS Policies: Object Placements
create policy "Users can view own object placements"
  on public.object_placements for select
  using (auth.uid() = user_id);

create policy "Users can insert own object placements"
  on public.object_placements for insert
  with check (auth.uid() = user_id);

create policy "Users can update own object placements"
  on public.object_placements for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own object placements"
  on public.object_placements for delete
  using (auth.uid() = user_id);
