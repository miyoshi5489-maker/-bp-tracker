// スイングカード（12/11 洋平さんとグリルミーで決定：ランナーカードと同じゲームの形をスイングにも）
// 6項目：①アドレス（構えの右ひざ）②テンポ③前傾キープ（前傾＋頭）④腰の回転（骨盤）⑤手首（正面の動画が来るまで灰色）⑥飛距離（トラックマンの直近2週間のトータル）
// 物差しは 100切り基準（初め）／プロ基準。番手ごとに1枚・横にスワイプ。▲▼は同じ番手の前回の動画と比べる。
// レベル＝測ったスイング10本で1つ、称号＝総合点、特殊能力＝同じ項目で2回続けてA（80）以上。
// ランナーカード（runner.js）は中に閉じているので、同じ形の部品をここにも置く
const SWC_RANKS=[[90,'S','#e0a800'],[80,'A','#e0457b'],[70,'B','#e0457b'],[60,'C','#3aa76d'],[50,'D','#8bc34a'],[40,'E','#9c6ade'],[30,'F','#90a4ae'],[0,'G','#90a4ae']];
const swcRank=v=>SWC_RANKS.find(r=>v>=r[0]);
const SWC_CHIP={gold:['金特','#b8860b','#fff4cc'],blue:['青特','#1e6fd9','#e3efff']};
function swcRadar(v,keys,col){const N=keys.length,cx=110,cy=100,r=72;const pt=(i,s)=>{const a=-Math.PI/2+i*2*Math.PI/N;return [cx+Math.cos(a)*r*s,cy+Math.sin(a)*r*s];};
  const grid=[.33,.66,1].map(s=>`<polygon points="${keys.map((_,i)=>pt(i,s).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`).join('');
  const shape=keys.map(([k],i)=>pt(i,Math.max(.03,(v[k]||0)/100)).join(',')).join(' ');
  const lab=keys.map(([k,n],i)=>{const [x,y]=pt(i,1.25);return `<text x="${x}" y="${y+4}" font-size="10.5" text-anchor="middle" fill="var(--muted)">${n}</text>`;}).join('');
  return `<svg viewBox="0 0 220 200" class="mx-auto w-full" style="max-width:240px">${grid}<polygon points="${shape}" fill="${col}" fill-opacity=".25" stroke="${col}" stroke-width="2"/>${lab}</svg>`;}
const SWC_KEY='yohei_swing_scale';
const SWC_AB=[['addr','アドレス'],['tempo','テンポ'],['keep','前傾キープ'],['pelvis','腰の回転'],['wrist','手首'],['dist','飛距離']];
const SWC_TM={'ドライバー':'1W'}; // それ以外（ユーティリティ）は 4H
const swcLin=(v,full,zero)=>{if(v==null||isNaN(v))return null;const t=(v-zero)/(full-zero);return Math.round(Math.max(0,Math.min(1,t))*1000)/10;};
// 両側に基準がある項目：lo〜hi なら100点、外れたら1単位ごとに k 点下がる
const swcBand=(v,lo,hi,k)=>v==null?null:Math.max(0,Math.round((100-(v<lo?lo-v:v>hi?v-hi:0)*k)*10)/10);
const SWC_SC={
 cit:{label:'100切り基準',addr:[168,185],tempo:[2.4,3.6,40],spine:[8,8],head:[-3,10,12],pelvis:[4,15],dist:{'1W':[230,150],'4H':[175,120]}},
 pro:{label:'プロ基準',addr:[165,180],tempo:[2.7,3.3,50],spine:[5,10],head:[-2,8,15],pelvis:[2.5,18],dist:{'1W':[290,200],'4H':[230,150]}}};
function swcScale(){try{return localStorage.getItem(SWC_KEY)||'cit';}catch(e){return 'cit';}}
function swcSet(s){try{localStorage.setItem(SWC_KEY,s);}catch(e){}if(typeof renderGolf==='function')renderGolf();}
function swcTm(club){const k=SWC_TM[club]||'4H';const T=typeof TM_BUILTIN!=='undefined'?TM_BUILTIN.clubs.find(c=>c.c===k):null;if(!T)return {k,v:null};
 const age=(new Date(today())-new Date(T.date))/864e5;return {k,v:age<=14?T.total:null,date:T.date,old:age>14,best:T.best,raw:T.total};}
function swcSwing(w,S){const s=SWC_SC[S];const a=Math.abs(w.spine_chg);
 const sp=a<=s.spine[0]?100:Math.max(0,100-(a-s.spine[0])*s.spine[1]),hd=swcBand(w.head,s.head[0],s.head[1],s.head[2]);
 return {addr:w.kr_addr!=null?swcLin(w.kr_addr,s.addr[0],s.addr[1]):null,tempo:swcBand(w.tempo,s.tempo[0],s.tempo[1],s.tempo[2]),
  keep:Math.round((sp*2+(hd==null?sp:hd))/3*10)/10,pelvis:w.pelvis_imp<=s.pelvis[0]?100:Math.max(0,Math.round((100-(w.pelvis_imp-s.pelvis[0])*s.pelvis[1])*10)/10)};}
