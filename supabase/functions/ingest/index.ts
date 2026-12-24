// F1 hub: timing-data ingest from the OpenF1 API (https://openf1.org) into this project's tables.
// Runs server-side on Supabase (deployed with the owner's approval, Dec 2026).
//
// Calls (POST, header x-ingest-key: the key in private.config, read via public.ingest_key()):
//   {"action":"meetings","year":2026}  -> loads meetings and their sessions
//   {"action":"session","session_key":N} -> loads drivers, results, grid, laps and stints for one session
//   {"action":"next"}                  -> loads the next session not yet ingested (used by the schedule)
//   {"action":"trace","session_key":N} -> stores position+speed traces of the top 3 qualifiers' fastest laps
//   {"action":"nexttrace"}             -> traces the next qualifying session not yet traced (used by the schedule)
// Seasons before 2026 load qualifying and race only, for track history.
import { createClient } from "jsr:@supabase/supabase-js@2";

const API = "https://api.openf1.org/v1";
const KEEP = ["Qualifying", "Sprint Qualifying", "Sprint Shootout", "Sprint", "Race", "Practice 1", "Practice 2", "Practice 3"];
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// OpenF1's free tier is rate limited, so space calls out and back off on 429.
async function get(path: string): Promise<any[]> {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(API + path);
    if (r.status === 429) { await sleep(3000 * (i + 1)); continue; }
    if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
    await sleep(700);
    return await r.json();
  }
  throw new Error(`${path}: rate limited`);
}

function teamId(name = ""): string | null {
  const n = name.toLowerCase();
  if (n.includes("mclaren")) return "mcl";
  if (n.includes("racing bulls") || n === "rb" || n.includes("visa") || n.includes("alphatauri") || n.includes("rb f1")) return "rb";
  if (n.includes("red bull")) return "rbr";
  if (n.includes("mercedes")) return "mer";
  if (n.includes("ferrari")) return "fer";
  if (n.includes("alpine")) return "alp";
  if (n.includes("haas")) return "has";
  if (n.includes("audi") || n.includes("sauber") || n.includes("alfa romeo")) return "aud";
  if (n.includes("williams")) return "wil";
  if (n.includes("aston")) return "ast";
  if (n.includes("cadillac")) return "cad";
  return null;
}

