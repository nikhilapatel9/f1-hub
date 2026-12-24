/* ---------- Team detail: profile, season stats, head-to-head, strengths ---------- */
const TEAM_BASE={mer:"Brackley, UK (chassis) · Brixworth, UK (engine)",fer:"Maranello, Italy",rbr:"Milton Keynes, UK",mcl:"Woking, UK",rb:"Faenza, Italy",alp:"Enstone, UK",has:"Kannapolis, USA · Banbury, UK",aud:"Hinwil, Switzerland · Neuburg, Germany (engine)",wil:"Grove, UK",ast:"Silverstone, UK",cad:"Fishers, USA · Silverstone, UK"};
async function seasonResults(){
  if(S.sres)return S.sres;
  const ks=S.sessions.filter(s=>["Race","Sprint","Qualifying"].includes(s.name)&&s.ingested_at).map(s=>s.session_key);
  const [res,sd]=ks.length?await Promise.all([apiAll(`results?session_key=in.(${ks})&select=*`),apiAll(`session_drivers?session_key=in.(${ks})&select=*`)]):[[],[]];
  const tmap=new Map(sd.map(x=>[x.session_key+"-"+x.driver_number,x.team_id]));
  res.forEach(r=>{r.team=tmap.get(r.session_key+"-"+r.driver_number);const s=S.sessions.find(x=>x.session_key===r.session_key);r.kind=s?.name;r.mk=s?.meeting_key});
  return S.sres=res;
}
function teamStats(res,id){
  const mine=res.filter(r=>r.team===id),race=mine.filter(r=>r.kind==="Race"),q=mine.filter(r=>r.kind==="Qualifying");
  return {wins:race.filter(r=>r.position===1).length,pods:race.filter(r=>r.position&&r.position<=3).length,poles:q.filter(r=>r.position===1).length,
    dnf:race.filter(r=>r.status&&r.status!=="Finished").length,best:Math.min(99,...race.map(r=>r.position||99)),
    pts:mine.filter(r=>r.kind!=="Qualifying").reduce((a,r)=>a+(+r.points||0),0),starts:race.length};
}
async function teamDetail(id){
  const t=tm(id);
  const [res,pace,PEO,mx]=await Promise.all([seasonResults(),teamPace(),api("people?select=*&order=sort").catch(()=>[]),matrixData()]);
  const st=teamStats(res,id);
  const lead=PEO.filter(p=>p.team_id===id&&p.func==="lead"),tech=PEO.filter(p=>p.team_id===id&&p.func==="tech");
  const tp=lead.find(p=>/principal/i.test(p.role))||lead[0],td=tech[0];
  const car=window.F1_CARS[id];
  // Points by round (cumulative) for this team vs the leader
  const rounds=S.meetings.filter(m=>m.ran);
  const ptsBy=tid=>{let c=0;return rounds.map(m=>{c+=res.filter(r=>r.team===tid&&r.mk===m.meeting_key&&r.kind!=="Qualifying").reduce((a,r)=>a+(+r.points||0),0);return c})};
  const mine=ptsBy(id),leaderId=S.teams[0].id===id?S.teams[1]?.id:S.teams[0].id,lead2=ptsBy(leaderId);
  const W=1000,H=260,mxv=Math.max(1,...mine,...lead2),X=i=>50+i*(W-80)/Math.max(1,rounds.length-1),Y=v=>H-30-v/mxv*(H-50);
  const line=(arr,c,w,d="")=>`<polyline fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}" points="${arr.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}"/>`;
  const chart=`<svg class="spd" viewBox="0 0 ${W} ${H}" role="img" aria-label="Points by round"><g class="ax">${[0,.5,1].map(f=>`<line x1="50" x2="${W-30}" y1="${Y(f*mxv)}" y2="${Y(f*mxv)}"/><text x="44" y="${Y(f*mxv)+4}" text-anchor="end">${Math.round(f*mxv)}</text>`).join("")}${rounds.map((m,i)=>i%2?"":`<text x="${X(i)}" y="${H-10}" text-anchor="middle">${esc(rshort(m))}</text>`).join("")}</g>${line(lead2,"#8a929e",2,"6 4")}${line(mine,t.colour,3.5)}${mine.map((v,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3.5" fill="${t.colour}"><title>${esc(rounds[i].name)}: ${v} pts</title></circle>`).join("")}</svg>
  <div class="legend small"><span><i class="sw" style="background:${t.colour}"></i>${esc(t.name)}</span><span><i class="sw" style="background:#8a929e"></i>${esc(tm(leaderId).name)}</span></div>`;
  // Driver head-to-head (drivers who raced for the team)
  const dn=[...new Set(res.filter(r=>r.team===id&&r.kind==="Race").map(r=>r.driver_number))];
  const dstat=dn.map(n=>{const rr=res.filter(r=>r.team===id&&r.driver_number===n);const race=rr.filter(r=>r.kind==="Race");const fin=race.filter(r=>r.position);return {n,d:S.drivers.find(x=>x.driver_number===n),pts:rr.filter(r=>r.kind!=="Qualifying").reduce((a,r)=>a+(+r.points||0),0),starts:race.length,avg:fin.length?fin.reduce((a,r)=>a+r.position,0)/fin.length:null,best:Math.min(99,...fin.map(r=>r.position)),wins:race.filter(r=>r.position===1).length,pods:race.filter(r=>r.position&&r.position<=3).length}}).sort((a,b)=>b.starts-a.starts||b.pts-a.pts);
  const [a,b]=dstat;let h2h="";
  if(a&&b){const cmp=kind=>{let x=0,y=0;S.sessions.filter(s=>s.name===kind).forEach(s=>{const ra=res.find(r=>r.session_key===s.session_key&&r.driver_number===a.n&&r.team===id),rb=res.find(r=>r.session_key===s.session_key&&r.driver_number===b.n&&r.team===id);if(ra?.position&&rb?.position){ra.position<rb.position?x++:y++}});return [x,y]};
    const rows=[["Qualifying",cmp("Qualifying")],["Race finishes",cmp("Race")],["Points",[a.pts,b.pts]],["Wins",[a.wins,b.wins]],["Podiums",[a.pods,b.pods]]];
    h2h=`<div class="h2h"><div class="h2hn"><a href="#driver-${a.n}"><b>${esc(a.d?.full_name||"#"+a.n)}</b></a><span>#${a.n} · ${a.starts} starts · avg finish ${a.avg?a.avg.toFixed(1):"—"}</span></div><div class="h2hn r"><a href="#driver-${b.n}"><b>${esc(b.d?.full_name||"#"+b.n)}</b></a><span>#${b.n} · ${b.starts} starts · avg finish ${b.avg?b.avg.toFixed(1):"—"}</span></div></div>
    ${rows.map(([lab,[x,y]])=>{const tot=Math.max(1,x+y);return `<div class="h2hr"><span class="v">${x}</span><div class="h2hb"><i style="width:${x/tot*100}%;background:${t.colour}"></i><i style="width:${y/tot*100}%;background:color-mix(in srgb,${t.colour} 40%,#888)"></i></div><span class="v">${y}</span><small>${lab}</small></div>`}).join("")}
    ${dstat.length>2?`<p class="small mute">Also raced for the team: ${dstat.slice(2).map(x=>`<a href="#driver-${x.n}">${esc(x.d?.full_name||"#"+x.n)}</a> (${x.starts})`).join(", ")}.</p>`:""}`}
  else h2h=`<p class="mute">No race results loaded yet.</p>`;
  // Best and worst tracks by race pace
  const cells=rounds.map(m=>({m,v:mx.cells[m.meeting_key]?.[id]?.race,q:mx.cells[m.meeting_key]?.[id]?.quali})).filter(x=>x.v!=null).sort((x,y)=>x.v-y.v);
  const trk=list=>list.map(x=>`<a class="trk" href="#matrix-${id}.${x.m.meeting_key}"><b>${esc(rname(x.m).replace(" GP",""))}</b><span>${x.v<0.0005?"fastest":"+"+x.v.toFixed(2)+"s/lap"}${x.q!=null?` · quali ${x.q<0.0005?"pole":"+"+x.q.toFixed(3)}`:""}</span></a>`).join("");
  return {st,tp,td,car,chart,h2h,best:trk(cells.slice(0,4)),worst:trk(cells.slice(-4).reverse()),cells};
}