function swcSession(x,S){if(!x)return null;const L=x.swings.map(w=>swcSwing(w,S));const v={};for(const k of ['addr','tempo','keep','pelvis']){const a=L.map(o=>o[k]).filter(n=>n!=null);v[k]=a.length?Math.round(a.reduce((p,q)=>p+q,0)/a.length*10)/10:null;}
 v.wrist=x.wrist&&x.wrist.score!=null?x.wrist.score:null;
 const tm=swcTm(x.club),D=SWC_SC[S].dist[tm.k];v.dist=tm.v!=null&&D?swcLin(tm.v,D[0],D[1]):null;
 const ks=SWC_AB.map(a=>a[0]).filter(k=>v[k]!=null);v.total=ks.length?Math.round(ks.reduce((p,k)=>p+v[k],0)/ks.length*10)/10:0;v._tm=tm;return v;}
function swcTitle(t){return t>=90?'シングルの形':t>=75?'90切りの形':t>=60?'100切りの形':'練習中';}
const SWC_BADGE={addr:'構えの達人',tempo:'3：1のリズム',keep:'前傾キープ職人',pelvis:'腰の回転マスター',wrist:'タメの名手',dist:'飛ばし屋'};
function swcCard(club,S){const ss=SWING_POSE.filter(x=>x.club===club);const cur=ss[0],prev=ss[1];const v=swcSession(cur,S),b=swcSession(prev,S);const rk=swcRank(v.total);
 const n=SWING_POSE.reduce((p,x)=>p+x.swings.length,0),lv=Math.floor(n/10)+1;const a=cur.avg,tm=v._tm;
 const why={addr:`構えた時の右ひざ ${Math.round(a.kr_addr)}°（${S==='pro'?'165°以下':'168°以下'}で満点・180°＝まっすぐ）`,tempo:`バック ${a.back.toFixed(2)}秒：ダウン ${a.down.toFixed(2)}秒＝${a.tempo.toFixed(1)}：1（3：1が理想）`,
  keep:`構え→インパクトで前傾 ${a.spine_chg>0?'+':''}${a.spine_chg.toFixed(1)}°・頭 ${a.head>0?'+':''}${a.head.toFixed(1)}cm`,pelvis:`インパクトでお尻がボール側へ ${a.pelvis_imp.toFixed(1)}cm（${S==='pro'?'2.5':'4'}cm以内で満点）`,
  wrist:'正面からの動画で測ります（まだ測っていない）',dist:tm.v!=null?`${tm.k==='1W'?'ドライバー':'4U'}のトータル ${tm.v}y（トラックマン ${+tm.date.slice(5,7)}/${+tm.date.slice(8)}・直近2週間）`:`直近2週間のトラックマンの記録なし${tm.raw?`（前回 ${tm.raw}y）`:''}`};
 const sk=Object.keys(SWC_BADGE).filter(k=>v[k]!=null&&v[k]>=80&&(k==='dist'||(b&&b[k]!=null&&b[k]>=80)));
 const fmt=x=>x==null?'—':x.toFixed(1);
 return `<div class="card shrink-0 p-4" style="width:100%;scroll-snap-align:center"><div class="flex items-start justify-between gap-2"><div><div class="text-[10.5px] tracking-widest text-muted">SWING CARD</div><b class="text-[18px]">${esc(club)}</b>
   <div class="mt-0.5 text-[12px]"><b>Lv.${lv}</b> ${swcTitle(v.total)} <span class="text-muted">（次まで${10-n%10}スイング）</span></div><div class="text-[10.5px] text-muted">${+cur.date.slice(5,7)}/${+cur.date.slice(8)}の動画・${cur.swings.length}スイング${prev?`／前回 ${+prev.date.slice(5,7)}/${+prev.date.slice(8)}と比べる`:''}</div></div>
   <div class="text-right"><div class="text-[10.5px] text-muted">総合</div><b class="num" style="font-size:34px;color:${rk[2]}">${rk[1]}</b><b class="num text-[20px]"> ${fmt(v.total)}</b>${b?(()=>{const d=Math.round((v.total-b.total)*10)/10;return d?`<div class="text-[11px]" style="color:${d>0?'var(--accent)':'#d32f2f'}">${d>0?'▲':'▼'}${Math.abs(d).toFixed(1)}</div>`:'';})():''}</div></div>
  ${swcRadar(Object.fromEntries(SWC_AB.map(([k])=>[k,v[k]||0])),SWC_AB,'#2e9d6a')}
  <div class="grid gap-1.5">${SWC_AB.map(([k,nm])=>{if(v[k]==null)return `<div class="flex items-center gap-2 opacity-60"><b class="w-5 text-center text-[17px] text-muted">—</b><div class="flex-1"><div class="flex justify-between text-[13px]"><b>${nm}</b><span class="text-muted">まだ</span></div><div class="h-2 rounded-full" style="background:var(--line)"></div><div class="text-[10.5px] text-muted">${why[k]}</div></div></div>`;
    const r=swcRank(v[k]),d=b&&b[k]!=null&&k!=='dist'?Math.round((v[k]-b[k])*10)/10:0;
    return `<div class="flex items-center gap-2"><b class="w-5 text-center text-[17px]" style="color:${r[2]}">${r[1]}</b><div class="flex-1"><div class="flex justify-between text-[13px]"><b>${nm}</b><span class="num">${fmt(v[k])}${d?` <span style="color:${d>0?'var(--accent)':'#d32f2f'};font-size:11px">${d>0?'▲':'▼'}${Math.abs(d).toFixed(1)}</span>`:''}</span></div>
     <div class="h-2 rounded-full" style="background:var(--line)"><div class="h-2 rounded-full" style="width:${v[k]}%;background:#2e9d6a"></div></div><div class="text-[10.5px] text-muted">${why[k]}</div></div></div>`;}).join('')}</div>
  <div class="mt-3"><div class="text-[12px] font-bold">特殊能力</div>${sk.length?`<div class="mt-1 flex flex-wrap gap-1.5">${sk.map(k=>{const c=SWC_CHIP[v[k]>=90?'gold':'blue'];return `<span class="rounded-full px-2.5 py-1 text-[12px] font-bold" style="color:${c[1]};background:${c[2]};border:1.5px solid ${c[1]}">${SWC_BADGE[k]}</span>`;}).join('')}</div>`:'<div class="text-[11px] text-muted">まだありません（同じ項目で2回続けてA以上で付く・飛距離はA以上で付く）</div>'}</div></div>`;}
