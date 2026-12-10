// 仲間のランニングページ（12/10 洋平さんの指示）。リンクの # のあと「ファイル名.鍵」で、f/ファイル名.json の暗号を開く。
// 記録はGarminのランニングチャレンジから（洋平さんの取り込みが毎日20時すぎに更新）。データはこの端末とリンクの中だけ。
window.FRIEND_MODE=true;
const {pad,ymd,parse,addDays,diffDays,mondayOf,today}=PLAN.util;
const DOW=['日','月','火','水','木','金','土'];
const km1=n=>(Math.round(n*10)/10).toFixed(1);
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md=s=>{const d=parse(s);return `${d.getMonth()+1}/${d.getDate()}（${DOW[d.getDay()]}）`;};
function paceStr(sec){const t=Math.round(sec),m=Math.floor(t/60),s=t%60;return `${m}'${pad(s)}"`;}
const NICK={'西田勇貴':'西田くん','大喜多佑介':'大喜多くん'};
let FD=null;
async function openData(){
  const h=decodeURIComponent(location.hash.slice(1));const [s,k]=h.split('.');
  if(!s||!k)throw new Error('リンクが正しくありません。送られてきたリンクをそのまま開いてください。');
  const r=await fetch('f/'+s+'.json?'+Date.now());if(!r.ok)throw new Error('データが見つかりません（'+r.status+'）。');
  const j=await r.json();const b=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
  const raw=Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-k.length%4)%4)),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b(j.iv)},key,b(j.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
function monthKm(R){const m={};R.forEach(r=>{const k=r.d.slice(0,7);m[k]=(m[k]||0)+r.km;});return Object.entries(m).sort().slice(-6);}
function weekKm(R,t){const out=[];let mon=mondayOf(t);for(let i=0;i<8;i++){const e=addDays(mon,6);out.unshift([mon,R.filter(r=>r.d>=mon&&r.d<=e).reduce((a,r)=>a+r.km,0)]);mon=addDays(mon,-7);}return out;}
function bars(L,lab){const mx=Math.max(1,...L.map(x=>x[1]));return `<div class="grid gap-1">${L.map(([k,v])=>`<div class="flex items-center gap-2 text-[12px]"><span class="w-16 shrink-0 text-muted">${lab(k)}</span><div class="h-3 rounded" style="width:${Math.max(2,v/mx*100)}%;background:var(--accent)"></div><span class="num">${km1(v)}km</span></div>`).join('')}</div>`;}
window.renderRunStats=function(){renderFriend();};
function renderFriend(){
  const t=today();const R=(FD.runs||[]).filter(r=>r.km>0&&r.sec>0).sort((a,b)=>a.d<b.d?1:-1);
  const nm=NICK[FD.name]||FD.name;const x=window.RUNPRED(R,t);
  const last7=R.filter(r=>r.d>addDays(t,-7)).reduce((a,r)=>a+r.km,0);
  $('fp').innerHTML=`
  <div class="flex items-baseline justify-between"><h1 class="text-[20px] font-bold">${esc(nm)}のラン</h1><span class="text-[11px] text-muted">更新 ${esc(FD.at||'')}</span></div>
  <div class="card p-4"><div class="text-[12px] text-muted">フルマラソンの予想タイム</div>
   <div class="num text-[34px] font-bold" style="color:var(--accent)">${x.pro?FMTT(x.pro):'—'}</div>
   <div class="mt-1 text-[11.5px] leading-relaxed text-muted">${x.pro?(a=>Array.isArray(a)?a.filter(Boolean).join('<br>'):String(a))(PROWHY(x)):'5km以上のランが入ると出ます'}</div></div>
  ${window.tstatusFriend?tstatusFriend(FD.runs,t):''}
  ${PREDCHART(R,t,{id:'friend',color:'var(--accent)'})}
  ${window.runnerCardFor?`<h2 class="h2">ランナーカード</h2>${runnerCardFor(FD.name,t)}`:''}
  <h2 class="h2">週の距離（8週）</h2><div class="card p-4">${bars(weekKm(R,t),k=>md(k).replace(/（.*）/,'〜'))}<div class="mt-2 text-[11.5px] text-muted">直近7日 ${km1(last7)}km</div></div>
  <h2 class="h2">月の距離</h2><div class="card p-4">${bars(monthKm(R),k=>(+k.slice(5))+'月')}</div>
  <h2 class="h2">最近のラン</h2><div class="card p-4 text-[12.5px] leading-relaxed">${R.slice(0,10).map(r=>`${md(r.d)} ${km1(r.km)}km・${paceStr(r.sec/r.km)}/km${r.hr?'・心拍'+r.hr:''}`).join('<br>')||'まだありません'}</div>
  <div class="text-[11px] leading-relaxed text-muted">Garminのランニングチャレンジの記録から、毎日20時すぎに自動で更新します。予想タイムは、直近8週の練習量とペース（タンダの式）と、一番良いランと週の距離（ヴィッカーズの式）の平均です。このページのリンクは本人だけに送っています。</div>`;
}
async function startFriend(){
  try{FD=await openData();window.RUN_RECS=[];window.RUN_FRIENDS_LIVE={people:[{name:FD.name,me:false,runs:FD.runs||[]}]};renderFriend();}
  catch(e){$('fp').innerHTML=`<div class="card p-4 text-[13px]">${esc(e.message||'開けませんでした')}</div>`;}
}
