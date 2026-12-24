// F1 hub: timing-data ingest from the OpenF1 API (https://openf1.org) into this project's tables.
// Runs server-side on Supabase (deployed with the owner's approval, Dec 2026).
//
// Calls (POST, header x-ingest-key: the key in private.config, read via public.ingest_key()):
//   {"action":"meetings","year":2026}  -> loads meetings and their sessions
//   {"action":"session","session_key":N} -> loads drivers, results, grid, laps and stints for one session
//   {"action":"next"}                  -> loads the next session not yet ingested (used by the schedule)
//   {"action":"trace","session_key":N} -> stores position+speed traces of the top 3 qualifiers' fastest laps
//   {"action":"nexttrace"}             -> traces the next qualifying session not yet traced (used by the schedule)
//   {"action":"nextextra"}             -> race control messages and position changes for the next 2026+ race or sprint (key moments)
//   {"action":"moments"}               -> places waiting overtakes on track (both cars' positions), else runs nextextra
//   {"action":"news"}                  -> pulls headlines from F1 outlets' RSS feeds (headline, link, date only), tagged by team, driver and race
// Seasons before 2026 load qualifying and race only, for track history.
import { createClient } from "jsr:@supabase/supabase-js@2";

const API = "https://api.openf1.org/v1";
const KEEP = ["Qualifying", "Sprint Qualifying", "Sprint Shootout", "Sprint", "Race", "Practice 1", "Practice 2", "Practice 3", "Day 1", "Day 2", "Day 3", "Day 4"];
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
  // From 2027 pre-season testing is kept too (round 0); earlier seasons load races only.
  const all = await get(`/meetings?year=${year}`).catch((e) => { if (String(e).includes("404")) return []; throw e; });
  const ms = all.filter((m) => year >= 2027 || !/test/i.test(m.meeting_name));
  ms.sort((a, b) => a.date_start.localeCompare(b.date_start));
  // Rounds that were called off (meetings.cancelled, set by hand) get no round number, so later rounds keep the official numbering.
  const { data: off } = await db.from("meetings").select("meeting_key").eq("season", year).eq("cancelled", true);
  const cx = new Set((off ?? []).map((m) => m.meeting_key));
  let rnd = 0;
  await upsert("meetings", ms.map((m) => { const t = /test/i.test(m.meeting_name), c = cx.has(m.meeting_key); if (!t && !c) rnd++; return {
    meeting_key: m.meeting_key, season: year, round: t ? 0 : c ? null : rnd, name: m.meeting_name, is_test: t,
    country: m.country_name, circuit: m.circuit_short_name, circuit_key: m.circuit_key, date_start: m.date_start.slice(0, 10),
  }; }), "meeting_key");
  // Link the announced calendar to OpenF1's meetings by date, so the calendar page picks up session times and results.
  for (const m of ms) {
    const d = new Date(m.date_start), lo = new Date(+d - 4 * 864e5).toISOString().slice(0, 10), hi = new Date(+d + 4 * 864e5).toISOString().slice(0, 10);
    await db.from("calendar").update({ meeting_key: m.meeting_key, circuit_key: m.circuit_key }).eq("season", year)
      .eq("kind", /test/i.test(m.meeting_name) ? "test" : "race").gte("start_date", lo).lte("start_date", hi);
  }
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
  // Positions can come back as text such as "RT" (retired) or "PL" (pit lane): store a number or null.
  const int = (v: any) => { const n = Number(v); return v == null || v === "" || !Number.isFinite(n) ? null : Math.trunc(n); };
  const g = new Map(grid.map((x: any) => [x.driver_number, int(x.position)]));
  if (res.length) {
    await upsert("results", res.map((r) => ({
      session_key: key, driver_number: r.driver_number, position: int(r.position),
      points: Number.isFinite(Number(r.points)) && r.points != null ? Number(r.points) : null, gap: r.gap_to_leader == null ? null : String(r.gap_to_leader),
      status: r.dnf || r.position === "RT" ? "DNF" : r.dns ? "DNS" : r.dsq ? "DSQ" : "Finished", grid: g.get(r.driver_number) ?? null,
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
  // From 2026 every team's best qualifier is traced (for corner speeds by team); earlier seasons keep the top 3.
  const season = await seasonOf(key);
  const { data: res } = await db.from("results").select("driver_number,position").eq("session_key", key).not("position", "is", null).order("position");
  const { data: sd } = await db.from("session_drivers").select("driver_number,team_id").eq("session_key", key);
  const { data: done } = await db.from("traces").select("driver_number").eq("session_key", key);
  const seenT = new Set<string>(), top: any[] = [];
  for (const r of res ?? []) {
    if (season < 2026) { if (top.length < 3) top.push(r); continue; }
    const t = sd?.find((x) => x.driver_number === r.driver_number)?.team_id;
    if (!t || seenT.has(t)) continue; seenT.add(t); top.push(r);
  }
  const t00 = Date.now();
  let n = 0;
  for (const r of top) {
    if (done?.some((d) => d.driver_number === r.driver_number)) continue;
    if (Date.now() - t00 > 115e3) return { session_key: key, traces: n, partial: true };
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

// ---------- Key moments: race control messages and position changes for races and sprints ----------
async function extras(key: number) {
  const rc = await get(`/race_control?session_key=${key}`);
  await db.from("race_control").delete().eq("session_key", key);
  const rows = rc.map((m) => { const t = String(m.message || "").match(/\bTURNS? (\d{1,2})\b/i); return {
    session_key: key, date: m.date, lap: m.lap_number ?? null, category: m.category ?? null, flag: m.flag ?? null, scope: m.scope ?? null,
    sector: m.sector ?? null, driver_number: m.driver_number ?? null, message: m.message ?? null, turn: t ? +t[1] : null }; });
  for (let i = 0; i < rows.length; i += 500) { const { error } = await db.from("race_control").insert(rows.slice(i, i + 500)); if (error) throw new Error("race_control: " + error.message); }
  // Where on track a moment happened: the car's position at that instant (one small location call per moment).
  const where = async (drv: number, date: string) => {
    const t = +new Date(date), a = new Date(t - 600).toISOString(), b = new Date(t + 600).toISOString();
    const l = (await get(`/location?session_key=${key}&driver_number=${drv}&date${enc(">")}=${enc(a)}&date${enc("<")}=${enc(b)}`).catch(() => [])).filter((p) => p.x || p.y);
    return l.length ? [Math.round(l[0].x), Math.round(l[0].y)] : [null, null];
  };
  const big = /INCIDENT|COLLISION|CONTACT|SPUN|STOPPED|CRASH|OFF TRACK|UNSAFE|FORCING|CAUSING|MOVING UNDER BRAKING/i;
  const located = rows.filter((r) => r.driver_number && r.message && big.test(r.message) && !/TRACK LIMITS/i.test(r.message)).slice(0, 15);
  const { data: ids } = await db.from("race_control").select("id,driver_number,date,message").eq("session_key", key);
  for (const r of located) {
    const [x, y] = await where(r.driver_number!, r.date);
    const id = ids?.find((i) => i.date === r.date && i.driver_number === r.driver_number && i.message === r.message)?.id;
    if (id && x != null) await db.from("race_control").update({ x, y }).eq("id", id);
  }
  // Overtakes are stored first and located later in batches (locate()), since each needs its own position lookup.
  const ov = await get(`/overtakes?session_key=${key}`).catch(() => []);
  await db.from("overtakes").delete().eq("session_key", key);
  const orows = ov.map((o) => ({ session_key: key, date: o.date, overtaking: o.overtaking_driver_number, overtaken: o.overtaken_driver_number, position: o.position }));
  for (let i = 0; i < orows.length; i += 500) { const { error } = await db.from("overtakes").insert(orows.slice(i, i + 500)); if (error) throw new Error("overtakes: " + error.message); }
  const pos = await get(`/position?session_key=${key}`);
  await upsert("positions", pos.map((p) => ({ session_key: key, driver_number: p.driver_number, date: p.date, position: p.position })), "session_key,driver_number,date");
  await db.from("sessions").update({ extras_at: new Date().toISOString() }).eq("session_key", key);
  return { session_key: key, race_control: rows.length, located: located.length, overtakes: ov.length, positions: pos.length };
}

// Places a batch of overtakes on track: every car's position in the second around the pass (one call per pass).
// The gap between the two cars tells an on-track pass (cars side by side) from a pit-stop or retirement position change.
async function locate(n = 70) {
  const { data: todo } = await db.from("overtakes").select("id,session_key,date,overtaking,overtaken").eq("checked", false).order("date", { ascending: false }).limit(n);
  const t0 = Date.now();
  let done = 0;
  for (const o of todo ?? []) {
    if (Date.now() - t0 > 110e3) break;
    const t = +new Date(o.date), a = new Date(t - 700).toISOString(), b = new Date(t + 700).toISOString();
    const l = (await get(`/location?session_key=${o.session_key}&date${enc(">")}=${enc(a)}&date${enc("<")}=${enc(b)}`).catch(() => [])).filter((p) => p.x || p.y);
    const at = (d: number) => { const q = l.filter((p) => p.driver_number === d); if (!q.length) return null; return q.reduce((m, p) => Math.abs(+new Date(p.date) - t) < Math.abs(+new Date(m.date) - t) ? p : m); };
    const A = at(o.overtaking), B = at(o.overtaken);
    const upd: Record<string, unknown> = { checked: true };
    if (A) { upd.x = Math.round(A.x); upd.y = Math.round(A.y); }
    if (B) { upd.ox = Math.round(B.x); upd.oy = Math.round(B.y); }
    if (A && B) upd.gap = Math.round(Math.hypot(A.x - B.x, A.y - B.y));
    await db.from("overtakes").update(upd).eq("id", o.id);
    done++;
  }
  return { located: done, remaining: Math.max(0, (todo?.length ?? 0) - done) };
}

// ---------- News: headlines only (title, link, date, source), never article text ----------
const FEEDS: [string, string, string][] = [
  ["Formula1.com", "en", "https://www.formula1.com/en/latest/all.xml"],
  ["Autosport", "en", "https://www.autosport.com/rss/f1/news/"],
  ["Motorsport.com", "en", "https://www.motorsport.com/rss/f1/news/"],
  ["The Race", "en", "https://www.the-race.com/formula-1/feed/"],
  ["RaceFans", "en", "https://www.racefans.net/feed/"],
  ["PlanetF1", "en", "https://www.planetf1.com/feed"],
  ["Motorsport.com Italia", "it", "https://it.motorsport.com/rss/f1/news/"],
  ["FormulaPassion", "it", "https://www.formulapassion.it/feed"],
  ["Auto Motor und Sport", "de", "https://www.auto-motor-und-sport.de/formel-1/rss/"],
];
const TEAM_WORDS: Record<string, string[]> = {
  mer: ["mercedes"], fer: ["ferrari", "scuderia", "maranello"], rbr: ["red bull racing", "red bull"], mcl: ["mclaren"],
  rb: ["racing bulls", "vcarb"], alp: ["alpine", "enstone"], has: ["haas"], aud: ["audi", "sauber", "hinwil"],
  wil: ["williams"], ast: ["aston martin"], cad: ["cadillac"],
};
const unent = (t: string) => t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, "")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();
const tag = (x: string, name: string) => { const m = x.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i")); return m ? unent(m[1]) : ""; };
async function news() {
  const { data: drv } = await db.from("drivers").select("driver_number,full_name,team_id").eq("season", 2026);
  const { data: mts } = await db.from("meetings").select("meeting_key,name,country,circuit,date_start").eq("season", 2026);
  const out: Record<string, number | string> = {};
  for (const [source, lang, url] of FEEDS) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; F1hub/1.0; headline reader)" } });
      if (!r.ok) { out[source] = `HTTP ${r.status}`; continue; }
      const xml = await r.text();
      const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
      const rows = items.slice(0, 60).map((it) => {
        const title = tag(it, "title");
        let link = tag(it, "link");
        if (!link) { const m = it.match(/<link[^>]*href="([^"]+)"/i); link = m ? m[1] : ""; }
        const d = tag(it, "pubDate") || tag(it, "published") || tag(it, "updated") || tag(it, "dc:date");
        const low = " " + title.toLowerCase() + " ";
        const teams = Object.entries(TEAM_WORDS).filter(([id, ws]) => ws.some((w) => low.includes(w)) && !(id === "rbr" && low.includes("racing bulls"))).map(([id]) => id);
        const drivers: number[] = [];
        for (const d0 of drv ?? []) {
          const last = String(d0.full_name || "").split(" ").pop()!.toLowerCase();
          if (last.length > 2 && low.includes(last.normalize("NFD").replace(/[\u0300-\u036f]/g, "")) || last.length > 2 && low.includes(last)) {
            drivers.push(d0.driver_number); if (d0.team_id && !teams.includes(d0.team_id)) teams.push(d0.team_id);
          }
        }
        const when = d ? new Date(d) : null;
        const meeting_keys = (mts ?? []).filter((m) => {
          const words = [m.country, m.circuit, String(m.name || "").replace(/ Grand Prix/i, "")].filter(Boolean).map((w: string) => w.toLowerCase()).filter((w: string) => w.length > 3);
          return words.some((w: string) => low.includes(w));
        }).map((m) => m.meeting_key);
        return { url: link, source, lang, title, published_at: when && !isNaN(+when) ? when.toISOString() : null, teams, drivers, meeting_keys };
      }).filter((x, i, all) => x.url && x.title && all.findIndex((y) => y.url === x.url) === i);
      if (rows.length) await upsert("news", rows, "url");
      out[source] = rows.length;
    } catch (e) { out[source] = String(e).slice(0, 120); }
  }
  return out;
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
    else if (body.action === "news") out = await news();
    else if (body.action === "moments") {
      // One scheduled step: place waiting overtakes on track, otherwise load the next race's moments.
      const { count } = await db.from("overtakes").select("id", { count: "exact", head: true }).eq("checked", false);
      if (count) out = await locate();
      else body.action = "nextextra";
    }
    if (out === undefined && body.action === "nextextra") {
      const { data: ms } = await db.from("meetings").select("meeting_key").gte("season", 2026);
      const { data } = await db.from("sessions").select("session_key").in("name", ["Race", "Sprint"]).not("ingested_at", "is", null)
        .is("extras_at", null).is("extras_error", null).in("meeting_key", (ms ?? []).map((m) => m.meeting_key)).order("date_start", { ascending: false }).limit(1);
      if (!data?.length) out = { done: true };
      else {
        const k = data[0].session_key;
        try { out = await extras(k); }
        catch (e) { await db.from("sessions").update({ extras_error: String(e).slice(0, 500) }).eq("session_key", k); throw e; }
      }
    }
    else if (out === undefined && body.action === "nexttrace") {
      const { data } = await db.from("sessions").select("session_key").eq("name", "Qualifying").not("ingested_at", "is", null)
        .is("traced_at", null).is("trace_error", null).order("date_start", { ascending: false }).limit(1);
      if (!data?.length) out = { done: true };
      else {
        const k = data[0].session_key;
        try { out = await trace(k); }
        catch (e) { await db.from("sessions").update({ trace_error: String(e).slice(0, 500) }).eq("session_key", k); throw e; }
      }
    }
    else if (out === undefined) {
      // A session is loaded once it has been over for a while (start + 3 hours), so results are complete.
      const ready = new Date(Date.now() - 3 * 3600e3).toISOString();
      let { data } = await db.from("sessions").select("session_key").is("ingested_at", null).is("ingest_error", null)
        .lt("date_start", ready).order("date_start", { ascending: false }).limit(1);
      // Second pass for races and sprints a day later, to pick up the final classification after penalties.
      if (!data?.length) {
        const day = new Date(Date.now() - 26 * 3600e3).toISOString(), wk = new Date(Date.now() - 10 * 864e5).toISOString();
        const { data: recent } = await db.from("sessions").select("session_key,date_start,ingested_at").in("name", ["Race", "Sprint"])
          .lt("date_start", day).gt("date_start", wk).not("ingested_at", "is", null);
        const stale = (recent ?? []).filter((x) => +new Date(x.ingested_at) < +new Date(x.date_start) + 26 * 3600e3);
        data = stale.slice(0, 1);
      }
      if (!data?.length) out = { done: true };
      else {
        const k = data[0].session_key;
        // A session that fails is marked, so the schedule moves on instead of retrying it forever.
        try { out = await session(k); await db.from("sessions").update({ extras_at: null }).eq("session_key", k); }
        catch (e) { await db.from("sessions").update({ ingest_error: String(e).slice(0, 500) }).eq("session_key", k); throw e; }
      }
    }
    return Response.json(out);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
});
