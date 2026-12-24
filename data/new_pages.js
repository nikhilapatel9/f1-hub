/* ---------- Site sections (Cars / Tracks / News) ---------- */
const SEC={cars:[["#cars","Overview"],["/car","3D garage"],["#teams","Teams"],["#people","Team people"],["#drivers","Drivers"],["#tech","Parts"],["#engines","Engines"],["#evolution","Design evolution"],["#upgrades","Upgrades"],["#ferrari","Ferrari 2027"]],
  tracks:[["#tracks","Circuits"],["#overtakes","Overtakes"],["#races","Races"],["#calendar","2027 calendar"]],
  news:[["#news","Headlines"]]};
const SUBOF={team:"teams",driver:"drivers",track:"tracks",race:"races"};
const secOf=k=>({cars:"cars",teams:"cars",team:"cars",people:"cars",drivers:"cars",driver:"cars",tech:"cars",engines:"cars",evolution:"cars",upgrades:"cars",ferrari:"cars",tracks:"tracks",track:"tracks",overtakes:"tracks",races:"tracks",race:"tracks",calendar:"tracks",news:"news"})[k]||"home";
function setNav(k){
  const s=secOf(k),sub=SUBOF[k]||k;
  document.querySelectorAll("#nav a").forEach(a=>a.classList.toggle("on",a.dataset.s===s));
  const sn=$("subnav");sn.innerHTML=(SEC[s]||[]).map(([h,n])=>`<a href="${h}"${h==="#"+sub?' class="on"':""}>${n}</a>`).join("");
  sn.closest(".sub").hidden=!SEC[s];
}
const dmy=d=>d?new Date(d).toLocaleDateString("en-GB",{day:"numeric",month:"short"}):"";
const ago=d=>{if(!d)return "";const h=(Date.now()-new Date(d))/36e5;return h<1?`${Math.max(1,Math.round(h*60))} min ago`:h<24?`${Math.round(h)} h ago`:h<24*7?`${Math.round(h/24)} d ago`:dmy(d)};

function cars(){
  app.innerHTML=page(`<h1>Cars</h1><p class="mute">Every 2026 car: the 3D garage, team pages and the people behind them, each part of the car compared across teams, the five engines, and how designs changed race by race.</p>`,"hero")+page(grid())+
  page(`<div class="grid3">${[["/car","3D garage","Rotate each car in 3D"],["#teams","Teams","Season arc, car design, pace"],["#people","Team people","Who runs each team, by function"],["#drivers","Drivers","Results and team-mate battles"],["#tech","Parts","Every team's aero parts compared"],["#engines","Engines","Five manufacturers, part by part"],["#evolution","Design evolution","Wings, sidepods, floors by round"],["#upgrades","Upgrades","All 471 FIA upgrade declarations"],["#ferrari","Ferrari 2027","Engine and aero plan"]].map(([h,n,d])=>`<a class="tile" href="${h}"><b>${n}</b><span>${d}</span></a>`).join("")}</div>`);
}

