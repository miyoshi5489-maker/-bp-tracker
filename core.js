// みよトレ ラン（ベータ）の計算部分。画面を持たないので node でもテストできる。
// 予想タイムの式・推移グラフの考え方は、洋平さんの本体（bp-tracker）と同じ。個人のデータや日程は一切持たない。
(function(root){
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d);};
const diffDays=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const dow=s=>parse(s).getDay();
const mondayOf=s=>addDays(s,-((dow(s)+6)%7));
const today=()=>ymd(new Date());
const DOW=['日','月','火','水','木','金','土'];
const md=s=>`${+s.slice(5,7)}/${+s.slice(8)}（${DOW[dow(s)]}）`;
const fmtT=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${pad(m)}:${pad(x)}`:`${m}:${pad(x)}`;};
const paceStr=s=>{s=Math.round(s);return `${Math.floor(s/60)}'${pad(s%60)}"`;};
const parseTime=t=>{t=String(t||'').trim();if(!t)return null;const p=t.split(':').map(Number);if(p.some(isNaN))return null;return p.length===3?p[0]*3600+p[1]*60+p[2]:p.length===2?p[0]*60+p[1]:p[0]*60;};
const r1=v=>Math.round(v*10)/10;

// ── 予想タイム（2つの式の平均）
// ①タンダの式：フルのペース(秒/km)＝17.1＋140×e^(−0.0053×週km)＋0.55×練習の平均ペース（直近8週）
// ②ヴィッカーズ＆ヴァートシックの式（2016）：直近6週で一番良い5km以上のランを、心拍の余裕で全力に直し、リーゲル(1.07)＋週の距離でフルへ
function runPred(R0,t){const R=R0.filter(r=>r.km>=0.2&&r.sec>0&&r.d<=t).sort((a,b)=>a.d<b.d?1:-1);const P=r=>r.sec/r.km;const okp=r=>P(r)>=210&&P(r)<=600;
  const R8=R.filter(r=>r.d>=addDays(t,-55));const first=R8.length?R8[R8.length-1].d:t;const wks=Math.max(1,Math.min(8,(diffDays(first,t)+1)/7));
  const K=R8.reduce((x,r)=>x+r.km,0)/wks;const M=R8.filter(r=>r.km>=2&&okp(r));const Pm=M.length?M.reduce((x,r)=>x+r.sec,0)/M.reduce((x,r)=>x+r.km,0):0;
  const tanda=Pm&&K?(17.1+140*Math.exp(-0.0053*K)+0.55*Pm)*42.195:null;
  const R12=R.filter(r=>r.d>=addDays(t,-83)&&r.km>=3&&r.hr>0&&okp(r));const hrTop=R12.length?Math.max(...R12.map(r=>r.hr)):0;
  const mpw=K/1.609344;
  const cand=R.filter(r=>r.km>=5&&r.d>=addDays(t,-41)&&okp(r)).map(r=>{const f=r.hr&&hrTop?Math.max(.85,Math.min(1,r.hr/hrTop)):1;const race=r.sec*f;const vR=42195/(race*Math.pow(42.195/r.km,1.07));const vM=0.16018617+0.83076202*vR+0.06423826*(mpw/10);return {r,adj:42195/vM};}).sort((a,b)=>a.adj-b.adj)[0]||null;
  const parts=[tanda,cand&&cand.adj].filter(Boolean);
  return {pro:parts.length?parts.reduce((x,y)=>x+y,0)/parts.length:null,tanda,cand,K,Pm,both:!!(tanda&&cand)};}
function predTrend(R,t,span){const out=[];const from=addDays(t,-span);for(let k=0;k<=span;k++){const d=addDays(from,k);const x=runPred(R,d);if(x.pro)out.push({d,k,v:x.pro,both:x.both});}return out;}

// ── ペース（目標タイムから）
function paces(goal){const mp=goal/42.195;return {mp,easy:[mp+60,mp+90],long:[mp+45,mp+75],tempo:mp-20,interval:mp-40};}
const rng=a=>`${paceStr(a[0])}〜${paceStr(a[1])}/km`;

