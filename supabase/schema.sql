-- ============================================================
-- Βάση δεδομένων για το site κρατήσεων minibus (Supabase)
-- Τρέξτε το ολόκληρο στο SQL Editor του Supabase μία φορά.
-- ============================================================


-- Ποιοι χρήστες είναι διαχειριστές (ο οδηγός / ιδιοκτήτης)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Κρατήσεις
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','slip','confirmed','done','cancelled')),
  pickup_at timestamptz not null,
  return_at timestamptz,
  round_trip boolean not null default false,
  from_label text not null, from_lat double precision, from_lng double precision,
  to_label text not null,   to_lat double precision,   to_lng double precision,
  stops jsonb not null default '[]',
  passengers int not null check (passengers between 1 and 20),
  luggage int not null default 0,
  child_seats int not null default 0,
  distance_km numeric, duration_min int,
  path jsonb, route_est boolean default false,
  quote jsonb, total numeric not null, deposit numeric not null,
  name text not null check (length(name) between 2 and 120),
  phone text not null check (length(phone) between 8 and 30),
  email text, flight text, notes text check (length(notes) <= 2000),
  slip_path text, slip_uploaded_at timestamptz,
  admin_notes text,
  extra_cost numeric not null default 0 check (extra_cost >= 0 and extra_cost < 100000), -- διόδια κ.λπ., μόνο για τον οδηγό
  trip jsonb not null default '{}', -- ώρες «Ξεκινάω», «Έφτασα» κ.λπ. και κοντέρ
  notified jsonb not null default '{}'
);
create index if not exists bookings_pickup_idx on public.bookings (pickup_at);

-- Ό,τι στέλνει ο πελάτης «καθαρίζεται»: δεν μπορεί να ορίσει κατάσταση, καταθετήριο κτλ.
create or replace function public.bookings_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.status := 'new';
    new.slip_path := null; new.slip_uploaded_at := null;
    new.admin_notes := null; new.notified := '{}'::jsonb; new.extra_cost := 0; new.trip := '{}'::jsonb;
    new.created_at := now();
    if new.pickup_at < now() then raise exception 'pickup in the past'; end if;
  end if;
  new.code := upper(new.code);
  return new;
end $$;
drop trigger if exists bookings_before_insert on public.bookings;
create trigger bookings_before_insert before insert on public.bookings
  for each row execute function public.bookings_before_insert();
revoke execute on function public.bookings_before_insert() from public, anon, authenticated;

alter table public.bookings enable row level security;
alter table public.admins enable row level security;

drop policy if exists "anyone can book" on public.bookings;
create policy "anyone can book" on public.bookings for insert to anon, authenticated with check (true);
drop policy if exists "admins read" on public.bookings;
create policy "admins read" on public.bookings for select to authenticated using (public.is_admin());
drop policy if exists "admins update" on public.bookings;
create policy "admins update" on public.bookings for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete" on public.bookings;
create policy "admins delete" on public.bookings for delete to authenticated using (public.is_admin());
drop policy if exists "see own admin row" on public.admins;
create policy "see own admin row" on public.admins for select to authenticated using (user_id = auth.uid());

-- Ο πελάτης βλέπει την κράτησή του μόνο με κωδικό + κινητό
create or replace function public.booking_status(p_code text, p_phone text)
returns table (code text, status text, pickup_at timestamptz, from_label text, to_label text, total numeric, deposit numeric, has_slip boolean)
language sql stable security definer set search_path = public as $$
  select b.code, b.status, b.pickup_at, b.from_label, b.to_label, b.total, b.deposit, b.slip_path is not null
  from public.bookings b
  where b.code = upper(trim(p_code))
    and right(regexp_replace(b.phone, '\D', '', 'g'), 10) = right(regexp_replace(p_phone, '\D', '', 'g'), 10)
    and length(regexp_replace(p_phone, '\D', '', 'g')) >= 10;
$$;

-- Σύνδεση ανεβασμένου καταθετηρίου με την κράτηση
create or replace function public.attach_slip(p_code text, p_phone text, p_path text)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_path not like upper(trim(p_code)) || '/%' then return false; end if;
  update public.bookings b
     set slip_path = p_path, slip_uploaded_at = now(),
         status = case when b.status = 'new' then 'slip' else b.status end,
         notified = b.notified - 'slip'
   where b.code = upper(trim(p_code))
     and b.status in ('new','slip')
     and right(regexp_replace(b.phone, '\D', '', 'g'), 10) = right(regexp_replace(p_phone, '\D', '', 'g'), 10);
  get diagnostics n = row_count;
  return n > 0;
end $$;

grant execute on function public.booking_status(text, text) to anon, authenticated;
grant execute on function public.attach_slip(text, text, text) to anon, authenticated;

