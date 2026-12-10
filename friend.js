// 仲間のランニングページ（12/10 洋平さんの指示）。リンクの # のあと「ファイル名.鍵」で、f/ファイル名.json の暗号を開く。
// 記録はGarminのランニングチャレンジから（洋平さんの取り込みが毎日20時すぎに更新）。データはこの端末とリンクの中だけ。
// 12/10：もう一つの形「アカウント」：友だちが自分のアカウントでログインすると、自分のGarmin（本人が入れたログイン）から
// 毎時の取り込みが入れた記録で、自分が一番上・仲間（走りだけ）が下に出る。目標タイムとGarminのログインはこのページで入れる。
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
window.renderRunStats=function(){if(typeof ACC!=='undefined'&&ACC)renderAcc();else renderFriend();};
function renderFriend(){
  const t=today();const R=(FD.runs||[]).filter(r=>r.km>0&&r.sec>0).sort((a,b)=>a.d<b.d?1:-1);
  const nm=NICK[FD.name]||FD.name;const x=window.RUNPRED(R,t);
  const last7=R.filter(r=>r.d>addDays(t,-7)).reduce((a,r)=>a+r.km,0);
  $('fp').innerHTML=`
  <div class="flex items-baseline justify-between"><h1 class="text-[20px] font-bold">${esc(nm)}のラン</h1><span class="text-[11px] text-muted">更新 ${esc(FD.at||'')}</span></div>
  <div class="card p-4"><div class="text-[12px] text-muted">フルマラソンの予想タイム</div>
   <div class="num text-[34px] font-bold" style="color:var(--accent)">${x.pro?FMTT(x.pro):'—'}</div>
   <div class="mt-1 text-[11.5px] leading-relaxed text-muted">${x.pro?(a=>Array.isArray(a)?a.filter(Boolean).join('<br>'):String(a))(PROWHY(x)):'5km以上のランが入ると出ます'}</div></div>
  ${PREDCHART(R,t,{id:'friend',color:'var(--accent)'})}
  ${window.tstatusFriend?tstatusFriend(FD.runs,t):''}
  ${window.runnerCardFor?`<h2 class="h2">ランナーカード</h2>${runnerCardFor(FD.name,t)}`:''}
  <h2 class="h2">週の距離（8週）</h2><div class="card p-4">${bars(weekKm(R,t),k=>md(k).replace(/（.*）/,'〜'))}<div class="mt-2 text-[11.5px] text-muted">直近7日 ${km1(last7)}km</div></div>
  <h2 class="h2">月の距離</h2><div class="card p-4">${bars(monthKm(R),k=>(+k.slice(5))+'月')}</div>
  <h2 class="h2">最近のラン</h2><div class="card p-4 text-[12.5px] leading-relaxed">${R.slice(0,10).map(r=>`${md(r.d)} ${km1(r.km)}km・${paceStr(r.sec/r.km)}/km${r.hr?'・心拍'+r.hr:''}`).join('<br>')||'まだありません'}</div>
  <div class="text-[11px] leading-relaxed text-muted">Garminのランニングチャレンジの記録から、毎日20時すぎに自動で更新します。予想タイムは、直近8週の練習量とペース（タンダの式）と、一番良いランと週の距離（ヴィッカーズの式）の平均です。このページのリンクは本人だけに送っています。</div>`;
}
const SB='https://nuqhddzwjknoxrykfcrb.supabase.co';
const toSec=v=>{const m=String(v||'').trim().match(/^(\d):(\d{2})(?::(\d{2}))?$/);return m?(+m[1])*3600+(+m[2])*60+(+(m[3]||0)):null;};
async function baseId(uid){const h=new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(uid)));const n=((h[0]<<24)>>>0)+(h[1]<<16)+(h[2]<<8)+h[3];return 910000000000000000n+BigInt(n%1000000)*100n;}
async function myRows(){const H=await AUTH.headers();let out=[];for(let off=0;off<20000;off+=1000){const r=await fetch(SB+'/rest/v1/training_logs?select=*&order=date.desc,id.desc&limit=1000&offset='+off,{headers:H});if(!r.ok)throw new Error('記録を読めませんでした（'+r.status+'）');const p=await r.json();out=out.concat(p);if(p.length<1000)break;}return out;}
const tag=(L,t)=>{const r=L.find(x=>String(x.note||'').startsWith(t));if(!r)return null;try{return JSON.parse(r.note.slice(t.length));}catch{return null;}};
let ACC=null;
async function loadAcc(){const uid=await AUTH.myId();const L=await myRows();const B=await baseId(uid);
  const runs=L.filter(r=>+r.run_dist>0&&+r.run_time>0).map(r=>{const m=String(r.note||'').match(/VO2max\s*(\d+(?:\.\d+)?)/),c=String(r.note||'').match(/ピッチ\s*(\d+)/);return {d:r.date,km:+r.run_dist,sec:+r.run_time,hr:+r.run_hr||0,vo2:m?+m[1]:0,cad:c?+c[1]:0};});
  const goal=tag(L,'[GOAL]')||{};const stat=tag(L,'[GSTAT]');const sleep=tag(L,'[SLEEP]');const fr=tag(L,'[FRIENDS]');const cred=L.some(x=>String(x.note||'').startsWith('[GCRED]'));
  let pub=null;try{const r=await fetch('f/pub.json?'+Date.now());if(r.ok)pub=(await r.json()).pub;}catch{}
  ACC={uid,B,runs,goal,stat,sleep,fr,cred,pub,email:(AUTH.user()||{}).email||''};}
