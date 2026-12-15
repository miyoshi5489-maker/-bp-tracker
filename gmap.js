// ─────────────────────────────────────────────
// ゴルフ場マップ（12/13 洋平さん「経県値のように、行ったゴルフ場を日本地図で埋める。押したらゴルフ場のことが分かる」）
//   地図：gmapdata.js（都道府県の形）／ゴルフ場：golfcourses.json（OpenStreetMap から scripts/golf_courses.py が作る）
//   行った：ラウンドの記録（roundList）から自動＋手で付けたもの（[GMAP] の行・id 900000000000000011）
// ─────────────────────────────────────────────
const GMAP_ID=900000000000000011;
const GM_HOME='28'; // 兵庫県
let GM_SEL=GM_HOME,GM_OPEN=null,GM_Q='',GM_DATA=null,GM_ALL=false;
// 12/14：のばす音（ー）を先に消すと「カントリークラブ」が外れず、「ヤシロCC」と「ヤシロカントリークラブ」が
//        別物になっていた。先に後ろの言葉を外し、そのあとで記号を消して、もう一度外す。
const GM_SUF=/(ゴルフ倶楽部|ゴルフクラブ|ゴルフ場|ゴルフコース|カントリー倶楽部|カンツリー倶楽部|カントリークラブ|カンツリークラブ|倶楽部|クラブ|gc|cc|golfclub|countryclub)$/;
const gmNorm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s・･()（）]/g,'').replace(/俱/g,'倶')
  .replace(GM_SUF,'').replace(/[\-－ー〜~]/g,'').replace(GM_SUF,'');
// OpenStreetMap にないゴルフ場（行った所から見つかったら足す）：[名前, 緯度, 経度, 市区町村, 公式サイト, 運営]（位置が分からない所は 0）
const GM_EXTRA={'28':[['東条湖カントリー倶楽部',0,0,'加東市','','']]};
async function gmLoad(){if(GM_DATA)return GM_DATA;try{const r=await fetch('golfcourses.json?v='+(window.SW_V||''));GM_DATA=r.ok?await r.json():{};}catch(e){GM_DATA={};}
  Object.entries(GM_EXTRA).forEach(([pc,l])=>{const a=GM_DATA[pc]||(GM_DATA[pc]=[]);l.forEach(c=>{if(!a.some(x=>x[0]===c[0]))a.push(c);});a.sort((x,y)=>x[0]<y[0]?-1:1);});return GM_DATA;}
function gmUser(){return window.GMAP_USER||{v:{}};}
async function gmSave(u){window.GMAP_USER=u;await upsertRec({id:GMAP_ID,date:'2000-01-11',cat:'run',exercises:[],note:'[GMAP]'+JSON.stringify(u)});}
// 全国のゴルフ場から名前で探す
// 12/14：短い方が長い方の一部というだけで当てると、別の県の似た名前に当たっていた
//       （「妙見富士カントリークラブ」→ 静岡の「富士カントリークラブ」）。
//       ぴたりと合う所を先に全部さがし、それが無い時だけ、4文字以上かつ7割以上そっくりな所を当てる。
function gmNear(n,m){if(n.length<4||m.length<4)return false;if(!(m.includes(n)||n.includes(m)))return false;
  return Math.min(n.length,m.length)/Math.max(n.length,m.length)>=0.7;}
function gmFind(name){const n=gmNorm(name);if(!n)return null;let hit=null;
  for(const [pc,list] of Object.entries(GM_DATA||{}))for(const c of list){const m=gmNorm(c[0]);if(m===n)return {pc,c};if(!hit&&gmNear(n,m))hit={pc,c};}
  return hit;}
