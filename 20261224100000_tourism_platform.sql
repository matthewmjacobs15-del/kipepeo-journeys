create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index if not exists admin_users_single_account_idx
  on public.admin_users ((true));

create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  category text not null,
  description text not null default '',
  duration_days integer not null check (duration_days > 0),
  destinations text[] not null default '{}',
  price_usd numeric(10, 2) not null check (price_usd between 700 and 800),
  image_url text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.accommodations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  region text not null,
  accommodation_type text not null default 'Lodge',
  description text not null default '',
  amenities text[] not null default '{}',
  price_from_usd numeric(10, 2) check (price_from_usd is null or price_from_usd >= 0),
  image_url text not null default '',
  website_url text not null default '',
  is_sample boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.departures (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages (id) on delete restrict,
  starts_on date not null,
  ends_on date not null,
  capacity integer not null check (capacity > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  unique (package_id, starts_on)
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  tx_ref text not null unique,
  package_id uuid not null references public.packages (id) on delete restrict,
  departure_id uuid not null references public.departures (id) on delete restrict,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null default '',
  travelers integer not null check (travelers between 1 and 10),
  unit_price_usd numeric(10, 2) not null check (unit_price_usd > 0),
  total_usd numeric(10, 2) not null check (total_usd > 0),
  currency text not null default 'USD' check (currency = 'USD'),
  status text not null default 'payment_pending'
    check (status in ('payment_pending', 'confirmed', 'expired', 'payment_review', 'cancelled')),
  payment_transaction_id text unique,
  hold_expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_departure_status_idx
  on public.bookings (departure_id, status, hold_expires_at);
create index if not exists bookings_created_at_idx
  on public.bookings (created_at desc);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null default '',
  country text not null default '',
  destination text not null default '',
  travel_style text not null default '',
  preferred_date date,
  travelers text not null default '',
  message text not null default '',
  status text not null default 'new' check (status in ('new', 'in_progress', 'replied', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists enquiries_created_at_idx
  on public.enquiries (created_at desc);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  media_type text not null check (media_type in ('image', 'video')),
  title text not null,
  caption text not null default '',
  storage_path text not null default '',
  external_url text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (storage_path <> '' or external_url <> '')
);

create table if not exists public.site_content (
  content_key text primary key check (content_key ~ '^[a-z0-9_-]+$'),
  title text not null default '',
  body text not null default '',
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'packages',
    'accommodations',
    'departures',
    'bookings',
    'enquiries',
    'gallery_items',
    'site_content'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name
    );
  end loop;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admin_users enable row level security;
alter table public.packages enable row level security;
alter table public.accommodations enable row level security;
alter table public.departures enable row level security;
alter table public.bookings enable row level security;
alter table public.enquiries enable row level security;
alter table public.gallery_items enable row level security;
alter table public.site_content enable row level security;

revoke all on table public.admin_users from anon, authenticated;
revoke all on table public.packages from anon, authenticated;
revoke all on table public.accommodations from anon, authenticated;
revoke all on table public.departures from anon, authenticated;
revoke all on table public.bookings from anon, authenticated;
revoke all on table public.enquiries from anon, authenticated;
revoke all on table public.gallery_items from anon, authenticated;
revoke all on table public.site_content from anon, authenticated;

grant select on table public.packages to anon, authenticated;
grant insert, update, delete on table public.packages to authenticated;
grant select on table public.accommodations to anon, authenticated;
grant insert, update, delete on table public.accommodations to authenticated;
grant select, insert, update, delete on table public.departures to authenticated;
grant select, update on table public.bookings to authenticated;
grant select, update on table public.enquiries to authenticated;
grant select on table public.gallery_items to anon, authenticated;
grant insert, update, delete on table public.gallery_items to authenticated;
grant select on table public.site_content to anon, authenticated;
grant insert, update, delete on table public.site_content to authenticated;

create policy "Public can read active packages"
on public.packages for select
to anon, authenticated
using (is_active or (select public.is_admin()));

create policy "Admins manage packages"
on public.packages for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Public can read active accommodations"
on public.accommodations for select
to anon, authenticated
using (is_active or (select public.is_admin()));

create policy "Admins manage accommodations"
on public.accommodations for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Admins manage departures"
on public.departures for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create or replace function public.admin_set_departure_capacity(
  p_departure_id uuid,
  p_capacity integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_departure public.departures%rowtype;
  v_occupied integer;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;
  if p_capacity is null or p_capacity < 1 then
    raise exception 'Seat capacity must be a positive whole number';
  end if;

  select * into v_departure
  from public.departures
  where id = p_departure_id
  for update;
  if not found then
    raise exception 'Departure was not found';
  end if;

  select coalesce(sum(travelers), 0)::integer into v_occupied
  from public.bookings
  where departure_id = p_departure_id
    and (
      status = 'confirmed'
      or (status = 'payment_pending' and hold_expires_at > now())
    );

  if p_capacity < v_occupied then
    raise exception 'Capacity cannot be lower than confirmed bookings and active holds';
  end if;

  update public.departures
  set capacity = p_capacity
  where id = p_departure_id;
end;
$$;

revoke all on function public.admin_set_departure_capacity(uuid, integer) from public, anon;
grant execute on function public.admin_set_departure_capacity(uuid, integer) to authenticated;

create policy "Admins read bookings"
on public.bookings for select
to authenticated
using ((select public.is_admin()));

create policy "Admins update bookings"
on public.bookings for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Admins read enquiries"
on public.enquiries for select
to authenticated
using ((select public.is_admin()));

create policy "Admins update enquiries"
on public.enquiries for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Public can read active gallery items"
on public.gallery_items for select
to anon, authenticated
using (is_active or (select public.is_admin()));

create policy "Admins manage gallery items"
on public.gallery_items for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Public can read active site content"
on public.site_content for select
to anon, authenticated
using (is_active or (select public.is_admin()));

create policy "Admins manage site content"
on public.site_content for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create or replace function public.get_public_departures(p_package_slug text)
returns table (
  departure_id uuid,
  starts_on date,
  ends_on date,
  seats_remaining integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    d.id,
    d.starts_on,
    d.ends_on,
    greatest(
      d.capacity - coalesce((
        select sum(b.travelers)::integer
        from public.bookings b
        where b.departure_id = d.id
          and (
            b.status = 'confirmed'
            or (b.status = 'payment_pending' and b.hold_expires_at > now())
          )
      ), 0),
      0
    ) as seats_remaining
  from public.departures d
  join public.packages p on p.id = d.package_id
  where p.slug = p_package_slug
    and p.is_active
    and d.is_active
    and d.starts_on >= current_date
    and d.capacity > coalesce((
      select sum(b.travelers)::integer
      from public.bookings b
      where b.departure_id = d.id
        and (
          b.status = 'confirmed'
          or (b.status = 'payment_pending' and b.hold_expires_at > now())
        )
    ), 0)
  order by d.starts_on;
$$;

revoke all on function public.get_public_departures(text) from public;
grant execute on function public.get_public_departures(text) to anon, authenticated;

create or replace function public.reserve_booking(
  p_package_slug text,
  p_departure_id uuid,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_travelers integer,
  p_tx_ref text
)
returns table (
  booking_id uuid,
  booking_tx_ref text,
  package_name text,
  amount numeric,
  currency text,
  hold_expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_package public.packages%rowtype;
  v_departure public.departures%rowtype;
  v_booked integer;
  v_booking_id uuid;
  v_expires_at timestamptz;
begin
  if p_travelers < 1 or p_travelers > 10 then
    raise exception 'Choose between 1 and 10 travelers';
  end if;
  if length(trim(coalesce(p_customer_name, ''))) < 2 or length(p_customer_name) > 120 then
    raise exception 'Enter a valid name';
  end if;
  if length(trim(coalesce(p_customer_email, ''))) > 254
     or p_customer_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then
    raise exception 'Enter a valid email address';
  end if;
  if length(coalesce(p_customer_phone, '')) > 40 then
    raise exception 'Phone number is too long';
  end if;
  if p_tx_ref !~ '^KJ-[0-9a-f-]{36}$' then
    raise exception 'Invalid booking reference';
  end if;

  select * into v_package
  from public.packages
  where slug = p_package_slug and is_active;

  if not found then
    raise exception 'This journey is not available';
  end if;

  select * into v_departure
  from public.departures
  where id = p_departure_id
    and package_id = v_package.id
    and is_active
    and starts_on >= current_date
  for update;

  if not found then
    raise exception 'This departure is no longer available';
  end if;

  update public.bookings
  set status = 'expired'
  where departure_id = v_departure.id
    and status = 'payment_pending'
    and hold_expires_at <= now();

  select coalesce(sum(travelers), 0)::integer into v_booked
  from public.bookings
  where departure_id = v_departure.id
    and (
      status = 'confirmed'
      or (status = 'payment_pending' and hold_expires_at > now())
    );

  if v_departure.capacity - v_booked < p_travelers then
    raise exception 'Not enough seats remain for this departure';
  end if;

  v_expires_at := now() + interval '20 minutes';
  insert into public.bookings (
    tx_ref,
    package_id,
    departure_id,
    customer_name,
    customer_email,
    customer_phone,
    travelers,
    unit_price_usd,
    total_usd,
    hold_expires_at
  )
  values (
    p_tx_ref,
    v_package.id,
    v_departure.id,
    trim(p_customer_name),
    lower(trim(p_customer_email)),
    trim(coalesce(p_customer_phone, '')),
    p_travelers,
    v_package.price_usd,
    v_package.price_usd * p_travelers,
    v_expires_at
  )
  returning id into v_booking_id;

  return query
  select v_booking_id, p_tx_ref, v_package.name,
    v_package.price_usd * p_travelers, 'USD'::text, v_expires_at;
end;
$$;

revoke all on function public.reserve_booking(text, uuid, text, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.reserve_booking(text, uuid, text, text, text, integer, text) to service_role;

create or replace function public.release_booking(p_tx_ref text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.bookings
  set status = 'cancelled'
  where tx_ref = p_tx_ref and status = 'payment_pending';
  return found;
end;
$$;

revoke all on function public.release_booking(text) from public, anon, authenticated;
grant execute on function public.release_booking(text) to service_role;

create or replace function public.confirm_booking_payment(
  p_tx_ref text,
  p_transaction_id text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
  v_departure public.departures%rowtype;
  v_booking_id uuid;
  v_departure_id uuid;
  v_booked integer;
  v_new_status text;
begin
  select id, departure_id into v_booking_id, v_departure_id
  from public.bookings
  where tx_ref = p_tx_ref;

  if not found then
    raise exception 'Booking reference not found';
  end if;

  select * into v_departure
  from public.departures
  where id = v_departure_id
  for update;

  select * into v_booking
  from public.bookings
  where id = v_booking_id
  for update;

  if v_booking.status = 'confirmed' then
    return 'confirmed';
  end if;
  if v_booking.status not in ('payment_pending', 'expired', 'payment_review', 'cancelled') then
    return v_booking.status;
  end if;

  select coalesce(sum(travelers), 0)::integer into v_booked
  from public.bookings
  where departure_id = v_booking.departure_id
    and id <> v_booking.id
    and (
      status = 'confirmed'
      or (status = 'payment_pending' and hold_expires_at > now())
    );

  if v_departure.capacity - v_booked >= v_booking.travelers then
    v_new_status := 'confirmed';
  else
    v_new_status := 'payment_review';
  end if;

  update public.bookings
  set status = v_new_status,
      payment_transaction_id = coalesce(payment_transaction_id, p_transaction_id)
  where id = v_booking.id;

  return v_new_status;
end;
$$;

revoke all on function public.confirm_booking_payment(text, text) from public, anon, authenticated;
grant execute on function public.confirm_booking_payment(text, text) to service_role;

insert into public.packages (slug, name, category, description, duration_days, destinations, price_usd, image_url)
values
  ('serengeti', 'Wild heart of Tanzania', 'Wildlife safari', 'Follow the plains across Serengeti and Ngorongoro with a local guide.', 6, array['Serengeti', 'Ngorongoro'], 750, 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=85'),
  ('kilimanjaro', 'Above the clouds', 'Mountain trek', 'A guided Lemosho route climb with a steady ascent and mountain crew.', 8, array['Kilimanjaro'], 800, 'https://images.unsplash.com/photo-1609198092458-38a293c7ac4b?auto=format&fit=crop&w=900&q=85'),
  ('zanzibar', 'Salt air & slow days', 'Island escape', 'Stone Town, Swahili flavours and time to unwind by the Indian Ocean.', 5, array['Zanzibar'], 700, 'https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=900&q=85'),
  ('tarangire', 'Little explorers, big skies', 'Family safari', 'A relaxed family safari through Tarangire and Lake Manyara.', 4, array['Tarangire', 'Lake Manyara'], 750, 'https://images.unsplash.com/photo-1535338454770-8be927b5a00b?auto=format&fit=crop&w=900&q=85'),
  ('ngorongoro', 'The northern circuit, unrushed', 'Private safari', 'A private trip through Tarangire, Ngorongoro and the Serengeti.', 7, array['Tarangire', 'Ngorongoro', 'Serengeti'], 800, 'https://images.unsplash.com/photo-1534177616072-ef7dc120449d?auto=format&fit=crop&w=900&q=85'),
  ('honeymoon', 'Wild places, just us', 'Safari & beach', 'A private safari paired with a slow island stay in Zanzibar.', 10, array['Serengeti', 'Ngorongoro', 'Zanzibar'], 800, 'https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=900&q=85')
on conflict (slug) do nothing;

insert into public.accommodations (slug, name, region, accommodation_type, description, amenities, price_from_usd, image_url, is_sample)
values
  ('sample-arusha-garden-lodge', 'Sample Arusha Garden Lodge', 'Arusha', 'Lodge', 'Illustrative locally styled base for arriving, resting and preparing for a northern circuit trip.', array['Garden', 'Breakfast', 'Airport transfers on request'], 85, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=85', true),
  ('sample-serengeti-tented-camp', 'Sample Serengeti Tented Camp', 'Serengeti', 'Tented camp', 'Illustrative canvas camp close to the open plains. Replace with a real partner property and verified rate.', array['Safari access', 'Meals', 'Guided game drives nearby'], 210, 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1000&q=85', true),
  ('sample-zanzibar-shore-stay', 'Sample Zanzibar Shore Stay', 'Zanzibar', 'Beach stay', 'Illustrative island stay for a few slower days after safari. Property and seasonal rates are placeholders.', array['Beach access', 'Breakfast', 'Stone Town excursions nearby'], 120, 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1000&q=85', true)
on conflict (slug) do nothing;

insert into public.site_content (content_key, title, body)
values
  ('contact_email', 'Contact email', 'hello@kipepeojourneys.example'),
  ('contact_phone', 'Contact phone', '+255 700 000 000'),
  ('office_location', 'Office location', 'Arusha, Tanzania — replace with the business address.'),
  ('home_hero_copy', 'Homepage hero copy', 'From the first light over the Serengeti to the last glow on Zanzibar, discover Tanzania at your own pace.'),
  ('home_featured_destination_copy', 'Featured destination copy', 'Endless grasslands, ancient rhythms and the Great Migration. But the Serengeti is more than a spectacle — it is a place that stays with you long after you have left.'),
  ('home_why_copy', 'Homepage about copy', 'We are Tanzanians who believe the best journeys are the ones that mean something — to you, to the people you meet and to the places you explore.'),
  ('about_company_intro', 'Company introduction', 'Kipepeo means butterfly in Swahili — a small reminder that the best journeys change us. We are a locally owned Tanzania travel company, built by people who grew up with these landscapes and want to share them with care.'),
  ('about_company_detail', 'Company profile', 'From our home base in Arusha, we bring together local guides, community-owned camps and thoughtful trip planning to help you experience the country beyond the postcard. The details are yours to decide. The welcome is ours.')
on conflict (content_key) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read site media" on storage.objects;
drop policy if exists "Admins upload site media" on storage.objects;
drop policy if exists "Admins update site media" on storage.objects;
drop policy if exists "Admins delete site media" on storage.objects;

create policy "Public can read site media"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'site-media');

create policy "Admins upload site media"
on storage.objects for insert
to authenticated
with check (bucket_id = 'site-media' and (select public.is_admin()));

create policy "Admins update site media"
on storage.objects for update
to authenticated
using (bucket_id = 'site-media' and (select public.is_admin()))
with check (bucket_id = 'site-media' and (select public.is_admin()));

create policy "Admins delete site media"
on storage.objects for delete
to authenticated
using (bucket_id = 'site-media' and (select public.is_admin()));
