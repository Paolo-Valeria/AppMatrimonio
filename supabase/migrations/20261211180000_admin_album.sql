-- Admin area + shared album.
--
-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- (Supabase warns about "destructive operations" because of the
--  `revoke` / `drop policy if exists` lines: they only reset permissions.)
--
-- Security model:
--   * Admins are Supabase Auth users listed in public.admins.
--     Passwords live (hashed) in Supabase Auth, never in the website code.
--   * Guests (website key, role anon) may:
--       - upload photos/videos into the private "album" bucket,
--       - register each upload as "da_approvare",
--       - see ONLY approved items.
--   * Admins (role authenticated + listed in public.admins) may read the
--     bookings and approve / reject / remove / delete album items.

-- ---------------------------------------------------------------- admins

create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  creato_il  timestamptz not null default now()
);

alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated;
grant select on table public.admins to authenticated;

drop policy if exists "Ogni admin vede la propria riga" on public.admins;
create policy "Ogni admin vede la propria riga"
  on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- True when the logged-in user is an admin. Security definer: it can read
-- public.admins whatever the caller's permissions.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------- prenotazioni

grant select on table public.prenotazioni to authenticated;

drop policy if exists "Gli admin leggono le prenotazioni" on public.prenotazioni;
create policy "Gli admin leggono le prenotazioni"
  on public.prenotazioni for select to authenticated
  using ((select public.is_admin()));

-- ----------------------------------------------------------------- album

create table if not exists public.album_media (
  id              uuid primary key default gen_random_uuid(),
  caricato_il     timestamptz not null default now(),
  stato           text not null default 'da_approvare',
  revisionato_il  timestamptz,
  tipo            text not null,
  percorso        text not null unique,
  anteprima       text unique,
  mime            text not null,
  byte            bigint not null,
  larghezza       integer,
  altezza         integer,

  constraint album_media_stato      check (stato in ('da_approvare', 'approvata', 'rifiutata')),
  constraint album_media_tipo       check (tipo in ('foto', 'video')),
  constraint album_media_percorso   check (percorso ~ '^originali/[0-9a-f-]{36}\.[a-z0-9]{2,5}$'),
  constraint album_media_anteprima  check (anteprima is null or anteprima ~ '^anteprime/[0-9a-f-]{36}\.(webp|jpg)$'),
  constraint album_media_mime       check (mime ~ '^(image|video)/[a-z0-9.+-]+$'),
  constraint album_media_byte       check (byte between 1 and 52428800),
  constraint album_media_larghezza  check (larghezza is null or larghezza between 1 and 20000),
  constraint album_media_altezza    check (altezza is null or altezza between 1 and 20000)
);

create index if not exists album_media_stato_data on public.album_media (stato, caricato_il desc);

comment on table public.album_media is 'Foto e video caricati dagli ospiti; visibili sul sito solo se approvati.';

alter table public.album_media enable row level security;
revoke all on table public.album_media from anon, authenticated;

-- Guests: register an upload (always "da_approvare": stato is not insertable).
grant insert (tipo, percorso, anteprima, mime, byte, larghezza, altezza)
  on table public.album_media to anon;
-- Guests: read the approved items (only the columns the gallery needs).
grant select (id, caricato_il, tipo, percorso, anteprima, larghezza, altezza)
  on table public.album_media to anon;

drop policy if exists "Gli ospiti caricano in attesa di approvazione" on public.album_media;
create policy "Gli ospiti caricano in attesa di approvazione"
  on public.album_media for insert to anon
  with check (true);

drop policy if exists "Gli ospiti vedono solo le foto approvate" on public.album_media;
create policy "Gli ospiti vedono solo le foto approvate"
  on public.album_media for select to anon
  using (stato = 'approvata');

-- Admins: everything.
grant select, delete on table public.album_media to authenticated;
grant update (stato, revisionato_il) on table public.album_media to authenticated;

drop policy if exists "Gli admin vedono tutto l'album" on public.album_media;
create policy "Gli admin vedono tutto l'album"
  on public.album_media for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Gli admin approvano e rifiutano" on public.album_media;
create policy "Gli admin approvano e rifiutano"
  on public.album_media for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Gli admin eliminano" on public.album_media;
create policy "Gli admin eliminano"
  on public.album_media for delete to authenticated
  using ((select public.is_admin()));

-- --------------------------------------------------------------- storage

-- Private bucket: files are served through short-lived signed links only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'album', 'album', false, 52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/gif',
        'video/mp4', 'video/quicktime', 'video/webm']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Album: gli ospiti caricano" on storage.objects;
create policy "Album: gli ospiti caricano"
  on storage.objects for insert to anon
  with check (
    bucket_id = 'album'
    and name ~ '^(originali/[0-9a-f-]{36}\.[a-z0-9]{2,5}|anteprime/[0-9a-f-]{36}\.(webp|jpg))$'
  );

-- Guests can open a file only if it belongs to an approved item
-- (album_media's own policy already hides everything else from anon).
drop policy if exists "Album: gli ospiti vedono i file approvati" on storage.objects;
create policy "Album: gli ospiti vedono i file approvati"
  on storage.objects for select to anon
  using (
    bucket_id = 'album'
    and exists (
      select 1 from public.album_media m
      where m.percorso = storage.objects.name or m.anteprima = storage.objects.name
    )
  );

drop policy if exists "Album: gli admin vedono tutto" on storage.objects;
create policy "Album: gli admin vedono tutto"
  on storage.objects for select to authenticated
  using (bucket_id = 'album' and (select public.is_admin()));

drop policy if exists "Album: gli admin eliminano" on storage.objects;
create policy "Album: gli admin eliminano"
  on storage.objects for delete to authenticated
  using (bucket_id = 'album' and (select public.is_admin()));