async function saveRow(id,date,note){const H=await AUTH.headers();const r=await fetch(SB+'/rest/v1/training_logs',{method:'POST',headers:{...H,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},
  body:`[{"id":${id.toString()},"date":"${date}","cat":"run","exercises":[],"run_dist":0,"run_time":0,"run_pace_min":0,"run_pace_sec":0,"run_hr":0,"run_cal":0,"walk_dist":0,"walk_time":0,"note":${JSON.stringify(note)}}]`});
  if(!r.ok)throw new Error('保存できませんでした（'+r.status+'）');}
async function encCred(pub,obj){const b=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0)),e=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
  const pk=await crypto.subtle.importKey('spki',b(pub),{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
  const k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']);const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(obj)));
  const wk=await crypto.subtle.encrypt({name:'RSA-OAEP'},pk,await crypto.subtle.exportKey('raw',k));return {v:1,k:e(wk),iv:e(iv),ct:e(ct)};}
window.accSave=async function(){const m=$('acc-msg');const say=(t,ok)=>{m.textContent=t;m.style.color=ok?'var(--accent)':'#d32f2f';};
  try{const name=$('acc-name').value.trim(),gs=$('acc-goal').value.trim(),em=$('acc-gem').value.trim(),pw=$('acc-gpw').value;
    if(gs&&!toSec(gs)){say('目標タイムは 3:59 のように「時間:分」で入れてください');return;}
    await saveRow(ACC.B+2n,'2000-01-12','[GOAL]'+JSON.stringify({name,goal:gs}));
    if(em||pw){if(!em||!pw){say('Garminのメールとパスワードを両方入れてください');return;}if(!ACC.pub){say('目標は保存しました。Garminをつなぐ準備がまだです（洋平さんの設定待ち）');return;}
      await saveRow(ACC.B+1n,'2000-01-11','[GCRED]'+JSON.stringify(await encCred(ACC.pub,{email:em,password:pw})));$('acc-gpw').value='';}
    say('保存しました。Garminの記録は、次の毎時10分ごろの取り込みから入ります',true);await loadAcc();renderAcc();}catch(e){say(e.message||'保存できませんでした');}};
function sleepCard(S){const D=(S&&S.days)||{};const ks=Object.keys(D).sort().slice(-7);if(!ks.length)return '';const last=D[ks[ks.length-1]];
  const av=f=>{const v=ks.map(k=>f(D[k])).filter(x=>x!=null&&isFinite(x));return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;};
  const h=x=>x==null?'—':(x/3600).toFixed(1)+'時間';const r=x=>x==null?'—':Math.round(x);
  return `<div class="card p-4 text-[12.5px]"><b class="text-[13.5px]">😴 睡眠・安静時心拍・HRV（自分だけ）</b>
   <div class="mt-1 grid grid-cols-3 gap-2 text-center"><div><div class="text-[10.5px] text-muted">ゆうべ</div><div class="num text-[18px] font-bold">${h(last.t)}</div><div class="text-[10.5px] text-muted">スコア ${r(last.s)}</div></div>
   <div><div class="text-[10.5px] text-muted">安静時心拍</div><div class="num text-[18px] font-bold">${r(last.rhr)}</div><div class="text-[10.5px] text-muted">7日平均 ${r(av(x=>x.rhr))}</div></div>
   <div><div class="text-[10.5px] text-muted">HRV</div><div class="num text-[18px] font-bold">${r(last.hrv)}</div><div class="text-[10.5px] text-muted">7日平均 ${r(av(x=>x.hrv))}</div></div></div>
   <div class="mt-1 text-[11px] text-muted">7日平均の睡眠 ${h(av(x=>x.t))}。7時間に届かない日が続くと、トレーニングステータスが上がりにくくなります。</div></div>`;}
function renderAcc(){const A=ACC,t=today();const R=A.runs.slice().sort((a,b)=>a.d<b.d?1:-1);const name=A.goal.name||(A.email.split('@')[0]);
  const g=toSec(A.goal.goal);const x=window.RUNPRED(R,t);
  const others=((A.fr&&A.fr.people)||[]).filter(p=>p.uid!==A.uid);
  window.FRIEND_SLEEP=A.sleep||{};window.RUN_FRIENDS_LIVE={people:[{name,me:false,self:true,runs:R},...others.map(p=>({name:p.name,me:false,runs:p.runs||[]}))]};
  const D=(A.sleep&&A.sleep.days)||{};const rk=Object.keys(D).sort().slice(-14).map(k=>D[k].rhr).filter(v=>v>=35&&v<=80);const rest=rk.length?rk.reduce((a,b)=>a+b,0)/rk.length:60;
  const st=A.stat;const conn=A.cred?(st?(st.ok?`<span style="color:var(--accent)">Garminとつながっています（${esc(st.at)}）</span>`:`<span style="color:#d32f2f">Garminにつながりませんでした：${esc(st.msg||'')}。メールとパスワードを確かめて、もう一度保存してください</span>`):'Garminのログインを受け取りました。次の取り込み（毎時10分ごろ）を待っています'):'まだGarminとつながっていません';
  $('fp').innerHTML=`
  <div class="flex items-baseline justify-between"><h1 class="text-[20px] font-bold">${esc(name)}のラン</h1><button class="text-[11px] text-muted underline" onclick="AUTH.signOut()">ログアウト</button></div>
  <details class="card p-4" ${A.cred&&g?'':'open'}><summary class="cursor-pointer text-[13px] font-bold">⚙️ 目標タイムとGarmin <span class="font-normal text-[11.5px]">${conn}</span></summary>
   <div class="mt-2 grid gap-2 text-[12.5px]">
    <label>表示する名前<input id="acc-name" class="inp" value="${esc(A.goal.name||'')}" placeholder="${esc(name)}"></label>
    <label>篠山の目標タイム（例 3:59）<input id="acc-goal" class="inp" inputmode="numeric" value="${esc(A.goal.goal||'')}" placeholder="3:59"></label>
    <label>Garmin Connectのメール<input id="acc-gem" class="inp" type="email" autocomplete="off" autocapitalize="none"></label>
    <label>Garmin Connectのパスワード<input id="acc-gpw" class="inp" type="password" autocomplete="off"></label>
    <div class="text-[11px] leading-relaxed text-muted">Garminのパスワードは、このスマホの中で暗号にしてから保存します。開けるのは毎時の自動の取り込みだけで、画面にも洋平さんにも出ません。2段階認証を使っていると、つながりません。</div>
    <button class="btn-main" onclick="accSave()">保存</button><div id="acc-msg" class="text-[12px]"></div></div></details>
  <div class="card p-4"><div class="text-[12px] text-muted">フルマラソンの予想タイム</div>
   <div class="num text-[34px] font-bold" style="color:var(--accent)">${x.pro?FMTT(x.pro):'—'}</div>
   ${g&&x.pro?`<div class="text-[13px] font-bold">${x.pro>g?`目標 ${esc(A.goal.goal)} まで あと ${Math.round((x.pro-g)/60)} 分`:`目標 ${esc(A.goal.goal)} に届いています`}</div>`:''}
   <div class="mt-1 text-[11.5px] leading-relaxed text-muted">${x.pro?(a=>Array.isArray(a)?a.filter(Boolean).join('<br>'):String(a))(PROWHY(x)):'5km以上のランが入ると出ます'}</div></div>
  ${PREDCHART(R,t,{id:'acc',color:'var(--accent)',goal:g||undefined,goalLabel:g?A.goal.goal:undefined})}
  ${window.FPLAN&&(g||x.pro)?FPLAN.card(R,t,g||x.pro,PLAN.RACE,{fromPred:!g}):''}
  ${window.TSTATUS?TSTATUS.card(R,t,{rest,max:190,race:PLAN.RACE},'friend'):''}
  ${sleepCard(A.sleep)}
  ${window.runnerCardFor&&R.length?`<h2 class="h2">ランナーカード</h2>${runnerCardFor(name,t)}`:''}
  <h2 class="h2">週の距離（8週）</h2><div class="card p-4">${bars(weekKm(R,t),k=>md(k).replace(/（.*）/,'〜'))}</div>
  <h2 class="h2">最近のラン</h2><div class="card p-4 text-[12.5px] leading-relaxed">${R.slice(0,10).map(r=>`${md(r.d)} ${km1(r.km)}km・${paceStr(r.sec/r.km)}/km${r.hr?'・心拍'+r.hr:''}`).join('<br>')||'まだありません（Garminとつながると入ります）'}</div>
  ${others.length?`<h2 class="h2">仲間（走りだけ）</h2>${others.map(p=>{const pr=window.RUNPRED((p.runs||[]).slice().sort((a,b)=>a.d<b.d?1:-1),t);const w7=(p.runs||[]).filter(r=>r.d>addDays(t,-7)).reduce((a,r)=>a+r.km,0);const S=TSTATUS.statusAt(p.runs||[],t,{rest:60,max:190,race:PLAN.RACE});
    return `<div class="card p-4 text-[12.5px]"><div class="flex items-baseline justify-between"><b class="text-[14px]">${esc(p.name)}</b><span style="color:${TSTATUS.TS[S.key].c}">● ${TSTATUS.TS[S.key].jp}</span></div><div class="mt-1 grid grid-cols-3 gap-2 text-center"><div><div class="text-[10.5px] text-muted">フルの予想</div><div class="num font-bold">${pr.pro?FMTT(pr.pro):'—'}</div></div><div><div class="text-[10.5px] text-muted">直近7日</div><div class="num font-bold">${km1(w7)}km</div></div><div><div class="text-[10.5px] text-muted">目標</div><div class="num font-bold">${esc(p.goal||'—')}</div></div></div></div>`;}).join('')}`:''}
  <div class="text-[11px] leading-relaxed text-muted">自分のGarminから、毎時10分ごろに自動で取り込みます。睡眠・安静時心拍・HRVは自分だけに出て、仲間には走りの記録だけが見えます。</div>`;}
async function startAccount(){try{$('fp').innerHTML='<div class="card p-4 text-[13px] text-muted">読み込み中…</div>';await loadAcc();if(ACC.uid===AUTH.OWNER){location.replace('/index.html');return;}renderAcc();}
  catch(e){$('fp').innerHTML=`<div class="card p-4 text-[13px]">${esc(e.message||'開けませんでした')}</div>`;}}
window.AFTER_LOGIN=()=>startAccount();
window.RUNNER_RERENDER=()=>{const y=scrollY;if(ACC&&ACC.uid)renderAcc();else if(typeof renderFriend==='function')renderFriend();scrollTo(0,y);}; /* 12/10 物差しの切り替えボタンが友だちのページで動かなかった */
async function startFriend(){
  if(!window.AUTH){await new Promise(r=>{const x=document.createElement('script');x.src='auth.js';x.onload=x.onerror=r;document.head.appendChild(x);});} /* 古い friend.html がスマホに残っていても動くように */
  if(!location.hash||location.hash.length<5){if(AUTH.session())return startAccount();return;} /* ログイン画面は auth.js が出す */

  try{FD=await openData();window.RUN_RECS=[];window.RUN_FRIENDS_LIVE={people:[{name:FD.name,me:false,runs:FD.runs||[]}]};renderFriend();}
  catch(e){$('fp').innerHTML=`<div class="card p-4 text-[13px]">${esc(e.message||'開けませんでした')}</div>`;}
}
