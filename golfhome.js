// ゴルフの表紙（12/11 洋平さんとグリルミーで決定）
// ・表紙：ケープ・キッドナッパーズのような海に突き出た断崖の架空のコース（Nano Banana 3 で作った写真・golfart/）。ゆっくり近づく動き＋打った球が飛ぶ動き。
// ・いちばん上に次のラウンドまでのカウントダウン（目標・前回）。その下にトレ・スイング・ラウンドの大きなボタン（今日やること・今の点数）。
// ・中身18個を18ホールに振り分け（12/11から 1〜6番スイング・7〜13番ラウンド・14〜18番トレ）。押すとカメラが前へ飛ぶように切り替わってそのページへ。
//   ページの上に「HOLE n・PAR p」の写真の帯。開いたホールの旗は金色、表紙に「今日 n/18ホール」。
// 12/11 洋平さん「順番を全てスイング、ラウンド、トレーニングの順に」：1〜6番スイング・7〜13番ラウンド・14〜18番トレ。
// 先頭の数字は写真の番号（img/golf/hNN.jpg）。ホールの番号は並び順。
const GOLF_HOLES=[
 [6,'スイングカード',4,'swing','swc'],[7,'スイングの点数・動画',5,'swing','video'],[8,'手首の理想',3,'swing','wrist'],[9,'スイング改善の記録',4,'swing','log'],
 [10,'マイ飛距離',4,'clubs'],[11,'300y',5,'d300'],
 [12,'ラウンド予定・作戦',4,'rounds'],[13,'ホールマップ',4,'rounds','map'],[14,'ヤーデージブック',5,'yb'],
 [15,'GPS・天気',4,'yb','gps'],[16,'番手表',3,'clubs','yards'],[17,'傾斜・バンカーの打ち方',4,'yb','guide'],[18,'スコア・Garmin',5,'rounds','score'],
 [1,'パワールーティン',4,'genie'],[2,'ジム1',4,'y1'],[3,'ジム2',4,'y2'],[4,'ジム3',3,'y3'],[5,'体のチェック',3,'check']];
let GOLF_HOLE=null;
const ghImg=n=>`img/golf/h${String((GOLF_HOLES[n-1]||[n])[0]).padStart(2,'0')}.jpg`;
function ghVisited(){try{return JSON.parse(localStorage.getItem('golfvisit:'+today())||'[]');}catch(e){return [];}}
function ghMark(n){const v=ghVisited();if(!v.includes(n)){v.push(n);try{localStorage.setItem('golfvisit:'+today(),JSON.stringify(v));}catch(e){}}}
function ghNextRound(){const t=today();const L=(typeof ROUND_DEFS!=='undefined'?ROUND_DEFS:[]);
 const next=L.filter(x=>x.date>=t&&!(x.result&&x.result.score)).sort((a,b)=>a.date<b.date?-1:1)[0];
 const prev=L.filter(x=>x.result&&x.result.score&&x.date<=t).sort((a,b)=>a.date<b.date?1:-1)[0];return {next,prev};}
function ghLines(){const out={};
 try{const it=planFor(today()).items.find(i=>i.routine);out.train=it?`今日：${(typeof GOLF_NAME!=='undefined'&&GOLF_NAME[it.routine])||'トレ'}`:'今日はお休み・軽く体のチェック';}catch(e){out.train='パワールーティン・ジム';}
 try{const x=SWING_POSE.find(s=>s.club==='ドライバー')||SWING_POSE[0];const v=swcSession(x,swcScale());out.swing=`総合 ${swcRank(v.total)[1]} ${v.total.toFixed(0)}`;}catch(e){out.swing='スイングカード';}
 const {next}=ghNextRound();out.round=next?'作戦・ブック・GPS':'スコアと記録';return out;}
function ghFab(){let b=document.getElementById('gh-fab');if(!b){b=document.createElement('button');b.id='gh-fab';b.className='gh-fab';b.innerHTML='<span>⛳</span><small>コース</small>';b.onclick=()=>{GOLF_R='home';GOLF_HOLE=null;renderGolf();window.scrollTo({top:0,behavior:'smooth'});};document.body.appendChild(b);}
 const pg=document.getElementById('p-golf');b.classList.toggle('show',!!pg&&!pg.classList.contains('hidden')&&GOLF_R!=='home');
 const sub=document.getElementById('yb-open-sub');if(sub){const {next}=ghNextRound();sub.textContent=next?`${String(next.course||'').replace(/(カンツリー|カントリー|ゴルフ)?(倶楽部|クラブ|俱楽部)$/,'')} ${+next.date.slice(5,7)}/${+next.date.slice(8)}`:'ブックを開く';}}