/* ---------- News ---------- */
async function news(arg){
  const [tf,sf]=(arg||"").split(".");
  const q=`news?select=*&order=published_at.desc.nullslast&limit=400${tf?`&teams=cs.{${tf}}`:""}`;
  const rows=await api(q);
  const sources=[...new Set(rows.map(r=>r.source))].sort();
  const list=rows.filter(r=>!sf||r.source===decodeURIComponent(sf));
  const href=(t=tf,s=sf)=>`#news-${t||""}.${s||""}`;
  const L={it:"IT",de:"DE"};
  app.innerHTML=page(`<h1>News</h1><p class="mute">Headlines from F1 outlets in English, Italian and German, refreshed every 30 minutes. Each headline links to the original article; tags show which teams it mentions.</p>`,"hero")+
  page(`<div class="chips"><a class="chip" aria-pressed="${!tf}" href="${href("",sf)}">All teams</a>${S.teams.map(t=>`<a class="chip" aria-pressed="${tf===t.id}" href="${href(tf===t.id?"":t.id,sf)}"><i style="background:${t.colour}"></i>${esc(t.name)}</a>`).join("")}</div>
  <div class="chips"><a class="chip" aria-pressed="${!sf}" href="${href(tf,"")}">All sources</a>${sources.map(s=>`<a class="chip" aria-pressed="${sf&&decodeURIComponent(sf)===s}" href="${href(tf,encodeURIComponent(s))}">${esc(s)}</a>`).join("")}</div>
  ${list.length?`<ul class="news">${list.map(n=>`<li><div class="nmeta"><b>${esc(n.source)}</b>${L[n.lang]?` <span class="lang">${L[n.lang]}</span>`:""} · ${n.published_at?ago(n.published_at):"undated"}</div><a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.title)}</a><div class="ntags">${(n.teams||[]).map(id=>{const t=tm(id);return `<a href="#team-${id}"><i class="dot" style="background:${t.colour}"></i>${esc(t.name)}</a>`}).join("")}</div></li>`).join("")}</ul>`:`<div class="empty">No headlines match these filters yet.</div>`}`);
}
async function teamNews(id){
  const rows=await api(`news?select=url,source,title,published_at&teams=cs.{${id}}&order=published_at.desc.nullslast&limit=8`).catch(()=>[]);
  return rows.length?`<ul class="news compact">${rows.map(n=>`<li><div class="nmeta"><b>${esc(n.source)}</b> · ${ago(n.published_at)}</div><a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.title)}</a></li>`).join("")}</ul><p class="small"><a href="#news-${id}.">All ${esc(tm(id).name)} headlines →</a></p>`:`<p class="small mute">No recent headlines.</p>`;
}

/* ---------- Team people by function ---------- */
const FUNCS=[["lead","Leadership"],["tech","Technical leadership"],["design","Design and engineering"],["aero","Aerodynamics"],["perf","Performance and simulation"],["race","Race engineering and operations"],["pu","Power unit"],["drv","Drivers"]];
function peopleBlock(P,id){
  const t=tm(id);
  const drv=S.drivers.filter(d=>d.team_id===id).map(d=>({func:"drv",name:d.full_name,role:`Race driver #${d.driver_number}`,href:`#driver-${d.driver_number}`}));
  const all=P.filter(p=>p.team_id===id).concat(drv);
  return `<div class="pfun">${FUNCS.map(([f,n])=>{const ps=all.filter(p=>p.func===f);return ps.length?`<div class="pcol"><h4>${n}</h4>${ps.map(p=>`<div class="person" style="--c:${t.colour}"><b>${p.href?`<a href="${p.href}">${esc(p.name)}</a>`:esc(p.name)}</b><span>${esc(p.role)}</span>${p.source?`<a class="src" href="${esc(p.source)}" target="_blank" rel="noopener">source</a>`:""}</div>`).join("")}</div>`:""}).join("")}</div>`;
}
async function people(id){
  const P=await api("people?select=*&order=sort");
  const ids=id?[id]:S.teams.map(t=>t.id);
  app.innerHTML=page(`<h1>Team people</h1><p class="mute">Who runs each team, grouped by function: leadership, technical leadership, design, aerodynamics, performance, race operations, power unit and drivers. Each name links to the published source for the role.</p>`,"hero")+
  page(`<div class="chips"><a class="chip" aria-pressed="${!id}" href="#people">All teams</a>${S.teams.map(t=>`<a class="chip" aria-pressed="${id===t.id}" href="#people-${t.id}"><i style="background:${t.colour}"></i>${esc(t.name)}</a>`).join("")}</div>
  ${ids.map(i=>`<div class="card pteam" style="margin-bottom:18px;border-top:4px solid ${tm(i).colour}"><h3><a href="#team-${i}">${esc(tm(i).name)}</a></h3>${peopleBlock(P,i)}</div>`).join("")}
  <p class="small mute">Roles as published by the teams and F1 media for the 2026 season. Teams reshuffle staff often; check the source link for the date of each role.</p>`);
}

