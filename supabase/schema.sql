-- F1 hub: Supabase schema (project: f1-hub, ffmnpbdzriimujzwgoym). Applied as migrations; kept here for reference.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- Curated: teams, car parts and engine detail (seeded from the aero and engine atlas)
create table public.teams (id text primary key, name text not null, engine text, colour text,
  points int, wins int, poles int, position int, summary text);
create table public.elements (id text primary key, name text, sort int, what text, lap_time text, rules_2027 text, ferrari_2027 text);
create table public.tech (team_id text references public.teams(id), element text, detail text, short text, primary key (team_id, element));
create table public.engines (id text primary key, name text, colour text, teams text, fia_rank int, band text, summary text, parts jsonb);
create table public.upgrades (id bigserial primary key, meeting_key int references public.meetings(meeting_key),
  team_id text references public.teams(id), component text, reason text, source text);
create table public.notes (id bigserial primary key, scope text, ref text, title text, body text, source text, created_at timestamptz default now());

-- Timing: loaded by the ingest Edge Function from OpenF1
create table public.drivers (driver_number int not null, season int not null default 2026, full_name text, acronym text,
  team_id text references public.teams(id), points int, position int, primary key (season, driver_number));
create table public.meetings (meeting_key int primary key, season int not null, round int, name text, country text,
  circuit text, date_start date, track_type text, notes text);
create table public.sessions (session_key int primary key, meeting_key int references public.meetings(meeting_key),
  name text, type text, date_start timestamptz, ingested_at timestamptz);
create table public.session_drivers (session_key int references public.sessions(session_key), driver_number int,
  team_id text references public.teams(id), primary key (session_key, driver_number));
create table public.results (session_key int references public.sessions(session_key), driver_number int, position int,
  points numeric, status text, gap text, grid int, primary key (session_key, driver_number));
create table public.laps (session_key int references public.sessions(session_key), driver_number int, lap_number int,
  lap_duration numeric, s1 numeric, s2 numeric, s3 numeric, speed_trap int, is_pit_out boolean,
  primary key (session_key, driver_number, lap_number));
create table public.stints (session_key int references public.sessions(session_key), driver_number int, stint_number int,
  compound text, lap_start int, lap_end int, tyre_age_start int, primary key (session_key, driver_number, stint_number));
create table public.pace (meeting_key int references public.meetings(meeting_key), team_id text references public.teams(id),
  kind text not null check (kind in ('race','quali')), gap_s numeric, gap_pct numeric, source text, primary key (meeting_key, team_id, kind));

-- Clean-lap pace per driver per session: no pit-out laps, within 107% of the driver's median lap.
create or replace view public.session_pace with (security_invoker = on) as
with m as (select session_key, driver_number, percentile_cont(0.5) within group (order by lap_duration) as med
  from public.laps where lap_duration is not null and not is_pit_out group by 1,2),
c as (select la.session_key, la.driver_number, la.lap_duration from public.laps la join m using (session_key, driver_number)
  where la.lap_duration is not null and not la.is_pit_out and la.lap_duration <= m.med*1.07)
select session_key, driver_number, count(*) as clean_laps, round(avg(lap_duration)::numeric,3) as avg_clean,
  round(min(lap_duration)::numeric,3) as best_lap from c group by 1,2;

-- Every table is public to read; only the service role (server-side ingest) writes.
-- (RLS enabled on each table with a "public read" select policy for anon and authenticated.)