// 右上のカラーパレットの横の🏠（12/11 洋平さん）：ゴルフでは表紙へ、ほかのページではそのページのいちばん上へ
function ghHome(){const pg=document.getElementById('p-golf');if(pg&&!pg.classList.contains('hidden')){GOLF_R='home';GOLF_HOLE=null;renderGolf();}else{const t=document.querySelector('.bn[data-g="today"]');const tp=document.getElementById('p-today');if(t&&tp&&tp.classList.contains('hidden'))t.click();}window.scrollTo({top:0,behavior:'smooth'});}
function renderGolfHome(){GOLF_HOLE=null;document.querySelectorAll('#golf-seg button').forEach(b=>b.classList.remove('on'));const sub=$('golf-sub');sub.innerHTML='';sub.classList.add('hidden');
 const {next,prev}=ghNextRound(),L=ghLines(),vis=ghVisited();
 const days=next?Math.round((new Date(next.date)-new Date(today()))/864e5):null;const wd=next?'日月火水木金土'[new Date(next.date).getDay()]:'';
 const short=c=>String(c||'').replace(/(カンツリー|カントリー|ゴルフ)?(倶楽部|クラブ|俱楽部)$/,'');
 const hero=`<div class="gh-hero"><img src="img/golf/hero.jpg" alt="" class="gh-kb"><svg class="gh-ball" viewBox="0 0 100 100" preserveAspectRatio="none"><path id="gh-arc" d="M18,92 Q52,-8 92,40" fill="none"/><path d="M18,92 Q52,-8 92,40" class="gh-trail" pathLength="100" fill="none"/><circle r="1.1" fill="#fff"><animateMotion dur="3.2s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".2 .7 .4 1"><mpath href="#gh-arc"/></animateMotion></circle></svg>
  <div class="gh-shade"></div><div class="gh-copy">${next?`<div class="gh-kicker">NEXT ROUND</div><div class="gh-big">${esc(short(next.course))} <span>${+next.date.slice(5,7)}/${+next.date.slice(8)}（${wd}）</span></div>
  <div class="gh-count">${days===0?'<b>今日</b>':`あと<b>${days}</b>日`}</div><div class="gh-sub">目標 <b>${next.target||'—'}</b>${prev?`　前回 ${prev.result.score}`:''}</div>`:`<div class="gh-kicker">MY GOLF</div><div class="gh-big">次のラウンドを入れよう</div>${prev?`<div class="gh-sub">前回 ${prev.result.score}</div>`:''}`}
  <div class="gh-prog">今日 <b>${vis.length}</b>/18ホール</div></div></div>`;
 // 12/11 洋平さん「タイトルが醜い・見やすいのが大前提・シンプルなLPに遊び心と躍動感」：文字は写真に重ねず白地に。写真は区切りの帯だけ
 const big=[['dist','🏌️','スイング',L.swing,1],['round','⛳','ラウンド',L.round,7],['train','💪','トレ',L.train,14]].map(([g,ic,nm,ln,h])=>`<button class="gh-big-btn" onclick="ghGo(${h})"><span class="gh-big-img" style="background-image:url(${ghImg(h)})"></span><span class="gh-big-txt"><b>${ic} ${nm}</b><span>${esc(ln)}</span></span></button>`).join('');
 const PC={3:'#1565c0',4:'#2e7d32',5:'#ad1457'};
 const row=h=>{const n=GOLF_HOLES.indexOf(h)+1,[,nm,par]=h,on=vis.includes(n);return `<button class="gh-row" onclick="ghGo(${n})"><span class="gh-num" style="background:${PC[par]}">${n}</span><span class="gh-row-t"><b>${esc(nm)}</b><small>PAR ${par}</small></span><span class="gh-row-f${on?' on':''}">${on?'⛳':'›'}</span></button>`;};
 const sec=(title,en,img,a,b)=>`<section class="gh-sec"><div class="gh-band" style="background-image:url(${img})"></div><div class="gh-sec-h"><span class="gh-en">${en}</span><h2>${title}</h2><span class="gh-par">${b-a}ホール・PAR ${GOLF_HOLES.slice(a,b).reduce((p,h)=>p+h[2],0)}</span></div><div class="gh-route">${GOLF_HOLES.slice(a,b).map(row).join('')}</div></section>`;
 $('golf-body').innerHTML=`<div class="grid grid-cols-3 gap-2">${big}</div>${hero}<button class="card flex w-full items-center gap-3 p-3 text-left" onclick="GOLF_HOLE=null;GOLF_R='gmap';window.scrollTo(0,0);renderGolf()"><span class="text-[28px]">🗾</span><span class="flex-1"><b class="text-[15px]">ゴルフ場マップ</b><span class="block text-[12px] text-muted">行ったゴルフ場で日本地図を埋めよう</span></span><span class="text-muted">›</span></button>${sec('スイング','HOLE 1–6',ghImg(1),0,6)}${sec('ラウンド','HOLE 7–13',ghImg(13),6,13)}${sec('トレーニング','HOLE 14–18',ghImg(14),13,18)}
  ${vis.length>=18?`<div class="card p-4 text-center"><div class="text-[11px] tracking-widest text-muted">TODAY'S ROUND</div><b class="text-[18px]">今日は18ホール回りきった！</b></div>`:''}`;}
// ホールへ：カメラが前へ飛ぶように写真を大きくしてから、そのページを開く
function ghGo(n){const h=GOLF_HOLES[n-1];if(!h)return;ghMark(n);const ov=document.createElement('div');ov.className='gh-fly';ov.style.backgroundImage=`url(${ghImg(n)})`;ov.innerHTML=`<div class="gh-fly-t">HOLE ${n}<small>PAR ${h[2]}・${esc(h[1])}</small></div>`;document.body.appendChild(ov);
 requestAnimationFrame(()=>ov.classList.add('in'));
 setTimeout(()=>{GOLF_HOLE=n;const [,,,r,sub]=h;window.scrollTo(0,0);
  if(r==='yb'){GOLF_R='rounds';GOLF_PART='';renderGolf();if(typeof openNextYB==='function')openNextYB();}
  else{GOLF_R=r;GOLF_PART='';renderGolf();}
  setTimeout(()=>{ghScroll(sub);ov.classList.add('out');setTimeout(()=>ov.remove(),500);},350);},520);}
function ghScroll(sub){if(!sub)return;const B=$('golf-body');let el=null;const byText=(sel,t)=>[...B.querySelectorAll(sel)].find(x=>x.textContent.includes(t));
 if(sub==='swc')el=document.getElementById('swc-row');else if(sub==='video')el=document.getElementById('sw-vid');
 else if(sub==='wrist'){el=byText('summary','手首の理想');if(el&&el.parentElement.tagName==='DETAILS')el.parentElement.open=true;}
 else if(sub==='log')el=byText('summary','月');else if(sub==='yards')el=byText('div','コースの番手表');
 else if(sub==='score')el=byText('div','スコアの流れ');else if(sub==='map')el=byText('button','マップ');
 if(el)el.scrollIntoView({block:'start',behavior:'smooth'});}
// ページの上の写真の帯（ホールから来た時だけ）
function ghBanner(){if(!GOLF_HOLE)return;const B=$('golf-body');if(!B||B.querySelector('.gh-banner'))return;const n=GOLF_HOLE,h=GOLF_HOLES[n-1];
 const nx=GOLF_HOLES[n%18];
 B.insertAdjacentHTML('afterbegin',`<div class="gh-banner" style="background-image:linear-gradient(90deg,rgba(0,0,0,.7),rgba(0,0,0,.1)),url(${ghImg(n)})"><div><div class="gh-banner-n">HOLE ${n}<small>PAR ${h[2]}</small></div><b>${esc(h[1])}</b></div>
  <div class="grid gap-1.5"><button class="btn-sm !border-white !bg-white/90 !text-[#1b5e20]" onclick="GOLF_R='home';renderGolf()">⛳ コースへ</button><button class="btn-sm !border-white !bg-transparent !text-white" onclick="ghGo(${n%18+1})">次へ ${n%18+1}番 →</button></div></div>`);}
(function(){const orig=window.renderGolf;if(typeof orig!=='function')return;
 window.renderGolf=function(req){if(!req&&GOLF_R==='home'){const r=renderGolfHome();ghFab();return r;}const ret=orig.apply(this,arguments);Promise.resolve(ret).then(()=>{if(GOLF_HOLE)ghBanner();ghFab();});return ret;};
 // 下のボタンで別のページへ移ったら浮かぶボタンを隠す
 document.querySelectorAll('.bn').forEach(b=>b.addEventListener('click',()=>setTimeout(ghFab,60)));
 // 上の切り替えボタンで動いた時はホールの帯を出さない
 ['golf-seg','golf-sub'].forEach(id=>{const el=document.getElementById(id);el&&el.addEventListener('click',()=>{GOLF_HOLE=null;},true);});
 // 下のボタンで「ゴルフ」を開いた時はいつも表紙から（12/11 洋平さん「サイトの表紙」）
 document.querySelectorAll('.bn[data-g="golf"]').forEach(b=>b.addEventListener('click',()=>{GOLF_R='home';GOLF_HOLE=null;},true));
 GOLF_R='home';const pg=document.getElementById('p-golf');if(pg&&!pg.classList.contains('hidden'))renderGolfHome();})();