// 行った・予定のゴルフ場：{名前:{pc, d:[日付], s:[スコア], plan}}
function gmVisits(recs){const t=today(),out={};
  const add=(name,pc,d,s,plan)=>{const o=out[name]||(out[name]={pc,d:[],s:[],plan:false,manual:false});if(d&&!o.d.includes(d))o.d.push(d);if(s)o.s.push(s);if(plan)o.plan=true;if(!o.pc)o.pc=pc;return o;};
  try{(typeof roundList==='function'?roundList(recs):[]).forEach(x=>{if(!x.course)return;const f=gmFind(x.course);const name=f?f.c[0]:x.course;const done=x.date<=t||(x.result&&x.result.score); /* 当日もその日から「行った」に数える（12/15 洋平さん：コースに着いた日に記録したい） */
    add(name,f&&f.pc,done?x.date:'',x.result&&x.result.score,!done&&x.date>t);});}catch(e){}
  Object.entries(gmUser().v||{}).forEach(([name,v])=>{const f=gmFind(name);const o=add(name,(v&&v.pc)||(f&&f.pc),v&&v.d,0,false);o.manual=true;o.d=o.d.filter(Boolean);});
  /* 12/15 洋平さん「オンオフで消せるように」：オフにした所（u.x）は行を残したまま数えないだけにする（また押せば戻る） */
  const X=gmUser().x||{};Object.keys(X).forEach(name=>{const f=gmFind(name);add(name,f&&f.pc,'',0,false);});
  Object.entries(out).forEach(([name,o])=>{o.d.sort();if(X[name])o.off=true;});
  return out;}
function gmPlayed(visit){return Boolean(visit&&!visit.off&&(visit.manual||visit.d.length));}
/* 記録のある所（オフにした所もふくむ）＝一覧に出してスイッチを付ける */
function gmHasRec(o){return Boolean(o&&(o.d.length||o.manual||o.plan||o.off));}
/* 並べ替えのキー：予定がいちばん上、そのあと行った日の新しい順、日付のない所は下 */
function gmSortKey(o){return !o?'0':(o.plan&&!o.d.length?'9':o.d.length?'5'+o.d[o.d.length-1]:'1');}
function gmColor(n,plan){if(!n)return plan?'#fff3c4':'#dcd8cf';return n>=30?'#1b5e20':n>=10?'#2e7d32':n>=5?'#43a047':n>=2?'#81c784':'#c8e6c9';}
async function renderGolfMap(){
  const el=$('golf-body');if(!GM_DATA)el.innerHTML='<div class="text-sm text-muted">地図を読み込み中…</div>';
  const recs=await getRecs();await gmLoad();
  const V=gmVisits(recs);const played=Object.entries(V).filter(([,o])=>gmPlayed(o));const plans=Object.entries(V).filter(([,o])=>!gmPlayed(o)&&o.plan);
  const cnt={},pl={};played.forEach(([,o])=>{if(o.pc)cnt[o.pc]=(cnt[o.pc]||0)+1;});plans.forEach(([,o])=>{if(o.pc)pl[o.pc]=1;});
  const prefN=Object.keys(cnt).length,total=Object.values(GM_DATA).reduce((p,l)=>p+l.length,0);
  const homeCourses=new Set((GM_DATA[GM_HOME]||[]).map(c=>c[0]));
  Object.entries(V).forEach(([name,visit])=>{if(visit.pc===GM_HOME)homeCourses.add(name);});
  const map=`<svg viewBox="${GMAP_VB}" class="block w-full" style="max-height:62vh">${GMAP_PREFS.map(([pc,ja,d])=>`<path d="${d}" fill="${gmColor(cnt[pc],pl[pc])}" stroke="${GM_SEL===pc?'#1b1b1b':'#fff'}" stroke-width="${GM_SEL===pc?1.6:.6}" stroke-linejoin="round" style="cursor:pointer" onclick="gmSel('${pc}')"><title>${ja}</title></path>`).join('')}</svg>`;
  const legend=[[0,'まだ'],[1,'1'],[2,'2〜4'],[5,'5〜9'],[10,'10〜29'],[30,'30〜']].map(([n,t])=>`<span class="inline-flex items-center gap-1"><i class="inline-block h-3 w-3 rounded-sm" style="background:${gmColor(n)}"></i>${t}</span>`).join('')+`<span class="inline-flex items-center gap-1"><i class="inline-block h-3 w-3 rounded-sm" style="background:#fff3c4;outline:1px solid #e0b000"></i>予定</span>`;
  const top=GMAP_PREFS.filter(([pc])=>cnt[pc]).sort((a,b)=>cnt[b[0]]-cnt[a[0]]).map(([pc,ja])=>`<button class="btn-sm" onclick="gmSel('${pc}')">${ja} ${cnt[pc]}</button>`).join('');
  el.innerHTML=`<h2 class="h2">🗾 ゴルフ場マップ</h2>
  <button class="card w-full p-3 text-left" onclick="GM_SEL=null;gmSel(GM_HOME)"><b>ホームの県・兵庫県</b><span class="block">制覇 <b class="num text-[22px]">${cnt[GM_HOME]||0} / ${homeCourses.size}</b> か所</span></button>
  <div class="card grid grid-cols-3 gap-2 p-3 text-center">
    <div><div class="text-[11px] text-muted">行ったゴルフ場</div><b class="num text-[22px]">${played.length}</b><span class="text-[11px]"> か所</span></div>
    <div><div class="text-[11px] text-muted">都道府県</div><b class="num text-[22px]">${prefN}</b><span class="text-[11px]"> / 47</span></div>
    <div><div class="text-[11px] text-muted">ラウンド</div><b class="num text-[22px]">${played.reduce((p,[,o])=>p+o.d.length,0)}</b><span class="text-[11px]"> 回</span></div></div>
  <div class="card p-2">${map}<div class="flex flex-wrap justify-center gap-2 px-1 pt-1 text-[11px] text-muted">${legend}</div></div>
  ${top?`<div class="flex flex-wrap gap-1.5">${top}</div>`:''}
  <div class="card p-3"><input id="gm-q" class="inp w-full" placeholder="🔍 全国のゴルフ場を名前で探す（${total.toLocaleString()}か所）" value="${esc(GM_Q)}" oninput="GM_Q=this.value;gmSearch()"><div id="gm-res"></div></div>
  <div id="gm-pref">${GM_SEL?gmPrefHtml(GM_SEL,V):'<div class="text-center text-[12px] text-muted">都道府県を押すと、そこのゴルフ場が出ます</div>'}</div>
  <div class="text-[10px] text-muted">ゴルフ場の一覧：© OpenStreetMap の協力者（ODbL）。名前や場所がちがう・ない所があります。地図：svg-maps（CC BY 4.0）。</div>`;
  if(GM_Q)gmSearch();}