/* ---------- 2027 calendar ---------- */
async function calendar(){
  const rows=await api("calendar?select=*&season=eq.2027&order=round");
  const today=new Date().toISOString().slice(0,10);
  const next=rows.find(r=>r.end_date>=today);
  const days=next?Math.ceil((new Date(next.start_date)-new Date(today))/864e5):null;
  const st=r=>r.end_date<today?"done":r===next?(r.start_date<=today?"live":"next"):"up";
  const lbl={done:"Finished",live:"This weekend",next:"Next",up:""};
  app.innerHTML=page(`<h1>2027 calendar</h1><p class="mute">${rows.filter(r=>r.kind==="race").length} rounds, opening with pre-season testing in Bahrain. Dates update automatically from the official schedule each day, and each weekend's results load on their own: every session about three hours after it starts, then the race and sprint again the next day for the final classification after penalties.</p>
  ${next?`<div class="kpis"><div><b>${days>0?days:0}</b><span>days to ${esc(next.name)}</span></div><div><b>${rows.filter(r=>r.sprint).length}</b><span>Sprint weekends</span></div><div><b>${new Set(rows.map(r=>r.circuit)).size}</b><span>Circuits</span></div></div>`:""}`,"hero")+
  page(`<div class="scroll"><table class="stack cal"><thead><tr><th>Round</th><th>Event</th><th>Circuit</th><th>Dates</th><th></th></tr></thead><tbody>${rows.map(r=>{const s=st(r);return `<tr class="${s}"><td data-l="Round">${r.kind==="test"?"Test":r.round}</td><td data-l="Event"><b>${esc(r.name)}</b>${r.sprint?' <span class="spr">Sprint</span>':""}</td><td data-l="Circuit">${r.circuit_key?`<a href="#track-${r.circuit_key}">${esc(r.circuit)}</a>`:esc(r.circuit)}<span class="small mute"> · ${esc(r.city)}</span></td><td data-l="Dates">${dmy(r.start_date)} – ${dmy(r.end_date)}</td><td data-l="Status">${lbl[s]?`<span class="st ${s}">${lbl[s]}</span>`:""}${r.meeting_key&&s==="done"?` <a href="#race-${r.meeting_key}">Results →</a>`:""}</td></tr>`}).join("")}</tbody></table></div>
  <p class="small mute">Source: the 2027 calendar as announced by F1 and the FIA (<a href="${esc(rows[0]?.source||"#")}">report</a>). Circuits that are new or returning in 2027 (Portimão, Istanbul) have no layout yet; they gain a track page once cars run there.</p>`);
}

