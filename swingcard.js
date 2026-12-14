// スイングカード（12/11 洋平さんとグリルミーで決定：ランナーカードと同じゲームの形をスイングにも）
// 6項目：①アドレス（構えの右ひざ）②テンポ③前傾キープ（前傾＋頭）④腰の回転（骨盤）⑤手首（正面の動画が来るまで灰色）⑥飛距離（トラックマンの直近2週間のトータル）
// 物差しは1つ（12/11 夜からレベル基準・SWC_T）。番手ごとに1枚・横にスワイプ。▲▼は同じ番手の前回の動画と比べる。
// レベル＝測ったスイング10本で1つ、称号＝総合点、特殊能力＝同じ項目で2回続けてA（80）以上。
// ランナーカード（runner.js）は中に閉じているので、同じ形の部品をここにも置く
const SWC_RANKS=[[90,'S','var(--rk-s)'],[80,'A','var(--rk-a)'],[70,'B','var(--rk-b)'],[60,'C','var(--rk-c)'],[50,'D','var(--rk-d)'],[40,'E','var(--rk-e)'],[30,'F','var(--rk-f)'],[0,'G','var(--rk-f)']]; /* ランナーカードと同じ色にそろえる（12/15 評価） */
const swcRank=v=>SWC_RANKS.find(r=>v>=r[0]);
const SWC_CHIP={gold:['金特','#b8860b','#fff4cc'],blue:['青特','#1e6fd9','#e3efff']};
function swcRadar(v,keys,col){const N=keys.length,cx=110,cy=100,r=72;const pt=(i,s)=>{const a=-Math.PI/2+i*2*Math.PI/N;return [cx+Math.cos(a)*r*s,cy+Math.sin(a)*r*s];};
  const grid=[.33,.66,1].map(s=>`<polygon points="${keys.map((_,i)=>pt(i,s).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`).join('');
  const shape=keys.map(([k],i)=>pt(i,Math.max(.03,(v[k]||0)/100)).join(',')).join(' ');
  const lab=keys.map(([k,n],i)=>{const [x,y]=pt(i,1.25);return `<text x="${x}" y="${y+4}" font-size="10.5" text-anchor="middle" fill="var(--muted)">${n}</text>`;}).join('');
  return `<svg viewBox="0 0 220 200" class="mx-auto w-full" style="max-width:240px">${grid}<polygon points="${shape}" fill="${col}" fill-opacity=".25" stroke="${col}" stroke-width="2"/>${lab}</svg>`;}
