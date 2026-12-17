window.runningFriends = function() {
  const live = window.RUN_FRIENDS_LIVE;
  const shared = window.FRIEND_REC;
  if (window.FRIEND_MODE || !shared?.sharedRuns?.length) return live;
  const people = [...(live?.people || [])];
  for (const friend of shared.sharedRuns) {
    const index = people.findIndex(p => !p.me && friend.name !== '仲間' && p.name === friend.name);
    if (index < 0) people.push(friend);
    else people[index] = {...people[index], ...friend};
  }
  return {...live, at: live?.at || shared.at, people};
};
// ─────────────────────────────────────────────
// ラン：篠山マラソン 3時間30分切り だけを考えたページ（記録はGarminから自動）
// ─────────────────────────────────────────────
(function(){
const GOAL=3.5*3600,GOAL0=GOAL;                       // 3時間30分
const fmtT=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${pad(m)}:${pad(x)}`:`${m}:${pad(x)}`;};

// 予想タイムの推移（12/8 洋平さん「予想タイムの推移をグラフでも見たい」）：その日までの記録だけで runPred をその日ごとに計算し直す
const PRED_SPAN_KEY='yohei_pred_span';
function predTrend(PR,t,span){const out=[];const from=addDays(t,-span);let k=0;for(let d=from;d<=t;d=addDays(d,1),k++){const R=PR.filter(r=>r.d<=d);const x=runPred(R,d);if(x.pro)out.push({d,k,v:x.pro,both:!!(x.tanda&&x.cand)});}return out;} // both：①②の2つの式がそろった日（②は直近6週に5km以上のランが要る。ない日は①だけで、値が飛びやすいので点線にする）
window.PRED_PTS={};window.PRED_OPEN=window.PRED_OPEN||{};window.predFriend=function(n){window.PRED_OPEN[n]=!window.PRED_OPEN[n];const y=scrollY;window.renderRunStats().then(()=>scrollTo(0,y));};window.predTip=function(ev,id){id=id||'me';const P=window.PRED_PTS[id],svg=document.getElementById('pred-svg-'+id);if(!P||!svg)return;const bb=svg.getBoundingClientRect();const x=(ev.clientX-bb.left)/bb.width*P.W;
  const kx=(x-P.l)/(P.W-P.l-P.r)*P.N;const p=P.L.reduce((a,c)=>Math.abs(c.k-kx)<Math.abs(a.k-kx)?c:a,P.L[0]);const cx=P.X(p.k),cy=P.Y(p.v);
  const g=document.getElementById('pred-tip-'+id);g.style.display='';const [ln,c,rc,t1,t2]=g.children;ln.setAttribute('x1',cx);ln.setAttribute('x2',cx);c.setAttribute('cx',cx);c.setAttribute('cy',cy);
  t1.textContent=md(p.d);t2.textContent='予想 '+fmtT(p.v)+(p.both?'':'（①だけ）');const w=Math.max(t1.getComputedTextLength(),t2.getComputedTextLength())+16;let bx=cx+8;if(bx+w>P.W-2)bx=cx-8-w;let by=cy-42;if(by<2)by=cy+10;
  rc.setAttribute('x',bx);rc.setAttribute('y',by);rc.setAttribute('width',w);t1.setAttribute('x',bx+8);t1.setAttribute('y',by+13);t2.setAttribute('x',bx+8);t2.setAttribute('y',by+28);};
function predChart(PR,t,o){o=o||{};const GOAL=o.goal||GOAL0;const id=o.id||'me',col=o.color||'var(--accent)';let span=90;try{span=+localStorage.getItem(PRED_SPAN_KEY)||90;}catch{}
  const L=predTrend(PR,t,span);if(L.length<2)return '';
  const W=358,H=170,l=40,r=10,tp=14,b=22;const vs=L.map(p=>p.v);let lo=Math.min(...vs,GOAL),hi=Math.max(...vs);lo=Math.floor((lo-300)/600)*600;hi=Math.ceil((hi+300)/600)*600;
  const N=span,X=k=>l+k/N*(W-l-r),Y=v=>tp+(hi-v)/(hi-lo)*(H-tp-b);
  const yt=[];for(let v=lo;v<=hi;v+=hi-lo>3600?1800:600)yt.push(v);
  const hm=v=>{v=Math.round(v/60);return `${Math.floor(v/60)}:${pad(v%60)}`;};
  window.PRED_PTS[id]={L,X,Y,W,l,r,tp,b,N};
  const segs=[];L.forEach((p,i)=>{const q=L[i-1];const adj=q&&p.k-q.k===1;if(!q||q.both!==p.both||!adj){if(adj&&p.both)segs[segs.length-1].pts.push(p);segs.push({both:p.both,pts:adj&&!p.both?[q]:[]});}segs[segs.length-1].pts.push(p);}); // つなぎ目は点線側に入れる
  const lines=segs.map(g=>g.pts.length<2?`<circle cx="${X(g.pts[0].k)}" cy="${Y(g.pts[0].v)}" r="1.6" fill="${g.both?col:'var(--muted)'}"/>`:`<polyline fill="none" stroke="${g.both?col:'var(--muted)'}" stroke-width="${g.both?2.2:1.4}" ${g.both?'':'stroke-dasharray="3 3"'} stroke-linejoin="round" points="${g.pts.map(p=>`${X(p.k).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ')}"/>`).join('');
  const LB=L.filter(p=>p.both);const first=LB[0]||L[0],last=L[L.length-1],best=(LB.length?LB:L).reduce((a,c)=>c.v<a.v?c:a,(LB.length?LB:L)[0]);const diff=Math.round((last.v-first.v)/60);
  const xt=[0,Math.round(N/2),N].map(k=>`<text x="${X(k)}" y="${H-6}" font-size="10" text-anchor="${k?k===N?'end':'middle':'start'}" fill="var(--muted)">${md(addDays(t,k-N))}</text>`).join('');
  const btn=n=>`<button class="pill ${n===span?'text-surface':''}" style="background:${n===span?'var(--accent)':'var(--line)'}" onclick="try{localStorage.setItem('${PRED_SPAN_KEY}',${n})}catch{};renderRunStats()">${n===365?'1年':n+'日'}</button>`;
  const head=`<div class="flex items-center justify-between"><h2 class="h2">予想タイムの推移</h2><div class="flex gap-1">${[30,90,365].map(btn).join('')}</div></div>`;
  return `<div class="grid gap-2">${o.compact?'':head}
   <div class="${o.compact?'mt-2 rounded-2xl border border-line p-3':'card p-4'}">${o.compact?`<div class="mb-1 flex items-center justify-between"><b class="text-[12.5px]">予想タイムの推移</b><div class="flex gap-1">${[30,90,365].map(btn).join('')}</div></div>`:''}<div class="flex items-baseline justify-between text-[12.5px]"><span class="text-muted">${md(first.d)} ${fmtT(first.v)} → 今</span><b class="num text-[16px]" style="color:${diff<=0?'var(--accent)':'#e65100'}">${fmtT(last.v)}（${diff<=0?'':'+'}${diff}分）</b></div>
   <svg id="pred-svg-${id}" data-noswipe viewBox="0 0 ${W} ${H}" class="mt-1 w-full" style="height:auto;touch-action:pan-y;cursor:crosshair" onpointerdown="predTip(event,'${id}')" onpointermove="if(event.buttons||event.pointerType==='touch')predTip(event,'${id}')">
    ${yt.map(v=>`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l-4}" y="${Y(v)+3}" font-size="10" text-anchor="end" fill="var(--muted)">${hm(v)}</text>`).join('')}
    <line x1="${l}" x2="${W-r}" y1="${Y(GOAL)}" y2="${Y(GOAL)}" stroke="var(--warn)" stroke-dasharray="4 3"/><text x="${W-r}" y="${Y(GOAL)-4}" font-size="10" text-anchor="end" fill="var(--warn)">目標 ${o.goalLabel||'3:30'}</text>
    ${lines}
    <circle cx="${X(last.k)}" cy="${Y(last.v)}" r="3.5" fill="${col}"/>
    ${xt}<g id="pred-tip-${id}" style="display:none;pointer-events:none"><line y1="${tp}" y2="${H-b}" stroke="var(--muted)" stroke-dasharray="2 2"/><circle r="4.5" fill="var(--surface,#fff)" stroke="var(--accent)" stroke-width="2.2"/><rect rx="6" height="34" fill="var(--surface,#fff)" stroke="var(--line)"/><text font-size="10" fill="var(--muted)"></text><text font-size="12.5" font-weight="700" fill="var(--accent)"></text></g></svg>
   <div class="text-[11px] text-muted">その日までの練習だけで、毎日の予想を計算し直した線です。点線は②の式の材料（直近6週に5km以上のラン）がなく①だけで出した日で、値が飛びやすいので参考までに。線がない所は練習の記録がない時期です。一番良かったのは ${md(best.d)} の ${fmtT(best.v)}。</div></div></div>`;}
const hm=s=>{s=Math.round(s/60);return `${Math.floor(s/60)}時間${pad(s%60)}分`;};
const pace=r=>r.runTime/r.runDist;
const ok=r=>r.runDist>=2&&pace(r)>=210&&pace(r)<=600;   // 短いウォームアップや入力ミスを外す
const eff=r=>r.runHr>0?(r.runDist*1000/(r.runTime/60))/r.runHr:0;
const riegel=r=>r.runTime*Math.pow(42.195/r.runDist,1.06); // マラソンの予想（目安）
// GarminのVO2max・フル予想（Garmin自動の記録のメモに入る：「｜VO2max 52｜Garmin予想フル 3:41:20」）
const vo2Of=r=>{const m=(r.note||'').match(/VO2max\s*(\d+(?:\.\d+)?)/);return m?+m[1]:0;};
const gpOf=r=>{const m=(r.note||'').match(/Garmin予想フル (\d+):(\d\d):(\d\d)/);return m?(+m[1])*3600+(+m[2])*60+(+m[3]):0;};
// VO2max（VDOT）からフルの時間：ダニエルズの式（スタミナが十分ある前提なので、速めに出る目安）
const vdotMarathon=v=>{const f=t=>{const vel=42195/t;return (-4.6+0.182258*vel+0.000104*vel*vel)/(0.8+0.1894393*Math.exp(-0.012778*t)+0.2989558*Math.exp(-0.1932605*t))-v;};let a=100,b=500;for(let i=0;i<60;i++){const m=(a+b)/2;if(f(m)>0)a=m;else b=m;}return (a+b)/2*60;};
// 一緒に篠山を走る仲間（Garminのランニングチャレンジ）。Garmin自動取り込みが1時間ごとに RUN_FRIENDS_LIVE を作る
const FRIEND_NAMES={'西田勇貴':'西田勇貴くん','大喜多佑介':'大喜多佑介くん','岡洋平':'岡洋平くん'};
// Garminの名前にスペースが入っていても拾う（12/14 岡洋平くんを追加）
const friendName=n=>FRIEND_NAMES[n]||FRIEND_NAMES[String(n||'').replace(/\s/g,'')]||n;
// ── 予想タイム（洋平さんも仲間も同じ計算。VO2maxからの予想は出さない＝洋平さんの指示）
// 練習からの見立て：(a) 直近8週の週平均距離と平均ペース（タンダの式：フルのペース秒/km＝17.1＋140×e^(−0.0053×週km)＋0.55×練習の平均ペース）
//   と (b) 直近6週で一番良い5km以上のランを、その時の心拍の余裕で全力に直してからフルへ（リーゲルの式）、の平均
const runPred=(R0,t)=>{const R=R0.filter(r=>r.km>=0.2&&r.sec>0).sort((a,b)=>a.d<b.d?1:-1);const P=r=>r.sec/r.km;const okp=r=>P(r)>=210&&P(r)<=600;
  const d8=addDays(t,-55);const R8=R.filter(r=>r.d>=d8&&r.d<=t);const first=R8.length?R8[R8.length-1].d:t;const wks=R.some(r=>r.d<d8)?8:Math.max(1,Math.min(8,(diffDays(first,t)+1)/7)); // 12/14 評価：8週より前にも走っていれば、窓は固定で8週（休み明けに週の距離が水増しされていた）
  const K=R8.reduce((x,r)=>x+r.km,0)/wks;const M=R8.filter(r=>r.km>=2&&okp(r));const Pm=M.length?M.reduce((x,r)=>x+r.sec,0)/M.reduce((x,r)=>x+r.km,0):0;
  const tanda=Pm&&K?(17.1+140*Math.exp(-0.0053*K)+0.55*Pm)*42.195:null;
  const R12=R.filter(r=>r.d>=addDays(t,-83)&&r.km>=3&&r.hr>0&&okp(r));const hrS=R12.map(r=>r.hr).sort((a,b)=>b-a);const hrTop=hrS.length?(hrS.length>=3?hrS[1]:hrS[0]):0; // 12/14 評価：いちばん高い1本（ベルトのノイズ）で全部が全力換算になっていたので2番目を使う
  // (b) ヴィッカーズとヴァートシックの式（2016・約2,500人の市民ランナー）：短い距離のタイムを全力に直し、リーゲル(1.07)のフルの速さに、週の距離を足して直す
  //   フルの速さ(m/秒)＝0.16018617＋0.83076202×リーゲルのフルの速さ＋0.06423826×(週のマイル÷10)。週の距離が少ないほど、短い距離のタイムよりフルが遅くなる
  const mpw=K/1.609344;
  const cand=R.filter(r=>r.km>=5&&r.d>=addDays(t,-41)&&okp(r)).map(r=>{const f=r.hr&&hrTop?Math.max(.85,Math.min(1,r.hr/hrTop)):1;const race=r.sec*f;const vR=42195/(race*Math.pow(42.195/r.km,1.07));const vM=0.16018617+0.83076202*vR+0.06423826*(mpw/10);return {r,race,rg:race*Math.pow(42.195/r.km,1.06),adj:42195/vM,f};}).sort((a,b)=>a.adj-b.adj)[0];
  const parts=[tanda,cand?cand.adj:null].filter(Boolean);const pro=parts.length?parts.reduce((x,y)=>x+y,0)/parts.length:null;
  const v=(R.find(r=>r.vo2)||{}).vo2||0;const w7=R.filter(r=>r.d>=addDays(t,-6));
  return {vo2:v,vPred:v?vdotMarathon(v):null,pro,tanda,K,Pm,cand,hrTop,last:R[0],w7n:w7.length,w7km:w7.reduce((x,r)=>x+r.km,0),longest:Math.max(0,...R.filter(r=>r.d>=addDays(t,-41)).map(r=>r.km)),recent:R.slice(0,3),
    month:R.filter(r=>r.d.startsWith(t.slice(0,7))).reduce((x,r)=>x+r.km,0)};};
const proWhy=x=>[x.tanda?`①練習量とペース（タンダの式）：直近8週（今週の分も入る）の平均で週${km1(x.K)}km・平均${paceStr(x.Pm)}/km → ${fmtT(x.tanda)}`:'',x.cand?`②一番良いラン＋週の距離（ヴィッカーズの式）：${md(x.cand.r.d)}の${km1(x.cand.r.km)}km（${paceStr(x.cand.r.sec/x.cand.r.km)}/km${x.cand.r.hr?'・心拍'+x.cand.r.hr:''}${x.cand.f<1?`、心拍の余裕${Math.round((1-x.cand.f)*100)}%を足すと全力で${fmtT(x.cand.race)}`:''}）＋直近8週の平均の週${km1(x.K/1.609344)}マイル（${km1(x.K)}km） → ${fmtT(x.cand.adj)}（週の距離を入れないリーゲルの式だと${fmtT(x.cand.rg)}）`:''].filter(Boolean).join('／');
// 2026年の月ごとの距離（1月〜今月）と合計。洋平さんはアプリの記録、仲間はGarminのラン（取れていない月は「—」）
function yearTable(FL,runs,t){const Y=t.slice(0,4);const ms=[];for(let i=1;i<=+t.slice(5,7);i++)ms.push(`${Y}-${String(i).padStart(2,'0')}`);
  const fr=FL.people.filter(p=>!p.me);const cols=[{name:'洋平さん',km:m=>runs.filter(r=>r.date.startsWith(m)).reduce((s,r)=>s+(+r.runDist||0),0),ok:()=>true},
    ...fr.map(p=>({name:friendName(p.name),km:m=>(p.runs||[]).filter(r=>r.d.startsWith(m)).reduce((s,r)=>s+(+r.km||0),0),ok:m=>{const full=p.full!=null?p.full:(p.runs||[]).length<120;const from=p.from||(p.runs||[]).map(r=>r.d).sort()[0]||'9999';return !!full||from<=m+'-01';}}))];
  const cell=(c,m)=>c.ok(m)?km1(c.km(m)):'—';const all=c=>ms.every(m=>c.ok(m));
  return `<div class="card overflow-hidden"><table class="w-full text-[13px]"><thead><tr class="text-[11px] text-muted"><th class="px-3 py-2 text-left">${Y}年</th>${cols.map(c=>`<th class="px-2 py-2 text-right">${esc(c.name.replace(/くん$/,''))}</th>`).join('')}</tr></thead><tbody>
    ${ms.map(m=>`<tr class="border-t border-line"><td class="px-3 py-1.5">${+m.slice(5)}月${m===t.slice(0,7)?'<span class="text-[10px] text-muted">（今月）</span>':''}</td>${cols.map(c=>`<td class="num px-2 py-1.5 text-right">${cell(c,m)}</td>`).join('')}</tr>`).join('')}
    <tr class="border-t-2 border-line font-bold"><td class="px-3 py-2">合計</td>${cols.map(c=>`<td class="num px-2 py-2 text-right">${all(c)?km1(ms.reduce((s,m)=>s+c.km(m),0))+'km':'—'}</td>`).join('')}</tr>
  </tbody></table><p class="px-3 pb-2 text-[11px] text-muted">単位km。洋平さんはアプリの記録、2人はGarminのランから（「—」は読み込めていない月）。</p></div>`;}
window.RUNPRED=(R,t)=>runPred(R,t);window.PREDCHART=(R,t,o)=>predChart(R,t,o);window.PROWHY=x=>proWhy(x);window.FMTT=s=>fmtT(s);
const friendView=(p,t)=>({name:friendName(p.name),score:p.score,...runPred(p.runs||[],t)});

// 週の距離：計画（うすい枠）と実際（塗り）
function weekChart(rows,curIdx){
  const W=340,H=170,L=26,R=4,T=16,B=26;const mx=Math.max(20,...rows.map(r=>Math.max(r.v,r.plan)))*1.08;const bw=(W-L-R)/rows.length;
  const Y=v=>T+(H-T-B)*(1-v/mx);let s=`<svg viewBox="0 0 ${W} ${H}" class="w-full" role="img" aria-label="週ごとの距離（計画と実際）">`;
  [0,20,40,60].filter(v=>v<mx).forEach(v=>{s+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--line)"/><text x="${L-4}" y="${Y(v)+3}" text-anchor="end" font-size="9" style="fill:var(--muted)">${v}</text>`;});
  rows.forEach((r,i)=>{const x=L+i*bw+bw*.14,w=bw*.72;
    s+=`<rect x="${x}" y="${Y(r.plan)}" width="${w}" height="${Y(0)-Y(r.plan)}" rx="2" style="fill:var(--accent-soft);stroke:var(--accent)" stroke-width=".6" stroke-dasharray="2 1.5"/>`;
    if(r.v>0)s+=`<rect x="${x+w*.15}" y="${Y(r.v)}" width="${w*.7}" height="${Y(0)-Y(r.v)}" rx="2" style="fill:${i===curIdx?'var(--accent2)':'var(--accent)'}"/>`;
    if(i===curIdx)s+=`<text x="${x+w/2}" y="${Math.min(Y(r.v),Y(r.plan))-4}" text-anchor="middle" font-size="9" font-weight="bold" style="fill:var(--accent2)">今週</text>`;
    if(r.d.endsWith('-01')||i%3===0)s+=`<text x="${x+w/2}" y="${H-8}" text-anchor="middle" font-size="9" style="fill:var(--muted)">${+r.d.slice(5,7)}/${+r.d.slice(8)}</text>`;});
  return s+'</svg>';
}

