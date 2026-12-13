-- Verified remote-work marketplace foundation.
-- Employer verification is manual: only an administrator may mark an employer verified.
create table if not exists public.remote_employer_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  company_name text not null check (char_length(company_name) between 2 and 120),
  website text not null check (char_length(website) <= 300),
  contact_email text not null check (char_length(contact_email) <= 254),
  country text not null check (char_length(country) between 2 and 80),
  registration_reference text not null check (char_length(registration_reference) between 2 and 120),
  business_description text not null check (char_length(business_description) between 20 and 1200),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.remote_employers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  company_name text not null,
  website text not null,
  country text not null,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.remote_jobs (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.remote_employers(id) on delete restrict,
  title text not null check (char_length(title) between 5 and 120),
  description text not null check (char_length(description) between 40 and 6000),
  job_type text not null check (job_type in ('Full-time','Part-time','Contract','Freelance','Internship')),
  workplace text not null check (workplace in ('Remote worldwide','Remote by country','Hybrid')),
  eligible_countries text[] not null default '{}',
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  pay_min numeric(12,2) not null check (pay_min >= 0),
  pay_max numeric(12,2) not null check (pay_max >= pay_min),
  pay_frequency text not null check (pay_frequency in ('hour','week','month','year','project')),
  payment_terms text not null check (char_length(payment_terms) between 10 and 600),
  application_url text check (application_url is null or char_length(application_url) <= 500),
  status text not null default 'draft' check (status in ('draft','published','closed')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.remote_job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.remote_jobs(id) on delete cascade,
  applicant_id uuid not null references auth.users(id) on delete cascade,
  cover_note text not null check (char_length(cover_note) between 20 and 2000),
  status text not null default 'submitted' check (status in ('submitted','reviewing','shortlisted','rejected','hired')),
  created_at timestamptz not null default now(),
  unique(job_id, applicant_id)
);

alter table public.remote_employer_requests enable row level security;
alter table public.remote_employers enable row level security;
alter table public.remote_jobs enable row level security;
alter table public.remote_job_applications enable row level security;

drop policy if exists "Users submit employer verification requests" on public.remote_employer_requests;
create policy "Users submit employer verification requests" on public.remote_employer_requests
 for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "Users read their employer requests" on public.remote_employer_requests;
create policy "Users read their employer requests" on public.remote_employer_requests
 for select to authenticated using (owner_id = auth.uid());

drop policy if exists "Public can view verified employers" on public.remote_employers;
create policy "Public can view verified employers" on public.remote_employers
 for select to anon, authenticated using (verified = true);
drop policy if exists "Employers can view their own profile" on public.remote_employers;
create policy "Employers can view their own profile" on public.remote_employers
 for select to authenticated using (owner_id = auth.uid());

drop policy if exists "Public can view published verified jobs" on public.remote_jobs;
create policy "Public can view published verified jobs" on public.remote_jobs
 for select to anon, authenticated using (
   status = 'published' and exists (
     select 1 from public.remote_employers e where e.id = employer_id and e.verified = true
   )
 );
drop policy if exists "Verified employers can manage their own jobs" on public.remote_jobs;
create policy "Verified employers can manage their own jobs" on public.remote_jobs
 for all to authenticated using (
   exists (select 1 from public.remote_employers e where e.id = employer_id and e.owner_id = auth.uid() and e.verified = true)
 ) with check (
   exists (select 1 from public.remote_employers e where e.id = employer_id and e.owner_id = auth.uid() and e.verified = true)
 );

drop policy if exists "Applicants can submit their own applications" on public.remote_job_applications;
create policy "Applicants can submit their own applications" on public.remote_job_applications
 for insert to authenticated with check (
   applicant_id = auth.uid() and exists (
     select 1 from public.remote_jobs j join public.remote_employers e on e.id = j.employer_id
     where j.id = job_id and j.status = 'published' and e.verified = true
   )
 );
drop policy if exists "Applicants can view their applications" on public.remote_job_applications;
create policy "Applicants can view their applications" on public.remote_job_applications
 for select to authenticated using (applicant_id = auth.uid());
drop policy if exists "Employers can view applications for their jobs" on public.remote_job_applications;
create policy "Employers can view applications for their jobs" on public.remote_job_applications
 for select to authenticated using (
   exists (select 1 from public.remote_jobs j join public.remote_employers e on e.id = j.employer_id
   where j.id = job_id and e.owner_id = auth.uid() and e.verified = true)
 );

create index if not exists remote_jobs_public_idx on public.remote_jobs(status, published_at desc);
create index if not exists remote_job_applications_job_idx on public.remote_job_applications(job_id, created_at desc);