const SWC_KEY='yohei_swing_scale';
const SWC_AB=[['addr','アドレス'],['tempo','テンポ'],['keep','前傾キープ'],['pelvis','腰の回転'],['wrist','手首'],['dist','飛距離']];
const SWC_TM={'ドライバー':'1W','3H':'3H','5H':'5H','9I':'9I','PW':'PW','52°':'52°','58°':'58°'}; // それ以外（ユーティリティ）は 4H。アイアン・ウェッジは飛距離の物差しがないので飛距離の点は付けない
const swcLin=(v,full,zero)=>{if(v==null||isNaN(v))return null;const t=(v-zero)/(full-zero);return Math.round(Math.max(0,Math.min(1,t))*1000)/10;};
// 両側に基準がある項目：lo〜hi なら100点、外れたら1単位ごとに k 点下がる
const swcBand=(v,lo,hi,k)=>v==null?null:Math.max(0,Math.round((100-(v<lo?lo-v:v>hi?v-hi:0)*k)*10)/10);
// 12/11 洋平さん「Sが出すぎ。プロや公の情報を集めて、しっかりした評価に」→ 物差しを1つにして、点数を「どのレベルの人の数字か」に合わせた。
//  S 90〜＝ツアープロ並み／A 80〜＝シングル（HC0前後）並み／B 70〜＝HC10前後（80台）／C 60〜＝HC20前後（90台）／D 50〜＝100前後／E 40〜・F・G＝練習中。
//  基準内なら満点、という付け方はやめ、値とレベルの対応表（[値, 点]）を線でつなぐ。ツアープロの平均でやっと90点（S）。
const swcPw=(v,T)=>{if(v==null||isNaN(v))return null;if(v<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(v<=T[i][0]){const [a,p]=T[i-1],[b,q]=T[i];return Math.round((p+(q-p)*(v-a)/(b-a))*10)/10;}return T[T.length-1][1];};
const SWC_T={
 // アドレス：右ひざの曲がり（180°＝まっすぐ）。GOLFTEC のレッスン：構えでは両ひざとも約15〜20°曲げる＝160〜165°（12/11 洋平さん「左も曲げる？」で出どころを GOLFTEC に直した）。外れた度数で点
 addr:[[0,95],[3,82],[6,70],[10,57],[15,40],[22,20]],
 // テンポ①比：ツアーは3：1（Tour Tempo・TPI 3D）。3からのずれで点
 ratio:[[0,100],[.2,90],[.5,80],[.8,70],[1.1,60],[1.4,50],[2,30]],
 // テンポ②切り返し→インパクトの時間（秒）：ツアーは約0.25〜0.30秒（Tour Tempo 30コマで7〜9コマ、TPIのツアー平均バック0.85秒÷3）
 down:[[.27,100],[.30,90],[.33,80],[.36,70],[.40,60],[.45,50],[.55,30]],
 // 前傾キープ①構え→インパクトの前傾の変化（度・絶対値）：ツアーは胸の前傾が構えとインパクトでほぼ同じ（Sportsbox AI）、トップでも約3°しか変わらない（GOLFTEC）。アマの64%が前傾が起きる（TPI）
 spine:[[0,100],[3,90],[5,80],[7,70],[10,60],[13,50],[20,30]],
 // 前傾キープ②頭の上下（cm・＋が沈む）：−2〜+8cm（これまでの基準）の外へ出たcmで点。中は90〜100点
 head:[[0,90],[1,80],[2,70],[4,55],[8,30]],
 // 腰の回転：インパクトでお尻がボール側へ出たcm（アーリーエクステンション）。ツアー選手は99%出ない（TPI）、アマは67%が出る（TPI 9万人）
 pelvis:[[-1,100],[0,92],[1,85],[2.5,75],[4,65],[6,55],[9,40],[14,20]],
 // 飛距離（トラックマンのトータル）：PGAツアー平均約300y（TrackMan 2023・PGA TOUR 2024）、スクラッチ約260y・HC10 約232y（Golf Digest／Arccos）、HC10 235y・HC20 205y・HC30 175y（USGA 2023）
 dist:{'1W':[[150,30],[175,50],[205,60],[233,70],[260,80],[300,90],[320,100]],
  // ユーティリティ：ドライバーの約0.78倍（洋平さんの4U÷1W：11/23〜12/1は189÷242、12/11は181÷238でどちらも約0.77〜0.78）
  '4H':[[117,30],[137,50],[160,60],[182,70],[203,80],[234,90],[250,100]],
  // 3U・5Uは4Uの表を1番手（約10y）ずらした目安（12/13から番手ごとのカード）
  '3H':[[127,30],[147,50],[170,60],[192,70],[213,80],[244,90],[260,100]],'5H':[[107,30],[127,50],[150,60],[172,70],[193,80],[224,90],[240,100]]}};
const SWC_SC={std:{label:'レベル基準'}};
function swcScale(){return 'std';}
function swcSet(){if(typeof renderGolf==='function')renderGolf();}
function swcTm(club){const k=SWC_TM[club]||'4H';const T=typeof TM_BUILTIN!=='undefined'?TM_BUILTIN.clubs.find(c=>c.c===k):null;if(!T)return {k,v:null};
 const age=(new Date(today())-new Date(T.date))/864e5;return {k,v:age<=14?T.total:null,date:T.date,old:age>14,best:T.best,raw:T.total};}
function swcSwing(w){const T=SWC_T;
 const ad=w.kr_addr==null?null:swcPw(w.kr_addr<160?160-w.kr_addr:w.kr_addr>165?w.kr_addr-165:0,T.addr)+(w.kr_addr>=160&&w.kr_addr<=165?5*(1-Math.abs(w.kr_addr-162.5)/2.5):0);
 const r=swcPw(Math.abs(w.tempo-3),T.ratio),dn=swcPw(w.down,T.down),tp=r==null?null:dn==null?r:Math.round((r*.6+dn*.4)*10)/10;
 const sp=swcPw(Math.abs(w.spine_chg),T.spine),h=w.head,hd=h==null?null:(h>=-2&&h<=8?Math.round((90+10*(1-Math.abs(h-3)/5))*10)/10:swcPw(h<-2?-2-h:h-8,T.head));
 return {addr:ad,tempo:tp,keep:sp==null?null:Math.round((sp*2+(hd==null?sp:hd))/3*10)/10,pelvis:swcPw(w.pelvis_imp,T.pelvis)};}
function swcSession(x,S){if(!x)return null;const L=x.swings.map(w=>swcSwing(w));const v={};for(const k of ['addr','tempo','keep','pelvis']){const a=L.map(o=>o[k]).filter(n=>n!=null);v[k]=a.length?Math.round(a.reduce((p,q)=>p+q,0)/a.length*10)/10:null;}
 v.wrist=x.wrist&&x.wrist.score!=null?x.wrist.score:null;
 const tm=swcTm(x.club),D=SWC_T.dist[tm.k];v.dist=tm.v!=null&&D?swcPw(tm.v,D):null;
 const ks=SWC_AB.map(a=>a[0]).filter(k=>v[k]!=null);v.total=ks.length?Math.round(ks.reduce((p,k)=>p+v[k],0)/ks.length*10)/10:0;v._tm=tm;return v;}
function swcTitle(t){return t>=90?'ツアープロの形':t>=80?'シングルの形':t>=70?'80台の形':t>=60?'90台の形':t>=50?'100切り目前':'練習中';}
const SWC_BADGE={addr:'構えの達人',tempo:'3：1のリズム',keep:'前傾キープ職人',pelvis:'腰の回転マスター',wrist:'タメの名手',dist:'飛ばし屋'};
function swcCard(club,S){const ss=SWING_POSE.filter(x=>x.club===club);const cur=ss[0],prev=ss[1];const v=swcSession(cur,S),b=swcSession(prev,S);const rk=swcRank(v.total);
 const n=SWING_POSE.reduce((p,x)=>p+x.swings.length,0),lv=Math.floor(n/10)+1;const a=cur.avg,tm=v._tm;
 const why={addr:`構えた時の右ひざ ${Math.round(a.kr_addr)}°（目安160〜165°＝両ひざとも15〜20°曲げる・180°＝まっすぐ）`,tempo:`バック ${a.back.toFixed(2)}秒：ダウン ${a.down.toFixed(2)}秒＝${a.tempo.toFixed(1)}：1（ツアーは3：1・ダウン0.25〜0.30秒）`,
  keep:`構え→インパクトで前傾 ${a.spine_chg>0?'+':''}${a.spine_chg.toFixed(1)}°（ツアーはほぼ0〜3°）・頭 ${a.head>0?'+':''}${a.head.toFixed(1)}cm`,pelvis:`インパクトでお尻がボール側へ ${a.pelvis_imp.toFixed(1)}cm（ツアーは99%が出ない＝0cm以下）`,
  wrist:'正面からの動画で測ります（まだ測っていない）',dist:!SWC_T.dist[tm.k]?'アイアン・ウェッジは飛距離の物差しがまだないので点を付けない':tm.v!=null?`${({'1W':'ドライバー','3H':'3U','4H':'4U','5H':'5U'})[tm.k]||tm.k}のトータル ${tm.v}y（${tm.k==='1W'?'ツアー平均300y・スクラッチ260y・HC10 233y':'4Uの表（ドライバーの0.78倍）を1番手ずらした目安'}／トラックマン ${+tm.date.slice(5,7)}/${+tm.date.slice(8)}・直近2週間）`:`直近2週間のトラックマンの記録なし${tm.raw?`（前回 ${tm.raw}y）`:''}`};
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
 return `<div class="grid gap-2"><div class="flex items-center justify-between gap-2"><b class="text-[15px]">🎮 スイングカード</b><span class="text-[11px] text-muted">S＝ツアープロ並み・A＝シングル並み</span></div>
  <div class="flex flex-wrap gap-1.5">${clubs.map((c,i)=>`<button type="button" class="swc-b btn-sm${i?'':' !bg-accent !text-surface'}" data-i="${i}" onclick="swcScroll(${i})">${esc(c)}</button>`).join('')}<span class="self-center text-[11px] text-muted">← 横にスワイプ →</span></div>
  <div id="swc-row" class="flex gap-3 overflow-x-auto" style="scroll-snap-type:x mandatory;scrollbar-width:none" onscroll="clearTimeout(this._t);this._t=setTimeout(swcMark,80)">${clubs.map(c=>swcCard(c,S)).join('')}</div>
  <details class="text-[11px] leading-relaxed text-muted"><summary class="cursor-pointer">📏 点数の付け方と出どころ</summary><ul class="mt-1 grid gap-0.5">
   <li><b>点数＝どのレベルの人の数字か</b>：S 90〜 ツアープロ並み／A 80〜 シングル並み／B 70〜 HC10前後（80台）／C 60〜 HC20前後（90台）／D 50〜 100前後／E 40〜 練習中。ツアープロの平均でやっと90点。</li>
   <li>アドレス：右ひざ160〜165°（構えでは両ひざとも約15〜20°曲げる＝GOLFTEC）で90〜100点、外れた度数で下がる（3°で82・6°で70・10°で57）。後ろからの動画なので右ひざだけ測る。</li>
   <li>テンポ：比（6割）＋ダウンの時間（4割）。比は3：1で100点、0.5ずれて80、1.1ずれて60（Tour Tempo・TPI 3D）。ダウンは0.27秒以下100・0.30秒90・0.36秒70・0.45秒50（ツアーのバック平均0.85秒＝TPI、の3分の1）。</li>
   <li>前傾キープ：前傾の変化（2）＋頭の上下（1）。前傾は0°で100・3°で90・5°で80・10°で60（ツアーは胸の前傾が構えとインパクトでほぼ同じ＝Sportsbox AI、トップで約3°＝GOLFTEC、アマの64%が前傾が起きる＝TPI）。頭は−2〜+8cmの中で90〜100。</li>
   <li>腰の回転（アーリーエクステンション）：お尻がボール側へ 0cmで92・1cmで85・2.5cmで75・4cmで65・6cmで55（ツアー選手の99%は出ない・アマの67%が出る＝TPI）。</li>
   <li>手首：正面の動画で左腕とクラブの角度（L字・タメ）を測る。</li>
   <li>飛距離（トラックマンのトータル・直近2週間）：ドライバー 300y＝90（PGAツアー平均）・260y＝80（スクラッチ）・233y＝70（HC10）・205y＝60（HC20）・175y＝50（HC30）。出どころ：TrackMan／PGA TOUR、Golf Digest（Arccos）、USGA 2023。ユーティリティはドライバーの0.78倍の距離で同じ点。</li>
   <li>総合＝測れた項目の平均。1スイングずつ点を付けて平均するので、ばらつくと下がる。</li></ul></details></div>`;}