async function upsert(table: string, rows: any[], onConflict: string) {
  for (let i = 0; i < rows.length; i += 1000) {
    const { error } = await db.from(table).upsert(rows.slice(i, i + 1000), { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

async function meetings(year: number) {
  const ms = (await get(`/meetings?year=${year}`)).filter((m) => !/test/i.test(m.meeting_name));
  ms.sort((a, b) => a.date_start.localeCompare(b.date_start));
  await upsert("meetings", ms.map((m, i) => ({
    meeting_key: m.meeting_key, season: year, round: i + 1, name: m.meeting_name,
    country: m.country_name, circuit: m.circuit_short_name, circuit_key: m.circuit_key, date_start: m.date_start.slice(0, 10),
  })), "meeting_key");
  const keep = year >= 2026 ? KEEP : ["Qualifying", "Race"];
  const ss = (await get(`/sessions?year=${year}`)).filter((s) => keep.includes(s.session_name) && ms.some((m) => m.meeting_key === s.meeting_key));
  await upsert("sessions", ss.map((s) => ({
    session_key: s.session_key, meeting_key: s.meeting_key, name: s.session_name,
    type: s.session_type, date_start: s.date_start,
  })), "session_key");
  return { meetings: ms.length, sessions: ss.length };
}

async function seasonOf(key: number): Promise<number> {
  const { data: s } = await db.from("sessions").select("meeting_key").eq("session_key", key).single();
  const { data: m } = await db.from("meetings").select("season").eq("meeting_key", s!.meeting_key).single();
  return m?.season ?? 2026;
}

async function session(key: number) {
  const season = await seasonOf(key);
  const drivers = await get(`/drivers?session_key=${key}`);
  if (drivers.length) {
    await upsert("drivers", drivers.map((d) => ({
      season, driver_number: d.driver_number, full_name: d.full_name,
      acronym: d.name_acronym, team_id: teamId(d.team_name),
    })), "season,driver_number");
  }
  if (drivers.length) {
    await upsert("session_drivers", drivers.map((d) => ({
      session_key: key, driver_number: d.driver_number, team_id: teamId(d.team_name),
    })), "session_key,driver_number");
  }
  const res = await get(`/session_result?session_key=${key}`);
  const grid = await get(`/starting_grid?session_key=${key}`).catch(() => []);
  const g = new Map(grid.map((x: any) => [x.driver_number, x.position]));
  if (res.length) {
    await upsert("results", res.map((r) => ({
      session_key: key, driver_number: r.driver_number, position: r.position ?? null,
      points: r.points ?? null, gap: r.gap_to_leader == null ? null : String(r.gap_to_leader),
      status: r.dnf ? "DNF" : r.dns ? "DNS" : r.dsq ? "DSQ" : "Finished", grid: g.get(r.driver_number) ?? null,
    })), "session_key,driver_number");
  }
  const laps = await get(`/laps?session_key=${key}`);
  await upsert("laps", laps.filter((l) => l.lap_number != null).map((l) => ({
    session_key: key, driver_number: l.driver_number, lap_number: l.lap_number,
    lap_duration: l.lap_duration, s1: l.duration_sector_1, s2: l.duration_sector_2, s3: l.duration_sector_3,
    speed_trap: l.st_speed, is_pit_out: !!l.is_pit_out_lap,
  })), "session_key,driver_number,lap_number");
  const stints = await get(`/stints?session_key=${key}`);
  await upsert("stints", stints.map((s) => ({
    session_key: key, driver_number: s.driver_number, stint_number: s.stint_number, compound: s.compound,
    lap_start: s.lap_start, lap_end: s.lap_end, tyre_age_start: s.tyre_age_at_start,
  })), "session_key,driver_number,stint_number");
  await db.from("sessions").update({ ingested_at: new Date().toISOString() }).eq("session_key", key);
  return { session_key: key, drivers: drivers.length, results: res.length, laps: laps.length, stints: stints.length };
}

const enc = encodeURIComponent;
// One lap's car positions (x, y in metres on OpenF1's circuit grid) joined to speed, for layout and racing lines.
async function trace(key: number) {
  const { data: top } = await db.from("results").select("driver_number,position").eq("session_key", key).not("position", "is", null).order("position").limit(3);
  let n = 0;
  for (const r of top ?? []) {
    const { data: best } = await db.from("laps").select("lap_number,lap_duration,s1,s2,s3").eq("session_key", key).eq("driver_number", r.driver_number)
      .not("lap_duration", "is", null).order("lap_duration").limit(1);
    if (!best?.length) continue;
    const L = best[0];
    const meta = await get(`/laps?session_key=${key}&driver_number=${r.driver_number}&lap_number=${L.lap_number}`);
    if (!meta[0]?.date_start) continue;
    const t0 = new Date(meta[0].date_start).getTime(), t1 = t0 + Number(L.lap_duration) * 1000;
    const a = new Date(t0 - 300).toISOString(), b = new Date(t1 + 300).toISOString();
    const win = `session_key=${key}&driver_number=${r.driver_number}&date${enc(">")}=${enc(a)}&date${enc("<")}=${enc(b)}`;
    const loc = (await get(`/location?${win}`)).filter((p) => p.x || p.y);
    const cd = await get(`/car_data?${win}`);
    if (loc.length < 50) continue;
    const ct = cd.map((c) => new Date(c.date).getTime());
    let j = 0;
    const pts = loc.map((p) => {
      const t = new Date(p.date).getTime();
      while (j < ct.length - 1 && Math.abs(ct[j + 1] - t) <= Math.abs(ct[j] - t)) j++;
      const c = cd[j] ?? {};
      return [Math.round(p.x), Math.round(p.y), c.speed ?? null, Math.round((t - t0)) / 1000, c.throttle ?? null, c.brake ? 1 : 0, c.n_gear ?? null];
    });
    await upsert("traces", [{ session_key: key, driver_number: r.driver_number, lap_number: L.lap_number, lap_time: L.lap_duration, s1: L.s1, s2: L.s2, s3: L.s3, pts }], "session_key,driver_number");
    n++;
  }
  await db.from("sessions").update({ traced_at: new Date().toISOString() }).eq("session_key", key);
  return { session_key: key, traces: n };
}

Deno.serve(async (req) => {
  const { data: key } = await db.rpc("ingest_key");
  if (!key || req.headers.get("x-ingest-key") !== key) return new Response("forbidden", { status: 403 });
  try {
    const body = await req.json().catch(() => ({}));
    let out: unknown;
    if (body.action === "meetings") out = await meetings(body.year ?? 2026);
    else if (body.action === "session") out = await session(Number(body.session_key));
    else if (body.action === "trace") out = await trace(Number(body.session_key));
    else if (body.action === "nexttrace") {
      const { data } = await db.from("sessions").select("session_key").eq("name", "Qualifying").not("ingested_at", "is", null)
        .is("traced_at", null).is("trace_error", null).order("date_start", { ascending: false }).limit(1);
      if (!data?.length) out = { done: true };
      else {
        const k = data[0].session_key;
        try { out = await trace(k); }
        catch (e) { await db.from("sessions").update({ trace_error: String(e).slice(0, 500) }).eq("session_key", k); throw e; }
      }
    }
    else {
      const { data } = await db.from("sessions").select("session_key").is("ingested_at", null).is("ingest_error", null)
        .lt("date_start", new Date().toISOString()).order("date_start", { ascending: false }).limit(1);
      if (!data?.length) out = { done: true };
      else {
        const k = data[0].session_key;
        // A session that fails is marked, so the schedule moves on instead of retrying it forever.
        try { out = await session(k); }
        catch (e) { await db.from("sessions").update({ ingest_error: String(e).slice(0, 500) }).eq("session_key", k); throw e; }
      }
    }
    return Response.json(out);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
});
