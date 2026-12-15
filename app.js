// ─────────────────────────────────────────────
// 洋平トレーニング（旧 BP Tracker）
//   記録データ：Supabase training_logs（従来のまま）
// ─────────────────────────────────────────────
const SUPABASE_URL='https://nuqhddzwjknoxrykfcrb.supabase.co';
const SUPABASE_KEY='sb_publishable_6nSJ-7MfHwr4e2p2Esgp8A_0BTGPODN';
const SB_HEADERS={'Content-Type':'application/json','apikey':SUPABASE_KEY,'Authorization':'Bearer '+SUPABASE_KEY};

const {ROUND,ROUNDS,nextRound,RACE,PHASES,planFor:planForAll,plannedKm,longRuns}=window.PLAN;
// 12/15 評価：PACE は plan.js を読んだ瞬間の1回きりで、記録が入っても段階が変わらなかった
const PACE_NOW=()=>window.PLAN.paceAt(today(),window.RUN_RECS||[]);
// ピラティスの予定は出さない（筋トレは12/14の評価で「今日」に出すようにした：毎朝の通知だけが頼りだった）
const planFor=d=>{const p=planForAll(d);return {...p,items:(p.items||[]).filter(i=>i.kind!=='pilates')};};
const {pad,ymd,parse,addDays,diffDays,mondayOf,today}=window.PLAN.util;
const DOW=['日','月','火','水','木','金','土'];
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md=s=>{const d=parse(s);return `${d.getMonth()+1}/${d.getDate()}（${DOW[d.getDay()]}）`;};
const km1=n=>(Math.round(n*10)/10).toFixed(1);
// 計画が始まる前の月（〜2026年9月）は従来の月70kmを目標にする
const monthTarget=(ym)=>{if(ym<'2026-10')return 70;const[y,m]=ym.split('-').map(Number);const last=ym==='2027-03'?'2027-03-06':window.PLAN.util.ymd(new Date(y,m,0));return window.PLAN.plannedKm(ym+'-01',last);};

function toast(msg,err){const t=$('toast');t.textContent=msg;t.style.background=err?'var(--warn)':'';t.classList.remove('opacity-0','translate-y-2');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.add('opacity-0','translate-y-2'),2400);}

// ── データ ──
let CACHE=null;
// 数値は必ず数値に（画面へ埋め込む時の安全対策）
const num=v=>{const n=Number(v);return Number.isFinite(n)?n:0;};
function cleanEx(ex){return (Array.isArray(ex)?ex:[]).map(e=>e&&typeof e==='object'?{...e,sets:Array.isArray(e.sets)?e.sets.map(s=>({weight:num(s&&s.weight),reps:num(s&&s.reps),done:!!(s&&s.done)})):e.sets}:e).filter(Boolean);}
function mapRow(row){return{id:Number(row.id),date:String(row.date||'').slice(0,10),cat:String(row.cat||''),exercises:cleanEx(row.exercises),runDist:num(row.run_dist),runTime:num(row.run_time),runPaceMin:num(row.run_pace_min),runPaceSec:num(row.run_pace_sec),runHr:num(row.run_hr),runCal:num(row.run_cal),walkDist:num(row.walk_dist),walkTime:num(row.walk_time),note:String(row.note||'')};}
// 重ならないID（ミリ秒×1000＋連番）
let UID_SEQ=0;const uid=()=>Date.now()*1000+(UID_SEQ++%1000);
// 通信できない時は端末に保存し、つながった時に自動で送る
const PKEY='yohei_pending';
const pend=()=>{try{const p=JSON.parse(localStorage.getItem(PKEY)||'{}');return{up:p.up||{},del:(p.del||[]).map(Number)};}catch{return{up:{},del:[]};}};
const savePend=p=>{try{localStorage.setItem(PKEY,JSON.stringify(p));}catch{}};
const pendCount=()=>{const p=pend();return Object.keys(p.up).length+p.del.length;};
function mergePend(list){const p=pend();const del=new Set(p.del);const up=Object.values(p.up);const ids=new Set(up.map(r=>Number(r.id)));
  return [...up,...list.filter(r=>!ids.has(Number(r.id))&&!del.has(Number(r.id)))].sort((a,b)=>b.date.localeCompare(a.date));}
// 送信結果：'ok'／'retry'（通信の問題）／'bad'（内容の問題。送り直しても通らない）
async function authHeaders(){return window.AUTH&&AUTH.headers?await AUTH.headers():SB_HEADERS;}
async function sendDelete(id){try{const r=await fetch(SUPABASE_URL+'/rest/v1/training_logs?id=eq.'+Number(id),{method:'DELETE',headers:await authHeaders()});return r.ok?'ok':(r.status>=400&&r.status<500&&r.status!==401&&r.status!==408&&r.status!==429?'bad':'retry');}catch(e){return 'retry';}}
let SYNCING=false;
async function flushPend(){
  if(SYNCING||!pendCount())return;SYNCING=true;let sent=0,bad=0;
  try{
    for(const id of pend().del){const res=await sendDelete(id);if(res==='retry')break;const p=pend();p.del=p.del.filter(x=>x!==id);savePend(p);res==='ok'?sent++:bad++;}
    for(const id of Object.keys(pend().up)){const rec=pend().up[id];if(!rec)continue;const res=await sendRec(rec);if(res==='retry')break;
      const p=pend();if(p.up[id]&&JSON.stringify(p.up[id])===JSON.stringify(rec))delete p.up[id];savePend(p);res==='ok'?sent++:bad++;}
  }finally{SYNCING=false;}
  if(sent){CACHE=null;toast(`端末に保存していた${sent}件を送信しました`);}
  if(bad)toast(`${bad}件は内容に問題があり送れませんでした`,true);
  pendBadge();
}
function pendBadge(){const n=pendCount();const el=$('pend-badge');if(el){el.textContent=n?`未送信 ${n}件`:'';el.classList.toggle('hidden',!n);}}
let FETCHING=null;
async function getRecs(force){
  if(CACHE&&!force)return CACHE;
  if(FETCHING)return FETCHING;
  FETCHING=(async()=>{
    let list;
    try{
      // 1000行ずつ全部読む（Supabaseは1回1000行まで。まとめ行は日付が2000年で一番後ろなので、切られると睡眠・体調が消える：12/7 評価で指摘）
      const H=await authHeaders();let raw=[];for(let off=0;off<20000;off+=1000){const r=await fetch(SUPABASE_URL+'/rest/v1/training_logs?order=date.desc,id.desc&limit=1000&offset='+off,{headers:H});if(!r.ok)throw new Error(r.status);const part=await r.json();raw=raw.concat(part);if(part.length<1000)break;}
      list=raw.map(mapRow);
      // 仲間（Garminチャレンジ）のまとめ行は記録に混ぜず、ランのページ用に取っておく
      const fr=list.find(z=>z.note.startsWith('[FRIENDS]'));if(fr){try{window.RUN_FRIENDS_LIVE=JSON.parse(fr.note.slice(9));localStorage.setItem('yohei_run_friends_live',fr.note.slice(9));}catch{}}const gf=list.find(z=>z.note.startsWith('[GOLF]'));if(gf){try{window.GARMIN_GOLF=JSON.parse(gf.note.slice(6));}catch{}}const wl=list.find(z=>z.note.startsWith('[WELL]'));if(wl){try{window.GARMIN_WELL=JSON.parse(wl.note.slice(6));}catch{}}const dtl=list.find(z=>z.note.startsWith('[DETAIL]'));if(dtl){try{window.RUN_DETAIL=JSON.parse(dtl.note.slice(8));}catch{}}const bo=list.find(z=>z.note.startsWith('[BODY]'));if(bo){try{window.GARMIN_BODY=JSON.parse(bo.note.slice(6));}catch{}}const ky=list.find(z=>z.note.startsWith('[KEY]'));if(ky){try{window.BODY_KEY=JSON.parse(ky.note.slice(5));}catch{}}const sl=list.find(z=>z.note.startsWith('[SLEEP]'));if(sl){try{window.GARMIN_SLEEP=JSON.parse(sl.note.slice(7));localStorage.setItem('yohei_sleep',sl.note.slice(7));}catch{}}const frc=list.find(z=>z.note.startsWith('[FREC]'));if(frc){try{window.FRIEND_REC=JSON.parse(frc.note.slice(6));}catch{}}const gmr=list.find(z=>z.note.startsWith('[GMAP]'));if(gmr){try{window.GMAP_USER=JSON.parse(gmr.note.slice(6));}catch{}}
      list=list.filter(z=>!z.note.startsWith('[GMAP]')&&!z.note.startsWith('[FREC]')&&!z.note.startsWith('[CKEY]')&&!z.note.startsWith('[FKEYS]')&&!z.note.startsWith('[FRIENDS]')&&!z.note.startsWith('[GOLF]')&&!z.note.startsWith('[SLEEP]')&&!z.note.startsWith('[BODY]')&&!z.note.startsWith('[KEY]')&&!z.note.startsWith('[DETAIL]')&&!z.note.startsWith('[WELL]'));
      try{localStorage.setItem('yohei_bp_cache',JSON.stringify(list));}catch(e){}
      if(pendCount())setTimeout(flushPend,0);
    }catch(e){
      try{window.GARMIN_SLEEP=window.GARMIN_SLEEP||JSON.parse(localStorage.getItem('yohei_sleep')||'null');}catch{}
      try{window.RUN_FRIENDS_LIVE=window.RUN_FRIENDS_LIVE||JSON.parse(localStorage.getItem('yohei_run_friends_live')||'null');}catch{}
      try{list=JSON.parse(localStorage.getItem('yohei_bp_cache')||localStorage.getItem('yohei_bp_v3')||'[]').map(r=>r&&r.date?{...r,exercises:cleanEx(r.exercises)}:null).filter(Boolean);}catch{list=[];}
    }
    /* 12/14 評価：筋トレと同じ日に走ると cat が 'full' になり、ランから消えていた（まとめ行は上で外してある） */
    CACHE=mergePend(list);window.RUN_RECS=CACHE.filter(r=>r.runDist>0);pendBadge();return CACHE;
  })();
  try{return await FETCHING;}finally{FETCHING=null;}
}
function rowOf(rec){return{id:rec.id,date:rec.date,cat:rec.cat,exercises:rec.exercises,run_dist:rec.runDist||0,run_time:rec.runTime||0,run_pace_min:rec.runPaceMin||0,run_pace_sec:rec.runPaceSec||0,run_hr:rec.runHr||0,run_cal:rec.runCal||0,walk_dist:rec.walkDist||0,walk_time:rec.walkTime||0,note:rec.note||''};}
async function postRow(row){
  try{
    const r=await fetch(SUPABASE_URL+'/rest/v1/training_logs',{method:'POST',headers:{...(await authHeaders()),'Prefer':'resolution=merge-duplicates'},body:JSON.stringify(row)});
    if(r.ok)return 'ok';
    return r.status>=400&&r.status<500&&r.status!==401&&r.status!==408&&r.status!==429?'bad':'retry';
  }catch(e){return 'retry';}
}
async function sendRec(rec){
  let res=await postRow(rowOf(rec));
  if(res==='bad'&&rec.cat==='golf')res=await postRow(rowOf({...rec,cat:'full',note:'[ゴルフ] '+(rec.note||'')}));
  if(res==='bad'&&rec.cat==='study')res=await postRow(rowOf({...rec,cat:'full'}));
  return res;
}
async function upsertRec(rec){
  const res=await sendRec(rec);
  if(res==='ok'){const p=pend();if(p.up[rec.id]){delete p.up[rec.id];savePend(p);}CACHE=null;pendBadge();return true;}
  if(res==='bad'){toast('内容に問題があり保存できませんでした。日付や数字を確認してください',true);return false;}
  const p=pend();p.up[rec.id]=rec;p.del=p.del.filter(x=>x!==Number(rec.id));savePend(p);
  CACHE=null;pendBadge();
  toast('端末に保存しました（つながったら自動で送ります）');
  return true;
}
async function deleteRec(id){
  id=Number(id);const p=pend();delete p.up[id];
  const res=await sendDelete(id);
  if(res==='ok'){p.del=p.del.filter(x=>x!==id);savePend(p);CACHE=null;pendBadge();return true;}
  if(!p.del.includes(id))p.del.push(id);savePend(p);CACHE=null;pendBadge();
  toast('端末で削除しました（つながったら反映します）');return true;
}
// 保存ボタンの二重押し防止
async function busy(btn,fn){if(!btn){return fn();}if(btn.dataset.busy)return;btn.dataset.busy='1';btn.disabled=true;btn.classList.add('opacity-60');try{return await fn();}finally{delete btn.dataset.busy;btn.disabled=false;btn.classList.remove('opacity-60');}}
window.addEventListener('online',flushPend);
// アプリに戻った時：日付が変わっていれば今日に切り替え、最新のデータを取り直す
let LAST_DAY=today();
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState!=='visible')return;
  const t=today();
  if(t!==LAST_DAY){LAST_DAY=t;if(typeof ACT_DATE!=='undefined')ACT_DATE=null;const rd=$('rec-date');if(rd&&!EDIT_ID)rd.value=t;}
  if(typeof ACT!=='undefined')Object.keys(ACT).forEach(d=>{if(!ACT_DIRTY.has(d))delete ACT[d];});
  CACHE=null;headerCount();flushPend();
  const f=document.activeElement;if(!(f&&/INPUT|TEXTAREA|SELECT/.test(f.tagName)))show(CUR);
});
setInterval(flushPend,60000);
// 開いたままでも、Garminの取り込み（1時間に1回）が入ったら自動で表示を新しくする（12/4 洋平さん「走ったのが更新されない」）
let SIG='';
setInterval(async()=>{if(document.visibilityState!=='visible')return;const f=document.activeElement;if(f&&/INPUT|TEXTAREA|SELECT/.test(f.tagName))return;
  const old=CACHE;CACHE=null;let R;try{R=await getRecs();}catch{CACHE=old;return;}
  const sig=R.length+'|'+R.reduce((a,r)=>a+(+r.runDist||0),0).toFixed(2)+'|'+((window.GARMIN_SLEEP||{}).at||'');
  if(SIG&&sig!==SIG)show(CUR);SIG=sig;},5*60000);