-- Ρυθμίσεις τιμών (αλλάζουν από την εφαρμογή οδηγού)
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  pricing jsonb not null default '{}'
);
alter table public.settings enable row level security;
drop policy if exists "everyone reads prices" on public.settings;
create policy "everyone reads prices" on public.settings for select to anon, authenticated using (true);
drop policy if exists "admins write prices" on public.settings;
create policy "admins write prices" on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Κόστος οχήματος (πετρέλαιο, πάγια, έκτακτα έξοδα): μόνο για τους διαχειριστές
create table if not exists public.admin_settings (
  id int primary key default 1 check (id = 1),
  costs jsonb not null default '{}'
);
alter table public.admin_settings enable row level security;
drop policy if exists "admins manage costs" on public.admin_settings;
create policy "admins manage costs" on public.admin_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- για βάσεις που φτιάχτηκαν πριν από τη στήλη
alter table public.bookings add column if not exists extra_cost numeric not null default 0 check (extra_cost >= 0 and extra_cost < 100000);
alter table public.bookings add column if not exists trip jsonb not null default '{}';

-- Περιεχόμενο site (φωτογραφίες, εκδρομές, κείμενα, στοιχεία): το βλέπουν όλοι, το αλλάζει μόνο ο οδηγός
create table if not exists public.site_content (
  id int primary key default 1 check (id = 1),
  content jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
drop policy if exists "everyone reads content" on public.site_content;
create policy "everyone reads content" on public.site_content for select to anon, authenticated using (true);
drop policy if exists "admins write content" on public.site_content;
create policy "admins write content" on public.site_content for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Φωτογραφίες του site: δημόσιος φάκελος, ανεβάζει μόνο ο οδηγός
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/jpeg','image/png','image/webp','image/heic','image/heif','image/avif'])
on conflict (id) do nothing;
drop policy if exists "admins upload media" on storage.objects;
create policy "admins upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins change media" on storage.objects;
create policy "admins change media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins delete media" on storage.objects;
create policy "admins delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- Αρχεία καταθετηρίων: ιδιωτικός φάκελος, ο πελάτης μόνο ανεβάζει, μόνο ο οδηγός βλέπει
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('slips', 'slips', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf'])
on conflict (id) do nothing;
drop policy if exists "customers upload slips" on storage.objects;
create policy "customers upload slips" on storage.objects for insert to anon, authenticated with check (bucket_id = 'slips');
drop policy if exists "admins read slips" on storage.objects;
create policy "admins read slips" on storage.objects for select to authenticated using (bucket_id = 'slips' and public.is_admin());

-- Ζωντανές ενημερώσεις στην εφαρμογή οδηγού
do $$ begin
  alter publication supabase_realtime add table public.bookings;
exception when duplicate_object then null; end $$;

-- Ειδοποιήσεις push στο κινητό του οδηγού
create table if not exists public.push_subs (
  endpoint text primary key,
  sub jsonb not null,
  user_id uuid default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "admins manage push" on public.push_subs;
create policy "admins manage push" on public.push_subs for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- Κλειδιά push: χωρίς policies, τα βλέπει μόνο ο server (τα φτιάχνει μόνη της η συνάρτηση notify)
create table if not exists public.push_vapid (
  id int primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null
);
alter table public.push_vapid enable row level security;

-- Η βάση καλεί μόνη της τη συνάρτηση notify για νέα κράτηση και νέο καταθετήριο.
-- ΑΛΛΑΞΤΕ τη διεύθυνση αν στήσετε νέο project.
create extension if not exists pg_net with schema extensions;
create or replace function public.bookings_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare ev text;
begin
  if tg_op = 'INSERT' then ev := 'new';
  elsif new.slip_path is not null and new.slip_path is distinct from old.slip_path then ev := 'slip';
  else return null; end if;
  perform net.http_post(
    url := 'https://ddkbhpqyrqwjzbhlyyev.supabase.co/functions/v1/notify',
    body := jsonb_build_object('id', new.id, 'event', ev),
    headers := '{"Content-Type":"application/json"}'::jsonb);
  return null;
end $$;
revoke execute on function public.bookings_notify() from public, anon, authenticated;
drop trigger if exists bookings_notify on public.bookings;
create trigger bookings_notify after insert or update of slip_path on public.bookings
  for each row execute function public.bookings_notify();

-- Email διαχειριστών: γίνονται αυτόματα διαχειριστές όταν φτιαχτεί ο λογαριασμός τους
-- και παίρνουν τα email ειδοποιήσεων.
create table if not exists public.admin_emails (
  email text primary key check (email = lower(email))
);
alter table public.admin_emails enable row level security;
drop policy if exists "admins read admin emails" on public.admin_emails;
create policy "admins read admin emails" on public.admin_emails for select to authenticated using (public.is_admin());
-- Βάλτε εδώ τα email των διαχειριστών, με μικρά γράμματα:
insert into public.admin_emails (email) values ('email-1@example.com'), ('email-2@example.com') on conflict do nothing;
create or replace function public.grant_admin_by_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and exists (select 1 from public.admin_emails where email = lower(new.email)) then
    insert into public.admins (user_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.grant_admin_by_email() from public, anon, authenticated;
drop trigger if exists grant_admin_by_email on auth.users;
create trigger grant_admin_by_email after insert or update of email_confirmed_at, email on auth.users
  for each row execute function public.grant_admin_by_email();
insert into public.admins (user_id)
  select u.id from auth.users u join public.admin_emails a on a.email = lower(u.email) where u.email_confirmed_at is not null
  on conflict do nothing;

-- ΤΕΛΟΣ. Οι διαχειριστές: Authentication > Users > Add user με ένα από τα παραπάνω email
-- και «Auto Confirm User». Γίνονται διαχειριστές αυτόματα.
