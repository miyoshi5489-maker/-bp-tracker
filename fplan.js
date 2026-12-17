// 友だちの週のメニュー（12/10 洋平さん「メニューも各自の目標に合わせて」）
// ベータ版（beta ブランチ core.js）の buildPlan を元に、週の距離が少ない人でもフルに間に合うよう直した：週の目安は1週ごとに10%増（最大は目標タイム別）、
// 4週目ごとに回復週（ロング7割）。ロング走は直近6週の一番長いランから毎週+2.5km（最大30km・3:30以内は32km）。最後の2週は調整、レース週はジョグ2回。
// ポイント練習は前半テンポ走→中盤1kmインターバル→後半マラソンペース走。ペースは本人の目標タイムから。
// 始まりは12/7（月）に固定し、最初の週の距離はその前4週の平均（毎日作り直しても週の中身が変わらないように）。
(function(root){
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d);};
const diffDays=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const dow=s=>parse(s).getDay();
const mondayOf=s=>addDays(s,-((dow(s)+6)%7));
const DOW=['日','月','火','水','木','金','土'];
const md=s=>`${+s.slice(5,7)}/${+s.slice(8)}（${DOW[dow(s)]}）`;
const paceStr=s=>{s=Math.round(s);return `${Math.floor(s/60)}'${pad(s%60)}"`;};
const fmtT=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return `${h}:${pad(m)}`;};
const START='2026-12-07';
function paces(goal){const mp=goal/42.195;return {mp,easy:[mp+60,mp+90],long:[mp+45,mp+75],tempo:mp-20,interval:mp-40};}
const rng=a=>`${paceStr(a[0])}〜${paceStr(a[1])}/km`;
function peakFor(goal){return goal<=3*3600?80:goal<=3.5*3600?60:goal<=4*3600?50:goal<=4.5*3600?42:35;}
function baseKm(R){const from=addDays(START,-28);const km=R.filter(r=>r.d>=from&&r.d<START).reduce((a,r)=>a+(+r.km||0),0)/4;return Math.max(12,Math.round(km));}
function longest(R){const from=addDays(START,-42);return R.filter(r=>r.d>=from&&r.d<START).reduce((a,r)=>Math.max(a,+r.km||0),0);}
function buildPlan(o){const race=o.race,goal=o.goal;const P=paces(goal);const start=START,last=mondayOf(race);const n=diffDays(start,last)/7+1;
  const k0=o.k0;const peak=Math.max(k0,Math.min(peakFor(goal),k0*2));const cap=goal<=3.5*3600?32:30;
  const weeks=[];let L=Math.max(8,Math.round(o.l0||0)),top=k0,lastL=L;const build=Math.max(1,n-3);
  for(let i=0;i<n;i++){const mon=addDays(start,i*7);const left=n-1-i;let kind='build';
    const target=Math.min(peak,k0*Math.pow(1.1,i));let longKm=0,q=null;const phase=i/build;
    if(left===0)kind='race';else if(left<=2)kind='taper';else if(i>0&&(i+1)%4===0)kind='recovery';
    if(kind==='build'){if(i>0)L=Math.min(cap,L+2.5);longKm=Math.round(L);lastL=longKm;}
    else if(kind==='recovery')longKm=Math.round(lastL*0.7);
    else if(kind==='taper')longKm=left===2?16:12;
    if(kind==='recovery')q={name:'イージー＋流し',km:5,detail:`${rng(P.easy)}。最後に100m×4本を気持ちよく速く`,type:'e'};
    else if(kind==='taper')q={name:'マラソンペース走（短め）',km:left===2?10:8,detail:`アップ2km→${left===2?6:4}kmを${paceStr(P.mp)}/km→ダウン`,type:'q'};
    else if(kind==='build'){if(phase<0.35){const f=Math.max(4,Math.round(target*0.12));q={name:'テンポ走',km:f+3,detail:`アップ2km→${f}kmを${paceStr(P.tempo)}/km→ダウン1km`,type:'q'};}
      else if(phase<0.65){const r=Math.max(4,Math.min(8,Math.round(target*0.12)));q={name:'1kmインターバル',km:r+4,detail:`アップ2km→1km×${r}本を${paceStr(P.interval)}/km（間は400mジョグ）→ダウン2km`,type:'q'};}
      else{const m=Math.max(6,Math.min(16,Math.round(target*0.25)));q={name:'マラソンペース走',km:m+3,detail:`アップ2km→${m}kmを${paceStr(P.mp)}/km→ダウン1km`,type:'q'};}}
    const days={};for(let d=0;d<7;d++)days[addDays(mon,d)]=[];
    const dateOf=j=>addDays(mon,(j+6)%7);
    if(kind==='race'){days[race]=[{name:'篠山マラソン',km:42.195,detail:`目標 ${fmtT(goal)}（${paceStr(P.mp)}/km）`,type:'race'}];
      [2,4].map(dateOf).forEach(d=>days[d].push({name:'ジョグ',km:4,detail:`${rng(P.easy)}。脚を軽く動かすだけ`,type:'e'}));}
    else{days[dateOf(0)].push({name:kind==='taper'?'ロング（短め）':kind==='recovery'?'ロング（軽め）':'ロング走',km:longKm,detail:`${rng(P.long)}。話せるくらいの速さ`,type:'l'});
      days[dateOf(3)].push(q);
      const rest=target-longKm-q.km;const ed=rest>18?[2,5,6]:[2,5];const per=Math.max(4,Math.min(12,Math.round(rest/ed.length)));
      ed.forEach(j=>days[dateOf(j)].push({name:'イージーラン',km:kind==='taper'?Math.min(per,6):per,detail:rng(P.easy),type:'e'}));}
    const wk=Math.round(Object.values(days).flat().reduce((a,x)=>a+(x.type==='race'?0:x.km),0));if(kind==='build')top=Math.max(top,wk);
    weeks.push({mon,kind,km:wk,days});}
  return {weeks,P};}
