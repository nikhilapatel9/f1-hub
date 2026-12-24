/* ---------- Next race: everything to prep for the next Grand Prix ---------- */
async function nextrace(){
  const today=new Date().toISOString().slice(0,10);
  const cal=await api("calendar?select=*&season=eq.2027&order=round");
  const race=cal.find(r=>r.kind==="race"&&r.end_date>=today),test=cal.find(r=>r.kind==="test"&&r.end_date>=today);
  if(!race){app.innerHTML=page(`<div class="empty">No upcoming race on the calendar.</div>`);return}
  const ck=race.circuit_key;
  const days=Math.max(0,Math.ceil((new Date(race.start_date)-new Date(today))/864e5));
  const D=ck?await trackData(ck):null;
  const prev=D?D.ms.filter(m=>m.date_start<today):[];
  const qKeys=D?D.ss.filter(s=>s.name==="Qualifying").map(s=>s.session_key):[],rKeys=D?D.ss.filter(s=>s.name==="Race").map(s=>s.session_key):[];
  const [res,live,tests]=await Promise.all([qKeys.concat(rKeys).length?api(`results?session_key=in.(${qKeys.concat(rKeys)})&position=in.(1,2,3)&select=*`):[],race.meeting_key?api(`sessions?meeting_key=eq.${race.meeting_key}&select=*&order=date_start`):[],test?.meeting_key?api(`sessions?meeting_key=eq.${test.meeting_key}&select=*&order=date_start`):[]]);
  const seasonOfS=k=>{const s=D.ss.find(x=>x.session_key===k);return D.ms.find(m=>m.meeting_key===s?.meeting_key)?.season};
  const dname=(y,n)=>{const d=D.dr.find(z=>z.season===y&&z.driver_number===n);return d?`${d.full_name}`:"#"+n};
  const dteam=(y,n)=>D.dr.find(z=>z.season===y&&z.driver_number===n)?.team_id;
  // Past results at this circuit
  const hist=D?D.yrs.slice().reverse().map(y=>{const q=D.sess(y,"Qualifying"),r=D.sess(y,"Race");const pod=r?res.filter(x=>x.session_key===r.session_key).sort((a,b)=>a.position-b.position):[];const pole=q?res.find(x=>x.session_key===q.session_key&&x.position===1):null;const pl=q?D.st.filter(x=>x.session_key===q.session_key&&x.best_lap).sort((a,b)=>a.best_lap-b.best_lap)[0]:null;
    return `<tr><td data-l="Season"><b>${y}</b></td><td data-l="Pole">${pole?`${esc(dname(y,pole.driver_number))} <span class="small mute">${esc(tm(dteam(y,pole.driver_number)).name)}${pl?` · ${fmt(+pl.best_lap)}`:""}</span>`:"—"}</td><td data-l="Podium">${pod.length?pod.map(p=>`${p.position}. ${esc(dname(y,p.driver_number).split(" ").slice(-1)[0])}`).join(" · "):"—"}</td></tr>`}).join(""):"";
  // Circuit map with corner apex speeds (latest pole lap)
  const ref=D?.tr[0];let map="";
  if(ref){const C=cornersOf(ref.pts),W=1000,H=600,pr=projector(ref.pts,W,H,40),full=ref.pts.map(pr);
    const [i1,i2]=splitIdx(ref),segs=[full.slice(0,i1+1),full.slice(i1,i2+1),full.slice(i2)];
    map=`<div class="tmap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Circuit map"><path d="${smoothPath(full)} Z" class="tsurf"/>${segs.map((sg,i)=>`<path d="${smoothPath(sg)}" class="tsec" stroke="${SECC[i]}"/>`).join("")}${C.map((i,k)=>{const q=full[i];return `<g class="apex"><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="5"/><text x="${(q[0]+9).toFixed(1)}" y="${(q[1]-7).toFixed(1)}">C${k+1} · ${ref.pts[i][2]}</text></g>`}).join("")}</svg></div>
    <p class="small mute">Layout and corner speeds (km/h) from the ${ref.season} pole lap by ${esc(ref.acr)}, ${fmt(+ref.lap_time)}. Red, blue and yellow mark sectors 1, 2 and 3. <a href="#track-${ck}">Full circuit page with racing lines →</a></p>`}
  // Team form: last five 2026 races, and at tracks of the same type
  const ty=S.meetings.find(m=>m.circuit_key===ck)?.track_type||D?.ms.slice(-1)[0]?.track_type;
  const pace=await teamPace();
  const last5=pace.slice(-5),same=pace.filter(p=>p.meeting.track_type&&p.meeting.track_type===ty);
  const av=(arr,id)=>{const g=arr.map(p=>p.gaps[id]).filter(v=>v!=null);return g.length?g.reduce((a,b)=>a+b,0)/g.length:null};
  const form=S.teams.map(t=>({t,l5:av(last5,t.id),st:av(same,t.id),here:(()=>{const r=D?.sess(D.yrs[D.yrs.length-1],"Race");if(!r)return null;const rows=D.st.filter(x=>x.session_key===r.session_key&&x.clean_laps>=8);if(!rows.length)return null;const b=Math.min(...rows.map(x=>+x.avg_s1+ +x.avg_s2+ +x.avg_s3));const mine=rows.filter(x=>x.team_id===t.id).map(x=>+x.avg_s1+ +x.avg_s2+ +x.avg_s3);return mine.length?Math.min(...mine)-b:null})()})).sort((a,b)=>(a.l5??9)-(b.l5??9));
  const fmax=Math.max(.5,...form.map(f=>Math.max(f.l5||0,f.st||0)));
  const bar=(v,c)=>`<div class="t"><span style="width:${v==null?0:Math.max(2,v/fmax*100)}%;background:${c}"></span></div>`;
  const sessList=live.length?live.map(s=>`<tr><td>${esc(s.name)}</td><td>${new Date(s.date_start).toLocaleString("en-US",{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZone:"America/New_York"})} ET</td><td>${s.ingested_at?"Results loaded":""}</td></tr>`).join(""):"";
  const fmtList=race.sprint?["Practice 1","Sprint Qualifying","Sprint","Qualifying","Grand Prix"]:["Practice 1","Practice 2","Practice 3","Qualifying","Grand Prix"];
  const testDays=tests.filter(s=>/day/i.test(s.name));
  app.innerHTML=page(`<div class="crumb"><a href="#calendar">2027 calendar</a> · Round ${race.round}</div><h1>${esc(race.name)}</h1><p class="mute">${esc(race.circuit)} · ${esc(race.city)} · ${dmy(race.start_date)} – ${dmy(race.end_date)} 2027${race.sprint?" · Sprint weekend":""}</p>
  <div class="kpis"><div><b>${days}</b><span>days to go</span></div>${test?`<div><b>${Math.max(0,Math.ceil((new Date(test.start_date)-new Date(today))/864e5))}</b><span>days to pre-season testing (${dmy(test.start_date)}, same circuit)</span></div>`:""}<div><b>${esc(ty||"—")}</b><span>Track type</span></div><div><b>${prev.length}</b><span>Past races with data here</span></div></div>`,"hero")+
  page(`<div class="grid2"><div class="card"><h3>Weekend format</h3>${sessList?`<table><thead><tr><th>Session</th><th>Start (New York time)</th><th></th></tr></thead><tbody>${sessList}</tbody></table>`:`<ol class="fmt">${fmtList.map(x=>`<li>${x}</li>`).join("")}</ol><p class="small mute">${race.sprint?"Sprint format: one practice session, then sprint qualifying and the sprint on Saturday, with Grand Prix qualifying moved to Saturday afternoon. ":""}Session times appear here once the official timetable is published, and results load about three hours after each session.</p>`}</div>
  <div class="card"><h3>Pre-season testing</h3>${test?`<p>${esc(test.circuit)}, ${dmy(test.start_date)} – ${dmy(test.end_date)}. The same circuit as the race, so testing times are the first direct read on 2027 pace here.</p>${testDays.length?`<table><thead><tr><th>Day</th><th>Status</th></tr></thead><tbody>${testDays.map(s=>`<tr><td>${esc(s.name)}</td><td>${s.ingested_at?"Loaded":"Pending"}</td></tr>`).join("")}</tbody></table>`:`<p class="small mute">Testing times by team load automatically once cars run.</p>`}`:`<p class="mute">Testing is complete.</p>`}</div></div>`)+
  page(`<h2>The circuit</h2>${map||`<div class="empty">No layout data for this circuit yet.</div>`}`,"alt")+
  page(`<h2>Team form going in</h2><p class="mute">Race-pace gap to the fastest car in seconds per lap (shorter is better): over the last five 2026 races, at 2026 ${esc((ty||"").toLowerCase())} tracks like this one, and at this circuit last time it was raced.</p>
  <div class="card"><div class="scroll"><table class="stack"><thead><tr><th>Team</th><th>Last 5 races</th><th class="num"></th><th>${esc(ty||"Same-type")} tracks</th><th class="num"></th><th class="num">Here, ${D?.yrs.slice(-1)[0]||""}</th></tr></thead><tbody>${form.map(f=>`<tr><td data-l="Team"><i class="dot" style="background:${f.t.colour}"></i><a href="#team-${f.t.id}">${esc(f.t.name)}</a></td><td data-l="Last 5" style="min-width:140px">${bar(f.l5,f.t.colour)}</td><td class="num" data-l="">${f.l5==null?"—":"+"+f.l5.toFixed(2)}</td><td data-l="${esc(ty||"")}" style="min-width:140px">${bar(f.st,f.t.colour)}</td><td class="num" data-l="">${f.st==null?"—":"+"+f.st.toFixed(2)}</td><td class="num" data-l="Here">${f.here==null?"—":f.here<0.0005?"fastest":"+"+f.here.toFixed(2)}</td></tr>`).join("")}</tbody></table></div>
  <p class="small mute">Last five races: ${last5.map(p=>esc(rshort(p.meeting))).join(", ")}. Same-type tracks: ${same.map(p=>esc(rshort(p.meeting))).join(", ")||"none"}. "Here" uses each team's best driver's average clean lap at the last race at this circuit; team names follow that season's entries. 2027 cars run to new rules, so treat all of this as a baseline.</p></div>`)+
  page(`<h2>Past results here</h2><div class="card"><div class="scroll"><table class="stack"><thead><tr><th>Season</th><th>Pole</th><th>Podium</th></tr></thead><tbody>${hist||`<tr><td colspan="3" class="mute">No past races with data.</td></tr>`}</tbody></table></div></div>`,"alt")+
  (D?page(sectorTable(D,null,ref)):"")+
  page(`<h2>More prep</h2><div class="grid3"><a class="tile" href="#track-${ck}"><b>Circuit page</b><span>Racing lines, corner zoom, speed map</span></a><a class="tile" href="#matrix"><b>Car × track</b><span>Every team at every 2026 track</span></a><a class="tile" href="#upgrades"><b>Upgrades</b><span>What each team brought in 2026</span></a><a class="tile" href="#ferrari"><b>Ferrari 2027</b><span>What changes in the 2027 rules</span></a></div>`,"alt");
}