function swcScroll(i){const el=document.getElementById('swc-row');if(el)el.scrollTo({left:i*el.clientWidth,behavior:'smooth'});}
function swcMark(){const el=document.getElementById('swc-row');if(!el)return;const i=Math.round(el.scrollLeft/el.clientWidth);document.querySelectorAll('.swc-b').forEach(b=>{const on=+b.dataset.i===i;b.classList.toggle('!bg-accent',on);b.classList.toggle('!text-surface',on);});}
function swingCards(){if(typeof SWING_POSE==='undefined'||!SWING_POSE.length)return '';const S=swcScale();
 const clubs=[...new Set(SWING_POSE.map(x=>x.club))];
 return `<div class="grid gap-2"><div class="flex items-center justify-between gap-2"><b class="text-[15px]">🎮 スイングカード</b><div class="seg !p-0.5 text-[12px]">${['cit','pro'].map(k=>`<button class="${S===k?'on':''} !min-h-[32px] !px-2" onclick="swcSet('${k}')">${SWC_SC[k].label}</button>`).join('')}</div></div>
  <div class="flex flex-wrap gap-1.5">${clubs.map((c,i)=>`<button type="button" class="swc-b btn-sm${i?'':' !bg-accent !text-surface'}" data-i="${i}" onclick="swcScroll(${i})">${esc(c)}</button>`).join('')}<span class="self-center text-[11px] text-muted">← 横にスワイプ →</span></div>
  <div id="swc-row" class="flex gap-3 overflow-x-auto" style="scroll-snap-type:x mandatory;scrollbar-width:none" onscroll="clearTimeout(this._t);this._t=setTimeout(swcMark,80)">${clubs.map(c=>swcCard(c,S)).join('')}</div>
  <details class="text-[11px] leading-relaxed text-muted"><summary class="cursor-pointer">📏 各項目の基準（${SWC_SC[S].label}）</summary><ul class="mt-1 grid gap-0.5">
   <li>アドレス：構えた時の右ひざ ${SWC_SC[S].addr[0]}°以下で100点・${SWC_SC[S].addr[1]}°で0点</li>
   <li>テンポ：${SWC_SC[S].tempo[0]}〜${SWC_SC[S].tempo[1]}：1で100点・外れると1につき${SWC_SC[S].tempo[2]}点下がる</li>
   <li>前傾キープ：前傾の変化 ±${SWC_SC[S].spine[0]}°以内（2）と頭 ${SWC_SC[S].head[0]}〜+${SWC_SC[S].head[1]}cm（1）の合わせ</li>
   <li>腰の回転：お尻がボール側へ ${SWC_SC[S].pelvis[0]}cm以内で100点</li>
   <li>手首：正面の動画で左腕とクラブの角度（L字・タメ）を測る</li>
   <li>飛距離：ドライバー ${SWC_SC[S].dist['1W'][0]}yで100点・${SWC_SC[S].dist['1W'][1]}yで0点／ユーティリティ（4U） ${SWC_SC[S].dist['4H'][0]}y・${SWC_SC[S].dist['4H'][1]}y（トラックマンのトータル・直近2週間）</li>
   <li>総合＝測れた項目の平均。S90・A80・B70・C60・D50・E40・F30・G。称号：60〜「100切りの形」・75〜「90切りの形」・90〜「シングルの形」</li></ul></details></div>`;}
