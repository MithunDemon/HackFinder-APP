-- HackFinder Karnataka - Supabase Schema & RLS Policies
-- Run this in your Supabase SQL Editor

-- 1. PROFILES TABLE
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text,
  full_name text,
  role text not null default 'student' check (role in ('student', 'admin')),
  branch text,
  skills text[] default '{}',
  interests text[] default '{}',
  city text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper function to check if current user is admin
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Profiles RLS Policies
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own profile without changing role"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
  );

-- Auto-create profile on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    'student'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. HACKATHONS TABLE
create table if not exists public.hackathons (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  organizer text not null,
  college_or_company text not null,
  description text not null,
  poster_url text,
  region text not null check (region in ('Karnataka', 'National')),
  mode text not null check (mode in ('online', 'offline', 'hybrid')),
  city text not null,
  venue text,
  maps_link text,
  registration_link text not null,
  registration_fee integer not null default 0 check (registration_fee >= 0),
  prize_pool text not null,
  team_size text not null,
  eligibility text not null,
  tags text[] not null default '{}',
  start_date date not null,
  end_date date not null,
  registration_deadline date not null,
  contact_details text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.hackathons enable row level security;

-- Hackathons RLS Policies
create policy "Anyone can read published hackathons"
  on public.hackathons for select
  using (status = 'published' or public.is_admin());

create policy "Only admin can insert hackathons"
  on public.hackathons for insert
  with check (public.is_admin());

create policy "Only admin can update hackathons"
  on public.hackathons for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admin can delete hackathons"
  on public.hackathons for delete
  using (public.is_admin());

-- 3. BOOKMARKS TABLE
create table if not exists public.bookmarks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  hackathon_id uuid references public.hackathons(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  unique (user_id, hackathon_id)
);

alter table public.bookmarks enable row level security;

create policy "Users can view own bookmarks"
  on public.bookmarks for select
  using (auth.uid() = user_id);

create policy "Users can insert own bookmarks"
  on public.bookmarks for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own bookmarks"
  on public.bookmarks for delete
  using (auth.uid() = user_id);

-- 4. STORAGE BUCKET FOR POSTERS
insert into storage.buckets (id, name, public)
values ('posters', 'posters', true)
on conflict (id) do nothing;

create policy "Public can view posters"
  on storage.objects for select
  using (bucket_id = 'posters');

create policy "Only admin can upload posters"
  on storage.objects for insert
  with check (bucket_id = 'posters' and public.is_admin());

create policy "Only admin can update posters"
  on storage.objects for update
  using (bucket_id = 'posters' and public.is_admin());

create policy "Only admin can delete posters"
  on storage.objects for delete
  using (bucket_id = 'posters' and public.is_admin());

-- 5. SAMPLE HACKATHONS (4 clearly marked SAMPLE entries)
insert into public.hackathons (
  title, organizer, college_or_company, description, poster_url,
  region, mode, city, venue, maps_link, registration_link,
  registration_fee, prize_pool, team_size, eligibility, tags,
  start_date, end_date, registration_deadline, contact_details, status
) values
(
  'SAMPLE: Bengaluru AI & CivicTech Hack 2027',
  'IEEE RVCE Student Branch',
  'RV College of Engineering',
  'SAMPLE hackathon focused on building AI-driven solutions for urban mobility, water management, and civic infrastructure in Karnataka.',
  null,
  'Karnataka',
  'offline',
  'Bengaluru',
  'RVCE Main Auditorium, Mysore Road, Bengaluru',
  'https://maps.google.com/?q=RV+College+of+Engineering+Bengaluru',
  'https://example.com/register-blr-ai',
  0,
  '₹1,50,000',
  '2-4 members',
  'All B.E./B.Tech/MCA/M.Tech students',
  ARRAY['AI/ML', 'CivicTech', 'Python', 'React'],
  current_date + interval '20 days',
  current_date + interval '21 days',
  current_date + interval '15 days',
  'ieee@rvce-sample.edu.in | +91 98765 00001',
  'published'
),
(
  'SAMPLE: Mysuru AgriTech & IoT Sprint',
  'NIE Innovation Cell',
  'The National Institute of Engineering (NIE)',
  'SAMPLE 24-hour hardware + software hackathon for smart farming, soil sensors, and rural supply chain optimization.',
  null,
  'Karnataka',
  'hybrid',
  'Mysuru',
  'NIE Golden Jubilee Block, Mysuru',
  'https://maps.google.com/?q=NIE+Mysuru',
  'https://example.com/register-mysuru-agri',
  0,
  '₹75,000',
  '2-3 members',
  'Undergraduate & Postgraduate students in India',
  ARRAY['IoT', 'AgriTech', 'Embedded', 'Cloud'],
  current_date + interval '28 days',
  current_date + interval '29 days',
  current_date + interval '22 days',
  'innovation@nie-sample.ac.in | +91 98765 00002',
  'published'
),
(
  'SAMPLE: Mangaluru FinTech & Web3 Hack',
  'NITKACM & FinClub',
  'NITK Surathkal',
  'SAMPLE coastal Karnataka hackathon exploring UPI-scale payments, decentralized identity, and financial literacy tools.',
  null,
  'Karnataka',
  'offline',
  'Mangaluru',
  'NITK Lecture Hall Complex, Surathkal',
  'https://maps.google.com/?q=NITK+Surathkal',
  'https://example.com/register-nitk-fintech',
  200,
  '₹2,00,000',
  '1-4 members',
  'College students across India',
  ARRAY['FinTech', 'Web3', 'TypeScript', 'Security'],
  current_date + interval '35 days',
  current_date + interval '37 days',
  current_date + interval '27 days',
  'acm@nitk-sample.edu.in | +91 98765 00003',
  'published'
),
(
  'SAMPLE: National Open Source Cloud Challenge',
  'Cloud Native India',
  'CNCF Student Chapter',
  'SAMPLE national online hackathon to build developer tools, Kubernetes operators, and observability dashboards.',
  null,
  'National',
  'online',
  'Online',
  'Virtual / Discord',
  '',
  'https://example.com/register-national-cloud',
  0,
  '₹3,00,000',
  '1-3 members',
  'Open to all college students in India',
  ARRAY['Cloud', 'DevOps', 'Go', 'Open Source'],
  current_date + interval '40 days',
  current_date + interval '42 days',
  current_date + interval '32 days',
  'hello@cncf-sample.org',
  'published'
);