const gymEx=r=>(r.exercises||[]).filter(e=>!e.kind&&(e.sets||[]).length);
const isGolf=r=>r.cat==='golf'||(r.note||'').startsWith('[ゴルフ]');
const byDate=recs=>{const m={};recs.forEach(r=>{(m[r.date]=m[r.date]||[]).push(r);});return m;};
// その日にやったことのマーク：🏃ラン（km）・🏌️打ちっぱなし／トラックマン・⛳ラウンド・💪筋トレ
// 打ちっぱなしは基本毎日行っている（12/4 洋平さん「行ってない日を言う」）：RANGE_FROM から今日まで、RANGE_SKIP 以外の日は🏌️を付ける
const RANGE_FROM='2026-11-30',RANGE_TO='2026-12-14',RANGE_SKIP=['2026-12-02','2026-12-06']; /* 12/15 洋平さん：打ちっぱなしは当分やめて、体づくり・家でのスイング作り・柔軟に。再開したら RANGE_TO を外す */
const rangeDefault=d=>!!d&&d>=RANGE_FROM&&d<=RANGE_TO&&d<=today()&&!RANGE_SKIP.includes(d);
function dayMarks(list,d){list=list||[];const ex=list.flatMap(r=>r.exercises||[]);const a=dayActual(list);
  const range=ex.some(e=>e.kind==='range'||e.kind==='tm')||list.some(r=>/トラックマン|打ちっぱなし|練習場/.test(r.note||''))||(typeof TM_BUILTIN!=='undefined'&&(TM_BUILTIN.date===d||TM_BUILTIN.clubs.some(c=>c.date===d)))||(typeof D300_LOG!=='undefined'&&D300_LOG.some(x=>x.d===d));
  const round=ex.some(e=>e.kind==='round');
  return {run:a.run,range:range||(rangeDefault(d)&&!round),round,gym:a.gym.length>0,any:a.run>0||range||(rangeDefault(d)&&!round)||round||a.gym.length>0};}
function marksHtml(m,big){const s=big?'text-[15px]':'text-[12px]';return `${m.run>0?`<div class="${s} leading-tight">🏃<span class="num text-[11px] font-bold text-sky">${km1(m.run)}</span></div>`:''}${m.range||m.round||m.gym?`<div class="${s} leading-tight">${m.round?'⛳':''}${m.range?'🏌️':''}${m.gym?'💪':''}</div>`:''}`;}
function dayActual(list){
  list=(list||[]).filter(r=>!(r.exercises||[]).some(e=>['study','roundplan','tm','clubs'].includes(e.kind)));
  const run=list.reduce((s,r)=>s+(r.runDist||0),0);
  const golf=list.filter(isGolf);
  const gym=list.filter(r=>!isGolf(r)&&gymEx(r).length>0);
  const kx=list.flatMap(r=>(r.exercises||[]).filter(e=>e.kind&&e.kind!=='form'));
  const gdone=kx.filter(e=>e.kind==='golf'&&e.status!=='skip');
  return{run,golf,gym,kx,
    genie:golf.some(r=>/ジーニー|飛ばしルーティン|パワールーティン/.test(r.note||''))||gdone.some(e=>e.routine==='genie'),
    goltore:golf.some(r=>(r.note||'').includes('ゴルトレ'))||gdone.some(e=>(e.routine||'').startsWith('y')),
    skips:new Set(kx.filter(e=>e.status==='skip').map(e=>e.name)),
    pilates:kx.some(e=>e.kind==='pilates'&&e.status!=='skip'),
    any:list.length>0};
}
function itemDone(it,a){
  if(a.skips&&a.skips.has(it.label))return 'skip';
  if(it.kind==='pilates')return a.pilates?'done':null;
  if(it.kind==='run')return a.run>0?(a.run>=(it.km||0)*0.8?'done':'part'):null;
  if(it.kind==='genie')return a.genie?'done':null;
  if(it.kind==='goltore')return a.goltore?'done':null;
  if(it.kind==='gym')return a.gym.length?'done':null;
  if(it.kind==='prep')return a.golf.length?'done':null;
  return null;
}
const KIND_LABEL={genie:'パワールーティン',goltore:'ゴルトレ',run:'ラン',gym:'筋トレ',pilates:'ピラティス',mob:'ほぐし',putt:'パター',chip:'アプローチ',off:'休み',event:'本番',prep:'調整'};
const KIND_DOT={genie:'var(--accent)',goltore:'var(--sand)',run:'var(--sky)',gym:'var(--fg)',pilates:'var(--plum)',mob:'var(--plum)',putt:'var(--accent)',chip:'var(--sand)',off:'var(--line)',event:'var(--warn)',prep:'var(--warn)'};

// ── ルーター（下のメニュー5つ＋ページ内の切り替え） ──
const PAGES=['today','month','sleep','body','cond','golf','runstats','marathon'];
const GROUPS={today:[['today','今日'],['month','カレンダー'],['sleep','睡眠'],['cond','体調'],['body','からだ']],golf:[['golf','ゴルフ']],run:[['runstats','3時間半']]};
const groupOf=p=>Object.keys(GROUPS).find(g=>GROUPS[g].some(([k])=>k===p))||'today';
const LAST_IN={};
let CUR='today';
// 横にスワイプで、上の切り替え（今日／カレンダー／睡眠／体調／からだ）を移動する（12/6 洋平さん）
(function(){window.__swipeMain=1;let x0=0,y0=0,t0=0,ok=false;
  const blocked=el=>{for(let e=el;e&&e!==document.body;e=e.parentElement){if(/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.tagName)||(e.dataset&&e.dataset.noswipe!=null))return true;const cs=getComputedStyle(e);if(cs.position==='fixed')return true;if(/(auto|scroll)/.test(cs.overflowX)&&e.scrollWidth>e.clientWidth+4)return true;}return false;};
  document.addEventListener('touchstart',e=>{if(e.touches.length!==1){ok=false;return;}const t=e.touches[0];x0=t.clientX;y0=t.clientY;t0=Date.now();ok=!blocked(e.target)&&x0>24&&x0<innerWidth-24;},{passive:true});
  document.addEventListener('touchend',e=>{if(!ok)return;ok=false;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;if(Date.now()-t0>600||Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*0.6)return;
    // 12/12 洋平さん「ここらへんもスワイプで左右に」：①カードの中（data-swgroup）は、その中の切り替えボタン（data-swbtns）を左右に ②ゴルフの中のページは上の小さい切り替え（飛距離／スイング／300y など）を左右に ③ほかは今までどおり上の切り替え
    const step=dx<0?1:-1;const nb=bs=>{const i=bs.findIndex(b=>b.dataset.on!=null||b.classList.contains('on'));const j=i+step;if(i<0||j<0||j>=bs.length)return false;bs[j].click();return true;};
    const grp=e.target.closest&&e.target.closest('[data-swgroup]');if(grp){const bx=grp.querySelector('[data-swbtns]');if(bx&&nb([...bx.querySelectorAll('button')]))return;}
    if(CUR==='golf'&&typeof GOLF_R!=='undefined'&&GOLF_R!=='home'){const gs=document.getElementById('golf-sub');if(gs&&!gs.classList.contains('hidden')){nb([...gs.querySelectorAll('button')]);return;}}
    const g=Object.values(GROUPS).find(a=>a.some(([k])=>k===CUR));if(!g||g.length<2)return;const i=g.findIndex(([k])=>k===CUR),j=i+(dx<0?1:-1);if(j<0||j>=g.length)return;show(g[j][0]);},{passive:true});})();