const KIND={build:'積み上げ',recovery:'回復の週',taper:'調整（テーパー）',race:'レース週'};
const COL={q:'#e65100',l:'#1565c0',e:'#2e7d32',race:'#c62828'};
// R：本人のラン [{d,km,sec,hr}]、t：今日、goal：目標（秒・なければ予想）、race：大会の日
function plan(R,t,goal,race){if(!goal||!race||t>race)return null;return buildPlan({race,goal,k0:baseKm(R),l0:longest(R)});}
/* 12/17 洋平さん「友だちのメニューも精度を（3本に分けた本気走・翌日のリカバリー・距離の配り方）」：
   決まった曜日に置くだけだったのを、走った記録に合わせて今週の残りを組み直す（洋平さんの weekSchedule と同じ考え方）。
   ①ポイント練習・ロングは、どの日に走っても当てはめる。同じ日の何本かは合計で見る（アップ・本番・ダウンを分けて記録しても1回）
   ②終わったポイント練習・ロングの翌日はリカバリージョグ　③残りの距離は空いている日に4.5〜10kmで配る（足りなければもう1日）
   ④ポイント練習どうしは間を1日あける・前の日は軽いジョグ（5km以下） */
function adapt(W,R,t,P){if(W.kind==='race')return W;
  const days=Object.keys(W.days);const items=days.flatMap(d=>W.days[d].map(x=>({...x,d0:d})));
  const keys=items.filter(x=>x.type==='q'||x.type==='l');const easyN=items.filter(x=>x.type==='e').length;
  const byD={};R.filter(r=>r.d>=days[0]&&r.d<=days[6]).forEach(r=>{(byD[r.d]=byD[r.d]||[]).push(r);});
  const dayKm=d=>(byD[d]||[]).reduce((a,r)=>a+(+r.km||0),0);const top=d=>(byD[d]||[]).slice().sort((a,b)=>(+b.km||0)-(+a.km||0))[0];
  const used=new Set();
  /* 速い練習から当てはめる（ロングに速い練習を取られないように） */
  keys.slice().sort((a,b)=>(a.type==='q'?0:1)-(b.type==='q'?0:1)).forEach(k=>{
    const ok=d=>{if(used.has(d)||d>t)return false;const T=top(d);if(!T)return false;
      if(k.type==='l')return dayKm(d)>=k.km*0.7;
      return dayKm(d)>=k.km*0.8&&T.km>=k.km*0.5&&T.sec>0&&T.sec/T.km<=P.mp+20;};
    const d=days.find(ok);if(d){used.add(d);k.done=d;}});
  const doneDays=days.filter(d=>dayKm(d)>0);const easyDone=doneDays.filter(d=>!used.has(d)).length;
  const future=days.filter(d=>d>t||(d===t&&!dayKm(d)));
  const plan={};days.forEach(d=>plan[d]=[]);const hard=new Set(keys.filter(k=>k.done).map(k=>k.done));
  const free=d=>future.includes(d)&&!plan[d].length;
  /* 残っているポイント練習・ロングを置く：元の曜日→だめなら前後の日が空いている日 */
  keys.filter(k=>!k.done).sort((a,b)=>(a.type==='l'?0:1)-(b.type==='l'?0:1)).forEach(k=>{
    const near=d=>hard.has(addDays(d,-1))||hard.has(addDays(d,1));
    let d=free(k.d0)&&!near(k.d0)?k.d0:future.filter(x=>free(x)&&!near(x)).sort((x,y)=>Math.abs(diffDays(k.d0,x))-Math.abs(diffDays(k.d0,y)))[0];
    if(!d)d=future.find(free);if(!d)return;plan[d].push({...k,moved:d!==k.d0});hard.add(d);});
  const doneKm=days.reduce((a,d)=>a+dayKm(d),0);const keyLeft=Object.values(plan).flat().reduce((a,x)=>a+x.km,0);
  let rest=W.km-doneKm-keyLeft;
  const isHard=d=>hard.has(d);const r5=x=>Math.round(x*2)/2;
  /* 終わったポイント練習の翌日はリカバリー（回数を使い切っていても） */
  const rec=[...hard].map(d=>addDays(d,1)).filter(d=>free(d)&&keys.some(k=>k.done===addDays(d,-1)));
  rec.forEach(d=>{if(rest<2)return;const km=r5(Math.min(5,Math.max(4,rest)));plan[d].push({name:'リカバリージョグ',km,detail:`${rngE(P)}。前の日の疲れを流す。ゆっくり30分ほど`,type:'e'});rest-=km;});
  let n=Math.max(0,easyN-easyDone-rec.length);const ez=new Set(items.filter(x=>x.type==='e').map(x=>x.d0));/* 元のメニューでイージーだった日を先に使う */
  const cand=future.filter(free).sort((x,y)=>((ez.has(x)?0:2)+(isHard(addDays(x,1))?1:0))-((ez.has(y)?0:2)+(isHard(addDays(y,1))?1:0)));
  if(rest>=2&&n===0&&cand.length)n=1;n=Math.min(n,cand.length,Math.max(rest>=2?1:0,Math.floor(rest/4)));
  let pick=cand.slice(0,n).sort();
  const put=(d,km)=>{const before=isHard(addDays(d,1));plan[d].push({name:before?'軽いジョグ（翌日がポイント練習）':'イージーラン',km,detail:rngE(P)+(before?'。30分以内・最後に流し100m×3本':''),type:'e'});};
  pick.forEach((d,i)=>{let km=r5(Math.min(10,Math.max(4,rest/(pick.length-i))));if(isHard(addDays(d,1)))km=Math.min(km,5);rest-=km;put(d,km);});
  const extra=cand.filter(d=>!pick.includes(d));while(rest>=4&&extra.length){const d=extra.shift();const km=r5(Math.min(rest,isHard(addDays(d,1))?5:8));rest-=km;put(d,km);}
  if(rest>=1){for(const d of pick){const it=plan[d].find(x=>x.type==='e');if(!it||isHard(addDays(d,1)))continue;const a=r5(Math.min(rest,10-it.km));if(a>=0.5){it.km+=a;rest-=a;}}}
  return {...W,days:plan,doneKeys:keys.filter(k=>k.done)};}