/* ---------- Overtakes: by track, then by corner ---------- */
const OVK={};
async function overtakeData(){
  if(OVK.all)return OVK.all;
  const [sum,mo,outl]=await Promise.all([api("overtake_summary?select=*&season=eq.2026"),apiAll("overtake_moments?select=id,session_key,session_name,meeting_key,x,y,overtaking,overtaken,lap&season=eq.2026&order=id"),api("circuit_outline?select=*")]);
  return OVK.all={sum,mo,om:new Map(outl.map(o=>[o.circuit_key,o]))};
}
const ytEmbed=u=>{if(!u)return "";const m=u.match(/[?&]v=([\w-]{11})/),t=u.match(/[?&]t=(\d+)/);return m?`https://www.youtube-nocookie.com/embed/${m[1]}?start=${t?t[1]:0}&rel=0`:""};
async function overtakes(arg){
  if(arg)return overtakeTrack(arg);
  const {sum,mo,om}=await overtakeData();
  const races=S.meetings.filter(m=>!m.cancelled&&sum.some(s=>s.meeting_key===m.meeting_key));
  const byM=k=>mo.filter(o=>o.meeting_key===k&&o.session_name==="Race");
  const pend=S.meetings.filter(m=>!m.cancelled&&m.ran&&!races.includes(m));
  const checking=sum.reduce((a,s)=>a+(s.total-s.checked),0);
  const ranked=races.map(m=>({m,n:byM(m.meeting_key).length})).sort((a,b)=>b.n-a.n);
  const mx=Math.max(1,...ranked.map(r=>r.n));
  const mini=m=>{const o=om.get(m.circuit_key);if(!o?.pts)return `<div class="tmini empty-t">Layout loading</div>`;const pr=projector(o.pts,200,130,10);return `<svg class="tmini" viewBox="0 0 200 130" aria-hidden="true"><path d="${smoothPath(o.pts.map(pr))} Z" fill="none" stroke="currentColor" stroke-width="3" opacity=".45"/>${byM(m.meeting_key).filter(p=>p.x!=null).map(p=>{const q=pr([p.x,p.y]);return `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="2.6" fill="${tm(drvTeam(p.overtaking)).colour}"/>`}).join("")}</svg>`};
  const passes=mo.filter(o=>o.session_name==="Race");
  const who={};passes.forEach(p=>{who[p.overtaking]=(who[p.overtaking]||0)+1});
  const top=Object.entries(who).sort((a,b)=>b[1]-a[1]).slice(0,8),tmx=Math.max(1,...top.map(x=>x[1]));
  app.innerHTML=page(`<h1>Overtakes, track by track</h1><p class="mute">Every on-track pass of 2026 placed where it happened. Select a track to see its passes corner by corner, with who passed whom, the race's key moments and its highlights video.</p>
  <div class="kpis"><div><b>${passes.length}</b><span>On-track passes in races</span></div><div><b>${mo.length-passes.length}</b><span>In sprints</span></div><div><b>${races.length}</b><span>Races mapped</span></div>${ranked[0]?`<div><b>${esc(rname(ranked[0].m).replace(" GP",""))}</b><span>Most passes (${ranked[0].n})</span></div>`:""}</div>`,"hero")+
  page(`${checking||pend.length?`<p class="note">Still loading: ${checking?`${checking} position changes being checked`:""}${checking&&pend.length?"; ":""}${pend.length?`${pend.length} more races queued`:""}. Counts grow as they arrive, a few hundred passes a minute.</p>`:""}
  <div class="grid2"><div class="card"><h3>On-track passes per race</h3><div class="bars">${ranked.map(r=>`<div class="bar"><a href="#overtakes-${r.m.meeting_key}">${esc(rname(r.m).replace(" GP",""))}</a><div class="t"><span style="width:${r.n/mx*100}%;background:var(--red)"></span></div><span class="v">${r.n}</span></div>`).join("")}</div></div>
  <div class="card"><h3>Most passes made</h3><div class="bars">${top.map(([n,v])=>{const d=S.drivers.find(x=>x.driver_number==n);const t=tm(d?.team_id);return `<div class="bar"><a href="#driver-${n}">${esc(d?.full_name||"#"+n)}</a><div class="t"><span style="width:${v/tmx*100}%;background:${t.colour}"></span></div><span class="v">${v}</span></div>`}).join("")}</div>
  <p class="small mute" style="margin-top:14px">A pass counts when two cars swap positions while within 40 m of each other. Position changes from pit stops, retirements and penalties are left out.</p></div></div>`)+
  page(`<h2>Select a track</h2><div class="grid3 tgrid">${races.map(m=>`<a class="tile ttile" href="#overtakes-${m.meeting_key}">${mini(m)}<b>R${m.round} ${esc(rname(m).replace(" GP",""))}</b><span>${byM(m.meeting_key).length} on-track passes${mo.some(o=>o.meeting_key===m.meeting_key&&o.session_name==="Sprint")?" · plus sprint":""}</span></a>`).join("")}</div>`);
}
const drvTeam=n=>S.drivers.find(d=>d.driver_number==n)?.team_id;
const dAcr=n=>S.drivers.find(d=>d.driver_number==n)?.acronym||"#"+n;

