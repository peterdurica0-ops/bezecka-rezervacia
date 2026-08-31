-- ═══════════════════════════════════════════════════════════════
--  Rezervácie – bežecké konzultácie
--  Spusti tento skript v Supabase → SQL Editor → New query → Run.
-- ═══════════════════════════════════════════════════════════════

create table if not exists public.slots (
  id             uuid primary key default gen_random_uuid(),
  date           date        not null,
  time           text        not null,               -- "17:00"
  duration       int         not null default 45,
  note           text        default '',
  status         text        not null default 'free', -- 'free' | 'booked'
  client_name    text,
  client_contact text,
  client_note    text,
  booked_at      timestamptz,
  created_at     timestamptz default now()
);

create index if not exists slots_date_idx on public.slots (date, time);

-- Zapneme Row Level Security a NEVYTVORÍME žiadne verejné politiky.
-- Vďaka tomu sa k tabuľke NEDÁ dostať cez verejný (anon) kľúč.
-- Aplikácia pristupuje k dátam iba cez server (service_role kľúč),
-- ktorý RLS obchádza. Cudzie rezervácie tak nikto neprečíta.
alter table public.slots enable row level security;