// ── プランを自動で作る（大会名・日付・目標タイム・今の週の距離・走れる曜日から）
// 決まり：週の距離は1週ごとに最大8%増、4週目ごとに2割減らす（回復週）。最後の3週は少しずつ減らす（テーパー：8割→6割→レース週3割）。
// テーパーは一番多かった週を基準にする。ロング走は週の3割まで・最大32km・前の回＋2.5kmまで。ポイント練習は時期で変える（前半テンポ走→中盤インターバル→後半マラソンペース走）。
function peakFor(goal){return goal<=3*3600?80:goal<=3.5*3600?60:goal<=4*3600?50:goal<=4.5*3600?42:35;}
function buildPlan(S,t){if(!S||!S.race||!S.race.date||!S.race.goal)return null;t=t||today();
  const race=S.race.date;if(race<=t)return {weeks:[],race,P:paces(S.race.goal)};
  const P=paces(S.race.goal);const start=mondayOf(t),last=mondayOf(race);const n=diffDays(start,last)/7+1;
  const k0=Math.max(10,+S.weeklyKm||20);const peak=Math.max(k0,Math.min(peakFor(S.race.goal),k0*1.8));
  const runDays=(S.days&&S.days.length?S.days:[2,4,6,0]).map(Number);const longDow=+(S.longDow??0),qDow=+(S.qDow??3);
  const weeks=[];let km=k0,prevLong=Math.max(8,k0*0.35),top=k0;const build=Math.max(1,n-3);
  for(let i=0;i<n;i++){const mon=addDays(start,i*7);const left=n-1-i;let kind='build',wk;
    if(left===0){kind='race';wk=Math.round(top*0.3);}else if(left===1){kind='taper';wk=Math.round(top*0.6);}else if(left===2){kind='taper';wk=Math.round(top*0.8);}
    else{if(i>0)km=Math.min(peak,km*1.08);const rec=i>0&&(i+1)%4===0;kind=rec?'recovery':'build';wk=Math.round(rec?km*0.8:km);top=Math.max(top,wk);}
    const phase=i/build;let longKm=0,q=null;
    if(kind==='build'||kind==='recovery'){longKm=Math.round(Math.min(wk*0.3,32,prevLong+2.5));if(kind==='build')prevLong=longKm;
      if(kind==='recovery')q={name:'イージー＋流し',km:Math.round(Math.max(5,wk*0.12)),detail:`${rng(P.easy)}。最後に100m×4本を気持ちよく速く`,type:'e'};
      else if(phase<0.35){const f=Math.max(4,Math.round(wk*0.12));q={name:'テンポ走',km:f+3,detail:`アップ2km→${f}kmを${paceStr(P.tempo)}/km→ダウン1km`,type:'q'};}
      else if(phase<0.65){const r=Math.max(4,Math.min(8,Math.round(wk*0.08)));q={name:'1kmインターバル',km:r+4,detail:`アップ2km→1km×${r}本を${paceStr(P.interval)}/km（間は400mジョグ）→ダウン2km`,type:'q'};}
      else{const m=Math.max(6,Math.min(16,Math.round(wk*0.25)));q={name:'マラソンペース走',km:m+3,detail:`アップ2km→${m}kmを${paceStr(P.mp)}/km→ダウン1km`,type:'q'};}}
    else if(kind==='taper'){longKm=Math.round(Math.min(wk*0.3,16));q={name:'マラソンペース走（短め）',km:Math.max(6,Math.round(wk*0.2)),detail:`うち半分を${paceStr(P.mp)}/km`,type:'q'};}
    const days={};for(let d=0;d<7;d++){const date=addDays(mon,d);days[date]=[];}
    const dateOf=jsdow=>addDays(mon,(jsdow+6)%7);
    if(kind==='race'){days[race]=[{name:S.race.name||'レース',km:42.195,detail:`目標 ${fmtT(S.race.goal)}（${paceStr(P.mp)}/km）`,type:'race'}];
      const pre=runDays.map(dateOf).filter(d=>d<race&&diffDays(d,race)>=2).slice(-2);pre.forEach(d=>days[d].push({name:'ジョグ',km:4,detail:`${rng(P.easy)}。脚を軽く動かすだけ`,type:'e'}));}
    else{if(longKm)days[dateOf(longDow)].push({name:kind==='taper'?'ロング（短め）':'ロング走',km:longKm,detail:`${rng(P.long)}。話せるくらいの速さ`,type:'l'});
      if(q)days[dateOf(qDow)].push(q);
      const easyDays=runDays.filter(x=>x!==longDow&&x!==qDow).map(dateOf);const rest=Math.max(0,wk-longKm-(q?q.km:0));
      const per=easyDays.length?Math.max(4,Math.round(rest/easyDays.length)):0;let used=0;
      easyDays.forEach(d=>{if(used+per>rest+3)return;used+=per;days[d].push({name:'イージーラン',km:per,detail:rng(P.easy),type:'e'});});}
    weeks.push({mon,kind,km:wk,days});}
  return {weeks,race,P};}

// ── AIの「変更コード」：{"miyo":1,"moves":[["元の日","移す日"]],"skip":["日"],"goal":"3:45:00","weeklyKm":25}
function parseChange(text){const s=String(text||'');const i=s.indexOf('{');if(i<0)return null;let depth=0;
  for(let j=i;j<s.length;j++){if(s[j]==='{')depth++;else if(s[j]==='}'){depth--;if(!depth){try{const o=JSON.parse(s.slice(i,j+1));return o&&o.miyo?o:parseChange(s.slice(j+1));}catch{return parseChange(s.slice(j+1));}}}}return null;}
const isDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(x);
function applyChange(S,o){const out={...S,changes:{moves:{...((S.changes||{}).moves||{})},skip:[...((S.changes||{}).skip||[])]}};const did=[];
  (o.moves||[]).forEach(m=>{if(Array.isArray(m)&&isDate(m[0])&&isDate(m[1])){out.changes.moves[m[0]]=m[1];did.push(`${md(m[0])}の練習を${md(m[1])}に`);}});
  (o.skip||[]).forEach(d=>{if(isDate(d)&&!out.changes.skip.includes(d)){out.changes.skip.push(d);did.push(`${md(d)}は休み`);}});
  if(o.goal){const g=parseTime(o.goal);if(g&&g>2*3600&&g<8*3600){out.race={...out.race,goal:g};did.push(`目標を${fmtT(g)}に`);}}
  if(o.weeklyKm&&+o.weeklyKm>0&&+o.weeklyKm<200){out.weeklyKm=+o.weeklyKm;did.push(`今の週の距離を${o.weeklyKm}kmに`);}
  return {S:out,did};}
// プランの日ごとの練習に、変更（移動・休み）を当てる
function dayPlan(plan,S){const all={};if(!plan)return all;plan.weeks.forEach(w=>Object.entries(w.days).forEach(([d,a])=>{all[d]=(all[d]||[]).concat(a);}));
  const C=S.changes||{};Object.entries(C.moves||{}).forEach(([a,b])=>{if(all[a]&&all[a].length){all[b]=(all[b]||[]).concat(all[a].map(x=>({...x,moved:a})));all[a]=[];}});
  (C.skip||[]).forEach(d=>{all[d]=[];});return all;}

// ── AIに貼る質問文（洋平さんが作った型。どのAIでも答えの質がそろうように）
function aiPrompt(S,runs,plan,t,ask){const D=dayPlan(plan,S);const P=plan?plan.P:null;const x=runPred(runs,t);
  const recent=runs.filter(r=>r.d>=addDays(t,-13)&&r.d<=t).sort((a,b)=>a.d<b.d?-1:1);
  const next=[...Array(7)].map((_,i)=>addDays(t,i)).map(d=>`${d}（${DOW[dow(d)]}）：${(D[d]||[]).map(p=>`${p.name} ${p.km}km（${p.detail}）`).join('／')||'休み'}`);
  return [
`あなたは市民ランナー専門のマラソンコーチです。下のデータだけを使って、日本語でやさしく答えてください。推測で数字を作らないでください。`,
``,`# 目標`,`大会：${S.race.name||'（未設定）'}　日付：${S.race.date}（あと${diffDays(t,S.race.date)}日）　目標：${fmtT(S.race.goal)}（${P?paceStr(P.mp):'-'}/km）`,
`今日：${t}　今の予想タイム（練習から）：${x.pro?fmtT(x.pro):'まだ出せない'}`,
``,`# 直近14日のラン（日付・距離・タイム・平均ペース・平均心拍）`,...(recent.length?recent.map(r=>`${r.d} ${r.km}km ${fmtT(r.sec)} ${paceStr(r.sec/r.km)}/km 心拍${r.hr||'-'}${r.memo?'　メモ：'+r.memo:''}`):['（記録なし）']),
``,`# これから7日の予定`,...next,
``,`# 相談したいこと`,ask||'直近の走りの評価と、これからの1週間の過ごし方を教えてください。',
``,`# 答え方`,`1. 結論を最初に1〜2文で。`,`2. 走りの評価（良かった点・直す点）を、上のデータの数字を使って3つまで。`,`3. これからの1週間で気をつけることを3つまで。`,`4. 体の痛みや体調不良の話があれば、無理をしない方を勧めること。`,
`5. 予定を変えた方が良い時だけ、最後に次の形のコードを1つだけ出してください（変えない時は出さない）。日付は YYYY-MM-DD。`,
'```json','{"miyo":1,"moves":[["元の日","移す日"]],"skip":["休みにする日"]}','```',
`　・目標タイムを変える時は "goal":"3:45:00"、今の週の距離を直す時は "weeklyKm":25 を足せます。`].join('\n');}

// ── 「洋平さんに送る」まとめ（使われ方＋アンケート。記録の中身は入れない）
function usageSummary(U,t){const days=Object.keys(U.days||{}).filter(d=>d>=addDays(t,-6)&&d<=t);const pages={};days.forEach(d=>Object.entries(U.days[d]).forEach(([k,v])=>{pages[k]=(pages[k]||0)+v;}));
  return {daysUsed:days.length,pages,ai:Object.entries(U.ai||{}).filter(([d])=>d>=addDays(t,-6)).reduce((s,[,v])=>s+v,0)};}

const api={pad,ymd,parse,addDays,diffDays,dow,mondayOf,today,DOW,md,fmtT,paceStr,parseTime,r1,runPred,predTrend,paces,rng,buildPlan,parseChange,applyChange,dayPlan,aiPrompt,usageSummary};
if(typeof module!=='undefined')module.exports=api;else root.MIYO=api;
})(this);