const rngE=P=>`${paceStr(P.easy[0])}〜${paceStr(P.easy[1])}/km`;
function card(R,t,goal,race,o){o=o||{};const PL=plan(R,t,goal,race);if(!PL)return '';
  const mon=mondayOf(t);const W0=PL.weeks.find(w=>w.mon===mon),N=PL.weeks.find(w=>w.mon===addDays(mon,7));if(!W0)return '';const W=adapt(W0,R,t,PL.P);
  const byDay={};R.forEach(r=>{byDay[r.d]=(byDay[r.d]||0)+(+r.km||0);});
  const done=Object.keys(W.days).reduce((a,d)=>a+(byDay[d]||0),0);
  const row=d=>{const a=W.days[d];const did=byDay[d];const past=d<t,isT=d===t;
    const dk=(W.doneKeys||[]).filter(k=>k.done===d);
    const menu=dk.length?dk.map(x=>`<div><b style="color:${COL[x.type]}">${x.name}</b> <span class="text-[11px] text-muted">やった</span></div>`).join(''):a.length?a.map(x=>`<div><b style="color:${COL[x.type]}">${x.name} ${Math.round(x.km*10)/10}km</b>${x.moved?' <span class="text-[10.5px] text-muted">（日を動かしました）</span>':''}<div class="text-[11px] text-muted">${x.detail}</div></div>`).join(''):did?'<span class="text-muted">イージー</span>':'<span class="text-muted">休み</span>';
    const mark=did?`<span style="color:var(--accent)">✅ ${Math.round(did*10)/10}km</span>`:(past&&a.length?'<span class="text-muted">—</span>':'');
    return `<div class="flex gap-2 py-1.5 ${isT?'rounded-lg px-2 -mx-2':''}" style="${isT?'background:rgba(46,125,50,.08)':''}"><div class="w-[74px] shrink-0 text-[12px] ${isT?'font-bold':''}">${md(d)}${isT?'<br><span class="text-[10.5px]" style="color:var(--accent)">今日</span>':''}</div><div class="flex-1 text-[12.5px]">${menu}</div><div class="shrink-0 text-[11.5px]">${mark}</div></div>`;};
  const nx=N?Object.keys(N.days).filter(d=>N.days[d].length).map(d=>`${md(d).replace(/^\d+\/\d+/,'')}${N.days[d].map(x=>`${x.name} ${Math.round(x.km)}km`).join('・')}`).join('／'):'';
  return `<h2 class="h2">今週のメニュー</h2><div class="card p-4">
   <div class="flex items-baseline justify-between text-[12px]"><b>${KIND[W.kind]}・予定 ${W.km}km</b><span>走った ${Math.round(done*10)/10}km</span></div>
   <div class="mt-1 text-[11px] leading-relaxed text-muted">${o.fromPred?`目標が入っていないので、今の予想 ${fmtT(goal)} に合わせています。目標を入れると、そのペースに変わります。`:`目標 ${fmtT(goal)}（マラソンペース ${paceStr(PL.P.mp)}/km）に合わせたメニューです。`}</div>
   <div class="mt-2 divide-y divide-black/5">${Object.keys(W.days).map(row).join('')}</div>
   ${nx?`<div class="mt-2 text-[11.5px] leading-relaxed"><b>来週（${KIND[N.kind]}・${N.km}km）</b>：${nx}</div>`:''}
   <div class="mt-2 text-[10.5px] leading-relaxed text-muted">決まり：週の距離の目安は1週ごとに10%ずつ増やし、4週目ごとに軽い週。ロング走は毎週2.5kmずつ伸ばして最大30km。最後の2週は少しずつ減らす。ポイント練習は、テンポ走→1kmインターバル→マラソンペース走の順。曜日は動かしてOK（ポイント練習とロング走の間は1日あける）。</div></div>`;}
const api={plan,card,baseKm,paces,adapt};
if(typeof module!=='undefined')module.exports=api;else root.FPLAN=api;
})(typeof window!=='undefined'?window:globalThis);
