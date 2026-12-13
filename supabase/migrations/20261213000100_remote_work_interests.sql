create table if not exists public.remote_work_interests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 80),
  email text not null check (char_length(email) <= 254),
  location text not null check (char_length(location) between 1 and 100),
  role_interest text not null check (role_interest in (
    'Customer support',
    'Content & social media',
    'Design & creative',
    'Software & AI',
    'Research & data',
    'Operations',
    'Open to different areas'
  )),
  experience_level text not null check (experience_level in (
    'Student / beginner',
    'Entry level',
    '1–3 years',
    '4–7 years',
    '8+ years'
  )),
  availability text not null check (availability in (
    'Full-time',
    'Part-time or flexible',
    'Freelance / project-based',
    'Internship'
  )),
  message text check (message is null or char_length(message) <= 1200),
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.remote_work_interests enable row level security;

revoke all on public.remote_work_interests from anon, authenticated;
grant insert on public.remote_work_interests to anon, authenticated;

drop policy if exists "Anyone may submit a remote work interest" on public.remote_work_interests;
create policy "Anyone may submit a remote work interest"
  on public.remote_work_interests
  for insert
  to anon, authenticated
  with check (true);

create index if not exists remote_work_interests_created_at_idx
  on public.remote_work_interests (created_at desc);
