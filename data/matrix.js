/* ---------- Car × track: every team at every track ---------- */
const cornersOf=P=>{const c=[];for(let i=3;i<P.length-3;i++){const v=P[i][2];if(v!=null&&P.slice(i-3,i+4).every(p=>p[2]==null||p[2]>=v)&&v<250&&!c.some(j=>Math.abs(j-i)<8))c.push(i)}return c};
const zoneFn=(P,C)=>i=>{if(!C.length)return -1;const n=C.length,L=P.length;for(let k=0;k<n;k++){const a=C[k],prev=k?C[k-1]:C[n-1]-L,next=k<n-1?C[k+1]:C[0]+L;const lo=a-(a-prev)*0.6,hi=a+(next-a)*0.4;for(const j of [i,i-L,i+L])if(j>lo&&j<=hi)return k}return -1};
const nearIdx=(P,x,y)=>{let b=0,bd=Infinity;for(let i=0;i<P.length;i++){const d=(P[i][0]-x)**2+(P[i][1]-y)**2;if(d<bd){bd=d;b=i}}return b};
const MX={};
async function matrixData(){
  if(MX.d)return MX.d;
  const pace=await teamPace();
  const qk=S.sessions.filter(s=>s.name==="Qualifying"&&s.ingested_at).map(s=>s.session_key);
  const rk=raceSessions().filter(s=>s.ingested_at).map(s=>s.session_key);
  const ss=qk.concat(rk).length?await apiAll(`sector_stats?session_key=in.(${qk.concat(rk)})&select=*`):[];
  const mkOf=k=>S.sessions.find(s=>s.session_key===k)?.meeting_key;
  const best=(rows,f)=>{const v=rows.map(r=>+r[f]).filter(x=>x>0);return v.length?Math.min(...v):null};
  const out={};
  S.meetings.filter(m=>m.ran).forEach(m=>{
    const q=ss.filter(r=>qk.includes(r.session_key)&&mkOf(r.session_key)===m.meeting_key),r=ss.filter(x=>rk.includes(x.session_key)&&mkOf(x.session_key)===m.meeting_key);
    const pole=best(q,"best_lap"),vmax=Math.max(0,...r.concat(q).map(x=>+x.top_speed||0));
    const p=pace.find(x=>x.meeting.meeting_key===m.meeting_key);
    out[m.meeting_key]={};
    S.teams.forEach(t=>{const tq=q.filter(x=>x.team_id===t.id),tr=r.concat(q).filter(x=>x.team_id===t.id);const bl=best(tq,"best_lap");
      out[m.meeting_key][t.id]={quali:bl&&pole?bl-pole:null,race:p?.gaps[t.id]??null,speed:tr.length?Math.max(...tr.map(x=>+x.top_speed||0))-vmax:null}});
  });
  return MX.d={cells:out,ss,qk,rk};
}
const MET={race:["Race pace","Best driver's average clean race lap, gap to the fastest car (s/lap)",1.5],quali:["Qualifying","Best qualifying lap, gap to pole (s)",2.0],speed:["Top speed","Highest speed-trap reading vs the fastest car (km/h)",15]};
const gapCol=(v,max,inv)=>{if(v==null)return "transparent";const t=Math.max(0,Math.min(1,(inv?-v:v)/max));return `hsl(${130-130*t} 62% ${44+10*t}%)`};
async function matrix(arg){
  if(arg&&arg.includes("."))return matrixCell(arg);
  const met=MET[arg]?arg:"race";
  const {cells}=await matrixData();
  const rounds=S.meetings.filter(m=>m.ran);
  const fmtv=v=>v==null?"":met==="speed"?(v>-0.5?"top":Math.round(v)):v<0.0005?"best":"+"+v.toFixed(met==="race"?2:3).replace(/^\+0\./,"+.");
  const avg=id=>{const v=rounds.map(m=>cells[m.meeting_key]?.[id]?.[met]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const teams=S.teams.slice().sort((a,b)=>(met==="speed"?(avg(b.id)??-99)-(avg(a.id)??-99):(avg(a.id)??99)-(avg(b.id)??99)));
  app.innerHTML=page(`<h1>Car × track</h1><p class="mute">Every team at every 2026 track. Colour shows the gap to the best car that weekend: green is fastest, red is furthest off. Select a cell for that team's pace by sector, corner speeds, upgrades and passes at that track.</p>`,"hero")+
  page(`<div class="chips">${Object.entries(MET).map(([k,[n]])=>`<a class="chip" aria-pressed="${k===met}" href="#matrix-${k}">${n}</a>`).join("")}</div><p class="small mute">${MET[met][1]}. Teams are sorted by their season average.</p>
  <div class="scroll"><table class="mx"><thead><tr><th>Team</th><th class="num">Avg</th>${rounds.map(m=>`<th title="${esc(m.name)}"><a href="#track-${m.circuit_key}">${esc(rshort(m))}</a></th>`).join("")}</tr></thead><tbody>
  ${teams.map(t=>{const a=avg(t.id);return `<tr><td><i class="dot" style="background:${t.colour}"></i><a href="#team-${t.id}">${esc(t.name)}</a></td><td class="num"><b>${a==null?"—":met==="speed"?Math.round(a):a.toFixed(met==="race"?2:3)}</b></td>${rounds.map(m=>{const v=cells[m.meeting_key]?.[t.id]?.[met];return `<td class="c" style="background:${gapCol(v,MET[met][2],met==="speed")}"><a href="#matrix-${t.id}.${m.meeting_key}" title="${esc(t.name)} at ${esc(m.name)}">${fmtv(v)}</a></td>`}).join("")}</tr>`}).join("")}
  </tbody></table></div><p class="small mute">Empty cells: no clean laps recorded for that team, or that session's data hasn't loaded yet.</p>`);
}

async function matrixCell(arg){
  const [tid,mkS]=arg.split(".");const mk=+mkS,t=tm(tid),m=S.meetings.find(x=>x.meeting_key===mk);
  if(!m||!t.id){app.innerHTML=page(`<div class="empty">Unknown team or race.</div>`);return}
  document.documentElement.style.setProperty("--team",t.colour);
  const {cells,ss,qk,rk}=await matrixData();
  const qs=S.sessions.find(s=>s.meeting_key===mk&&s.name==="Qualifying"),rs=S.sessions.find(s=>s.meeting_key===mk&&s.name==="Race");
  const [tr,res,mo,sd]=await Promise.all([qs?api(`traces?session_key=eq.${qs.session_key}&select=*`):[],api(`results?session_key=in.(${[qs?.session_key,rs?.session_key].filter(Boolean)})&select=*`),rs?apiAll(`overtake_moments?select=*&session_key=eq.${rs.session_key}`):[],api(`session_drivers?session_key=in.(${[qs?.session_key,rs?.session_key].filter(Boolean)})&select=*`)]);
  const mine=n=>sd.some(x=>x.driver_number===n&&x.team_id===tid);
  const teamOf=n=>sd.find(x=>x.driver_number===n)?.team_id||drvTeam(n);
  const rounds=S.meetings.filter(x=>x.ran),ri=rounds.findIndex(x=>x.meeting_key===mk);
  const prevR=rounds[ri-1],nextR=rounds[ri+1];
  const nav=`<div class="chips">${prevR?`<a class="chip" href="#matrix-${tid}.${prevR.meeting_key}">← ${esc(rshort(prevR))}</a>`:""}<a class="chip" href="#matrix">Back to grid</a>${nextR?`<a class="chip" href="#matrix-${tid}.${nextR.meeting_key}">${esc(rshort(nextR))} →</a>`:""}<span class="sp"></span>${S.teams.map(x=>`<a class="chip" aria-pressed="${x.id===tid}" href="#matrix-${x.id}.${mk}" title="${esc(x.name)}"><i style="background:${x.colour}"></i></a>`).join("")}</div>`;
  // Results
  const drvRows=[...new Set(sd.filter(x=>x.team_id===tid).map(x=>x.driver_number))].map(n=>{const q=res.find(r=>r.session_key===qs?.session_key&&r.driver_number===n),r=res.find(r=>r.session_key===rs?.session_key&&r.driver_number===n);const d=S.drivers.find(x=>x.driver_number===n);return `<tr><td><a href="#driver-${n}">${esc(d?.full_name||"#"+n)}</a></td><td class="num">${q?.position?"P"+q.position:"—"}</td><td class="num">${r?.position?"P"+r.position:r?.status||"—"}</td><td class="num">${r?.points??"—"}</td></tr>`}).join("");
  // Pace by sector vs every team
  const secRows=(keys,fields,lab)=>{const rows=ss.filter(r=>keys.includes(r.session_key)&&S.sessions.find(s=>s.session_key===r.session_key)?.meeting_key===mk);
    return fields.map(([f,n])=>{const byT={};rows.forEach(r=>{const v=+r[f];if(v>0&&(byT[r.team_id]==null||v<byT[r.team_id]))byT[r.team_id]=v});const vals=Object.entries(byT).sort((a,b)=>a[1]-b[1]);if(!vals.length)return "";const b=vals[0][1],mx=Math.max(.05,...vals.map(v=>v[1]-b));const rank=vals.findIndex(v=>v[0]===tid)+1;
      return `<div class="secblk"><h4>${n} <span class="small mute">${rank?`P${rank} of ${vals.length}`:"no time"}${byT[tid]?` · ${byT[tid].toFixed(3)}s (${byT[tid]-b<0.0005?"fastest":"+"+(byT[tid]-b).toFixed(3)})`:""}</span></h4><div class="bars tight">${vals.map(([id,v])=>`<div class="bar${id===tid?" me":""}"><span>${esc(tm(id).name)}</span><div class="t"><span style="width:${Math.max(2,(v-b)/mx*100)}%;background:${id===tid?tm(id).colour:"#b9bdc1"}"></span></div><span class="v">${v-b<0.0005?"best":"+"+(v-b).toFixed(3)}</span></div>`).join("")}</div></div>`}).join("")};
  const c=cells[mk]?.[tid]||{};
  const speedRows=(()=>{const rows=ss.filter(r=>S.sessions.find(s=>s.session_key===r.session_key)?.meeting_key===mk);const byT={};rows.forEach(r=>{const v=+r.top_speed;if(v>0&&(byT[r.team_id]==null||v>byT[r.team_id]))byT[r.team_id]=v});const vals=Object.entries(byT).sort((a,b)=>b[1]-a[1]);const rank=vals.findIndex(v=>v[0]===tid)+1;return vals.length?`<div class="secblk"><h4>Top speed <span class="small mute">P${rank} of ${vals.length} · ${byT[tid]??"—"} km/h</span></h4><div class="bars tight">${vals.map(([id,v])=>`<div class="bar${id===tid?" me":""}"><span>${esc(tm(id).name)}</span><div class="t"><span style="width:${Math.max(2,(v-vals[vals.length-1][1]+3)/(vals[0][1]-vals[vals.length-1][1]+3)*100)}%;background:${id===tid?tm(id).colour:"#b9bdc1"}"></span></div><span class="v">${v}</span></div>`).join("")}</div></div>`:""})();
  // Corners: apex speed of this team's best qualifying lap vs the fastest team through each corner
  const pole=tr.slice().sort((a,b)=>a.lap_time-b.lap_time)[0];
  const mineT=tr.filter(x=>mine(x.driver_number)).sort((a,b)=>a.lap_time-b.lap_time)[0];
  let corners="";
  if(pole&&mineT){const C=cornersOf(pole.pts);const apex=(T,i)=>{const c0=pole.pts[i];const Q=T.pts.filter(p=>Math.hypot(p[0]-c0[0],p[1]-c0[1])<1500&&p[2]!=null);return Q.length?Math.min(...Q.map(p=>p[2])):null};
    const byTeam=new Map();tr.forEach(x=>{const id=teamOf(x.driver_number);const cur=byTeam.get(id);if(!cur||x.lap_time<cur.lap_time)byTeam.set(id,x)});
    const rows=C.map((i,k)=>{const me=apex(mineT,i);let bestV=-1,bestT=null;byTeam.forEach((x,id)=>{const v=apex(x,i);if(v!=null&&v>bestV){bestV=v;bestT=id}});const rank=[...byTeam.values()].map(x=>apex(x,i)).filter(v=>v!=null).sort((a,b)=>b-a).indexOf(me)+1;return {k,me,bestV,bestT,rank,ref:pole.pts[i][2]}});
    const W=1000,H=520,pr=projector(pole.pts,W,H,40),full=pole.pts.map(pr);
    const map=`<div class="tmap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Apex speed by corner"><path d="${smoothPath(full)} Z" class="tsurf"/>${rows.map(r=>{const q=full[C[r.k]];const d=r.me!=null?r.me-r.bestV:null;const col=d==null?"#666":d>-1?"#2fbf5b":d>-6?"#f2c200":"#e2261c";return `<g><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="13" fill="${col}" stroke="#0f1113" stroke-width="2"><title>C${r.k+1}: ${r.me??"—"} km/h vs best ${r.bestV} (${esc(tm(r.bestT).name)})</title></circle><text x="${q[0].toFixed(1)}" y="${(q[1]+4).toFixed(1)}" text-anchor="middle" style="font:700 11px 'Titillium Web',sans-serif;fill:#0f1113">${r.k+1}</text></g>`}).join("")}</svg></div>`;
    corners=`${map}<div class="legend small"><span><i class="sw" style="background:#2fbf5b"></i>Within 1 km/h of the best team</span><span><i class="sw" style="background:#f2c200"></i>1–6 km/h slower</span><span><i class="sw" style="background:#e2261c"></i>More than 6 km/h slower</span></div>
    <div class="scroll"><table class="stack"><thead><tr><th>Corner</th><th class="num">${esc(t.name)} apex</th><th class="num">Best team</th><th class="num">Gap</th><th class="num">Rank</th></tr></thead><tbody>${rows.map(r=>`<tr><td data-l="Corner">C${r.k+1} <span class="small mute">(${r.ref} km/h on pole lap)</span></td><td class="num" data-l="${esc(t.name)}">${r.me??"—"}</td><td class="num" data-l="Best">${r.bestV} <span class="small mute">${esc(tm(r.bestT).name)}</span></td><td class="num" data-l="Gap"><b style="color:${r.me==null?"inherit":r.me-r.bestV>-1?"#1f8f43":r.me-r.bestV>-6?"#b08900":"var(--red)"}">${r.me==null?"—":r.me-r.bestV>=0?"best":r.me-r.bestV}</b></td><td class="num" data-l="Rank">${r.rank||"—"}/${byTeam.size}</td></tr>`).join("")}</tbody></table></div>
    <p class="small mute">Slowest speed through each corner on each team's best qualifying lap (km/h). Corners are numbered C1… in lap order from the slowest points of the pole lap.</p>`}
  else corners=`<div class="empty">Corner speeds for this team at this track are still loading (each team's best qualifying lap is being traced, about one track a minute).</div>`;
  // Upgrades brought
  const ups=S.upgrades.filter(u=>u.team_id===tid&&u.meeting_key===mk);
  const trend=rounds.slice(Math.max(0,ri-4),ri+3).map(x=>({x,v:cells[x.meeting_key]?.[tid]?.race}));
  const tmx=Math.max(.3,...trend.map(z=>z.v||0));
  const upBlock=`${ups.length?`<ul class="ups">${ups.map(u=>`<li><span class="up" style="border-color:${kcol(u.kind,tid)}">${esc(KIND[u.kind]?.n||u.kind)}</span> <b>${esc(u.component||u.part||"")}</b> ${esc(u.description||u.reason||"")}</li>`).join("")}</ul>`:`<p class="mute">No upgrades declared for this round.</p>`}
  <h4 style="margin-top:14px">Race-pace gap around this round</h4><div class="bars tight">${trend.map(z=>`<div class="bar${z.x.meeting_key===mk?" me":""}"><a href="#matrix-${tid}.${z.x.meeting_key}">${esc(rshort(z.x))}${S.upgrades.some(u=>u.team_id===tid&&u.meeting_key===z.x.meeting_key&&u.kind==="evolution")?" ▲":""}</a><div class="t"><span style="width:${z.v==null?0:Math.max(2,z.v/tmx*100)}%;background:${z.x.meeting_key===mk?t.colour:"#b9bdc1"}"></span></div><span class="v">${z.v==null?"—":z.v<0.0005?"best":"+"+z.v.toFixed(2)}</span></div>`).join("")}</div><p class="small mute">▲ marks rounds where the team declared design changes. Shorter bars mean closer to the fastest car.</p>`;
  // Passes made and lost
  let passBlock;
  if(!rs){passBlock=`<p class="mute">No race at this round.</p>`}else{
    const made=mo.filter(o=>mine(o.overtaking)),lost=mo.filter(o=>mine(o.overtaken));
    const C=pole?cornersOf(pole.pts):[],zf=pole?zoneFn(pole.pts,C):()=>-1;
    const zc=o=>o.x!=null&&pole?zf(nearIdx(pole.pts,o.x,o.y)):-1;
    const byC={};made.forEach(o=>{const z=zc(o);byC[z]=byC[z]||[0,0];byC[z][0]++});lost.forEach(o=>{const z=zc(o);byC[z]=byC[z]||[0,0];byC[z][1]++});
    passBlock=`<div class="kpis light"><div><b>${made.length}</b><span>Passes made</span></div><div><b>${lost.length}</b><span>Passes lost</span></div><div><b>${made.length-lost.length>0?"+":""}${made.length-lost.length}</b><span>Net</span></div></div>
    ${Object.keys(byC).length?`<table><thead><tr><th>Corner</th><th class="num">Made</th><th class="num">Lost</th></tr></thead><tbody>${Object.entries(byC).sort((a,b)=>+a[0]-+b[0]).map(([z,[a,b]])=>`<tr><td>${+z>=0?`<a href="#overtakes-${mk}.Race.${z}">C${+z+1}</a>`:"Unplaced"}</td><td class="num">${a}</td><td class="num">${b}</td></tr>`).join("")}</tbody></table>
    <ul class="moments">${made.concat(lost).sort((a,b)=>(a.lap||0)-(b.lap||0)).map(o=>`<li><span class="lap">Lap ${o.lap??"?"}</span><span>${mine(o.overtaking)?"▲":"▼"} ${esc(dAcr(o.overtaking))} passes ${esc(dAcr(o.overtaken))} for P${o.position}${zc(o)>=0?` · C${zc(o)+1}`:""}</span></li>`).join("")}</ul>`:`<p class="mute">${mo.length?"No passes made or lost.":"Passes for this race are still being checked."}</p>`}
    <p><a href="#overtakes-${mk}">Every pass at this race →</a></p>`}
  app.innerHTML=page(`<div class="crumb"><a href="#matrix">Car × track</a> · <a href="#team-${tid}">${esc(t.name)}</a> · <a href="#track-${m.circuit_key}">${esc(m.circuit||"")}</a></div><h1>${esc(t.name)} at the ${esc(rname(m).replace(" GP"," Grand Prix"))}</h1><p class="mute">Round ${m.round} · ${dmy(m.date_start)}</p>
  <div class="kpis"><div><b>${c.quali==null?"—":c.quali<0.0005?"Pole":"+"+c.quali.toFixed(3)}</b><span>Qualifying gap to pole</span></div><div><b>${c.race==null?"—":c.race<0.0005?"Fastest":"+"+c.race.toFixed(2)}</b><span>Race-pace gap, s/lap</span></div><div><b>${c.speed==null?"—":c.speed>-0.5?"Fastest":Math.round(c.speed)}</b><span>Top speed vs best, km/h</span></div><div><b>${ups.filter(u=>u.kind==="evolution").length}</b><span>Design changes brought</span></div></div>`,"hero")+
  page(`${nav}<div class="grid2"><div class="card"><h3>Results</h3><table><thead><tr><th>Driver</th><th class="num">Quali</th><th class="num">Race</th><th class="num">Pts</th></tr></thead><tbody>${drvRows||`<tr><td colspan="4" class="mute">No results loaded.</td></tr>`}</tbody></table></div>
  <div class="card"><h3>Passes</h3>${passBlock}</div></div>`)+
  page(`<h2>Pace by sector</h2><p class="mute">Each team's best time in each sector, against every other team. ${esc(t.name)} is highlighted.</p><div class="grid2"><div class="card"><h3>Qualifying</h3>${secRows(qk,[["best_lap","Lap"],["best_s1","Sector 1"],["best_s2","Sector 2"],["best_s3","Sector 3"]])||`<p class="mute">No qualifying data.</p>`}</div>
  <div class="card"><h3>Race</h3>${secRows(rk,[["avg_s1","Sector 1, average clean lap"],["avg_s2","Sector 2, average clean lap"],["avg_s3","Sector 3, average clean lap"]])||`<p class="mute">No race data.</p>`}${speedRows}</div></div>`,"alt")+
  page(`<h2>Corner speeds</h2>${corners}`)+
  page(`<h2>Upgrades at this track</h2><div class="card">${upBlock}</div>`,"alt");
}