function gmRow(c,pc,V){const o=V[c[0]];const on=gmPlayed(o),plan=Boolean(o&&!on&&o.plan&&!o.off),open=GM_OPEN===c[0];const nm=JSON.stringify(c[0]).replace(/"/g,'&quot;');
  const last=o&&o.d.length?o.d[o.d.length-1].slice(5).replace('-','/'):'';
  return `<div class="border-t border-line"><div class="flex w-full items-center gap-1">
   <button class="flex min-h-[44px] flex-1 items-center gap-2 py-2 text-left text-[13.5px]" onclick="gmOpen(${nm})"><span class="w-6 text-center">${on?'⛳':plan?'📅':o&&o.off?'🚫':'・'}</span><span class="flex-1"><b class="${on?'':'font-normal'}">${esc(c[0])}</b>${c[3]?`<small class="ml-1 whitespace-nowrap text-muted">${esc(c[3])}</small>`:''}</span><span class="whitespace-nowrap text-[11px] text-muted">${on?(o.d.length?last+'　'+o.d.length+'回':'訪問済み'):plan?'予定':o&&o.off?'数えない':''}</span></button>
   ${gmHasRec(o)?gmSwitch(c[0],pc,on||plan):''}</div>${open?gmDetail(c,pc,o):''}</div>`;}
/* オンオフのスイッチ（オフにしても行は残るので、また押せば戻せる） */
function gmSwitch(name,pc,on){const nm=JSON.stringify(name).replace(/"/g,'&quot;');
  return `<button class="swt" role="switch" aria-checked="${on?'true':'false'}" aria-label="${esc(name)}を数える" title="${on?'数えない にする':'数える にする'}" onclick="gmToggle(${nm},'${pc}',${on?0:1})"><i></i></button>`;}
function gmDetail(c,pc,o){const [name,lat,lon,city,url,op]=c;const pref=(GMAP_PREFS.find(p=>p[0]===pc)||[])[1]||'';
  const hist=o&&o.d.length?o.d.map((d,i)=>`<div>${d.replace(/-/g,'/')}${o.s[i]?`　<b class="num">${o.s[i]}</b>`:''}</div>`).reverse().join(''):o&&o.manual?'訪問済み（日付の記録なし）':'<div class="text-muted">まだ行っていません</div>';
  const enc=encodeURIComponent;const nm=JSON.stringify(name).replace(/"/g,'&quot;');
  return `<div class="mb-2 grid gap-2 rounded-xl bg-[var(--soft,#f6f5f2)] p-3 text-[12.5px]">
   <div><b>${esc(name)}</b><div class="text-muted">${esc(pref)}${city?'・'+esc(city):''}${op?'　運営：'+esc(op):''}</div></div>
   <div><div class="text-[11px] text-muted">行った日・スコア</div>${hist}${o&&o.plan?'<div>📅 予定あり</div>':''}</div>
   <div class="flex flex-wrap gap-1.5">
    ${gmHasRec(o)?`<button class="btn-sm" onclick="gmToggle(${nm},'${pc}',${gmPlayed(o)||(o&&o.plan&&!o.off)?0:1})">${o&&o.off?'⛳ また数える':'🚫 数えない にする'}</button>`:`<button class="btn-sm" onclick="gmMark(${nm},'${pc}',true)">⛳ 行った</button>`}
    ${o&&o.manual?`<button class="btn-sm" onclick="gmMark(${nm},'${pc}',false)">記録をまるごと消す</button>`:''}
    ${url?`<a class="btn-sm" href="${esc(url)}" target="_blank" rel="noopener">公式サイト</a>`:''}
    <a class="btn-sm" href="https://www.google.com/maps/search/?api=1&query=${lat?lat+','+lon:enc(name+' '+pref)}" target="_blank" rel="noopener">地図</a>
    <a class="btn-sm" href="https://www.google.com/search?q=${enc(name+' '+pref+' ゴルフ場')}" target="_blank" rel="noopener">調べる</a>
    <a class="btn-sm" href="https://www.youtube.com/results?search_query=${enc(name+' ラウンド')}" target="_blank" rel="noopener">動画</a></div>
   ${o&&o.off?'<div class="text-[11px] text-muted">今は数えていません（地図の色・制覇の数から外しています）。スイッチを押すと戻ります。</div>':o&&o.manual?'':o&&o.d.length?'<div class="text-[11px] text-muted">ラウンドの記録から自動で⛳になっています。名前のよく似た別のコースに当たっていたら、スイッチを切ると外せます。</div>':'<div class="text-[11px] text-muted">ラウンドの記録に入れた所は自動で⛳になります。昔行った所は「行った」で足せます。</div>'}</div>`;}
function gmPrefHtml(pc,V){const p=GMAP_PREFS.find(x=>x[0]===pc);const list=(GM_DATA&&GM_DATA[pc])||[];
  const names=new Set(list.map(c=>c[0]));const extra=Object.entries(V).filter(([n,o])=>o.pc===pc&&!names.has(n)).map(([n])=>[n,0,0,'','','']);
  const all=[...extra,...list];const on=all.filter(c=>gmHasRec(V[c[0]])),off=all.filter(c=>!gmHasRec(V[c[0]]));
  /* 12/15 洋平さんの指示：最新のものが上（予定 → 行った日の新しい順 → 日付のない所） */
  on.sort((a,b)=>{const ka=gmSortKey(V[a[0]]),kb=gmSortKey(V[b[0]]);return ka===kb?(a[0]<b[0]?-1:1):(ka<kb?1:-1);});
  const k=on.filter(c=>gmPlayed(V[c[0]])).length;const pct=all.length?Math.round(k/all.length*100):0;
  return `<div class="card px-4 py-3"><div class="flex items-baseline justify-between"><b class="text-[17px]">${p[1]}</b><span class="text-[12px]">制覇 <b class="num">${k}</b> / ${all.length}（${pct}%）</span></div>
   <div class="my-2 h-2 overflow-hidden rounded-full bg-[#ecebe7]"><div class="h-full bg-[#2e7d32]" style="width:${pct}%"></div></div>
   ${on.map(c=>gmRow(c,pc,V)).join('')}
   ${off.length?`<button class="mt-1 w-full py-2 text-[12.5px] text-muted" onclick="GM_ALL=!GM_ALL;renderGolfMap()">${GM_ALL?'▲ 行っていない所をとじる':`▼ 行っていない所 ${off.length}か所`}</button>${GM_ALL?off.map(c=>gmRow(c,pc,V)).join(''):''}`:''}
   <div class="mt-2 flex gap-1.5 border-t border-line pt-2"><input id="gm-add" class="inp flex-1 !py-1.5 text-[13px]" placeholder="一覧にないゴルフ場を足す（名前）"><button class="btn-sm" onclick="const v=$('gm-add').value.trim();if(v)gmMark(v,'${pc}',true)">⛳ 行った</button></div></div>`;}
function gmSel(pc){GM_SEL=GM_SEL===pc?null:pc;GM_OPEN=null;GM_ALL=false;renderGolfMap().then(()=>{const e=$('gm-pref');if(GM_SEL&&e)e.scrollIntoView({block:'start',behavior:'smooth'});});}
function gmOpen(name){GM_OPEN=GM_OPEN===name?null:name;const y=scrollY;renderGolfMap().then(()=>scrollTo(0,y));}
/* スイッチ：on=1 数える／on=0 数えない。ラウンドの記録から自動で付いた所も、行を残したまま外せる */
async function gmToggle(name,pc,on){const u=JSON.parse(JSON.stringify(gmUser()));u.v=u.v||{};u.x=u.x||{};
  if(on){delete u.x[name];}else{u.x[name]=1;}
  await gmSave(u);const y=scrollY;await renderGolfMap();scrollTo(0,y);}
async function gmMark(name,pc,on){const u=JSON.parse(JSON.stringify(gmUser()));u.v=u.v||{};u.x=u.x||{};delete u.x[name];if(on)u.v[name]={pc,d:''};else delete u.v[name];await gmSave(u);const y=scrollY;await renderGolfMap();scrollTo(0,y);}
function gmSearch(){const box=$('gm-res');if(!box)return;const q=gmNorm(GM_Q);if(q.length<2){box.innerHTML='';return;}
  const hits=[];for(const [pc,list] of Object.entries(GM_DATA||{}))for(const c of list){if(gmNorm(c[0]).includes(q)||gmNorm(c[3]).includes(q))hits.push([pc,c]);if(hits.length>=30)break;}
  box.innerHTML=hits.length?hits.map(([pc,c])=>`<button class="flex w-full items-center gap-2 border-t border-line py-2 text-left text-[13px]" onclick="GM_SEL='${pc}';GM_OPEN=${JSON.stringify(c[0]).replace(/"/g,'&quot;')};GM_ALL=true;GM_Q='';renderGolfMap().then(()=>{const e=$('gm-pref');e&&e.scrollIntoView({block:'start'})})"><span class="flex-1">${esc(c[0])}</span><small class="text-muted">${(GMAP_PREFS.find(p=>p[0]===pc)||[])[1]}${c[3]?'・'+esc(c[3]):''}</small></button>`).join(''):'<div class="pt-2 text-[12px] text-muted">見つかりません</div>';}