window.toggleRunFriends=function(){try{const v=localStorage.getItem('yohei_run_friends')!=='0';localStorage.setItem('yohei_run_friends',v?'0':'1');}catch{}window.renderRunStats();};
window.renderRunStats=async function(){
  const el=$('p-runstats');const t=today();if(!el.innerHTML)el.innerHTML='<div class="text-sm text-muted">読み込み中…</div>';
  const recs=await getRecs();const bd=byDate(recs);
  const runs=recs.filter(r=>r.runDist>0&&r.runTime>0).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.id-b.id);
  const days=diffDays(t,RACE);
  // 予想タイム：直近6週の5km以上のランから一番良いもの（全力でない日も含むので、実力より遅めに出る目安）
  const recent=runs.filter(r=>ok(r)&&r.runDist>=5&&r.date>=addDays(t,-41));
  const best=recent.sort((a,b)=>riegel(a)-riegel(b))[0];const pred=best?riegel(best):null;
  // VO2max とGarminの予想（一番新しい値）。練習で記録が入るたびに自動で変わる
  const vRuns=runs.filter(r=>vo2Of(r));const vLast=vRuns[vRuns.length-1];const vPred=vLast?vdotMarathon(vo2Of(vLast)):null;
  const gRuns=runs.filter(r=>gpOf(r));const gLast=gRuns[gRuns.length-1];const gPred=gLast?gpOf(gLast):null;
  const MEPR=runs.map(r=>({d:r.date,km:r.runDist,sec:r.runTime,hr:r.runHr,vo2:vo2Of(r)}));const ME=runPred(MEPR,t);
  const main=ME.pro;
  const gap=main?main-GOAL:null;
  const hist=runs.filter(r=>r.runDist>=1&&r.runTime>0).slice(-8).reverse(); // 1km以上のランは全部出す（12/4 洋平さん：1.5kmのジョグが出ない）
  const fShow=(()=>{try{return localStorage.getItem('yohei_run_friends')!=='0';}catch{return true;}})();
  const FL=window.runningFriends();
  // 関門
  const runOn=(d,sp,fast)=>runs.filter(r=>(sp?(r.date>=addDays(d,sp[0])&&r.date<=addDays(d,sp[1])):r.date===d)&&(!fast||r.runDist>=9.5)).sort((a,b)=>fast?(a.runTime/a.runDist-b.runTime/b.runDist):(b.runDist-a.runDist))[0]; // fast：10km本気走は、一番速いペースの9.5km以上のラン
  /* 12/15 評価：関門の合格ラインが4'58"/km固定で、週メニューが指示したマラソンペースで走ると「未達」の赤が出ていた */
  const P=window.PLAN.paceAt(t,runs);
  const mpSlow=(()=>{const m=String(P.mp).match(/(\d+)'(\d+)/g);if(!m)return 298;const x=m[m.length-1].match(/(\d+)'(\d+)/);return +x[1]*60+ +x[2];})();
  const gates=[
    {d:'2026-12-17',t:'10km本気走リベンジ（12/17木の朝）',goal:'目標は50分台前半（5\'00"〜5\'10"/km）。アップ2km＋流し100m×2本→1〜2km 5\'10"（心拍165まで）→3〜7km 5\'00"（心拍172まで・上りは心拍を守る）→8〜10kmで上げて出し切る。通過：2km 10分20秒・5km 25分20秒・7km 35分20秒。5kmまでに心拍175を超えたらペースを10秒/km落とす。47分は3時間30分プランに切り替える条件で、今日の目標ではない',dist:10,span:[-10,3],fast:1,lim:3180},
    {d:'2026-12-24',t:'ハーフをマラソンペースで（12/23水の夜か24木の朝）',goal:'21.1kmを最後まで同じ速さで。4\'58"/kmは3時間30分プランに切り替える条件で、今日の目標ではない',lim:Math.round(mpSlow*21.0975),dist:21.0975,span:[-10,7]}, /* 12/14 評価：3時間30分の条件②は12/14〜12/31を見るのに、ここは12/23〜24だけで食い違っていた */
    {d:'2027-01-07',t:'30km走①（1/6水の夜か7木の朝）',goal:'ゆっくり入って、最後まで歩かずに走りきる',dist:30,span:[-1,0]},
    {d:'2027-01-21',t:'30km走②（1/20水の夜か21木の朝）',goal:`最後の10kmをマラソンペースで（${P.mp}）。ここで余裕があれば、本番は3時間40分前後を狙える`,dist:30,span:[-1,0]},
    {d:'2027-02-11',t:'30kmの壁の練習（2/10水の夜か11木・祝の朝）',goal:'32km。はじめの20kmはLSDより少し速いくらいで入り、残り12kmを 4\'58"/km。歩かずに終える',dist:32,span:[-1,0]}, /* 12/15 評価：2/11は「36kmをレースペース」をやめたのに関門だけ36kmのままで、32kmを走っても「記録なし」になっていた */
    {d:RACE,t:'篠山マラソン',goal:'3時間30分切り',lim:GOAL,dist:42.195},
  ]  .map(g=>({...g,goal:g.lim?`${g.goal}　＝ 1km ${paceStr(Math.floor(g.lim/g.dist))} より速く`:g.goal}))
  .map(g=>{const r=g.d<=t||(g.span&&addDays(g.d,g.span[0])<=t)?runOn(g.d,g.span,g.fast):null;let res='',st='';
    if(r&&g.fast&&r.runDist>=g.dist*0.95){const tt=r.runTime*Math.pow(g.dist/r.runDist,1.06);res=fmtT(tt)+'（10km換算）';st=(g.lim&&tt>g.lim)?'ng':'ok';} // 12/14 評価：速さを見ずに「✓達成」にしていた
    else if(r&&r.runDist>=g.dist*0.95){const tt=g.lim?r.runTime*Math.pow(g.dist/r.runDist,1.06):r.runTime;res=g.lim?fmtT(tt):`${km1(r.runDist)}km`;st=g.lim?(tt<=g.lim?'ok':'ng'):'ok';}
    else if((g.span?addDays(g.d,g.span[1]):g.d)<t)st='miss';return {...g,res,st,left:diffDays(t,g.d)};});
  // 今週
  const mon=mondayOf(t);const week=[...Array(7)].map((_,i)=>addDays(mon,i));
  const RW=window.PLAN.runWeeks(runs);const S3=window.PLAN.sub330Status(runs);const curW=window.PLAN.runWeek(t,runs);const wDone=m=>runs.filter(r=>r.date>=m&&r.date<=addDays(m,6)).reduce((x,r)=>x+r.runDist,0);
  const MON_GOAL=[['2026-12',174],['2027-01',230]];const monKm=k=>runs.filter(r=>r.date.startsWith(k)).reduce((x,r)=>x+r.runDist,0);
  // 週の距離（10/26〜本番）
  const w0='2026-10-26';const wk=[];for(let m=w0;m<=mondayOf(RACE);m=addDays(m,7)){const e=addDays(m,6);wk.push({d:m,plan:plannedKm(m,e),v:runs.filter(r=>r.date>=m&&r.date<=e).reduce((s,r)=>s+r.runDist,0)});}
  const curIdx=wk.findIndex(x=>x.d===mon);const thisW=wk[curIdx]||{v:0,plan:0};
  const longest=Math.max(0,...runs.filter(r=>r.date>=addDays(t,-41)).map(r=>r.runDist));
  // 1月からの変化（月ごと）
  const months=[];for(let i=1;i<=12;i++){const k=`2026-${pad(i)}`;if(k>t.slice(0,7))break;const R=runs.filter(r=>r.date.startsWith(k));const M=R.filter(ok);const H=M.filter(r=>r.runHr>0);
    months.push({k,n:+k.slice(5),km:R.reduce((s,r)=>s+r.runDist,0),p:M.length?M.reduce((s,r)=>s+r.runTime,0)/M.reduce((s,r)=>s+r.runDist,0):0,hr:H.length?H.reduce((s,r)=>s+r.runHr,0)/H.length:0,ef:H.length?H.reduce((s,r)=>s+eff(r),0)/H.length:0,lg:Math.max(0,...R.map(r=>r.runDist))});}
  const mm=months.filter(m=>m.ef);const e0=mm[0],e1=mm[mm.length-1];const bestKm=months.reduce((a,b)=>b.km>a.km?b:a,months[0]||{km:0});
  // 一番良かった頃（2019/12〜2020/2/9 神戸バレンタインラブラン）と今を比べる
  const win=(a,b)=>runs.filter(r=>r.date>=a&&r.date<=b);
  const sumUp=(a,b)=>{const R=win(a,b),M=R.filter(ok),H=M.filter(r=>r.runHr>0),wks=(diffDays(a,b)+1)/7;const b10=M.filter(r=>r.runDist>=9.5).sort((x,y)=>pace(x)-pace(y))[0];
    return {kmw:R.reduce((s,r)=>s+r.runDist,0)/wks,nw:new Set(R.map(r=>r.date)).size/wks,ef:H.length?H.reduce((s,r)=>s+eff(r),0)/H.length:0,hard:M.length?M.filter(r=>pace(r)<300).length/wks:0,b10};};
  const race20=runs.find(r=>/バレンタイン/.test(r.note||''));
  const peak=race20?sumUp(addDays(race20.date,-70),addDays(race20.date,-1)):null,now=sumUp(addDays(t,-69),t);
  /* 12/17 洋平さん「バレンタインの何日前にどういう状態だったかも。今と同じ“本番まであと何日”の時点で比べたい・毎日更新」：
     今が篠山まで days 日なら、当時もバレンタインの days 日前までの10週で同じ数字を出す（毎日ずれていく） */
  const sameD=race20&&days>0?addDays(race20.date,-days):null;
  /* 記録は2019年11月16日から（それより前はない）。10週の窓が記録の始まりより前に出る時は、記録のある日から数えて平均し、何日分かを書く */
  const firstD=runs.length?runs.map(r=>r.date).sort()[0]:null;const sameA=sameD?(firstD&&addDays(sameD,-69)<firstD?firstD:addDays(sameD,-69)):null;
  const sameCov=sameD?diffDays(sameA,sameD)+1:0,same=sameD&&sameCov>=1?sumUp(sameA,sameD):null;
  const PS=window.PLAN.PACE_STAGES;
  /* 12/15 評価：段階は日付でなく走れた記録で開く。今どこにいて、次が開く条件は何かを出す */
  const pi=PS.indexOf(P);const ni=pi>=0?pi+1:PS.findIndex(x=>!window.PLAN.paceGateOpen(PS.indexOf(x)));
  const nextP=PS[ni>0?ni:1]||null;const nextOpen=nextP?window.PLAN.paceGateOpen(PS.indexOf(nextP)):false;
  const dot=st=>st==='ok'?'<span class="text-accent">✓ 達成</span>':st==='ng'?'<span class="text-warn">未達</span>':st==='miss'?'<span class="text-muted">記録なし</span>':'';
  el.innerHTML=`
  <div class="hero p-5"><div class="relative z-[1] grid gap-3">
    <div class="flex items-center justify-between text-[12px] font-bold"><span>篠山マラソン 3/7（日）</span><span class="rounded-full bg-black/25 px-2.5 py-0.5">あと ${days} 日</span></div>
    <div class="grid grid-cols-2 gap-2">
      <div class="rounded-2xl bg-black/20 p-3"><div class="text-[11px] font-bold opacity-90">目標</div><div class="num text-[24px] font-semibold leading-tight">3:30:00</div><div class="text-[11px] opacity-90">4'58"/km</div></div>
      <div class="rounded-2xl bg-black/20 p-3"><div class="text-[11px] font-bold opacity-90">今の予想（練習から）</div><div class="num text-[24px] font-semibold leading-tight">${ME.pro?fmtT(ME.pro):'—'}</div><div class="text-[11px] opacity-90">${ME.pro?paceStr(ME.pro/42.195)+'/km':'情報なし'}</div></div>
    </div>
    ${ME.pro?`<div class="text-[14px] font-bold">${ME.pro>GOAL?`あと <span class="num text-xl">${Math.round((ME.pro-GOAL)/60)}</span> 分 縮める`:'目標ペースに届いています'}</div>`:''}
  </div></div>
  ${/* 12/15 評価：ページが11,500px（約17画面）あるのに目次がなく、一番下の「今すぐ取り込む」まで16回スワイプが要った */''}
  <div class="flex flex-wrap gap-1.5" data-noswipe>${[['rs-week','今週'],['rs-gate','関門'],['rs-plan','プラン'],['rs-friends','仲間'],['rs-recent','記録']].map(([i,l])=>`<button class="pill" style="background:var(--line)" onclick="var e=document.getElementById('${i}');if(e)e.scrollIntoView({behavior:'smooth',block:'start'})">${l}</button>`).join('')}</div>
  <div id="rs-week" style="scroll-margin-top:60px"></div>
  ${(()=>{const sc=curW?window.PLAN.weekSchedule(curW.mon,runs,t):null;if(!sc)return '<div class="card p-4 text-[13px] text-muted">週プランは11/30の週から始まります。</div>';
    const pct=sc.target?Math.round(sc.doneKm/sc.target*100):0;const nx=window.PLAN.nextWeekPreview(curW.mon,runs,t);
    const row=d=>{const run=d.done;const isT=d.d===t;const st=d.status==='done'?'<span class="text-accent font-bold">✓</span>':d.status==='today'?'<span class="chip k-genie">今日</span>':'';
      /* 12/15 評価：長い説明（12/17の本気走は861px）をそのまま出していて、週の7日が1画面で見えなかった。
         「今日」の itemRow と同じように、70字を超えたら畳む */
      const pl=d.plan.map(p=>{const dt=String(p.detail||'');const head=dt.split('\n')[0];
        const body=`<div class="whitespace-pre-line text-[11.5px] text-muted">${esc(dt)}　👟 ${esc(p.shoe)}</div>`;
        return `<div><b>${esc(p.name)}</b> <span class="num text-sky">${p.km}km</span>`+(dt.length>70
          ? `<div class="text-[11.5px] text-muted">${esc(head.length>40?head.slice(0,40)+'…':head)}　👟 ${esc(p.shoe)}</div>`
            +`<details><summary class="flex min-h-[44px] cursor-pointer list-none items-center text-[12.5px] font-bold text-accent">やり方をぜんぶ見る ›</summary>${body}</details>`
          : body)+`</div>`;}).join('');
      const dn=run.map(r=>`<div class="text-[12.5px]"><span class="text-accent font-bold">走った</span> <span class="num">${km1(r.runDist)}km・${paceStr(r.runTime/r.runDist)}/km${r.runHr?'・心拍'+Math.round(r.runHr):''}</span></div>`).join('');
      const rest=!pl&&!dn?`<div class="text-[12px] text-muted">${d.blocked?'ゴルフの日（走らない）':d.status==='past'?'—':'ランはお休み'}</div>`:'';
      return `<div class="flex gap-3 border-t border-line py-2 first:border-0 ${isT?'rounded-xl bg-accent-soft px-2':''}"><div class="w-[4.6rem] shrink-0 whitespace-nowrap num text-[13px] font-bold">${md(d.d)}</div><div class="min-w-0 flex-1 grid gap-1">${dn}${pl}${rest}</div><div class="shrink-0">${st}</div></div>`;};
    return `<div class="grid gap-2"><div class="flex items-baseline justify-between"><h2 class="h2">今週のラン（毎日）</h2><span class="num text-[13px] text-muted"><b class="text-fg">${km1(sc.doneKm)}</b> / ${sc.target} km（${pct}%）</span></div>
    <div class="card p-4 text-[13px] leading-relaxed"><div class="mb-1 font-bold text-[15px]">${esc(curW.title)}</div>
      ${bar(sc.doneKm,sc.target)}
      <div class="mt-2">${sc.days.map(row).join('')}</div>
      ${sc.moved.length||sc.dropped.length?`<div class="border-t border-line py-2 text-[12px] font-bold text-sand">${esc([...sc.moved.map(x=>x+'動かしました'),...sc.dropped.map(k=>k.name+'は今週は入る日がないので見送り（来週に回す）')].join('。'))}</div>`:''}
      <div class="border-t border-line py-2 text-[12px] text-muted"><b class="text-fg">今週の量の決め方</b>　${esc(sc.adj.notes.join('。')||'予定どおり')}</div>
      <div class="border-t border-line py-2 text-[12px] font-bold text-sand">${esc(window.PLAN.shoeNote(curW))}</div>
      <p class="text-[11.5px] text-muted">走った記録（距離・ペース・心拍）が入るたびに、残りの日を組み直します。予定の日に走れなくても、ポイント練習（ロング・速い練習）は間を1日あけて残りの日に移します。</p></div>
    ${nx?(()=>{const nmon=addDays(curW.mon,7);let scN=null;try{scN=window.PLAN.weekSchedule(nmon,runs,t);}catch(e){}const sun=parse(t).getDay()===0;
      return `<div class="card p-4 text-[13px] leading-relaxed"><div class="font-bold">来週のラン：${esc(nx.w.title)}　<span class="num">${nx.target}km</span></div><div class="mt-1 text-[12px] text-muted">${esc(nx.adj.notes.join('。'))}。${sun?'今日（日曜）の時点のメニューです。今日走った分が入ると組み直します。':'日曜には毎日のメニューが開いた状態で出ます。'}</div>
      ${scN?`<details class="mt-2" ${sun?'open':''}><summary class="flex min-h-[44px] cursor-pointer list-none items-center text-[12.5px] font-bold text-accent">来週の毎日のメニュー</summary><div class="mt-1">${scN.days.map(row).join('')}</div></details>`:''}</div>`;})():''}
    </div>`;})()}
  <div id="rs-gate" style="scroll-margin-top:60px"></div>
  <div class="grid gap-2"><h2 class="h2">次の関門</h2>
    <div class="card divide-y divide-line px-4">${gates.map(g=>`<div class="flex items-start gap-3 py-3"><div class="w-14 shrink-0 text-center"><div class="num text-[13px] font-bold">${+g.d.slice(5,7)}/${+g.d.slice(8)}</div><div class="text-[10px] text-muted">${g.left>0?'あと'+g.left+'日':g.left===0?'今日':''}</div></div>
      ${/* 12/15 評価：長い説明が生のままで、まん中の列が96pxまで潰れ、12/17の行が552pxになっていた。畳んで、結果は下に */''}
      <div class="min-w-0 flex-1"><div class="flex items-baseline justify-between gap-2"><div class="font-bold">${g.t}</div><div class="shrink-0 text-right text-[12px] font-bold">${g.res?`<span class="num text-sm">${g.res}</span> `:''}${dot(g.st)}</div></div>
        ${String(g.goal).length>60
          ? `<div class="text-[12px] text-muted">${esc(String(g.goal).slice(0,38))}…</div><details><summary class="flex min-h-[44px] cursor-pointer list-none items-center text-[12.5px] font-bold text-accent">やり方をぜんぶ見る ›</summary><div class="whitespace-pre-line text-[12px] text-muted">${g.goal}</div></details>`
          : `<div class="text-[12px] text-muted">${g.goal}</div>`}</div></div>`).join('')}</div></div>

  <div class="grid gap-2"><h2 class="h2">月の目標</h2>
    <div class="card divide-y divide-line px-4">${MON_GOAL.map(([k,g])=>{const v=monKm(k);return `<div class="py-2.5"><div class="flex items-baseline justify-between text-[13px]"><b>${+k.slice(5)}月 ${g}km</b><span class="num"><b>${km1(v)}</b> / ${g}km</span></div><div class="mt-1 h-2 overflow-hidden rounded-full" style="background:var(--line)"><div class="h-full rounded-full" style="width:${Math.min(100,v/g*100)}%;background:var(--accent)"></div></div></div>`;}).join('')}</div></div>


  <div id="rs-plan" style="scroll-margin-top:60px"></div>
  <div class="grid gap-2"><h2 class="h2">週ごとのプラン（本番まで）</h2>
    <div class="card p-4 text-[13px] leading-relaxed"><div class="font-bold">${S3.on?`✓ 3時間30分プランに切り替え済み（${+S3.from.slice(5,7)}/${+S3.from.slice(8)}の週から）`:'3時間30分プランへの切り替え'}</div>
      <div class="mt-1">${S3.okTen?'✓':'□'} ①10km本気走（12/17リベンジ）を47分以内${S3.ten?`：${md(S3.ten.r.date)} ${fmtT(S3.ten.t)}（10km換算）`:''}</div>
      <div>${S3.okHalf?'✓':'□'} ②ハーフ（12/23〜24）を平均4'58"/km以内${S3.half?`：${md(S3.half.date)} ${km1(S3.half.runDist)}km・${paceStr(S3.half.runTime/S3.half.runDist)}/km`:''}</div>
      <div class="mt-1 text-[12px] text-muted">2つそろうと、次の週から自動で差し替え：週の距離を約15%増やし（いちばん多い週62km）、レースペースで走る距離を増やします（30km走は最後の10〜12kmをレースペース、1月末にロング26km・うち16kmをレースペース）。急に増やしすぎない決まりと疲れの判定はそのまま効くので、体が追いつかない週は自動で減ります。</div></div>
    ${(()=>{const rowf=w=>{const past=w.mon<=t;const v=wDone(w.mon);const cur=curW&&w.mon===curW.mon;return `<tr class="border-t border-line first:border-0 ${cur?'font-bold':''}" ${cur?'style="background:var(--accent-soft)"':''}><td class="px-3 py-2 align-top whitespace-nowrap">${+w.mon.slice(5,7)}/${+w.mon.slice(8)}〜</td><td class="py-2 align-top">${esc(w.title)}<div class="text-[11.5px] font-normal text-muted">${esc(w.key.map(k=>k[0]+' '+k[1].split('\n')[0].replace(/（[\s\S]*$/,'')).join('・'))}</div></td><td class="num px-3 py-2 text-right align-top whitespace-nowrap">${past?`<b>${km1(v)}</b>/`:''}${w.km}km</td></tr>`;};const near=RW.filter(w=>w.mon>=mondayOf(t)&&w.mon<=addDays(mondayOf(t),21));const rest=RW.filter(w=>near.indexOf(w)<0);return `<div class="card overflow-hidden"><table class="w-full text-[13px]"><tbody>${near.map(rowf).join('')}</tbody></table></div>`+(rest.length?`<details><summary class="flex min-h-[44px] cursor-pointer list-none items-center text-[12.5px] font-bold text-accent">本番までの全部の週（${rest.length}週）›</summary><div class="card mt-1 overflow-hidden"><table class="w-full text-[13px]"><tbody>${rest.map(rowf).join('')}</tbody></table></div></details>`:'');})()}
    <p class="text-[11px] text-muted">月の目標：${MON_GOAL.map(([k,g])=>`${+k.slice(5)}月${g}km`).join('・')}。ペースは「今の練習ペース」の段階に合わせて自動で変わります。</p>
  </div>

  ${(()=>{/* 12/17 洋平さん「予想タイムの出し方は予想タイムの推移とつなげて」：出し方は推移の欄の中に、たためる形で入れる */const how=`<details><summary class="flex min-h-[44px] cursor-pointer list-none items-center text-[13px] font-bold text-accent">予想タイムの出し方 ›</summary><div class="mt-1 grid gap-2">
    <div class="card p-4 text-[13px] leading-relaxed">2つの式の平均（マラソンの予想式の論文のまとめでも「1つの式に頼らず、いくつかの式で見る」のがおすすめ）。①直近8週の練習量と平均ペースから出すタンダの式。②直近6週で一番良いランを心拍の余裕の分だけ全力に直し、週の距離も入れて出すヴィッカーズの式（練習量が少ないとフルで失速する分まで入る）。12/17の10km本気走が入ると②がもっと正確になります。<div class="mt-1 text-[12px] text-muted">${esc(proWhy(ME))}</div></div>
    ${hist.length?`<div class="card overflow-hidden"><table class="w-full text-[13px]"><thead><tr class="text-[11px] text-muted"><th class="px-3 py-2 text-left">練習</th><th class="px-3 py-2 text-right">その時の予想</th></tr></thead><tbody>${hist.map(r=>{const x=runPred(runs.filter(z=>z.date<=r.date).map(z=>({d:z.date,km:z.runDist,sec:z.runTime,hr:z.runHr})),r.date);return `<tr class="border-t border-line"><td class="px-3 py-2">${md(r.date)} ${km1(r.runDist)}km</td><td class="num px-3 py-2 text-right">${x.pro?fmtT(x.pro):'—'}</td></tr>`;}).join('')}</tbody></table></div><p class="text-[11px] text-muted">Garminで走るたびに自動で更新されます。</p>`:''}
    </div></details>`;const c=predChart(MEPR,t);return c?c.replace(/<\/div>\s*$/,how+'</div>'):`<div class="grid gap-2"><h2 class="h2">予想タイムの推移</h2>${how}</div>`;})()}${window.tstatusMe?`<div class="grid gap-2"><h2 class="h2">トレーニングステータス</h2>${tstatusMe(t)}</div>`:''}
  ${window.runDetailCard?runDetailCard():''}

  <div id="rs-friends" style="scroll-margin-top:60px"></div>
  <div class="grid gap-2"><div class="flex items-center justify-between"><h2 class="h2">仲間と篠山（ランニングチャレンジ）</h2><button class="btn-sm" onclick="toggleRunFriends()">${fShow?'隠す':'表示する'}</button></div>
    ${fShow?(FL&&FL.people&&FL.people.length?`
    <div class="card overflow-hidden"><table class="w-full text-[13px]"><thead><tr class="text-[11px] text-muted"><th class="px-3 py-2 text-left">${FL.challenge&&FL.challenge.end?`〜${md(FL.challenge.end)}`:''}</th><th class="py-2 text-right">チャレンジ</th><th class="px-3 py-2 text-right">フルの予想</th></tr></thead><tbody>
      ${FL.people.slice().sort((a,b)=>(+b.score||0)-(+a.score||0)).map((p,i)=>{const f=p.me?null:friendView(p,t);return `<tr class="border-t border-line ${p.me?'font-bold':''}"><td class="px-3 py-2">${i+1}. ${p.me?'洋平さん':esc(f.name)}</td><td class="num py-2 text-right">${p.score!=null?km1(+p.score/1000)+'km':'—'}</td>${(x=>`<td class="num px-3 py-2 text-right">${x.pro?fmtT(x.pro):'<span class="text-muted">情報なし</span>'}</td>`)(p.me?ME:f)}</tr>`;}).join('')}
    </tbody></table></div>
    ${yearTable(FL,runs,t)}
    ${[{me:1},...FL.people.filter(p=>!p.me)].map(p=>{const f=p.me?{...ME,name:'洋平さん'}:friendView(p,t);return `<div class="card p-4 text-[13px] leading-relaxed"><div class="mb-2 flex items-center justify-between gap-2"><b class="text-[16px]">${esc(f.name)}</b><span class="chip" style="background:var(--sky-soft);color:var(--sky)">${f.last?'最後のラン '+md(f.last.d):'最近のランなし'}</span></div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px"><div style="background:var(--sky-soft);border-radius:14px;padding:8px 6px;text-align:center"><div class="text-[11px] font-bold" style="color:var(--sky)">直近7日</div><div class="num text-[15px] font-bold" style="color:var(--sky)">${f.w7n}回・${km1(f.w7km)}km</div></div><div style="background:var(--accent-soft);border-radius:14px;padding:8px 6px;text-align:center"><div class="text-[11px] font-bold" style="color:var(--accent)">今月</div><div class="num text-[15px] font-bold" style="color:var(--accent)">${km1(f.month)}km</div></div><div style="background:var(--sand-soft);border-radius:14px;padding:8px 6px;text-align:center"><div class="text-[11px] font-bold" style="color:var(--sand)">6週の最長</div><div class="num text-[15px] font-bold" style="color:var(--sand)">${km1(f.longest)}km</div></div></div>
      <div class="mt-2" style="border-radius:14px;padding:10px 12px;background:var(--plum-soft);cursor:pointer" onclick="predFriend('${esc(f.name)}')"><div class="flex items-baseline justify-between gap-2"><span class="text-[12px] font-bold" style="color:var(--plum)">フルの予想 <span class="font-normal text-muted">${(window.PRED_OPEN||{})[f.name]?'▲ グラフを閉じる':'▼ タップで推移のグラフ'}</span></span><b class="num text-[22px]" style="color:var(--plum)">${f.pro?fmtT(f.pro):'情報なし'}</b></div>${/* 12/15 評価：式の説明が1人200px×4人＝800px。毎朝は要らないので畳む */''}${proWhy(f)?`<details data-noswipe onclick="event.stopPropagation()"><summary class="flex min-h-[44px] cursor-pointer list-none items-center text-[11.5px] font-bold" style="color:var(--plum)">どうやって出した？ ›</summary><div class="text-[11.5px] text-muted">${esc(proWhy(f))}</div></details>`:`<div class="text-[11.5px] text-muted">直近の練習が少なく計算できません</div>`}</div>
      ${(window.PRED_OPEN||{})[f.name]?predChart(p.me?MEPR:(p.runs||[]),t,{id:'f'+(p.me?'me2':String(f.name).length+'_'+encodeURIComponent(f.name).replace(/%/g,'')),color:'var(--plum)',compact:1}):''}${f.recent.length?`<div class="mt-1 text-[12px] text-muted">${f.recent.map(r=>`${md(r.d)} ${km1(r.km)}km ${paceStr(r.sec/r.km)}/km${r.hr?'・心拍'+r.hr:''}`).join('<br>')}</div>`:''}${window.runnerButton?runnerButton(p.me?'me':p.name,t):''}</div>`;}).join('')}
    <p class="text-[11px] text-muted">Garminのチャレンジ更新（${FL.at?md(String(FL.at).slice(0,10))+' '+String(FL.at).slice(11):'情報なし'}）。予想の出し方は洋平さんと同じ（上の「予想タイムの出し方」）。</p>`
    :'<div class="card p-4 text-[13px] text-muted">Garminのチャレンジをまだ読み込めていません（1時間ごとに自動で読みます）。</div>'):''}
  </div>

  <div class="grid gap-2"><h2 class="h2">週の距離（計画と実際）</h2>
    <div class="card p-3">${weekChart(wk,curIdx)}
      <div class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted"><span><i class="mr-1 inline-block h-2.5 w-3 rounded-sm align-middle" style="background:var(--accent-soft);outline:1px dashed var(--accent)"></i>計画</span><span><i class="mr-1 inline-block h-2.5 w-3 rounded-sm align-middle" style="background:var(--accent)"></i>走った距離</span><span>直近6週の最長 <b class="num text-fg">${km1(longest)}km</b>（本番前に32km）</span></div></div></div>

  <div class="grid gap-2"><h2 class="h2">今の練習ペース</h2>
    <div class="card px-4"><div class="py-2.5 text-[12px] font-bold text-accent">${esc(P.name)}<span class="ml-1 font-normal text-muted">${esc(P.why)}</span></div>
    ${[['イージー','easy'],['ロング走','long'],['マラソンペース','mp'],['テンポ走','tempo'],['インターバル','interval']].map(([n,k])=>`<div class="flex items-center justify-between border-t border-line py-2.5"><span class="text-[14px]">${n}</span><span class="num text-[14px] font-semibold">${P[k]}</span></div>`).join('')}
    ${nextP?`<div class="border-t border-line py-2.5 text-[12px] text-muted">次の段階：${esc(nextP.name)}（マラソンペース ${nextP.mp}）<br><span class="${nextOpen?'text-accent':''}">${nextOpen?'✓ 条件クリア。'+md(nextP.from)+'から切り替わります':'条件：'+esc(nextP.why)}</span></div>`:''}</div></div>

  ${peak?`<div class="grid gap-2"><h2 class="h2">一番良かった頃と比べる</h2>
    <div class="card p-4 text-[13px]"><div class="mb-2 leading-relaxed">${md(race20.date).replace(/（.）/,'')}（${race20.date.slice(0,4)}年）の神戸バレンタインラブラン：<b class="num">${km1(race20.runDist)}km ${fmtT(race20.runTime)}（${paceStr(pace(race20))}/km・心拍${race20.runHr}）</b>。マラソンに直すと約 <b class="num">${fmtT(riegel(race20))}</b> の力です。</div>
    <table class="w-full"><thead><tr class="text-[11px] text-muted"><th class="py-1.5 text-left">直前10週の平均</th><th class="py-1.5 text-right">当時</th><th class="py-1.5 text-right">今（〜${md(t).replace(/（.）/,'')}）</th></tr></thead><tbody>
    ${[['週の距離',x=>km1(x.kmw)+'km'],['走った日（週）',x=>x.nw.toFixed(1)+'日'],['5分/kmより速い練習（週）',x=>x.hard.toFixed(1)+'回'],['効率（心拍1回で進む距離）',x=>x.ef?x.ef.toFixed(2)+'m':'—'],['10km以上で一番速い',x=>x.b10?paceStr(pace(x.b10))+'/km':'—']].map(([n,f])=>`<tr class="border-t border-line"><td class="py-2">${n}</td><td class="num py-2 text-right font-bold">${f(peak)}</td><td class="num py-2 text-right">${f(now)}</td></tr>`).join('')}</tbody></table>
    <p class="mt-2 text-[12px] font-bold">${(()=>{const L=[['週の距離',now.kmw/peak.kmw],['走った日',now.nw/peak.nw],['速い練習',peak.hard?now.hard/peak.hard:1],['効率',peak.ef?now.ef/peak.ef:1]].map(([n,r])=>`${n} ${Math.round(Math.min(r,9.99)*100)}%`);return '当時と比べて今は：'+L.join('・');})()}</p>
    ${same?`<div class="mt-4 mb-1 font-bold">本番まで あと${days}日 の時点で比べる</div>
    <div class="mb-2 text-[12px] leading-relaxed text-muted">当時の${sameD.slice(0,4)}年${+sameD.slice(5,7)}月${+sameD.slice(8)}日は、バレンタインまで あと${days}日。今日（篠山まで あと${days}日）と同じ位置です。毎日1日ずつ進みます。${sameCov<70?`<br><b class="text-fg">当時の記録は${md(firstD).replace(/（.）/,'')}（${firstD.slice(0,4)}年）からしかないため、当時の数字は${sameCov}日分の平均です${sameCov<21?'（まだ参考程度。日がたつほど正確になります）':''}。</b>`:''}</div>
    <table class="w-full"><thead><tr class="text-[11px] text-muted"><th class="py-1.5 text-left">その日までの10週の平均</th><th class="py-1.5 text-right">当時 あと${days}日</th><th class="py-1.5 text-right">今 あと${days}日</th></tr></thead><tbody>
    ${[['週の距離',x=>km1(x.kmw)+'km'],['走った日（週）',x=>x.nw.toFixed(1)+'日'],['5分/kmより速い練習（週）',x=>x.hard.toFixed(1)+'回'],['効率（心拍1回で進む距離）',x=>x.ef?x.ef.toFixed(2)+'m':'—'],['10km以上で一番速い',x=>x.b10?paceStr(pace(x.b10))+'/km':'—']].map(([n,f])=>`<tr class="border-t border-line"><td class="py-2">${n}</td><td class="num py-2 text-right font-bold">${f(same)}</td><td class="num py-2 text-right">${f(now)}</td></tr>`).join('')}</tbody></table>
    <p class="mt-2 text-[12px] leading-relaxed">${(()=>{const up=(a,b,f)=>a&&b?`${f(a)}→${f(b)}`:'—';const L=[];
      L.push(`週の距離 ${up(same.kmw,peak.kmw,v=>km1(v)+'km')}`);L.push(`速い練習 ${up(same.hard,peak.hard,v=>v.toFixed(1)+'回')}`);if(same.ef&&peak.ef)L.push(`効率 ${up(same.ef,peak.ef,v=>v.toFixed(2)+'m')}`);
      const cmp=now.kmw>=same.kmw?'今の週の距離は、当時の同じ時期より多い（量では当時に勝っている）':'今の週の距離は、当時の同じ時期の'+Math.round(now.kmw/(same.kmw||1)*100)+'%';
      const ms=[];for(let m=sameD.slice(0,7);m<=race20.date.slice(0,7);m=addDays(m+'-28',7).slice(0,7)){const v=runs.filter(r=>r.date.startsWith(m)&&r.date>=sameD&&r.date<=race20.date).reduce((x,r)=>x+ +r.runDist,0);ms.push(`${+m.slice(5)}月${m===sameD.slice(0,7)?`（${+sameD.slice(8)}日〜）`:m===race20.date.slice(0,7)?`（〜${+race20.date.slice(8)}日）`:''} ${Math.round(v)}km`);}
      const mon=`当時のここから本番までの月ごとの距離：${ms.join('・')}。`;
      return sameCov<21?mon:`<b>当時はここから本番までに</b>：${L.join('・')}。${cmp}。<br>${mon}`;})()}</p>`:''}
    <p class="text-[11px] text-muted">更新：${md(t).replace(/（.）/,'')}　最新のラン ${runs.length?md(runs[runs.length-1].date).replace(/（.）/,''):'—'}${(window.RUN_FRIENDS_LIVE||{}).at?`・Garmin取り込み ${String(window.RUN_FRIENDS_LIVE.at).slice(5).replace('-','/')}`:''}（走るたびに自動で更新。「今」は今日までの10週の平均）</p>
    <p class="mt-2 text-[11.5px] leading-relaxed text-muted">当時は週4日ほど走り、週2回ほど5分/kmより速い練習（10kmを4'14"など）を入れていました。効率がこの頃の水準に近づくほど、3時間30分切りが現実になります。</p></div></div>`:''}
  <div class="grid gap-2"><h2 class="h2">1月からの変化</h2>
    ${e0&&e1?`<p class="text-[13px] leading-relaxed">心拍1回で進む距離（効率）は ${e0.n}月 <b>${e0.ef.toFixed(2)}m</b> → ${e1.n}月 <b>${e1.ef.toFixed(2)}m</b>（${((e1.ef/e0.ef-1)*100).toFixed(0)}%）。月の距離は${bestKm.n}月の ${km1(bestKm.km)}km が最高。</p>`:''}
    <div class="card overflow-hidden"><table class="w-full text-[13px]"><thead><tr class="text-[11px] text-muted"><th class="px-3 py-2 text-left">月</th><th class="py-2 text-right">距離</th><th class="py-2 text-right">平均ペース</th><th class="py-2 text-right">心拍</th><th class="px-3 py-2 text-right">効率</th></tr></thead>
    <tbody>${months.map(m=>`<tr class="border-t border-line"><td class="px-3 py-2">${m.n}月</td><td class="num py-2 text-right ${m===bestKm?'font-bold text-accent':''}">${km1(m.km)}</td><td class="num py-2 text-right">${m.p?paceStr(m.p):'—'}</td><td class="num py-2 text-right">${m.hr?Math.round(m.hr):'—'}</td><td class="num px-3 py-2 text-right ${m===e1?'font-bold text-accent':''}">${m.ef?m.ef.toFixed(2):'—'}</td></tr>`).join('')}</tbody></table></div>
    <p class="text-[11px] text-muted">平均ペース・心拍・効率は2km以上のランだけ。効率＝心拍1回で進む距離（m）。上がるほど同じ心拍で速く走れています。</p></div>

  <div id="rs-recent" style="scroll-margin-top:60px"></div>
  <div class="grid gap-2"><h2 class="h2">最近のラン</h2>
    <div class="card overflow-hidden"><table class="w-full text-[13px]"><tbody>${runs.slice(-8).reverse().map(r=>`<tr class="border-t border-line first:border-0"><td class="px-3 py-2">${md(r.date)}</td><td class="num py-2 text-right font-bold">${km1(r.runDist)}km</td><td class="num py-2 text-right">${fmtT(r.runTime)}</td><td class="num py-2 text-right">${paceStr(pace(r))}</td><td class="num px-3 py-2 text-right">${r.runHr||'—'}</td></tr>`).join('')}</tbody></table></div>
    <p class="text-[11px] text-muted">Garminで走ると自動で入ります。このページを開くと、Garminの取り込みもすぐ始めます（1〜2分）。</p></div>`;
  el.insertAdjacentHTML('beforeend',gsBar());gsAuto(); // 12/14 評価：道具の操作（取り込み）は一番下へ
  rsFold(el);rsOrder(el);
};
/* 12/17 洋平さん「各項目うごかせるようにして」：上の目次の「↕ 並べかえ」で、見出しの横に ▲▼ が出る。押すと欄が1つ上・下へ。
   順番は端末に覚える（localStorage rsorder＝見出しの並び）。目次の印（#rs-week など）は次の欄といっしょに動く。ヒーロー・目次・取り込みの欄は動かさない */
const rsTitle=h=>(h.textContent||'').replace(/[▾▸▲▼›]/g,'').trim();
function rsUnits(root){const kids=[...root.children];const units=[];let pend=[];
  kids.forEach(c=>{const h=c.querySelector&&c.querySelector('h2.h2');if(c.id&&/^rs-/.test(c.id)&&!c.children.length&&!h){pend.push(c);return;}
    if(h&&c.id!=='gs-bar'){units.push({els:[...pend,c],sec:c,h,title:rsTitle(h)});pend=[];}});return units;}
function rsOrder(root){if(!root||!root.querySelectorAll)return;let ord=[];try{ord=JSON.parse(localStorage.getItem((window.RS_KEY||'rs')+'order')||'[]');}catch(e){}
  const units=rsUnits(root);if(units.length<2)return;const after=units[units.length-1].sec.nextSibling;
  if(ord.length){const rank=u=>{const i=ord.indexOf(u.title);return i<0?999:i;};
    const sorted=units.map((u,i)=>[u,i]).sort((a,b)=>(rank(a[0])-rank(b[0]))||(a[1]-b[1])).map(x=>x[0]);
    sorted.forEach(u=>u.els.forEach(e=>root.insertBefore(e,after)));}
  const chips=window.RS_HOST?root.querySelector(window.RS_HOST):root.children[1];if(chips&&!chips.querySelector('.rs-sortbtn')&&(window.RS_HOST||/今週/.test(chips.textContent))){
    const b=document.createElement('button');b.className='pill rs-sortbtn';b.textContent='↕ 並べかえ';b.onclick=()=>{window.RS_SORT=!window.RS_SORT;if(window.RS_SORT)rsSortUI(root);else renderRunStats();};chips.appendChild(b);}
  rsSortUI(root);}
/* 12/17 洋平さん「ドラッグ＆ドロップで行けるように」：並べかえ中は欄を見出しだけにたたみ、見出しの左の ≡ をつかんで上下に動かす。
   指を離した所に入る。画面の上下の端まで持っていくと自動でスクロール。終わったら描き直して、たたみの状態を元に戻す */
function rsSortUI(root){root.querySelectorAll('.rs-mv').forEach(x=>x.remove());const on=!!window.RS_SORT;
  const sb=root.querySelector('.rs-sortbtn');if(sb){sb.textContent=on?'✓ 並べかえ終わり':'↕ 並べかえ';sb.style.background=on?'var(--accent)':'';sb.style.color=on?'var(--surface)':'';}
  if(!on)return;const units=rsUnits(root);
  units.forEach(u=>{if(u.h.parentElement===u.sec){/* 見出しが欄の直下だと ≡ が別の行になるので、横に並べる箱で包む */const w=document.createElement('div');w.style.cssText='display:flex;align-items:center';u.sec.insertBefore(w,u.h);w.appendChild(u.h);}
    let head=u.h;while(head.parentElement!==u.sec)head=head.parentElement;[...u.sec.children].forEach(x=>{if(x!==head)x.style.display='none';});
    const g=document.createElement('span');g.className='rs-mv rs-grip';g.textContent='≡';g.setAttribute('aria-label','つかんで動かす');g.dataset.noswipe='1';
    g.style.cssText='display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;margin-right:6px;border-radius:12px;border:1px solid var(--line);background:var(--surface);font-size:20px;color:var(--fg);touch-action:none;cursor:grab;vertical-align:middle;user-select:none;-webkit-user-select:none';
    g.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();});
    g.addEventListener('pointerdown',e=>rsDragStart(root,u,g,e));u.h.before(g);});
  const tip=document.createElement('div');tip.className='rs-mv text-[12px] text-muted';tip.textContent='≡ をつかんで上下に動かし、置きたい所で指を離す';
  const first=units[0];if(first)root.insertBefore(tip,first.els[0]);
  if(!root.querySelector('.rs-reset')){const r=document.createElement('button');r.className='pill rs-reset rs-mv';r.textContent='元の並びに戻す';
    r.onclick=()=>{try{localStorage.removeItem((window.RS_KEY||'rs')+'order');}catch(e){}window.RS_SORT=false;renderRunStats();};const sbb=root.querySelector('.rs-sortbtn');if(sbb)sbb.after(r);}}
function rsDragStart(root,u,g,e){e.preventDefault();e.stopPropagation();try{g.setPointerCapture(e.pointerId);}catch(_){}
  const U=rsUnits(root);const me=U.findIndex(x=>x.title===u.title);if(me<0)return;
  const pageY=ev=>ev.clientY+scrollY;const y0=pageY(e);const R=U.map(x=>{const r=x.sec.getBoundingClientRect();return {top:r.top+scrollY,mid:r.top+scrollY+r.height/2};});
  const sec=u.sec;sec.style.position='relative';sec.style.zIndex='30';sec.style.boxShadow='0 8px 24px rgba(0,0,0,.25)';sec.style.background='var(--surface)';sec.style.borderRadius='14px';g.style.cursor='grabbing';
  let to=me,lastY=e.clientY,raf=0;const mark=()=>{U.forEach((x,i)=>{x.sec.style.borderTop=(i===to&&to!==me&&to<me)?'3px solid var(--accent)':'';x.sec.style.borderBottom=(i===to&&to!==me&&to>me)?'3px solid var(--accent)':'';});};
  const move=ev=>{lastY=ev.clientY;const dy=pageY(ev)-y0;sec.style.transform=`translateY(${dy}px)`;const c=R[me].mid+dy;
    to=me;for(let i=0;i<U.length;i++){if(i<me&&c<R[i].mid){to=i;break;}}for(let i=U.length-1;i>me;i--){if(c>R[i].mid){to=i;break;}}mark();};
  const edge=()=>{const v=lastY<90?-12:lastY>innerHeight-130?12:0;if(v){scrollBy(0,v);move({clientY:lastY});}raf=requestAnimationFrame(edge);};raf=requestAnimationFrame(edge);
  const up=()=>{cancelAnimationFrame(raf);g.removeEventListener('pointermove',move);g.removeEventListener('pointerup',up);g.removeEventListener('pointercancel',up);
    U.forEach(x=>{x.sec.style.borderTop='';x.sec.style.borderBottom='';});sec.style.transform='';sec.style.position='';sec.style.zIndex='';sec.style.boxShadow='';sec.style.background='';sec.style.borderRadius='';
    if(to!==me){if(to<me)u.els.forEach(x=>root.insertBefore(x,U[to].els[0]));else{const ref=U[to].sec.nextSibling;u.els.forEach(x=>root.insertBefore(x,ref));}
      try{localStorage.setItem((window.RS_KEY||'rs')+'order',JSON.stringify(rsUnits(root).map(x=>x.title)));}catch(_){}}
    rsSortUI(root);};
  g.addEventListener('pointermove',move);g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);}
/* 12/17 洋平さん「ここらへん折り畳めるようにして」：ラン画面の見出し（h2）を押すと、その欄の中身をたたむ・開く。
   開け閉めは端末に覚える（localStorage rsfold:見出し）。描き直しても同じ状態で出す */
function rsFold(root){if(!root||!root.querySelectorAll)return;root.querySelectorAll('h2.h2').forEach(h=>{
  let sec=h;while(sec.parentElement&&sec.parentElement!==root)sec=sec.parentElement;if(sec===h||sec.parentElement!==root)return;
  let head=h;while(head.parentElement!==sec)head=head.parentElement;
  const title=rsTitle(h);const key=(window.RS_KEY||'rs')+'fold:'+title;
  const get=()=>{try{return localStorage.getItem(key)==='1';}catch(e){return false;}};
  const apply=c=>{[...sec.children].forEach(x=>{if(x!==head)x.style.display=c?'none':'';});mk.textContent=c?'▸':'▾';h.setAttribute('aria-expanded',c?'false':'true');};
  const mk=document.createElement('span');mk.className='rs-fold-mk';mk.style.cssText='display:inline-block;width:1.1em;margin-left:.3em;font-size:.8em;color:var(--muted)';
  h.appendChild(mk);h.style.cursor='pointer';h.setAttribute('role','button');h.setAttribute('tabindex','0');
  head.style.minHeight='44px';head.style.display=head===h?'':head.style.display;
  const tog=()=>{const c=!get();try{localStorage.setItem(key,c?'1':'0');}catch(e){}apply(c);};
  h.addEventListener('click',tog);h.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tog();}});
  apply(get());});}
// ── Garminの取り込みを「今すぐ」動かす（GitHubの自動実行は数時間おくれることがあるため）。
//    GitHubの鍵（この端末だけに保存・Actionsの実行だけできるもの）でワークフローを動かし、1〜2分後に記録を読み直す
const GS_REPO='miyoshi5489-maker/-bp-tracker',GS_KEY='yohei_gh_token',GS_LAST='yohei_gs_last';
let GS={busy:false,msg:''};
const gsTok=()=>{try{return localStorage.getItem(GS_KEY)||'';}catch{return '';}};
function gsBar(){const FL=window.RUN_FRIENDS_LIVE;const at=FL&&FL.at?FL.at.slice(5).replace('-','/'):'';
  return `<div id="gs-bar" class="card flex flex-wrap items-center gap-2 px-3 py-2 text-[12px]"><span class="text-muted">Garmin 最終取り込み：<b>${at||'情報なし'}</b></span>
   <span id="gs-msg" class="text-[var(--accent)]">${GS.msg||(gsTok()?'':gsNext())}</span>
   <button class="btn-sm ml-auto" ${GS.busy?'disabled':''} onclick="gsRun(true)">🔄 今すぐ取り込む</button>
   <div id="gs-set" class="hidden w-full grid gap-1.5"><p class="text-[11px] text-muted">はじめに1回だけ：GitHubの「Fine-grained token」（このリポジトリだけ・Actions：Read and write）を作って貼り付けてください。鍵はこの端末にだけ保存します。</p>
    <div class="flex gap-1.5"><input id="gs-in" type="password" autocomplete="off" class="inp flex-1 px-2 py-2" placeholder="github_pat_…"><button class="btn-sm" onclick="gsSave()">保存</button></div></div></div>`;}
window.gsSave=function(){const v=($('gs-in')||{}).value||'';if(!v.trim())return;try{localStorage.setItem(GS_KEY,v.trim());}catch{}$('gs-set').classList.add('hidden');gsRun(true);};
window.gsRun=async function(manual){const tk=gsTok();if(!tk){if(manual){gsMsg('記録を読み直し中…');try{await getRecs(true);}catch{}if(typeof CUR!=='undefined'&&CUR==='runstats')window.renderRunStats();gsMsg(gsNext());}return;}
  if(GS.busy)return;GS.busy=true;gsMsg('Garminから取り込み中…（1〜2分）');try{localStorage.setItem(GS_LAST,String(Date.now()));}catch{}
  try{const r=await fetch(`https://api.github.com/repos/${GS_REPO}/actions/workflows/garmin.yml/dispatches`,{method:'POST',headers:{Authorization:'Bearer '+tk,Accept:'application/vnd.github+json'},body:JSON.stringify({ref:'main'})});
    if(!r.ok){GS.busy=false;gsMsg(r.status===401||r.status===403||r.status===404?'鍵が使えません（期限切れ・権限不足）。貼り直してください':'取り込みを始められませんでした（'+r.status+'）');if(r.status===401||r.status===403||r.status===404){const b=$('gs-set');if(b)b.classList.remove('hidden');}return;}
  }catch(e){GS.busy=false;gsMsg('通信できませんでした');return;}
  const before=(window.RUN_FRIENDS_LIVE||{}).at;
  for(const w of [45,30,30,30,30,30]){await new Promise(r=>setTimeout(r,w*1000));await getRecs(true);const now=(window.RUN_FRIENDS_LIVE||{}).at;if(now&&now!==before){GS.busy=false;GS.msg='取り込みました';if(typeof CUR!=='undefined'&&CUR==='runstats')window.renderRunStats();setTimeout(()=>{GS.msg='';},8000);return;}}
  GS.busy=false;gsMsg('まだ終わっていません。少ししてから開き直してください');};
// 自動の取り込みは1時間に1回（GitHub Actionsが自分で次の回を予約）。鍵がなくても待てば入る
function gsNext(){const n=new Date();const m=n.getMinutes();const t=new Date(n.getTime()+((m<23?23-m:83-m)*60000));const hm=t.toLocaleTimeString('ja-JP',{timeZone:'Asia/Tokyo',hour:'2-digit',minute:'2-digit'});return `毎時23分ごろに自動で取り込みます（仲間とゴルフは毎日20時すぎ）。次は${hm}ごろ`;}
function gsMsg(m){GS.msg=m;const e=$('gs-msg');if(e)e.textContent=m;}
// ページを開いた時：前の取り込みから20分以上たっていたら、自動で今すぐ取り込む（鍵がある時だけ）
function gsAuto(){if(!gsTok()||GS.busy)return;let last=0;try{last=+localStorage.getItem(GS_LAST)||0;}catch{}if(Date.now()-last>20*60*1000)gsRun(false);}
/* 12/17 友だちのページ（friend.js）からも使う */
window.rsFold=rsFold;window.rsOrder=rsOrder;
})();