async function overtakeTrack(arg){
  const [mkS,ss0,cS]=arg.split(".");const mk=+mkS;
  const m=S.meetings.find(x=>x.meeting_key===mk);if(!m){app.innerHTML=page(`<div class="empty">Unknown race.</div>`);return}
  const sessions=S.sessions.filter(s=>s.meeting_key===mk&&(s.name==="Race"||s.name==="Sprint"));
  const sname=ss0==="Sprint"&&sessions.some(s=>s.name==="Sprint")?"Sprint":"Race";
  const sess=sessions.find(s=>s.name===sname);
  const [D,mo,rc,hl]=await Promise.all([trackData(m.circuit_key),sess?apiAll(`overtake_moments?select=*&session_key=eq.${sess.session_key}&order=date`):[],sess?api(`race_moments?select=*&session_key=eq.${sess.session_key}&order=date`):[],api(`meetings?select=highlights_url&meeting_key=eq.${mk}`)]);
  const qs=S.sessions.find(s=>s.meeting_key===mk&&s.name==="Qualifying");
  const ref=D.tr.find(t=>t.session_key===qs?.session_key)||D.tr[0];
  const href=(s=sname,c="")=>`#overtakes-${mk}.${s}.${c}`;
  const vid=ytEmbed(hl[0]?.highlights_url);
  const head=page(`<div class="crumb"><a href="#overtakes">Overtakes</a> · <a href="#track-${m.circuit_key}">Circuit page</a> · <a href="#race-${mk}">Race results</a></div><h1>${esc(rname(m).replace(" GP"," Grand Prix"))}: ${mo.length} on-track passes${sname==="Sprint"?" in the sprint":""}</h1><p class="mute">Round ${m.round} · ${esc(m.circuit||"")} · ${dmy(m.date_start)}</p>
  ${sessions.length>1?`<div class="chips">${sessions.map(s=>`<a class="chip" aria-pressed="${s.name===sname}" href="${href(s.name)}">${s.name}</a>`).join("")}</div>`:""}`,"hero");
  if(!ref){app.innerHTML=head+page(`<div class="empty">This circuit's layout hasn't loaded yet, so passes can't be placed on corners. It fills in automatically.</div>`);return}
  // Corners are the slowest points of the pole lap, numbered in lap order.
  const P=ref.pts,corners=[];
  for(let i=3;i<P.length-3;i++){const v=P[i][2];if(v!=null&&P.slice(i-3,i+4).every(p=>p[2]==null||p[2]>=v)&&v<250&&!corners.some(j=>Math.abs(j-i)<8))corners.push(i)}
  const nearest=(x,y)=>{let b=0,bd=Infinity;for(let i=0;i<P.length;i++){const d=(P[i][0]-x)**2+(P[i][1]-y)**2;if(d<bd){bd=d;b=i}}return b};
  // A pass belongs to a corner from 40% of the way down the straight before it to 40% down the straight after it.
  const zoneOf=i=>{if(!corners.length)return -1;const n=corners.length,L=P.length;for(let k=0;k<n;k++){const a=corners[k],prev=k?corners[k-1]:corners[n-1]-L,next=k<n-1?corners[k+1]:corners[0]+L;const lo=a-(a-prev)*0.6,hi=a+(next-a)*0.4;for(const j of [i,i-L,i+L])if(j>lo&&j<=hi)return k}return -1};
  mo.forEach(o=>{o.idx=o.x!=null?nearest(o.x,o.y):null;o.zone=o.idx!=null?zoneOf(o.idx):-1});
  const cnt=corners.map((_,k)=>mo.filter(o=>o.zone===k).length);
  const corner=cS!==undefined&&cS!==""?+cS:null;
  const W=1000,H=620;
  const focus=corner!=null?P.filter(p=>Math.hypot(p[0]-P[corners[corner]][0],p[1]-P[corners[corner]][1])<2400):P;
  const pr=projector(focus,W,H,corner!=null?70:40),full=P.map(pr);
  const cmx=Math.max(1,...cnt);
  let body=`<path d="${smoothPath(full)} Z" class="tsurf"/>`;
  if(corner!=null){const a=corners[corner],prev=corner?corners[corner-1]:corners[corners.length-1]-P.length,next=corner<corners.length-1?corners[corner+1]:corners[0]+P.length;const seg=[];for(let j=Math.ceil(a-(a-prev)*0.6);j<=a+(next-a)*0.4;j++)seg.push(full[(j+P.length)%P.length]);body+=`<path d="${smoothPath(seg)}" fill="none" stroke="var(--red)" stroke-width="16" stroke-linecap="round" opacity=".35"/>`}
  body+=corners.map((i,k)=>{const q=full[i];const r=6+Math.sqrt(cnt[k]/cmx)*18;return `<a href="${href(sname,corner===k?"":k)}" class="ozone${corner===k?" on":""}"><title>Corner ${k+1}: ${cnt[k]} passes (${P[i][2]} km/h apex)</title><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r.toFixed(1)}"/><text x="${q[0].toFixed(1)}" y="${(q[1]+4).toFixed(1)}" text-anchor="middle">${cnt[k]||""}</text><text class="cl" x="${(q[0]+r+5).toFixed(1)}" y="${(q[1]-r).toFixed(1)}">C${k+1}</text></a>`}).join("");
  const shown=corner!=null?mo.filter(o=>o.zone===corner):mo;
  body+=shown.filter(o=>o.x!=null).map(o=>{const q=pr([o.x,o.y]);return `<circle class="opass" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${corner!=null?7:4.5}" fill="${tm(drvTeam(o.overtaking)).colour}"><title>Lap ${o.lap??"?"}: ${dAcr(o.overtaking)} passes ${dAcr(o.overtaken)} for P${o.position}</title></circle>`}).join("");
  const inc=rc.filter(r=>r.x!=null);
  body+=inc.map(r=>{const q=pr([r.x,r.y]);return `<g class="oinc"><path d="M${q[0]} ${q[1]-9} l8 15 h-16 z"/><title>Lap ${r.lap??"?"}: ${esc(r.message)}</title></g>`}).join("");
  const a0=full[0],b0=full[3]||full[1],ang=Math.atan2(b0[1]-a0[1],b0[0]-a0[0]);
  body+=`<g class="sf"><line x1="${a0[0]+Math.sin(ang)*16}" y1="${a0[1]-Math.cos(ang)*16}" x2="${a0[0]-Math.sin(ang)*16}" y2="${a0[1]+Math.cos(ang)*16}"/></g>`;
  // Passes by lap
  const laps=Math.max(1,...mo.map(o=>o.lap||0)),byLap=Array.from({length:laps},(_,i)=>mo.filter(o=>o.lap===i+1).length),lmx=Math.max(1,...byLap);
  const sc=rc.filter(r=>/SAFETY CAR DEPLOYED|VSC DEPLOYED|VIRTUAL SAFETY CAR DEPLOYED|RED FLAG/i.test(r.message||"")||r.flag==="RED");
  const lapChart=`<svg class="spd" viewBox="0 0 1000 180" role="img" aria-label="Passes by lap">${byLap.map((v,i)=>{const w=940/laps,x=50+i*w,h=v/lmx*130;return `<rect x="${x.toFixed(1)}" y="${(150-h).toFixed(1)}" width="${Math.max(1,w-2).toFixed(1)}" height="${h.toFixed(1)}" fill="${corner!=null&&!mo.some(o=>o.lap===i+1&&o.zone===corner)?"var(--line)":"var(--red)"}"><title>Lap ${i+1}: ${v} passes</title></rect>`}).join("")}${sc.filter(r=>r.lap).map(r=>{const x=50+(r.lap-1)*940/laps;return `<line x1="${x}" x2="${x}" y1="10" y2="150" stroke="#f2c200" stroke-width="2" stroke-dasharray="4 3"/><text x="${x+4}" y="20" class="axl">${/RED/i.test(r.message||r.flag)?"Red flag":/VIRTUAL|VSC/i.test(r.message)?"VSC":"SC"}</text>`}).join("")}<g class="ax">${[1,Math.round(laps/2),laps].map(l=>`<text x="${50+(l-.5)*940/laps}" y="172" text-anchor="middle">Lap ${l}</text>`).join("")}</g></svg>`;
  const ranked=corners.map((i,k)=>({k,i,n:cnt[k]})).filter(c=>c.n).sort((a,b)=>b.n-a.n);
  const unplaced=mo.filter(o=>o.zone<0).length;
  const rows=shown.map(o=>`<tr><td class="num" data-l="Lap">${o.lap??"—"}</td><td data-l="Pass"><i class="dot" style="background:${tm(drvTeam(o.overtaking)).colour}"></i><a href="#driver-${o.overtaking}">${esc(dAcr(o.overtaking))}</a> passes <i class="dot" style="background:${tm(drvTeam(o.overtaken)).colour}"></i><a href="#driver-${o.overtaken}">${esc(dAcr(o.overtaken))}</a></td><td data-l="For">P${o.position}</td><td data-l="Corner">${o.zone>=0?`<a href="${href(sname,o.zone)}">C${o.zone+1}</a>`:"—"}</td></tr>`).join("");
  const moments=rc.filter(r=>!/TRACK LIMITS|BLUE FLAG/i.test(r.message||"")).slice(0,60);
  app.innerHTML=head+page(`<div class="grid2 otop"><div><div class="tmap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Track map with passes">${body}</svg></div>
  <div class="legend small"><span><i class="sw" style="background:var(--red);border-radius:50%"></i>Circle size: passes at that corner</span><span>Dots: each pass, in the passing team's colour</span>${inc.length?`<span><i class="tri"></i>Incident</span>`:""}</div>
  <p class="small mute">Corners are numbered C1, C2… in lap order from the slowest points of the ${ref.season} pole lap, so they can differ from official turn numbers where a bend is taken flat. ${corner!=null?`<a href="${href(sname)}">Show the whole lap</a>`:"Select a corner for its passes."}</p></div>
  <div>${vid?`<div class="vid"><iframe src="${vid}" title="${esc(m.name)} highlights" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div><p class="small mute">Official F1 race highlights, starting at this race. ${sname==="Sprint"?"The video covers the Grand Prix, not the sprint.":""}</p>`:`<div class="empty">No highlights video linked for this race.</div>`}
  <h3 style="margin-top:16px">Busiest corners</h3><div class="bars">${ranked.slice(0,8).map(c=>`<div class="bar"><a href="${href(sname,c.k)}">C${c.k+1} · ${P[c.i][2]} km/h</a><div class="t"><span style="width:${c.n/cmx*100}%;background:var(--red)"></span></div><span class="v">${c.n}</span></div>`).join("")||`<p class="small mute">No passes placed yet.</p>`}</div></div></div>`)+
  page(`<div class="chips"><a class="chip" aria-pressed="${corner==null}" href="${href(sname)}">All corners</a>${corners.map((i,k)=>`<a class="chip" aria-pressed="${corner===k}" href="${href(sname,corner===k?"":k)}">C${k+1} <span class="small mute">${cnt[k]}</span></a>`).join("")}</div>
  <h3>Passes by lap${corner!=null?`, C${corner+1} highlighted`:""}</h3>${lapChart}
  <div class="grid2" style="margin-top:18px"><div class="card"><h3>${corner!=null?`Passes at C${corner+1} (${shown.length})`:`Every pass (${shown.length})`}</h3>${shown.length?`<div class="scroll" style="max-height:520px"><table class="stack"><thead><tr><th class="num">Lap</th><th>Pass</th><th>For</th><th>Corner</th></tr></thead><tbody>${rows}</tbody></table></div>`:`<p class="mute">No passes here.</p>`}${unplaced&&corner==null?`<p class="small mute">${unplaced} passes couldn't be placed on a corner (no position sample at that moment).</p>`:""}</div>
  <div class="card"><h3>Key moments from race control</h3>${moments.length?`<ul class="moments">${moments.map(r=>`<li><span class="lap">${r.lap?`Lap ${r.lap}`:"—"}</span><span>${esc(r.message)}</span></li>`).join("")}</ul>`:`<p class="mute">Race control messages not loaded yet.</p>`}</div></div>
  <p class="small mute">Passes: OpenF1 position changes, kept when the two cars were within 40 m of each other at the moment they swapped. Lap numbers are the leader's lap. Video: FORMULA 1 on YouTube.</p>`);
}