function show(p,opt){
  if(!PAGES.includes(p))p='today';CUR=p;const g=groupOf(p);LAST_IN[g]=p;
  document.querySelectorAll('#bottomnav .bn').forEach(b=>{const on=b.dataset.g===g;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false');});
  const sub=$('subnav');const items=GROUPS[g];
  if(items.length>1){sub.classList.remove('hidden');sub.innerHTML=`<div class="seg grid" style="grid-template-columns:repeat(${items.length},1fr)">${items.map(([k,l])=>`<button class="${k===p?'on':''}" onclick="show('${k}')">${l}</button>`).join('')}</div>`;}
  else{sub.classList.add('hidden');sub.innerHTML='';}
  document.querySelectorAll('.page').forEach(s=>s.classList.toggle('hidden',s.id!=='p-'+p));
  if(history.replaceState)history.replaceState(null,'','#'+p);
  window.scrollTo({top:0});
  ({study:()=>window.renderStudy&&renderStudy(),today:renderToday,golf:()=>renderGolf(opt&&opt.routine),marathon:renderMarathon,runstats:()=>window.renderRunStats&&renderRunStats(),week:renderWeek,month:renderMonth,sleep:renderSleep,body:()=>window.renderBody&&renderBody(),cond:()=>window.renderCond&&renderCond(),history:renderHistory,stats:renderStats,log:()=>{}}[p]||(()=>{}))();
}
document.querySelectorAll('#bottomnav .bn').forEach(b=>b.addEventListener('click',()=>show(LAST_IN[b.dataset.g]||GROUPS[b.dataset.g][0][0])));

function headerCount(){}

// ── 共通パーツ ──
function chip(kind,text){return `<span class="chip k-${kind}">${esc(text||KIND_LABEL[kind]||kind)}</span>`;}
function statusMark(st){if(st==='skip')return '<span class="text-xs font-bold text-muted">休み</span>';return st==='done'?'<span class="num text-sm font-bold text-accent">✓</span>':st==='part'?'<span class="num text-xs font-bold text-sand">途中</span>':'';}
function actOpen(d){ACT_DATE=d;show('today');setTimeout(()=>{const b=$('act-box');b&&b.scrollIntoView({behavior:'smooth',block:'start'});},350);}
// ひざの違和感（0〜10）。洋平さんの決定「距離は下げない。代わりに違和感3/10以下・翌朝に悪化なしを守る」の、守る側のしくみ
function kneeSet(d,v){const k='knee:'+d;try{String(localStorage.getItem(k))===String(v)?localStorage.removeItem(k):localStorage.setItem(k,String(v));}catch(e){}
  const y=scrollY;show(CUR);setTimeout(()=>scrollTo(0,y),0);}
function kneeGet(d){try{const v=localStorage.getItem('knee:'+d);return v==null?null:+v;}catch(e){return null;}}
function kneeCard(t){const v=kneeGet(t);const n7=[...Array(7)].map((_,i)=>kneeGet(addDays(t,-i))).filter(x=>x!=null);
  const hi=n7.filter(x=>x>=4).length;
  const msg=v==null?'走ったあと、左ひざ（お皿の上）の違和感を10点満点で入れてください'
    :v<=3?'3以下なので、予定どおりで大丈夫です'
    :'4以上。きょうは距離を短くするか休み、ピッチを172以上に。これが続くと予定の量が自動で減ります';
  return `<div class="card p-4"><div class="flex items-baseline justify-between"><b class="text-[13px]">🦵 ひざの違和感（0〜10）</b>${hi>=2?'<span class="text-[11px] text-warn">7日で'+hi+'回 4以上</span>':''}</div>
    ${/* 1列11個だと1個26pxで押せないので、6列×2段（1個約50px）にする */''}
    <div class="mt-2 grid gap-1" style="grid-template-columns:repeat(6,1fr)">${[...Array(11)].map((_,i)=>`<button class="rounded-lg text-[13px] font-bold" style="min-height:44px;background:${v===i?(i<=3?'var(--accent)':'var(--warn)'):'var(--line)'};color:${v===i?'#fff':'inherit'}" onclick="kneeSet('${t}',${i})">${i}</button>`).join('')}</div>
    <p class="mt-2 text-[11.5px] text-muted">${msg}</p></div>`;}
const HOME_DONE={mob:'mobdone:',putt:'puttdone:',chip:'chipdone:'};
function mobToggle(d,kd){const k=HOME_DONE[kd||'mob']+d;try{localStorage.getItem(k)==='1'?localStorage.removeItem(k):localStorage.setItem(k,'1');}catch(e){}const y=scrollY;show(CUR);setTimeout(()=>scrollTo(0,y),0);}
function vidList(v){return `<div class="pt-2"><div class="font-bold text-ink">▶ 動画で見る（押すと大きく再生）</div>${v.map(([t,id,s])=>`<button class="pill w-full" style="justify-content:flex-start;text-align:left" onclick="vidOpen('${id}',this.textContent,${s||0})">▶ ${esc(t)}${s?`<span class="ml-1 text-[11px] text-muted">（${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}から）</span>`:''}</button>`).join('')}</div>`;}
function vidClose(){const o=document.getElementById('vid-ov');if(o)o.remove();}
function vidOpen(id,t,s){s=s||0;vidClose();const o=document.createElement('div');o.id='vid-ov';o.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.85);display:flex;flex-direction:column;justify-content:center;padding:12px';o.onclick=e=>{if(e.target===o)vidClose();};o.innerHTML=`<div style="color:#fff;font-weight:700;margin-bottom:8px;display:flex;align-items:center;gap:8px"><span style="flex:1">${esc(t)}</span><button onclick="vidClose()" style="min-width:44px;min-height:44px;font-size:22px;color:#fff">✕</button></div><div style="aspect-ratio:16/9;width:100%;background:#000;border-radius:12px;overflow:hidden"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&autoplay=1&start=${s}" style="width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div><a href="https://www.youtube.com/watch?v=${id}&t=${s}s" target="_blank" rel="noopener" style="color:#9fd3ff;margin-top:10px;text-decoration:underline;min-height:44px;display:flex;align-items:center">YouTubeで開く</a>`;document.body.appendChild(o);}
function itemRow(it,a,withAction,d){
  const mobK=HOME_DONE[it.kind]&&d?HOME_DONE[it.kind]+d:null;let mobOn=false;if(mobK){try{mobOn=localStorage.getItem(mobK)==='1';}catch(e){}}
  const st=mobK?(mobOn?'done':null):a?itemDone(it,a):null;
  let act='';
  if(mobK&&withAction&&d<=today())act=`<button class="btn-sm" onclick="mobToggle('${d}','${it.kind}')">${mobOn?'取り消す':'やった'}</button>`;
  if(withAction){
    if(it.routine)act=`<button class="btn-sm" onclick="show('golf',{routine:'${it.routine}${it.part?':'+it.part:''}'})">メニュー</button>`;

  }
  const det=it.detail?(String(it.detail).length>60?`<details class="text-[13px] text-muted"><summary class="flex min-h-[44px] cursor-pointer list-none items-center font-bold text-accent">やり方を見る ›</summary><div class="whitespace-pre-line pt-1">${esc(it.detail)}</div>${it.vids?vidList(it.vids):''}</details>`:`<div class="whitespace-pre-line text-[13px] text-muted">${esc(it.detail)}</div>`):'';
  return `<div class="grid items-start gap-x-2 gap-y-1 py-2.5" style="grid-template-columns:auto minmax(0,1fr) auto">
    <div class="pt-0.5">${chip(it.kind)}</div>
    <div class="min-w-0"><div class="font-bold leading-snug">${esc(it.label)}${it.km?` <span class="num text-sm text-sky">${it.km}km</span>`:''}</div>
      ${det}${it.extra?`<div class="text-[13px] font-bold text-sand">${esc(it.extra)}</div>`:''}</div>
    <div class="flex shrink-0 items-center gap-2">${statusMark(st)}${act}</div></div>`;
}
function dayCard(s,a,opts){
  const p=planFor(s);const isToday=s===today();
  const act=[];if(a&&a.run>0)act.push(`ラン ${km1(a.run)}km`);if(a&&a.gym.length)act.push(`筋トレ ${a.gym.reduce((n,r)=>n+r.exercises.length,0)}種目`);if(a&&a.golf.length)act.push(`ゴルフ ${a.golf.reduce((n,r)=>n+r.exercises.length,0)}種目`);
  return `<div class="card px-4 py-2 ${isToday?'ring-2 ring-accent':''}">
    <div class="flex items-baseline justify-between border-b border-line py-1.5"><div class="font-bold">${md(s)}${isToday?' <span class="chip k-genie ml-1">今日</span>':''}</div><div class="text-[11px] text-muted">${p.phase?esc(p.phase.name):''}</div></div>
    <div class="divide-y divide-line">${p.items.map(it=>itemRow(it,a,opts&&opts.action,s)).join('')||'<div class="py-3 text-sm text-muted">予定なし</div>'}</div>
    ${act.length?`<div class="border-t border-line py-2 text-[12px] text-muted">実績：${act.join('・')}</div>`:''}</div>`;
}
function bar(v,max,color){const w=max>0?Math.min(100,v/max*100):0;return `<div class="h-2 overflow-hidden rounded-full bg-line"><div class="h-full rounded-full" style="width:${w.toFixed(0)}%;background:${color||'var(--accent)'}"></div></div>`;}

// ── 今日 ──
// 連続日数（記録がある日が何日続いているか。今日まだなら昨日から数える）
function streakDays(bd){let d=today(),n=0;const has=x=>dayActual(bd[x]).any;if(!has(d))d=addDays(d,-1);while(has(d)){n++;d=addDays(d,-1);}return n;}
function weekDone(bd,mon){let plan=0,done=0;for(let i=0;i<7;i++){const d=addDays(mon,i);if(d>today())continue;const items=planFor(d).items.filter(x=>x.kind!=='off'&&!x.week);if(!items.length)continue;plan++;const a=dayActual(bd[d]);if(a.any)done++;}return{plan,done};}
// ── 睡眠（Garminの睡眠スコア。12/4 洋平さんの指示）。体力の土台は7時間以上の睡眠
function sleepCard(t,inPage){const S=window.GARMIN_SLEEP;const ks=S&&S.days?Object.keys(S.days).sort():[];if(!ks.length)return `<button class="card w-full p-4 text-left text-[13px]" onclick="show('sleep')"><b class="text-[15px]">😴 睡眠</b><div class="mt-1 text-muted">Garminの睡眠スコアを1時間に1回取り込みます。時計を着けて寝た日から出ます。</div></button>`;
  const last=ks[ks.length-1],x=S.days[last];const hm=s=>s?`${Math.floor(s/3600)}:${pad(Math.round(s%3600/60))}`:'—';
  const col=v=>v>=80?'var(--accent)':v>=60?'var(--warn2)':'var(--warn)';const QJ={EXCELLENT:'とても良い',GOOD:'良い',FAIR:'まあまあ',POOR:'悪い'};
  const wk=ks.filter(k=>k>addDays(t,-7)&&k<=t).map(k=>S.days[k]);const avg=a=>a.length?a.reduce((p,c)=>p+c,0)/a.length:0;
  const aS=avg(wk.filter(d=>d.s).map(d=>d.s)),aT=avg(wk.map(d=>d.t));const n7=wk.filter(d=>d.t>=7*3600).length;
  const bars=[...Array(7)].map((_,i)=>{const d=addDays(t,i-6),v=S.days[d];const h=v&&v.s?Math.max(8,v.s):0;return `<div class="grid justify-items-center gap-0.5"><div class="flex h-12 items-end"><i class="block w-4 rounded" style="height:${h*0.48}px;background:${v&&v.s?col(v.s):'var(--line)'}"></i></div><div class="text-[10px] text-muted">${DOW[parse(d).getDay()]}</div></div>`;}).join('');
  const stale=last<addDays(t,-1);
  return `<div class="card cursor-pointer p-4 text-[13px]" onclick="show('sleep')"><div class="mb-2 flex items-baseline justify-between"><b class="text-[15px]">😴 睡眠</b><span class="text-[11px] text-muted">${md(last)}の朝・Garmin${inPage?'':'　くわしく ›'}</span></div>
    <div class="grid grid-cols-[auto_1fr] items-center gap-4"><div class="text-center"><div class="num text-[40px] font-bold leading-none" style="color:${x.s?col(x.s):'var(--muted)'}">${x.s||'—'}</div><div class="text-[11px] font-bold" style="color:${x.s?col(x.s):'var(--muted)'}">${QJ[x.q]||'スコア'}</div></div>
      <div class="grid gap-0.5"><div>眠った時間 <b class="num text-[16px]" style="color:${x.t>=7*3600?'var(--accent)':'var(--warn)'}">${hm(x.t)}</b>${x.st?`<span class="text-[11px] text-muted">（${x.st}〜${x.en}）</span>`:''}</div>
      <div class="text-[12px] text-muted">深い ${hm(x.dp)}・レム ${hm(x.rem)}・浅い ${hm(x.li)}${x.aw?`・起きていた ${hm(x.aw)}`:''}</div>
      ${(x.nap||[]).length?`<div class="text-[12px]">😪 ${x.nap.map(n=>`${n.k==='nidone'?'二度寝':'昼寝'} <b class="num">${hm(n.t)}</b>${n.st?`（${n.st}〜${n.en}）`:''}${n.est?`<span class="text-muted">${n.k==='rest'?'＝ボディバッテリーが止まり・ストレス低め（推定）':'＝ボディバッテリー+'+(n.g||'')+'（推定）'}</span>`:''}`).join('<br>')}</div>`:''}
      ${x.hrv||x.rhr?`<div class="text-[12px] text-muted">${x.hrv?`HRV ${x.hrv}`:''}${x.hrv&&x.rhr?'・':''}${x.rhr?`安静時の心拍 ${x.rhr}`:''}</div>`:''}</div></div>
    <div class="mt-3 flex items-end justify-between gap-3"><div class="flex gap-1.5">${bars}</div>${inPage?'':`<div class="text-right text-[12px]"><div>7日の平均 <b class="num" style="color:${col(aS)}">${aS?Math.round(aS):'—'}</b>・<b class="num">${hm(aT)}</b></div><div class="text-muted">7時間以上 <b class="num" style="color:${n7>=5?'var(--accent)':'var(--warn)'}">${n7}</b> / ${wk.length}日</div></div>`}</div>
    ${stale?'<div class="mt-2 text-[11px] text-muted">今朝の分はまだ届いていません（1時間に1回、Garminから取り込み）</div>':''}</div>`;}

// 睡眠のページ（12/4 洋平さん「睡眠の項目作ってもいいで」）：昨夜のカード＋30日のグラフ＋毎日の一覧
async function renderSleep(){const el=$('p-sleep');const t=today();await getRecs();const S=window.GARMIN_SLEEP;const D=(S&&S.days)||{};
  const hm=s=>s?`${Math.floor(s/3600)}:${pad(Math.round(s%3600/60))}`:'—';const col=v=>v>=80?'var(--accent)':v>=60?'var(--warn2)':'var(--warn)';
  const ks=Object.keys(D).sort().reverse();const avg=a=>a.length?a.reduce((p,c)=>p+c,0)/a.length:0;
  const span=n=>ks.filter(k=>k>addDays(t,-n)&&k<=t).map(k=>D[k]);const sum=n=>{const a=span(n);return {n:a.length,s:avg(a.filter(d=>d.s).map(d=>d.s)),t:avg(a.map(d=>d.t)),ok:a.filter(d=>d.t>=7*3600).length};};
  const w7=sum(7),w30=sum(30);
  const bars=[...Array(30)].map((_,i)=>{const d=addDays(t,i-29),v=D[d];return `<i title="${d}" class="block flex-1 rounded-sm" style="height:${v&&v.s?Math.max(4,v.s*0.8):2}px;background:${v&&v.s?col(v.s):'var(--line)'}"></i>`;}).join('');
  el.innerHTML=`<h2 class="h2">睡眠（Garmin）</h2>${sleepCard(t,1)}
  ${ks.length?`<div class="grid grid-cols-2 gap-2.5">${[['7日',w7],['30日',w30]].map(([l,x])=>`<div class="card p-3 text-center"><div class="lbl">${l}の平均</div><div class="num text-2xl font-semibold" style="color:${x.s?col(x.s):'var(--muted)'}">${x.s?Math.round(x.s):'—'}</div><div class="text-[12px]">${hm(x.t)}・7時間以上 <b style="color:${x.n&&x.ok/x.n>=0.7?'var(--accent)':'var(--warn)'}">${x.ok}</b>/${x.n}日</div></div>`).join('')}</div>
  <div class="card p-4"><div class="mb-2 text-[12px] font-bold">30日の睡眠スコア</div><div class="flex h-20 items-end gap-[2px]">${bars}</div><div class="mt-1 flex justify-between text-[10px] text-muted"><span>${md(addDays(t,-29))}</span><span>${md(t)}</span></div></div>
  <div class="card overflow-hidden"><table class="w-full text-[12.5px]"><thead><tr class="text-[11px] text-muted"><th class="px-3 py-2 text-left">朝</th><th class="py-2 text-right">スコア</th><th class="py-2 text-right">時間</th><th class="py-2 text-right">寝た〜起きた</th><th class="px-3 py-2 text-right">深い</th></tr></thead><tbody>${ks.slice(0,30).map(k=>{const x=D[k];return `<tr class="border-t border-line"><td class="px-3 py-2">${md(k)}</td><td class="num py-2 text-right font-bold" style="color:${x.s?col(x.s):'var(--muted)'}">${x.s||'—'}</td><td class="num py-2 text-right" style="color:${x.t>=7*3600?'inherit':'var(--warn)'}">${hm(x.t)}${(x.nap||[]).length?`<div class="text-[10px] text-muted">＋昼寝${hm(x.nap.reduce((p,n)=>p+n.t,0))}${x.nap.some(n=>n.est)?'（推定）':''}</div>`:''}</td><td class="num py-2 text-right">${x.st?x.st+'〜'+x.en:'—'}</td><td class="num px-3 py-2 text-right">${hm(x.dp)}</td></tr>`;}).join('')}</tbody></table></div>`:''}
  <p class="text-[11px] text-muted">Garminから1時間に1回自動で取り込み${S&&S.at?`（最後 ${esc(S.at)}）`:''}。目安：スコア80以上・7時間以上。7時間を切る日が続く週は、ランの量を増やしすぎないように。</p>`;}

// ── 今日のコンディション（Garmin。12/6 洋平さん「Garmin Connectを隅々まで」）：ボディバッテリー・ストレス・安静時心拍・HRV・歩数・強い運動の時間・昼寝
function wellCard(t){const W=window.GARMIN_WELL;if(!W||!W.days)return '';const d=W.days[t]||W.days[addDays(t,-1)];if(!d)return '';
  const s=d.stats||{},h=d.hrv||{},im=d.im||{};const g=(o,...ks)=>{for(const k of ks)if(o[k]!=null)return o[k];return null;};
  const bbNow=g(s,'bodyBatteryMostRecentValue'),bbHi=g(s,'bodyBatteryHighestValue'),bbLo=g(s,'bodyBatteryLowestValue'),bbC=g(s,'bodyBatteryChargedValue'),bbD=g(s,'bodyBatteryDrainedValue');
  const st=g(s,'averageStressLevel'),rhr=g(s,'restingHeartRate'),rhr7=g(s,'lastSevenDaysAvgRestingHeartRate'),steps=g(s,'totalSteps'),goal=g(s,'dailyStepGoal');
  const vig=g(s,'vigorousIntensityMinutes'),mod=g(s,'moderateIntensityMinutes');const wk=Object.entries(im).filter(([k])=>/week/i.test(k)&&typeof im[k]==='number');
  const wkV=g(im,'weeklyVigorous'),wkM=g(im,'weeklyModerate'),wkG=g(im,'weekGoal');const wkTot=wkV!=null&&wkM!=null?wkM+wkV*2:g(im,'weeklyTotal');
  const nap=Object.keys(d.naps||{}).filter(k=>/napTimeSec$/.test(k)).reduce((p,k)=>p+(+d.naps[k]||0),0);
  const col=(v,a,b,inv)=>v==null?'var(--muted)':(inv?v<=a:v>=a)?'var(--accent)':(inv?v<=b:v>=b)?'var(--warn2)':'var(--warn)';
  const tile=(l,v,u,c,sub)=>`<div class="rounded-xl px-1.5 py-2 text-center" style="background:color-mix(in srgb,${c} 9%,transparent)"><div class="text-[11px] text-muted">${l}</div><div class="num text-[19px] font-bold leading-tight" style="color:${c}">${v??'—'}<span class="text-[11px]">${v!=null?u:''}</span></div>${sub?`<div class="text-[10.5px] text-muted">${sub}</div>`:''}</div>`;
  return `<div class="card p-4 text-[13px]"><div class="mb-2 flex items-baseline justify-between"><b class="text-[15px]">⌚ 今日のコンディション</b><span class="text-[11px] text-muted">Garmin ${esc((W.at||'').slice(11))}</span></div>
   <div class="grid grid-cols-3 gap-2">
    ${tile('ボディバッテリー',bbNow??bbHi,'',col(bbNow??bbHi,60,30),bbHi!=null?`最高${bbHi}・最低${bbLo??'—'}`:'')}
    ${tile('ストレス平均',st!=null&&st>=0?st:null,'',col(st,25,50,1),'25以下が休めている')}
    ${tile('安静時心拍',rhr,'拍',rhr!=null&&rhr7!=null&&rhr>=rhr7+5?'var(--warn)':'var(--accent)',rhr7!=null?`7日平均 ${rhr7}`:'')}
    ${tile('HRV（昨夜）',h.lastNightAvg??null,'ms','var(--accent)',h.status&&h.status!=='NONE'?esc(h.status):'基準づくり中')}
    ${tile('歩数',steps!=null?steps.toLocaleString():null,'',col(steps,goal||8000,(goal||8000)*0.6),goal?`目標 ${goal.toLocaleString()}`:'')}
    ${tile('強い運動',vig!=null?vig*2+(mod||0):null,'分',col((vig||0)*2+(mod||0),22,10),wkTot!=null?`今週 ${wkTot}/${wkG||150}分`:'今日（激しい×2）')}
   </div>
   ${nap?`<div class="mt-2 text-[12px]">😪 昼寝 <b class="num">${Math.round(nap/60)}分</b></div>`:''}
   <div class="mt-2 text-[11px] text-muted">ボディバッテリーは体の充電残り（朝に高いほど回復できている）。安静時心拍が7日平均より5以上高い日は疲れのサインなので、ポイント練習を軽くします。</div></div>`;}

async function renderToday(){
  const el=$('p-today');const t=today();
  if(!el.innerHTML)el.innerHTML='<div class="text-sm text-muted">読み込み中…</div>';
  const recs=await getRecs();const bd=byDate(recs);if(window.syncRounds)syncRounds(recs);
  const p=planFor(t);
  const nr=nextRound(t);const r=nr?diffDays(t,nr):-1,m=diffDays(t,RACE);
  const mon=mondayOf(t);const days=[...Array(7)].map((_,i)=>addDays(mon,i));
  const wPlan=(()=>{try{const sc=window.PLAN.weekSchedule(mon,window.RUN_RECS||[],t);return sc?sc.target:null;}catch(e){return null;}})()??plannedKm(mon,addDays(mon,6)); /* 12/14 評価：ラン画面は調整後の目標、ここは調整前で、同じ「今週のラン」の分母が違っていた */const wAct=days.reduce((s,d)=>s+dayActual(bd[d]).run,0);
  const st=streakDays(bd);const wd=weekDone(bd,mon);
  const tm=addDays(t,1);
  el.innerHTML=`
  ${(()=>{const V=typeof condVerdict==='function'?condVerdict():null;return V?`<button class="card w-full p-4 text-left" onclick="show('cond')"><div class="flex items-baseline justify-between"><span class="lbl">ゆうべの体調</span><span class="text-[11px] text-muted">くわしく ›</span></div><div class="text-[22px] font-bold" style="color:${V.go[1]}">${esc(V.go[0])}</div><div class="text-[12.5px] text-muted">${V.out.slice(0,2).map(x=>esc(x[1])).join('・')}</div></button>`:'';})()}
  <div class="grid gap-2"><div class="flex items-center justify-between"><h2 class="h2">今日やること</h2><span class="text-[12px] text-muted">${md(t)}</span></div>${dayCard(t,dayActual(bd[t]),{action:true})}</div>
  ${kneeCard(t)}
  ${(()=>{const rb=nr&&typeof ROUND_BASE==='function'?(ROUND_BASE(nr)||{}):{};const tg=rb.target||'';
    const L=typeof D300_LOG!=='undefined'?D300_LOG:[];const best=L.reduce((m,x)=>Math.max(m,x.best||0),0);const goal=280;const pct=best?Math.min(100,Math.round(best/goal*100)):0;
    const words=['小さな積み重ねが、スコアを連れてくる。','今日の1回が、本番の1打になる。','余裕は、準備から生まれる。','昨日の自分を1つだけ超える。'];
    return `<div class="hero cursor-pointer p-5" onclick="show('golf',{routine:'rounds'})">
      <div class="relative z-[1] grid gap-3">
        <div class="text-[12px] font-bold opacity-85">${words[new Date(t).getDate()%words.length]}</div>
        ${r>=0?`<div class="flex items-end justify-between gap-3"><div><div class="text-[12px] font-bold opacity-85">次のゴルフ ${md(nr)}${rb.course?'・'+esc(rb.course):''}</div><div class="flex items-baseline gap-1.5"><span class="text-sm font-bold">あと</span><span class="num text-6xl font-semibold leading-none">${r}</span><span class="text-lg font-bold">日</span></div></div>${tg?`<div class="rounded-2xl bg-black/25 px-3.5 py-2 text-center"><div class="text-[11px] font-bold opacity-90">目標</div><div class="num text-3xl font-semibold leading-none">${tg}</div></div>`:''}</div>`:'<div class="font-display text-2xl">次のラウンドを決めよう</div>'}
        ${best?`<div class="grid gap-1.5"><div class="flex items-baseline justify-between text-[12px] font-bold"><span>ドライバー最高 <b class="num text-base">${best}y</b></span><span class="opacity-85">今月の目標 ${goal}y まで あと${Math.max(0,Math.round((goal-best)*10)/10)}y</span></div><div class="bar"><i style="width:${pct}%"></i></div></div>`:''}
      </div></div>`;})()}
  <div class="grid grid-cols-3 gap-2.5">
    <div class="card p-3 text-center"><div class="mx-auto mb-1 grid h-8 w-8 place-items-center rounded-full bg-pop-soft text-base">🔥</div><div class="num text-2xl font-semibold leading-tight">${st}<span class="text-xs text-muted"> 日</span></div><div class="lbl">連続で動いた日</div></div>
    <div class="card p-3 text-center"><div class="mx-auto mb-1 grid h-8 w-8 place-items-center rounded-full bg-accent-soft text-base">💪</div><div class="num text-2xl font-semibold leading-tight">${wd.done}<span class="text-xs text-muted"> / ${wd.plan}</span></div><div class="lbl">今週 動いた日</div></div>
    <div class="card p-3 text-center"><div class="mx-auto mb-1 grid h-8 w-8 place-items-center rounded-full bg-accent2-soft text-base">🏃</div><div class="num whitespace-nowrap text-xl font-semibold leading-tight">${km1(wAct)}<span class="text-xs text-muted"> / ${wPlan}</span></div><div class="lbl">今週のラン km</div></div>
  </div>
  ${sleepCard(t)}
  ${wellCard(t)}
  ${m>=0?`<div class="card flex items-center gap-3 p-3.5"><div class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sky-soft text-xl">🏅</div><div class="min-w-0 flex-1"><div class="lbl">篠山マラソン 3/7（日）</div><div class="text-[12px] text-muted">目標 3時間30分切り</div></div><div class="text-right"><span class="num text-3xl font-semibold text-sky">${m}</span><span class="text-sm text-muted"> 日</span></div></div>`:''}
  ${p.phase?`<div class="rounded-xl bg-accent-soft px-4 py-2.5 text-sm"><b class="text-accent">${esc(p.phase.name)}</b>　${esc(p.phase.sub)}</div>`:''}
  <div class="grid gap-2"><div class="flex items-center justify-between"><h2 class="h2">今週</h2><button class="btn-sm" onclick="show('runstats')">ランを見る</button></div>
    <div class="card grid grid-cols-7 gap-1 p-3 text-center">${days.map(d=>{const pp=planFor(d);const mk=dayMarks(bd[d],d);return `<button onclick="MONTH='${d.slice(0,7)}';MSEL='${d}';show('month')" class="grid content-start gap-0.5 rounded-2xl py-1.5 ${d===t?'today-tile':''}"><div class="text-[11px] text-muted">${DOW[parse(d).getDay()]}</div><div class="num text-sm font-semibold">${parse(d).getDate()}</div><div class="grid min-h-[34px] content-start justify-items-center gap-0.5">${mk.any?marksHtml(mk,1):`<div class="flex justify-center gap-0.5 pt-1 opacity-50">${pp.items.filter(i=>i.kind!=='off'&&!i.week).slice(0,3).map(i=>`<span class="dot" style="background:${KIND_DOT[i.kind]}"></span>`).join('')}</div>`}</div></button>`;}).join('')}</div>
    ${/* 12/15 評価：記録の入力欄がカレンダーと凡例の間に割り込み、説明が約1,000px下に離れていた。書くものは一番下に */''}
    <div class="flex flex-wrap justify-center gap-x-3 text-[11px] text-muted"><span>🏃 ラン（km）</span><span>🏌️ 打ちっぱなし・トラックマン</span><span>⛳ ラウンド</span><span>💪 筋トレ</span><span>タップで月のカレンダー</span></div></div>`;
  /* 12/15 洋平さん「いらんこれ」：「今日の記録をつける」の記入欄（actual.js）は「今日」に出さない。ランはGarmin、ほぐしは「やった」ボタン、ラウンドはスコア表から入る */
}

// ── ゴルフ ──
let GOLF_R=null,GOLF_PART='';
/* 体のチェックの記録（新しい順）。2週ごとに同じ6枚（立ち姿の正面・横・後ろ／オーバーヘッドスクワットの正面の下・横の立ち・横の下）を撮って足す */
const BODY_CHECKS=[{d:'2026-12-15',score:[['頭と肩の位置（横から）',8],['背中の上の丸み',8],['立ち方（骨盤・ひざ）',10],['左右差',14],['腕を上げてしゃがむ',5]],img:'img/body/check_20261215.jpg',img2:'img/body/posture_20261215.jpg',notes:['後ろ姿：背中のプリントが本人の右上がりに約3〜4°傾き、すその右も高い＝右の肩まわりが少し高いか、体が少し右へ傾く・ねじれている形。手の高さはほぼ同じ。服のずれもあり得るので、肩の先・肩甲骨の下の角・骨盤の上を触って確かめる','スクワットでは棒の右手側が下がっていた＝右の脇（広背筋）の硬さの左右差を疑う','【立ち姿の写真（体の線が出る服・足先まで）】赤い線＝横は外くるぶしから、正面と後ろは体のまん中のまっすぐの線','左から・右から：どちらも耳が肩のまん中より前＝頭が前。背中の上が丸く、肩が前に巻いて、手が太ももの前に垂れる','横：お腹が前に出て、ひざが少しゆるむ（骨盤が前に流れた立ち方）','後ろ：手の甲が後ろを向いている＝腕が内にねじれている（巻き肩のしるし）','正面：手のひらを前に向けて撮っているので、腕のねじれはこの1枚では判断しない。肩の高さの左右差は小さい','② 横：頭が肩より前・背中の上が丸い・手が太ももの前に垂れる＝巻き肩・猫背ぎみ（屋敷さんの①）','⑤ 立って腕を上げただけで、腕が前に傾く＝肩と胸の背骨が硬い（いちばん大事な1枚）','⑥ いちばん下で上体がほぼ水平・腕が前に落ちる＝前傾したまま沈めない→スイングの伸び上がり・骨盤が前に出る','④ 棒が傾いて右手側が下がる・ひじが曲がる＝左右差','前屈・片脚立ちも「全くできない」（本人）','優先順位：肩・胸の背骨 → 骨盤 → 足首。肩の高さの左右差・かかとはこの映像では判断できない（次は体の線が出る服・足先まで入れて撮る）']}];
function progCard(){const t=today();const P=GOLF_PROGRAM;const cur=P.phases.findIndex(p=>t>=p.from&&t<=p.to);return `<details class="card p-3" open><summary class="cursor-pointer font-bold">🗺️ 改善プログラム（12/15〜2/22）</summary><div class="mt-2 grid gap-2 text-[13px]">${P.phases.map((p,i)=>`<div class="rounded-xl p-3 ${i===cur?'bg-field ring-2 ring-accent':'bg-field'}"><div class="flex flex-wrap items-baseline gap-x-2"><span class="font-bold">${i===cur?'▶ 今 ':''}${esc(p.name)}</span><span class="num text-[12px] text-muted">${p.from.slice(5).replace('-','/').replace(/^0/,'')}〜${p.to.slice(5).replace('-','/').replace(/^0/,'')}</span></div><div class="mt-1 text-muted">${esc(p.aim)}</div><ul class="mt-1 grid gap-0.5">${p.goals.map(g=>`<li>・${esc(g)}</li>`).join('')}</ul><div class="mt-1 text-[12px]"><b>確かめる：</b>${esc(p.check)}</div></div>`).join('')}<div class="font-bold">スイングの目標（動画の数字）</div><div class="grid gap-1">${P.swing.map(([n,now,g2,g3])=>`<div class="grid gap-1 rounded-lg bg-field p-2 text-[12px]" style="grid-template-columns:minmax(0,1.3fr) repeat(3,minmax(0,1fr))"><span class="font-bold">${esc(n)}</span><span>今 ${esc(now)}</span><span>1月 ${esc(g2)}</span><span>2月 ${esc(g3)}</span></div>`).join('')}</div><div class="font-bold">1週間の家の練習</div><div class="grid gap-1">${P.week.map(([d,x])=>`<div class="flex gap-2"><span class="w-8 font-bold">${d}</span><span>${esc(x)}</span></div>`).join('')}</div><div class="text-[11px] text-muted">${esc(P.note)}</div></div></details>`;}
const GOLF_PROGRAM={
 phases:[
  {name:'第1期 体を開く',from:'2026-12-15',to:'2026-12-28',aim:'打ちっぱなしは休み。家で体を動くようにして、パター・アプローチの土台を作る',goals:['姿勢の点数 45→55','腕を上げてしゃがんで、腕が耳の横まで来る','パター：1mのティー当て 10球中7','アプローチ：タオルに触れずに打つ 10球中7'],check:'12/29に同じ写真・動画を撮り直す＋後ろからの素振り動画'},
  {name:'第2期 新しい動きを覚える',from:'2026-12-29',to:'2027-01-25',aim:'姿勢の点数55以上・「腕を上げてしゃがむ」10/20以上になったら打ちっぱなしを再開（週1〜2回・50球・PW〜7Iの腰から腰の振り幅だけ）',goals:['姿勢の点数 →65','前傾の変化 5°以内','パター：1m 10球中8／距離を毎回変えて30cm以内 10球中7','アプローチ：タオル 10球中8'],check:'1/26に撮り直し＋打ちっぱなしの動画（後ろ・正面）'},
  {name:'第3期 スイングに落とし込む',from:'2027-01-26',to:'2027-02-22',aim:'フルスイングに戻す。家の15分は続ける（体が戻らないように）',goals:['姿勢の点数 →70','前傾の変化 3°以内・テンポ 3：1に近づける','スイングカード ドライバー A（80）','マラソン（3/7）の後のラウンドで100切り'],check:'2/23に撮り直し＋ドライバー・ユーティリティの動画'}],
 swing:[['前傾の変化（ドライバー）','5.5°','5°以内','3°以内'],['テンポ（ドライバー）','2.2：1（下ろし0.36秒）','2.6：1（0.32秒）','3：1に近く（0.28秒）'],['骨盤が前に出る','0.4cm','2.5cm以内','2.5cm以内'],['姿勢の点数','45','65','70']],
 week:[['月','家でスイング作り17分＋パター10分'],['火','家でスイング作り17分＋アプローチ10分'],['水','家でスイング作り17分＋パター10分'],['木','家でスイング作り17分＋アプローチ10分'],['金','家でスイング作り17分＋パター10分'],['土','家でスイング作り17分＋アプローチ10分'],['日','家でスイング作り17分＋パター10分']],
 note:'順番の根拠：TPI（体の制限が先、動きの練習は後）、NASM（ゆるめる→伸ばす→目覚めさせる→つなげる）。パターは南秀樹プロ・マーク金井さん・MIURA CLUB、アプローチは宮下芳雄プロ・河本結プロ・マーク金井さんの動画。数字の目標は今の記録から作った目安'};
function bodyScore(c,prev){const tot=c.score.reduce((s,x)=>s+x[1],0);const pt=prev&&prev.score?prev.score.reduce((s,x)=>s+x[1],0):null;const df=v=>v>0?`<span class="text-accent">▲${v}</span>`:v<0?`<span class="text-warn">▼${-v}</span>`:'';return `<div class="mt-2 rounded-xl bg-field p-3"><div class="flex items-baseline gap-2"><span class="text-[13px] font-bold">姿勢の点数</span><span class="num text-3xl font-black">${tot}</span><span class="text-[13px] text-muted">／100</span>${pt!=null?df(tot-pt):''}</div><div class="mt-1 grid gap-1">${c.score.map(([n,v],i)=>{const p=prev&&prev.score?prev.score[i][1]:null;return `<div class="grid items-center gap-2 text-[12px]" style="grid-template-columns:9.5em minmax(0,1fr) 3.2em"><span>${esc(n)}</span><span class="h-2 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full ${v>=14?'bg-accent':v>=10?'bg-sand':'bg-warn'}" style="width:${v*5}%"></span></span><span class="num text-right">${v}/20 ${p!=null?df(v-p):''}</span></div>`;}).join('')}</div><div class="mt-1 text-[11px] text-muted">写真と動画からの目安（各20点）。2週ごとに同じ表で比べる</div></div>`;}
function golfData(r){if(r==='genie')return window.EX_G;if(r==='check')return window.EX_C;return [window.EX_Y[Number(r.slice(1))-1]];}
// 11/29 洋平さんの指示：筋トレ（脚・胸・背中・肩）の日に、YouTubeのジーニー（香妻陣一朗プロ）とゴルトレ（ニューヨーク屋敷さん）から、同じ部位・飛距離に効く種目を合わせて出す
const GENIE_SETS={
  legs:{n:'脚の日',ids:['g00c','g15','g17','g09','y1c','g21','g22']},
  chest:{n:'胸の日',ids:['g00a','g10','g14','g11','g12']},
  back:{n:'背中の日',ids:['g00b','y1d','y1e','g08','g07']},
  shoulder:{n:'肩の日',ids:['g02','g04','g05','g06','g18']},
};
function genieSet(k){const all=[...window.EX_G,...window.EX_Y].flatMap(b=>b.ex);const S=GENIE_SETS[k];return [{b:'筋トレ（'+S.n+'）に合わせた種目',t:'パワールーティン＋ゴルフジム',p:'筋トレと同じ日に。ジーニー（香妻陣一朗プロ）とゴルトレ（ニューヨーク屋敷さん）の動画から、同じ部位を使って飛距離につながる種目を選んだもの。',ex:S.ids.map(id=>all.find(e=>e.id===id)).filter(Boolean)}];}
const GOLF_NAME={genie:'パワールーティン',y1:'ゴルフジム1日目',y2:'ゴルフジム2日目',y3:'ゴルフジム3日目',check:'体のチェック'};
const chkKey=(d,r)=>`golfchk:${d}:${r}`;
function getChk(d,r){try{return JSON.parse(localStorage.getItem(chkKey(d,r))||'[]');}catch{return[];}}
function setChk(d,r,a){try{localStorage.setItem(chkKey(d,r),JSON.stringify(a));}catch{}}
function renderGolf(req){
  if(req){const[r,part]=req.split(':');GOLF_R=r;GOLF_PART=part||'';}
  if(GOLF_R==='d300'||req==='d300'){GOLF_R='d300';golfTabs();return renderD300();}
  if(GOLF_R==='swing'||req==='swing'){GOLF_R='swing';golfTabs();return renderSwing();}
  if(GOLF_R==='clubs'||req==='clubs'){GOLF_R='clubs';golfTabs();return renderClubs();}
  if(GOLF_R==='rounds'||req==='rounds'){GOLF_R='rounds';golfTabs();return renderRounds();}
  if(GOLF_R==='gmap'||req==='gmap'){GOLF_R='gmap';golfTabs();return renderGolfMap();}
  if(!GOLF_R){const it=planFor(today()).items.find(i=>i.routine);GOLF_R=it?it.routine:'genie';GOLF_PART=it&&it.part||'';}
  golfTabs();
  const r=GOLF_R;const d=today();
  let blocks=golfData(r);
  if(r==='genie'&&GENIE_SETS[GOLF_PART])blocks=genieSet(GOLF_PART);
  if(r==='genie'&&GOLF_PART==='short')blocks=blocks.slice(0,4);
  if(r==='genie'&&GOLF_PART==='upper')blocks=[blocks[0],blocks[2]];
  if(r==='genie'&&GOLF_PART==='power')blocks=blocks.slice(5,7);
  if(r.startsWith('y')&&GOLF_PART==='stretch')blocks=[{...blocks[0],ex:blocks[0].ex.filter(e=>e.id==='y1f')}];
  if(r.startsWith('y')&&GOLF_PART==='short')blocks=[{b:'骨盤の2種目',t:'毎日OK',ex:[...window.EX_Y[1].ex.filter(e=>e.id==='y2a'),...window.EX_Y[2].ex.filter(e=>e.id==='y3a')]}];
  const chk=getChk(d,r);const all=blocks.flatMap(b=>b.ex);let n=0;
  const img=window.EX_IMG;
  const parts=r==='genie'?`<div class="flex flex-wrap gap-1.5">${[['legs','脚の日'],['chest','胸の日'],['back','背中の日'],['shoulder','肩の日'],['','全部（60分）'],['short','⓪〜③（30分）'],['power','⑤⑥ジャンプ（15分）']].map(([k,l])=>`<button class="btn-sm ${GOLF_PART===k?'!border-accent !text-accent':''}" onclick="GOLF_PART='${k}';renderGolf()">${l}</button>`).join('')}</div>`
    :(r.startsWith('y')&&GOLF_PART?`<div><button class="btn-sm" onclick="GOLF_PART='';renderGolf()">Dayの全種目を表示</button></div>`:'');
  const src=r==='genie'?(GENIE_SETS[GOLF_PART]?'香妻陣一朗プロ（ジーニーゴルフ）「飛距離アップする為のトレーニングルーティン」とニューヨーク屋敷さん #72 ゴルフ専門ジムの3日間':'香妻陣一朗プロ（ジーニーゴルフ）「飛距離アップする為のトレーニングルーティン」'):r==='check'?'ニューヨーク屋敷さん #72 ゴルフボディチェック':'ニューヨーク屋敷さん #72 ゴルフ専門ジムの3日間';
  $('golf-body').innerHTML=`
   <div class="grid gap-2"><div class="font-display text-2xl">${GOLF_NAME[r]}</div><div class="text-[12px] text-muted">出典：${src}。${GENIE_SETS[GOLF_PART]&&r==='genie'?'':'動画の順番どおり。'}写真はタップすると次の写真に切り替わります。</div>${parts}</div>
   ${r==='check'?progCard():''}${r==='check'?BODY_CHECKS.map(c=>`<details class="card p-3" ${c===BODY_CHECKS[0]?'open':''}><summary class="cursor-pointer font-bold">📷 ${c.d.slice(5).replace('-','/')} の記録</summary>${c.score?bodyScore(c,BODY_CHECKS[BODY_CHECKS.indexOf(c)+1]):''}<img src="${c.img}" alt="" loading="lazy" class="mt-2 w-full rounded-xl">${c.img2?`<img src="${c.img2}" alt="" loading="lazy" class="mt-2 w-full rounded-xl">`:''}<ul class="mt-2 grid gap-1 text-[13px]">${c.notes.map(n=>`<li>・${esc(n)}</li>`).join('')}</ul></details>`).join(''):''}
   ${blocks.map(b=>`<div class="grid gap-3"><div class="flex flex-wrap items-baseline gap-x-3 border-b-2 border-fg pb-1"><h3 class="h2">${esc(b.b)}</h3><span class="font-mono text-xs text-muted">${esc(b.t)}</span>${b.p?`<p class="basis-full text-[13px] text-muted">${esc(b.p)}</p>`:''}</div>
    <div class="grid gap-3 sm:grid-cols-2">${b.ex.map(e=>{const c=img[e.id]||0;const on=chk.includes(e.id);const no=r==='check'?'':String(++n).padStart(2,'0');return `
     <article class="card overflow-hidden ${on?'ring-2 ring-accent':''}">
      <div class="relative select-none"><div class="strip no-scrollbar flex h-56 cursor-pointer snap-x snap-mandatory overflow-x-auto bg-photo" onclick="stripGo(this,1)" onscroll="stripSync(this)">${[...Array(c)].map((_,k)=>`<img src="img/${e.id}_${k}.jpg" alt="${esc(e.n)} ${k+1}" loading="lazy" class="block h-full w-full flex-none snap-center object-contain">`).join('')}</div>${c>1?`<button type="button" aria-label="前の写真" onclick="stripGo(this.parentElement.querySelector('.strip'),-1)" class="absolute left-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black text-xl text-white opacity-60 hover:opacity-90">‹</button><button type="button" aria-label="次の写真" onclick="stripGo(this.parentElement.querySelector('.strip'),1)" class="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black text-xl text-white opacity-60 hover:opacity-90">›</button><span class="strip-n pointer-events-none absolute bottom-2 right-2 rounded-full bg-black px-2 py-0.5 font-mono text-[11px] text-white opacity-70">1 / ${c}</span>`:''}</div>
      <div class="grid gap-2 p-3.5">
       <div class="flex flex-wrap items-center gap-2">${no?`<span class="rounded bg-fg px-1.5 font-mono text-xs font-semibold text-bg">${no}</span>`:''}<span class="font-mono text-[11px] text-muted">動画 ${esc(e.tm)}</span>${e.g?'<span class="rounded border border-line px-1 text-[10px] text-muted">推定</span>':''}${e.r?`<span class="ml-auto font-mono text-[13px] font-semibold text-accent">${esc(e.r)}</span>`:''}</div>
       <h4 class="text-base font-bold leading-snug">${esc(e.n)}</h4>
       <ol class="list-decimal pl-5 text-[13px]">${e.st.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
       ${e.tip?`<div class="rounded-lg bg-accent-soft px-2.5 py-1.5 text-[12px] [&_b]:text-accent"><b>ポイント</b>　${e.tip}</div>`:''}
       ${e.alt?`<div class="text-[12px] text-muted">${esc(e.alt)}</div>`:''}
       ${r!=='check'?`<button class="btn ${on?'bg-accent text-surface':'border border-line text-fg'} w-full py-2" onclick="toggleChk('${e.id}')">${on?'✓ できた':'できたらタップ'}</button>`:''}
      </div></article>`;}).join('')}</div></div>`).join('')}
   ${r!=='check'?`<div class="sticky z-10 flex items-center gap-2 rounded-2xl border border-line bg-surface p-2 pl-3 shadow-lg" style="bottom:calc(env(safe-area-inset-bottom,0px) + 70px)">
     <span class="text-sm">できた <b class="num">${all.filter(e=>chk.includes(e.id)).length}</b> / ${all.length}</span><button class="btn-sm ml-auto" onclick="setChk(today(),GOLF_R,[]);renderGolf()">リセット</button>
     <button class="btn min-h-[44px] bg-accent px-4 py-2 text-surface" onclick="busy(this,saveGolf)">保存</button></div>`:''}`;
}
// 📗：ヤーデージブックのまとめページ（これから→直近から、終わったもの→新しい順）。押すとそのブックへ
async function openNextYB(){
  let recs=[];try{recs=await getRecs();}catch(_){}
  const t=today();const ok=x=>x.mapKey&&typeof ILLUS!=='undefined'&&(ILLUS[x.mapKey]||[]).length&&ROUND_BASE(x.date);
  const L=(typeof roundList==='function'?roundList(recs):ROUND_DEFS).filter(ok);
  const done=x=>!!(x.result&&x.result.score);
  const up=L.filter(x=>x.date>=t&&!done(x)).sort((a,b)=>a.date<b.date?-1:1),past=L.filter(x=>x.date<t||done(x)).sort((a,b)=>a.date<b.date?1:-1);
  const card=(x,i)=>{const n=diffDays(t,x.date);
    if(i===0)return `<button class="hero w-full p-4 text-left active:scale-[.99]" onclick="ybFromList('${x.date}')"><div class="relative z-[1] grid gap-1.5">
      <div class="flex items-center justify-between text-[12px] font-bold opacity-90"><span>📗 次のラウンド</span><span class="rounded-full bg-black/25 px-2.5 py-0.5">${n===0?'今日':'あと '+n+' 日'}</span></div>
      <div class="font-display text-[22px] leading-tight">${esc(x.course)}</div>
      <div class="text-[13px] opacity-90">${md(x.date)}${x.time?'・'+esc(x.time):''}${x.target?'・目標 '+x.target:''}</div>
      <div class="mt-1 inline-flex w-fit rounded-full bg-white px-3.5 py-1.5 text-[13px] font-bold text-accent">ヤーデージブックを開く →</div></div></button>`;
    return `<button class="card flex w-full items-center gap-3 p-3.5 text-left active:scale-[.99]" onclick="ybFromList('${x.date}')"><div class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-2xl">📗</div>
      <div class="min-w-0 flex-1"><div class="truncate font-bold">${esc(x.course)}</div><div class="text-[12px] text-muted">${md(x.date)}${x.time?'・'+esc(x.time):''}${x.target?'・目標 '+x.target:''}</div></div><div class="text-right text-[12px] font-bold text-accent">あと<br><span class="num text-xl">${n}</span>日</div></button>`;};
  const pcard=x=>`<button class="card flex w-full items-center gap-3 p-3.5 text-left opacity-95 active:scale-[.99]" onclick="ybFromList('${x.date}')"><div class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-line text-2xl">📘</div>
      <div class="min-w-0 flex-1"><div class="truncate font-bold">${esc(x.course)}</div><div class="text-[12px] text-muted">${md(x.date)}${x.target?'・目標 '+x.target:''}</div></div>${done(x)?`<div class="text-right"><div class="text-[11px] text-muted">スコア</div><div class="num text-2xl font-semibold">${x.result.score}</div></div>`:''}</button>`;
  let el=$('yblist');if(!el){el=document.createElement('div');el.id='yblist';el.className='fixed inset-0 z-40 hidden items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center';el.onclick=ev=>{if(ev.target===el)closeYBList();};document.body.appendChild(el);}
  el.innerHTML=`<div class="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-bg p-5 shadow-2xl sm:rounded-[28px]" style="padding-bottom:calc(env(safe-area-inset-bottom,0px) + 20px)">
    <div class="mb-4 flex items-center justify-between"><div><div class="font-display text-xl">ヤーデージブック</div><div class="text-[12px] text-muted">押すとそのラウンドのブックが開きます</div></div><button class="btn-sm shrink-0 whitespace-nowrap" onclick="closeYBList()">閉じる</button></div>
    <div class="lbl mb-2">これから</div><div class="grid gap-2.5">${up.map(card).join('')||'<div class="text-[13px] text-muted">予定のラウンドはありません</div>'}</div>
    ${past.length?`<div class="lbl mb-2 mt-5">これまで</div><div class="grid gap-2.5">${past.map(pcard).join('')}</div>`:''}
  </div>`;
  el.classList.remove('hidden');el.classList.add('flex');}
function closeYBList(){const el=$('yblist');if(el){el.classList.add('hidden');el.classList.remove('flex');}}
function ybFromList(d){closeYBList();openYardageBook(d);}
// 大きく3つ（トレーニング・飛距離・ラウンド）→ 押すと中の項目を選べる
const GOLF_GROUPS={train:[['genie','パワールーティン'],['y1','ジム1'],['y2','ジム2'],['y3','ジム3'],['check','チェック']],dist:[['clubs','飛距離'],['swing','スイング'],['d300','300y']],round:[['rounds','ラウンド'],['gmap','ゴルフ場マップ']]};
const GOLF_LAST={dist:'swing'}; // 12/11 洋平さん：真ん中のタブは「スイング」・開くとスイングから
function golfGroup(r){return Object.keys(GOLF_GROUPS).find(g=>GOLF_GROUPS[g].some(x=>x[0]===r))||'train';}
function golfTabs(){const g=golfGroup(GOLF_R);GOLF_LAST[g]=GOLF_R;
  document.querySelectorAll('#golf-seg button').forEach(b=>b.classList.toggle('on',b.dataset.g===g));
  const sub=GOLF_GROUPS[g];$('golf-sub').innerHTML=sub.length>1?sub.map(([r,l])=>`<button class="tab flex-1 !px-1 ${r===GOLF_R?'on':'border border-line bg-surface'}" onclick="GOLF_R='${r}';GOLF_PART='';renderGolf()">${l}</button>`).join(''):'';
  $('golf-sub').classList.toggle('hidden',sub.length<2);}
document.querySelectorAll('#golf-seg button').forEach(b=>b.addEventListener('click',()=>{const g=b.dataset.g;
  if(g==='train'&&!GOLF_LAST.train){GOLF_R=null;GOLF_PART='';return renderGolf();}
  GOLF_R=GOLF_LAST[g]||GOLF_GROUPS[g][0][0];GOLF_PART='';renderGolf();}));
// 写真：タップで次へ（最後まで行ったら最初に戻る）
function stripGo(el,dir){const w=el.clientWidth;const n=el.children.length;if(n<2)return;let i=Math.round(el.scrollLeft/w)+dir;if(i>=n)i=0;if(i<0)i=n-1;el.scrollTo({left:i*w,behavior:'smooth'});}
function stripSync(el){const lab=el.parentElement.querySelector('.strip-n');if(!lab)return;const i=Math.round(el.scrollLeft/el.clientWidth)+1;lab.textContent=`${i} / ${el.children.length}`;}
function toggleChk(id){const d=today();const a=getChk(d,GOLF_R);const i=a.indexOf(id);if(i<0)a.push(id);else a.splice(i,1);setChk(d,GOLF_R,a);renderGolf();}
async function saveGolf(){
  const d=today();const r=GOLF_R;const chk=getChk(d,r);
  if(!chk.length){toast('できた種目をタップしてから保存してください',true);return;}
  const all=golfData(r).flatMap(b=>b.ex);const done=all.filter(e=>chk.includes(e.id));
  const code={genie:1,y1:2,y2:3,y3:4}[r]||9;
  const rec={id:Number(d.replace(/-/g,''))*100+code,date:d,cat:'golf',
    exercises:done.map(e=>({name:e.n,sets:[{weight:0,reps:parseInt(e.r)||0,done:true}]})),
    runDist:0,runTime:0,walkDist:0,walkTime:0,note:`${GOLF_NAME[r]}（${done.length}/${all.length}種目）`};
  if(await upsertRec(rec)){toast('保存しました');}
}

// ── マラソン ──
function paceStr(sec){const t=Math.round(sec),m=Math.floor(t/60),s=t%60;return `${m}'${pad(s)}"`;}
function hms(sec){const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=Math.round(sec%60);return `${h}:${pad(m)}:${pad(s)}`;}
async function renderMarathon(){
  const el=$('p-marathon');const t=today();
  const recs=await getRecs();const bd=byDate(recs);
  const m=diffDays(t,RACE);
  const goals=[['サブ4',4*3600],['3時間45分',3.75*3600],['3時間30分',3.5*3600]];
  const months=[['2026-10','10月'],['2026-11','11月'],['2026-12','12月'],['2027-01','1月'],['2027-02','2月'],['2027-03','3月']];
  const monthRows=months.map(([k,l])=>{const[y,mo]=k.split('-').map(Number);const last=ymd(new Date(y,mo,0));const plan=plannedKm(k+'-01',k==='2027-03'?'2027-03-06':last);const act=recs.filter(r=>r.date.startsWith(k)).reduce((s,r)=>s+(r.runDist||0),0);return{k,l,plan,act};});
  const longs=longRuns();
  const runs=recs.filter(r=>r.runDist>0).slice(0,6);
  const cur=PHASES.find(p=>t>=p.from&&t<=p.to);
  el.innerHTML=`
  <div class="card grid gap-1 p-5">
    <div class="lbl">篠山ABCマラソン　2027年3月7日（日）</div>
    <div class="flex items-baseline gap-2"><span class="num text-5xl font-semibold text-sky">${Math.max(0,m)}</span><span class="text-muted">日</span></div>
    <div class="text-sm">目標は3時間30分切り（4'58/km）。練習のペースは<b>${esc(PACE_NOW().name)}</b>（${esc(PACE_NOW().why)}）。走れた記録で次の段階が開きます。</div>
  </div>
  <div class="grid gap-2"><h2 class="h2">目標ペース</h2>
    <div class="grid grid-cols-3 gap-2">${goals.map(([l,s])=>`<div class="card p-3"><div class="text-[12px] font-bold">${l}</div><div class="num text-xl font-semibold text-sky">${paceStr(s/42.195)}</div><div class="text-[11px] text-muted">/km　中間 ${hms(s/2)}</div></div>`).join('')}</div></div>
  <div class="grid gap-2"><h2 class="h2">練習のペース</h2>
    <div class="card divide-y divide-line px-4">${[['イージー・ジョグ','easy','会話できる強度。一番多く走るペース'],['ロング走','long','土曜のロング。距離を踏むのが目的'],['マラソンペース','mp','3時間30分の本番ペース（段階で上げる）'],['テンポ走','tempo','少しきつい。火曜のポイント練習'],['インターバル','interval','1km×3〜5本。心肺を上げる']].map(([n,k,d])=>`<div class="flex items-center justify-between gap-3 py-2.5"><div><div class="font-bold">${n}</div><div class="text-[12px] text-muted">${d}</div></div><div class="num shrink-0 text-sm font-semibold">${PACE_NOW()[k]}</div></div>`).join('')}</div>
    <p class="text-[12px] text-muted">楽に走れるペースが5〜6分/kmでも、イージーは6分30秒より遅く。故障を防ぎ、サブ3.5の土台になります。</p></div>
  <div class="grid gap-2"><h2 class="h2">3つの期間</h2>
    <div class="grid gap-2">${PHASES.map(p=>`<div class="card flex items-center gap-3 p-3.5 ${cur&&cur.id===p.id?'ring-2 ring-sky':''}"><div class="num w-24 shrink-0 text-[12px] text-muted">${p.from.slice(5).replace('-','/').replace(/^0/,'')}〜${p.to.slice(5).replace('-','/').replace(/^0/,'')}</div><div><div class="font-bold">${p.name}${cur&&cur.id===p.id?' <span class="chip k-run ml-1">今ここ</span>':''}</div><div class="text-[12px] text-muted">${p.sub}</div></div></div>`).join('')}</div></div>
  <div class="grid gap-2"><h2 class="h2">月間走行距離</h2>
    <div class="card grid gap-3 p-4">${monthRows.map(x=>`<div><div class="mb-1 flex justify-between text-[13px]"><span class="font-bold">${x.l}</span><span class="num"><b>${km1(x.act)}</b> / 計画 ${x.plan}km</span></div>${bar(x.act,x.plan,'var(--sky)')}</div>`).join('')}</div></div>
  <div class="grid gap-2"><h2 class="h2">土曜のロング走</h2>
    <div class="card divide-y divide-line px-4">${longs.map(l=>{const a=dayActual(bd[l.date]).run;const past=l.date<t;const st=a>=l.km*0.8?'✓':(a>0?km1(a):'');return `<div class="flex items-center gap-3 py-2 ${l.date===t?'font-bold':''}"><div class="num w-20 shrink-0 text-[13px] ${past&&!st?'text-muted':''}">${md(l.date)}</div><div class="min-w-0 flex-1 text-[12px] text-muted">${esc(l.note)}</div><div class="num w-12 text-right font-semibold text-sky">${l.km}km</div><div class="w-8 text-right text-sm font-bold text-accent">${st}</div></div>`;}).join('')}</div></div>
  <div class="grid gap-2"><h2 class="h2">最近のラン</h2>
    <div class="card divide-y divide-line px-4">${runs.length?runs.map(r=>`<div class="flex items-center justify-between gap-2 py-2.5 text-sm"><span>${md(r.date)}</span><span class="num"><b>${km1(r.runDist)}</b>km${r.runPaceMin?`　${r.runPaceMin}'${pad(r.runPaceSec||0)}"/km`:''}${r.runHr?`　${r.runHr}bpm`:''}</span></div>`).join(''):'<div class="py-3 text-sm text-muted">まだ記録がありません</div>'}</div></div>`;
}

// ── 週間 ──
let WEEK=null;
async function renderWeek(){
  const el=$('p-week');if(!WEEK)WEEK=mondayOf(today());
  const recs=await getRecs();const bd=byDate(recs);
  const days=[...Array(7)].map((_,i)=>addDays(WEEK,i));
  const acts=days.map(d=>dayActual(bd[d]));
  const plan=plannedKm(WEEK,days[6]);const run=acts.reduce((s,a)=>s+a.run,0);
  const cnt=k=>days.reduce((n,d)=>n+planFor(d).items.filter(i=>i.kind===k).length,0);
  const done=k=>days.reduce((n,d,i)=>n+planFor(d).items.filter(it=>it.kind===k&&itemDone(it,acts[i])==='done').length,0);
  el.innerHTML=`
  <div class="flex items-center justify-between gap-2"><button class="btn-sub px-3 py-2" onclick="WEEK=addDays(WEEK,-7);renderWeek()">←</button><div class="text-center"><div class="font-display text-lg">${md(days[0])} 〜 ${md(days[6])}</div><button class="text-[12px] font-bold text-accent" onclick="WEEK=mondayOf(today());renderWeek()">今週にもどる</button></div><button class="btn-sub px-3 py-2" onclick="WEEK=addDays(WEEK,7);renderWeek()">→</button></div>
  <div class="card grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
    <div class="col-span-2"><div class="mb-1 flex justify-between text-[13px]"><span class="text-muted">ラン</span><span class="num"><b>${km1(run)}</b> / ${plan}km</span></div>${bar(run,plan,'var(--sky)')}</div>
    <div><div class="lbl">ゴルフ体づくり</div><div class="num text-lg font-semibold">${done('genie')+done('goltore')}<span class="text-sm text-muted"> / ${cnt('genie')+cnt('goltore')}</span></div></div>
    <div><div class="lbl">筋トレ</div><div class="num text-lg font-semibold">${done('gym')}<span class="text-sm text-muted"> / ${cnt('gym')}</span></div></div>
  </div>
  <div class="grid gap-3">${days.map((d,i)=>dayCard(d,acts[i],{action:d>=today()})).join('')}</div>`;
}

// ── 月間 ──
let MONTH=null,MSEL=null;
async function renderMonth(){
  const el=$('p-month');const t=today();if(!MONTH)MONTH=t.slice(0,7);
  const recs=await getRecs();const bd=byDate(recs);
  const[y,mo]=MONTH.split('-').map(Number);const first=MONTH+'-01';const last=ymd(new Date(y,mo,0));
  const start=mondayOf(first);const cells=[];let s=start;while(s<=last||cells.length%7){cells.push(s);s=addDays(s,1);}
  if(!MSEL||!MSEL.startsWith(MONTH))MSEL=t.startsWith(MONTH)?t:first;
  const plan=monthTarget(MONTH);const run=recs.filter(r=>r.date.startsWith(MONTH)).reduce((a,r)=>a+(r.runDist||0),0);
  const golfN=recs.filter(r=>r.date.startsWith(MONTH)&&isGolf(r)).length;
  const gymN=new Set(recs.filter(r=>r.date.startsWith(MONTH)&&!isGolf(r)&&gymEx(r).length).map(r=>r.date)).size;
  const prev=ymd(new Date(y,mo-2,1)).slice(0,7),next=ymd(new Date(y,mo,1)).slice(0,7);
  el.innerHTML=`
  <div class="flex items-center justify-between gap-2"><button class="btn-sub px-3 py-2" onclick="MONTH='${prev}';renderMonth()">←</button><div class="text-center"><div class="font-display text-xl">${y}年${mo}月</div><button class="text-[12px] font-bold text-accent" onclick="MONTH=today().slice(0,7);MSEL=null;renderMonth()">今月にもどる</button></div><button class="btn-sub px-3 py-2" onclick="MONTH='${next}';renderMonth()">→</button></div>
  <div class="card overflow-hidden">
    <div class="grid grid-cols-7 border-b border-line text-center text-[11px] text-muted">${['月','火','水','木','金','土','日'].map(w=>`<div class="py-1.5">${w}</div>`).join('')}</div>
    <div class="grid grid-cols-7">${cells.map(c=>{const inM=c.startsWith(MONTH);const pp=planFor(c);const aa=dayActual(bd[c]);const ev=pp.items.find(i=>i.kind==='event');const k=pp.items.reduce((a,i)=>a+(i.km&&i.kind!=='event'?i.km:0),0);const done=aa.any;return `<button onclick="MSEL='${c}';renderMonth()" class="grid min-h-[64px] content-start gap-0.5 border-b border-r border-line p-1 text-left ${inM?'':'opacity-40'} ${c===MSEL?'bg-accent-soft':''} ${ev?'bg-warn-soft':''}">
      <div class="flex items-center justify-between"><span class="num text-xs font-semibold ${c===t?'rounded bg-fg px-1 text-bg':''}">${parse(c).getDate()}</span></div>
      ${(m=>m.any?marksHtml(m,0):`<div class="flex flex-wrap gap-0.5 opacity-50">${pp.items.filter(i=>i.kind!=='off'&&!i.week).map(i=>`<span class="dot" style="background:${KIND_DOT[i.kind]}"></span>`).join('')}</div>`)(dayMarks(bd[c],c))}
      ${ev?`<div class="text-[10px] font-bold leading-tight text-warn">${ev.label.slice(0,6)}</div>`:''}
    </button>`;}).join('')}</div>
  </div>
  <div class="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted"><span>🏃 ラン（km）</span><span>🏌️ 打ちっぱなし・トラックマン</span><span>⛳ ラウンド</span><span>💪 筋トレ</span><span>うすい点＝予定</span></div>
  ${dayCard(MSEL,dayActual(bd[MSEL]),{action:MSEL>=t})}
  <div class="card grid gap-3 p-4">
    <div><div class="mb-1 flex justify-between text-[13px]"><span class="text-muted">今月のラン</span><span class="num"><b>${km1(run)}</b> / 計画 ${plan}km</span></div>${bar(run,plan,'var(--sky)')}</div>
    <div class="grid grid-cols-2 gap-3"><div><div class="lbl">ゴルフ体づくり</div><div class="num text-lg font-semibold">${golfN}<span class="text-sm text-muted"> 回</span></div></div><div><div class="lbl">筋トレした日</div><div class="num text-lg font-semibold">${gymN}<span class="text-sm text-muted"> 日</span></div></div></div>
  </div>`;
}

// ── 記録フォーム ──
const GOLF_PRESETS=[...window.EX_G,...window.EX_Y].flatMap(b=>b.ex.map(e=>e.n));
const PRESETS_BY_CAT={
  push:['ベンチプレス','インクラインベンチプレス','スミスベンチプレス','スミスインクラインプレス','DBフラットプレス','DBインクラインプレス','DBフライ','インクラインDBフライ','ケーブルクロスオーバー','ケーブルフライ（上から）','ケーブルフライ（下から）','DBショルダープレス','スミスショルダープレス','DBサイドレイズ','DBフロントレイズ','ケーブルサイドレイズ','フェイスプル','DBリアレイズ','ケーブルトライセプスプッシュダウン','ケーブルオーバーヘッドトライセプス','DBトライセプスキックバック','DBオーバーヘッドトライセプス','クローズグリップベンチプレス'],
  pull:['デッドリフト','スモウデッドリフト','ルーマニアンデッドリフト','ラットプルダウン','チンニング（懸垂）','シーテッドロウ（ケーブル）','Tバーロウ','DBワンハンドロウ','スミスベントオーバーロウ','フリーバーベルロウ','ケーブルロウ（片手）','バーベルカール','DBカール','ハンマーカール','インクラインDBカール','ケーブルカール','コンセントレーションカール'],
  legs:['スクワット','スミススクワット','ブルガリアンスプリットスクワット','レッグプレス','レッグエクステンション','レッグカール','カーフレイズ','DBランジ','アブローラー','ケーブルクランチ','ハンギングレッグレイズ','DBサイドベンド','ロシアンツイスト'],
  golf:GOLF_PRESETS,
  run:[],
};
PRESETS_BY_CAT.full=[...new Set([...PRESETS_BY_CAT.push,...PRESETS_BY_CAT.pull,...PRESETS_BY_CAT.legs])];
let exCount=0;
function addExBlock(name='',sets=[]){
  exCount++;const id=exCount;const presets=PRESETS_BY_CAT[$('rec-cat').value]||[];
  const list=name&&!presets.includes(name)?[name,...presets]:presets;
  const div=document.createElement('div');div.className='ex-block card grid gap-2 p-3.5';div.id='ex-'+id;
  div.innerHTML=`<div class="flex items-center gap-2"><select class="ex-name inp font-bold" id="exsel-${id}"><option value="">── 種目を選ぶ ──</option>${list.map(p=>`<option value="${esc(p)}"${name===p?' selected':''}>${esc(p)}</option>`).join('')}</select><button class="btn-sm shrink-0 !text-warn" onclick="$('ex-${id}').remove()">削除</button></div>
    <div class="grid grid-cols-[24px_1fr_1fr_36px_24px] gap-1.5 text-center text-[11px] text-muted"><span>#</span><span>重量 kg</span><span>回数</span><span>完了</span><span></span></div>
    <div id="sets-${id}" class="grid gap-1.5"></div>
    <button class="rounded-lg border border-dashed border-line py-2 text-xs font-bold text-accent" onclick="addSetRow(${id})">＋ セット追加</button>`;
  $('ex-blocks').appendChild(div);
  if(sets.length)sets.forEach(s=>addSetRow(id,s.weight,s.reps,s.done));else addSetRow(id);
}
function addSetRow(exId,weight='',reps='',done=false){
  const c=$('sets-'+exId);const n=c.children.length+1;
  const row=document.createElement('div');row.className='set-row grid grid-cols-[24px_1fr_1fr_36px_24px] items-center gap-1.5';
  row.innerHTML=`<span class="set-num num text-center text-xs text-muted">${n}</span><input type="number" placeholder="kg" step="0.5" value="${weight||''}" inputmode="decimal" class="inp px-1 py-2 text-center"><input type="number" placeholder="回" step="1" value="${reps||''}" inputmode="numeric" class="inp px-1 py-2 text-center"><input type="checkbox" ${done?'checked':''} class="mx-auto h-5 w-5 accent-[var(--accent)]"><button class="text-lg text-muted" onclick="this.parentElement.remove();renum(${exId})">×</button>`;
  c.appendChild(row);
}
function renum(id){document.querySelectorAll('#sets-'+id+' .set-num').forEach((el,i)=>el.textContent=i+1);}
function collectEx(){
  return[...document.querySelectorAll('.ex-block')].map(b=>{const name=(b.querySelector('.ex-name')||{}).value||'';
    const sets=[...b.querySelectorAll('.set-row')].map(r=>{const inp=r.querySelectorAll('input');return{weight:parseFloat(inp[0].value)||0,reps:parseInt(inp[1].value)||0,done:inp[2].checked};}).filter(s=>s.weight>0||s.reps>0||s.done);
    return{name:name.trim(),sets};}).filter(e=>e.name);
}
const FIELDS=['run-dist','run-time-min','run-time-sec','run-pace-min','run-pace-sec','run-hr','run-cal','walk-dist','walk-time-min','walk-time-sec','rec-note'];
function resetForm(){FIELDS.forEach(id=>$(id).value='');$('ex-blocks').innerHTML='';exCount=0;$('rec-date').value=today();addExBlock();}
function openLog(cat){cancelEdit(true);$('rec-cat').value=cat||'full';resetForm();show('log');}
$('rec-cat').addEventListener('change',()=>{$('ex-blocks').innerHTML='';exCount=0;addExBlock();});
let EDIT_ID=null;
async function saveRecord(){
  const date=$('rec-date').value;if(!date){toast('日付を入力してください',true);return;}
  const v=id=>$(id).value;
  const rec={id:EDIT_ID||uid(),date,cat:$('rec-cat').value,exercises:collectEx(),runDist:parseFloat(v('run-dist'))||0,
    runTime:(parseInt(v('run-time-min'))||0)*60+(parseInt(v('run-time-sec'))||0),runPaceMin:parseInt(v('run-pace-min'))||0,runPaceSec:parseInt(v('run-pace-sec'))||0,
    runHr:parseInt(v('run-hr'))||0,runCal:parseInt(v('run-cal'))||0,walkDist:parseFloat(v('walk-dist'))||0,
    walkTime:(parseInt(v('walk-time-min'))||0)*60+(parseInt(v('walk-time-sec'))||0),note:v('rec-note').trim()};
  if(rec.runDist>0&&rec.runTime>0&&!rec.runPaceMin){const p=rec.runTime/rec.runDist;rec.runPaceMin=Math.floor(p/60);rec.runPaceSec=Math.round(p%60);}
  const wasEdit=!!EDIT_ID;
  if(await upsertRec(rec)){toast(wasEdit?'更新しました':'記録しました');cancelEdit(true);resetForm();}
}
function cancelEdit(silent){EDIT_ID=null;$('edit-banner').classList.add('hidden');$('edit-banner').classList.remove('flex');$('save-btn').textContent='記録する';if(!silent)resetForm();}
async function editRec(id){
  const r=(await getRecs()).find(r=>Number(r.id)===Number(id));if(!r)return;
  $('rec-date').value=r.date;$('rec-cat').value=isGolf(r)?'golf':r.cat;
  $('run-dist').value=r.runDist||'';$('run-time-min').value=Math.floor((r.runTime||0)/60)||'';$('run-time-sec').value=(r.runTime||0)%60||'';
  $('run-pace-min').value=r.runPaceMin||'';$('run-pace-sec').value=r.runPaceSec||'';$('run-hr').value=r.runHr||'';$('run-cal').value=r.runCal||'';
  $('walk-dist').value=r.walkDist||'';$('walk-time-min').value=Math.floor((r.walkTime||0)/60)||'';$('walk-time-sec').value=(r.walkTime||0)%60||'';
  $('rec-note').value=r.note||'';$('ex-blocks').innerHTML='';exCount=0;
  (r.exercises&&r.exercises.length?r.exercises:[{name:'',sets:[]}]).forEach(e=>addExBlock(e.name,e.sets));
  EDIT_ID=id;$('edit-banner').classList.remove('hidden');$('edit-banner').classList.add('flex');$('save-btn').textContent='更新する';
  show('log');toast('編集モードにしました');
}
async function delRec(id){if(!confirm('この記録を削除しますか？'))return;if(await deleteRec(id)){toast('削除しました');renderHistory();}}

// ── 履歴 ──
let curMonth=null;
const CAT={push:'プッシュ',pull:'プル',legs:'脚・体幹',run:'ラン',full:'筋トレ＋ラン',golf:'ゴルフ体づくり',walk:'ウォーク'};
const CATK={push:'gym',pull:'gym',legs:'gym',run:'run',full:'gym',golf:'genie',walk:'run'};
async function renderHistory(){
  const recs=await getRecs();
  const months=[...new Set(recs.map(r=>r.date.slice(0,7)))].sort((a,b)=>b.localeCompare(a));
  $('month-bar').innerHTML=[`<button class="btn-sm ${curMonth===null?'!border-fg !text-fg':''}" onclick="curMonth=null;renderHistory()">すべて</button>`,...months.map(m=>`<button class="btn-sm shrink-0 ${curMonth===m?'!border-fg !text-fg':''}" onclick="curMonth='${m}';renderHistory()">${m.slice(2,4)}年${parseInt(m.slice(5))}月</button>`)].join('');
  const list=(curMonth?recs.filter(r=>r.date.startsWith(curMonth)):recs).filter(r=>!(r.exercises||[]).some(e=>['study','roundplan','tm','clubs'].includes(e.kind)));
  $('log-list').innerHTML=list.length?list.map(r=>{
    const g=isGolf(r);const cat=g?'golf':r.cat;
    const kinds=(r.exercises||[]).filter(e=>e.kind&&e.kind!=='form').map(e=>{
      const lab=e.kind==='body'?`体重 ${num(e.weight)}kg`:e.kind==='range'?`練習場 ${num(e.balls)}球`:e.kind==='round'?`${e.name}${e.score?' スコア'+e.score:''}${e.putts?'（'+e.putts+'パット）':''}`:e.kind==='pilates'?`ピラティス ${e.min||''}分`:e.name;
      const k=e.kind==='body'?'off':e.kind==='golf'?((e.routine||'').startsWith('y')?'goltore':'genie'):e.kind==='range'||e.kind==='round'?'event':e.kind==='pilates'?'pilates':e.kind;
      return e.status==='skip'?`<span class="chip k-off">${esc(e.name)} 休み</span>`:`<span class="chip k-${k==='event'?'prep':k}">${esc(lab)}${e.status==='change'?'（変更）':' ✓'}</span>`;}).join('');
    const ex=(r.exercises||[]).filter(e=>!e.kind).map(e=>{
      if(g)return `<span class="chip k-genie">${esc(e.name)} ✓</span>`;
      const mx=Math.max(0,...e.sets.map(s=>s.weight));
      return `<div class="border-b border-line py-1.5 last:border-0"><div class="flex justify-between gap-2"><span class="font-bold">${esc(e.name)}</span><span class="num text-[12px] text-muted">${e.sets.length}セット${mx?' · 最大'+mx+'kg':''}</span></div><div class="num flex flex-wrap gap-x-3 text-[12px] text-muted">${e.sets.map((s,i)=>`<span>${i+1}. ${s.weight?s.weight+'kg':''}${s.weight&&s.reps?'×':''}${s.reps?s.reps+'回':''}${s.done?' <b class="text-accent">✓</b>':''}</span>`).join('')}</div></div>`;}).join('');
    const run=r.runDist>0?`<div class="num flex flex-wrap gap-x-4 text-sm"><span class="text-sky">ラン</span><span><b>${km1(r.runDist)}</b>km</span>${r.runTime?`<span>${Math.floor(r.runTime/60)}'${pad(r.runTime%60)}"</span>`:''}${r.runPaceMin?`<span>${r.runPaceMin}'${pad(r.runPaceSec||0)}"/km</span>`:''}${r.runHr?`<span>${r.runHr}bpm</span>`:''}${r.runCal?`<span>${r.runCal}kcal</span>`:''}</div>`:'';
    const walk=r.walkDist>0?`<div class="num flex gap-x-4 text-sm text-muted"><span>ウォーク</span><span>${km1(r.walkDist)}km</span>${r.walkTime?`<span>${Math.floor(r.walkTime/60)}'${pad(r.walkTime%60)}"</span>`:''}</div>`:'';
    return `<div class="card grid gap-2 p-4"><div class="flex items-start justify-between gap-2"><div><div class="font-bold">${md(r.date)}</div><div class="mt-0.5">${chip(CATK[cat]||'gym',CAT[cat]||cat)}</div></div><div class="flex gap-1.5"><button class="btn-sm !text-accent" onclick="editRec(${r.id})">編集</button><button class="btn-sm !text-warn" onclick="delRec(${r.id})">削除</button></div></div>
      ${kinds?`<div class="flex flex-wrap gap-1">${kinds}</div>`:''}${ex?(g?`<div class="flex flex-wrap gap-1">${ex}</div>`:`<div>${ex}</div>`):''}${run}${walk}${r.note&&r.note.replace(/^\[(ゴルフ|実績)\]\s*/,'')?`<div class="text-[13px] text-muted">${esc(r.note.replace(/^\[(ゴルフ|実績)\]\s*/,''))}</div>`:''}</div>`;
  }).join(''):'<div class="py-10 text-center text-sm text-muted">記録がありません</div>';
}

// ── 進捗 ──
async function renderStats(){
  const recs=await getRecs();const t=today();const thisM=t.slice(0,7);
  const mRecs=recs.filter(r=>r.date.startsWith(thisM));
  const run=mRecs.reduce((s,r)=>s+(r.runDist||0),0);
  const plan=monthTarget(thisM);
  const gymDays=new Set(mRecs.filter(r=>!isGolf(r)&&gymEx(r).length).map(r=>r.date)).size;
  const golfN=mRecs.filter(isGolf).length;
  const allBench=recs.flatMap(r=>(r.exercises||[]).filter(e=>e.name.includes('ベンチ')).flatMap(e=>e.sets.map(s=>({date:r.date,w:s.weight})))).filter(b=>b.w>0);
  const maxBench=allBench.length?Math.max(...allBench.map(b=>b.w)):0;
  const bByDay={};allBench.forEach(b=>{if(!bByDay[b.date]||bByDay[b.date]<b.w)bByDay[b.date]=b.w;});
  const bdates=Object.keys(bByDay).sort().slice(-8).reverse();
  const runByM={};recs.forEach(r=>{if(r.runDist>0){const m=r.date.slice(0,7);runByM[m]=(runByM[m]||0)+r.runDist;}});
  const rmonths=Object.keys(runByM).sort().slice(-6).reverse();
  const card=(v,l,sub,prog)=>`<div class="card grid gap-1 p-4"><div class="num text-2xl font-semibold">${v}</div><div class="lbl">${l}</div>${prog||''}${sub?`<div class="text-[11px] text-muted">${sub}</div>`:''}</div>`;
  const kx=recs.flatMap(r=>(r.exercises||[]).filter(e=>e.kind).map(e=>({...e,date:r.date})));
  const weights=kx.filter(e=>e.kind==='body'&&num(e.weight)>0).sort((x,y)=>x.date.localeCompare(y.date)).slice(-10);
  const rounds=kx.filter(e=>e.kind==='round'&&num(e.score)>0).sort((x,y)=>x.date.localeCompare(y.date));
  const wMin=weights.length?Math.min(...weights.map(w=>num(w.weight)))-1:0,wMax=weights.length?Math.max(...weights.map(w=>num(w.weight)))+1:1;
  $('p-stats').innerHTML=`
   <div class="grid gap-2"><h2 class="h2">今月</h2><div class="grid grid-cols-2 gap-3">
    ${card(km1(run)+'<span class="text-sm text-muted"> km</span>','ラン距離',`計画 ${plan}km`,bar(run,plan,'var(--sky)'))}
    ${card(maxBench?maxBench+'<span class="text-sm text-muted"> kg</span>':'—','ベンチ最大重量','目標 125kg',bar(maxBench,125))}
    ${card(gymDays+'<span class="text-sm text-muted"> 日</span>','筋トレした日')}
    ${card(golfN+'<span class="text-sm text-muted"> 回</span>','ゴルフ体づくり')}
   </div></div>
   <div class="grid gap-2"><h2 class="h2">ベンチプレス最大重量</h2><div class="card grid gap-2.5 p-4">${bdates.length?bdates.map(d=>`<div class="grid grid-cols-[72px_64px_1fr_40px] items-center gap-2 text-sm"><span class="text-[12px] text-muted">${md(d)}</span><b class="num">${bByDay[d]}kg</b>${bar(bByDay[d],125)}<span class="num text-right text-[11px] text-muted">${Math.round(bByDay[d]/125*100)}%</span></div>`).join(''):'<div class="text-sm text-muted">データなし</div>'}</div></div>
   <div class="grid gap-2"><h2 class="h2">月間ラン距離</h2><div class="card grid gap-2.5 p-4">${rmonths.length?rmonths.map(m=>{const mm=Number(m.slice(5));const p=monthTarget(m);return `<div class="grid grid-cols-[48px_64px_1fr_60px] items-center gap-2 text-sm"><span class="text-[12px] text-muted">${mm}月</span><b class="num">${km1(runByM[m])}</b>${bar(runByM[m],p,'var(--sky)')}<span class="num text-right text-[11px] text-muted">/${p}km</span></div>`;}).join(''):'<div class="text-sm text-muted">データなし</div>'}</div><p class="text-[12px] text-muted">10月以降は計画の距離、それ以前は月70kmを目標として表示しています。</p></div>
   <div class="grid gap-2"><h2 class="h2">体重</h2><div class="card grid gap-2.5 p-4">${weights.length?weights.slice().reverse().map(w=>`<div class="grid grid-cols-[72px_64px_1fr] items-center gap-2 text-sm"><span class="text-[12px] text-muted">${md(w.date)}</span><b class="num">${num(w.weight)}kg</b>${bar(num(w.weight)-wMin,wMax-wMin,'var(--plum)')}</div>`).join(''):'<div class="text-sm text-muted">今日の画面の「体重」に入れると、ここに推移が出ます。</div>'}</div></div>
   <div class="grid gap-2"><h2 class="h2">ゴルフのスコア</h2><div class="card divide-y divide-line px-4">${[{date:'2026-09',score:118,putts:0,past:1}].concat(rounds).map(x=>`<div class="flex items-center justify-between py-2.5 text-sm"><span>${x.past?'前回（9月）':md(x.date)}</span><span class="num"><b class="text-lg">${num(x.score)}</b>${num(x.putts)?`<span class="text-muted">（${num(x.putts)}パット）</span>`:''}${num(x.score)<100?' <span class="chip k-genie">100切り！</span>':''}</span></div>`).join('')}</div><p class="text-[12px] text-muted">ラウンドの日に、今日の画面でスコアとパット数を入れると追加されます。</p></div>`;
}

// ── 書き出し（バックアップ） ──
async function exportData(){
  const recs=await getRecs(true);
  const blob=new Blob([JSON.stringify({exported:new Date().toISOString(),records:recs},null,1)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`yohei-training-${today()}.json`;document.body.appendChild(a);a.click();a.remove();
  toast(`${recs.length}件を書き出しました`);
}

// ── 取込 ──
async function importRecords(){
  const text=$('import-text').value.trim();if(!text)return;
  const lines=text.split('\n').filter(l=>l.trim());$('import-result').textContent='処理中…';let ok=0,err=0;
  for(const line of lines){
    const p=line.split(',');if(!p[0]||!p[0].trim())continue;
    const rec={id:uid(),date:p[0].trim(),cat:(p[1]||'run').trim(),exercises:[],runDist:parseFloat(p[2])||0,runTime:(parseInt(p[3])||0)*60+(parseInt(p[4])||0),runPaceMin:parseInt(p[5])||0,runPaceSec:parseInt(p[6])||0,runHr:parseInt(p[7])||0,runCal:parseInt(p[8])||0,walkDist:parseFloat(p[9])||0,walkTime:(parseInt(p[10])||0)*60+(parseInt(p[11])||0),note:p.slice(12).join(',').trim()};
    if(await upsertRec(rec))ok++;else err++;
    await new Promise(r=>setTimeout(r,100));
  }
  $('import-result').textContent=`✓ ${ok}件インポートしました`+(err?`（${err}件は失敗）`:'');$('import-text').value='';
}

// ── カラーパレット ──
function openPalette(){
  const T=window.THEME;const cur=T.current();const dk=T.isDark();
  const sw=(p,on,click,lbl)=>`<button onclick="${click}" class="pal-sw ${on?'on':''}" aria-label="${lbl}"><span class="pal-dot" style="background:linear-gradient(135deg,${p[1]} 0 45%,${p[2]} 45% 80%,${p[3]} 80%)"></span><span class="text-[11px] font-bold leading-tight">${lbl}</span></button>`;
  {const F=T.FONTS;T.loadFont([...new Set(F.filter(f=>f[5]).flatMap(f=>f[5].split('&family=')))].join('&family='),'font-preview');
   $('font-grid').innerHTML=F.map(f=>`<button class="font-sw ${T.fontNow()===f[0]?'on':''}" onclick="THEME.font('${f[0]}');openPalette()"><span style="font-family:${f[2].replace(/"/g,'&quot;')};font-weight:${f[4]}" class="text-[20px] leading-tight">みよトレ 3:30</span><span class="text-[11px] text-muted">${f[1]}</span></button>`).join('');}
  $('pal-grid').innerHTML=T.PRESETS.map((p,i)=>sw(p,cur.pal===String(i),`THEME.pick(${i});openPalette()`,p[0])).join('');
  const c=T.custom();
  $('pal-custom').innerHTML=[['メイン',1],['サブ',2],['ポイント',3]].map(([n,k])=>`<label class="pal-pick"><input type="color" value="${c[k]}" data-k="${k}" oninput="palCustom()"><span class="text-[12px] font-bold">${n}</span><span class="num text-[10px] text-muted">${c[k]}</span></label>`).join('');
  $('pal-custom-box').classList.toggle('ring-2',cur.pal==='c');$('pal-custom-box').classList.toggle('ring-accent',cur.pal==='c');
  document.querySelectorAll('#pal-mode button').forEach(b=>b.classList.toggle('on',b.dataset.m===cur.mode));
  {const u=window.AUTH&&AUTH.user();const el=$('acct-email2');if(el)el.textContent=u&&u.email?`${u.email} でログイン中`:'ログインしていません';}
  $('palette').classList.remove('hidden');$('palette').classList.add('flex');
}
function palCustom(){const v=[...document.querySelectorAll('#pal-custom input')].map(i=>i.value);THEME.setCustom(v);
  document.querySelectorAll('#pal-custom .pal-pick').forEach((l,i)=>l.querySelector('.num').textContent=v[i]);
  document.querySelectorAll('#pal-grid .pal-sw').forEach(b=>b.classList.remove('on'));$('pal-custom-box').classList.add('ring-2','ring-accent');}
function palCopy(){const p=THEME.current().colors;THEME.setCustom(p);openPalette();}
function closePalette(){$('palette').classList.add('hidden');$('palette').classList.remove('flex');}

// ── 起動 ──
{const u=window.AUTH&&AUTH.user();const el=$('acct-email');if(el)el.textContent=u&&u.email?`${u.email} でログイン中`:'ログインしていません';}
headerCount();
$('rec-date').value=today();addExBlock();
show((location.hash||'#today').slice(1));
window.addEventListener('hashchange',()=>{const h=(location.hash||'#today').slice(1);if(h!==CUR)show(h);});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
