-- Prenotazioni (RSVP) — one row per guest.
--
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
--
-- Security model:
--   * The website uses the public (publishable / anon) key: it may ONLY insert.
--   * Nobody can read, change or delete rows through the website key:
--     no SELECT / UPDATE / DELETE policy exists for anon.
--   * The couple will read the data from the Supabase dashboard (and later
--     from an admin page with login).
--   * Every rule the form checks is enforced here as well, so a request
--     crafted by hand cannot store invalid or oversized data.

create table if not exists public.prenotazioni (
  id               uuid primary key default gen_random_uuid(),
  creata_il        timestamptz not null default now(),
  nome             text not null,
  cognome          text not null,
  telefono         text,
  email            text,
  note             text,
  consenso_privacy boolean not null,

  constraint prenotazioni_nome_len      check (char_length(btrim(nome)) between 1 and 60),
  constraint prenotazioni_cognome_len   check (char_length(btrim(cognome)) between 1 and 60),
  constraint prenotazioni_telefono_fmt  check (telefono is null or telefono ~ '^\+?[0-9]{6,15}$'),
  constraint prenotazioni_email_fmt     check (email is null or (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$')),
  constraint prenotazioni_note_len      check (note is null or char_length(note) <= 1000),
  constraint prenotazioni_contatto      check (telefono is not null or email is not null),
  constraint prenotazioni_consenso      check (consenso_privacy)
);

comment on table public.prenotazioni is 'Conferme di presenza dal sito (una riga per ospite).';

alter table public.prenotazioni enable row level security;

-- Table privileges: the website key may only insert the form columns.
revoke all on table public.prenotazioni from anon, authenticated;
grant insert (nome, cognome, telefono, email, note, consenso_privacy)
  on table public.prenotazioni to anon;

drop policy if exists "Il sito puo solo inserire prenotazioni" on public.prenotazioni;
create policy "Il sito puo solo inserire prenotazioni"
  on public.prenotazioni
  for insert
  to anon
  with check (true);
