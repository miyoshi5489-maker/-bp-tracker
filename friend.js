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
const NICK={'西田勇貴':'西田くん','大喜多佑介':'大喜多くん','岡洋平':'岡洋平くん'};
function monthKm(R){const m={};R.forEach(r=>{const k=r.d.slice(0,7);m[k]=(m[k]||0)+r.km;});return Object.entries(m).sort().slice(-6);}
function weekKm(R,t){const out=[];let mon=mondayOf(t);for(let i=0;i<8;i++){const e=addDays(mon,6);out.unshift([mon,R.filter(r=>r.d>=mon&&r.d<=e).reduce((a,r)=>a+r.km,0)]);mon=addDays(mon,-7);}return out;}
function bars(L,lab){const mx=Math.max(1,...L.map(x=>x[1]));return `<div class="grid gap-1">${L.map(([k,v])=>`<div class="flex items-center gap-2 text-[12px]"><span class="w-16 shrink-0 text-muted">${lab(k)}</span><div class="h-3 rounded" style="width:${Math.max(2,v/mx*100)}%;background:var(--accent)"></div><span class="num">${km1(v)}km</span></div>`).join('')}</div>`;}
window.renderRunStats=function(){if(typeof ACC!=='undefined'&&ACC)renderAcc();};
const SB='https://nuqhddzwjknoxrykfcrb.supabase.co';
function goalTime(value) {
  const text = String(value ?? '').normalize('NFKC').trim();
  return text.replace(/^(\d{1,2})(\d{2})$/, '$1:$2');
}
function toSec(value) {
  const match = goalTime(value).match(/^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?$/);
  return match ? Number(match[1])*3600 + Number(match[2])*60 + Number(match[3] || 0) : null;
}
async function baseId(uid){const h=new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(uid)));const n=((h[0]<<24)>>>0)+(h[1]<<16)+(h[2]<<8)+h[3];return 910000000000000000n+BigInt(n%1000000)*100n;}
async function myRows(){const H=await AUTH.headers();let out=[];for(let off=0;off<20000;off+=1000){const r=await fetch(SB+'/rest/v1/training_logs?select=*&order=date.desc,id.desc&limit=1000&offset='+off,{headers:H});if(!r.ok)throw new Error('記録を読めませんでした（'+r.status+'）');const p=await r.json();out=out.concat(p);if(p.length<1000)break;}return out;}
const tag=(L,t)=>{const r=L.find(x=>String(x.note||'').startsWith(t));if(!r)return null;try{return JSON.parse(r.note.slice(t.length));}catch{return null;}};
let ACC=null;
async function loadAcc(){const uid=await AUTH.myId();const L=await myRows();const B=await baseId(uid);
  const runs=L.filter(r=>+r.run_dist>0&&+r.run_time>0).map(r=>{const m=String(r.note||'').match(/VO2max\s*(\d+(?:\.\d+)?)/),c=String(r.note||'').match(/ピッチ\s*(\d+)/),u=String(r.note||'').match(/上り\s*(\d+)m/);return {d:r.date,km:+r.run_dist,sec:+r.run_time,hr:+r.run_hr||0,vo2:m?+m[1]:0,cad:c?+c[1]:0,up:u?+u[1]:null};});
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
  try{const name=$('acc-name').value.trim(),gs=goalTime($('acc-goal').value),shareRec=$('acc-rec').checked,em=$('acc-gem').value.trim(),pw=$('acc-gpw').value;
    if($('acc-runs').checked&&!name){say('ランを共有するときは表示する名前を入力してください');return;}
    if(gs&&!toSec(gs)){say('3時間59分なら359と入力してください。分は00〜59です');return;}
    await saveRow(ACC.B+2n,'2000-01-12','[GOAL]'+JSON.stringify({name,goal:gs,shareRec,shareRuns:$('acc-runs').checked}));
    if(em||pw){if(!em||!pw){say('Garminのメールとパスワードを両方入れてください');return;}if(!ACC.pub){say('目標は保存しました。Garminをつなぐ準備がまだです（洋平さんの設定待ち）');return;}
      await saveRow(ACC.B+1n,'2000-01-11','[GCRED]'+JSON.stringify(await encCred(ACC.pub,{email:em,password:pw})));$('acc-gpw').value='';}
    say('保存しました。Garminの記録は、次の毎時23分ごろの取り込みから入ります',true);await loadAcc();renderAcc();}catch(e){say(e.message||'保存できませんでした');}};
function sleepCard(S){const D=(S&&S.days)||{};const ks=Object.keys(D).sort().slice(-7);if(!ks.length)return '';const last=D[ks[ks.length-1]];
  const av=f=>{const v=ks.map(k=>f(D[k])).filter(x=>x!=null&&isFinite(x));return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;};
  const h=x=>x==null?'—':(x/3600).toFixed(1)+'時間';const r=x=>x==null?'—':Math.round(x);
  return `<div class="card p-4 text-[12.5px]"><b class="text-[13.5px]">😴 睡眠・安静時心拍・HRV（自分だけ）</b>
   <div class="mt-1 grid grid-cols-3 gap-2 text-center"><div><div class="text-[10.5px] text-muted">ゆうべ</div><div class="num text-[18px] font-bold">${h(last.t)}</div><div class="text-[10.5px] text-muted">スコア ${r(last.s)}</div></div>
   <div><div class="text-[10.5px] text-muted">安静時心拍</div><div class="num text-[18px] font-bold">${r(last.rhr)}</div><div class="text-[10.5px] text-muted">7日平均 ${r(av(x=>x.rhr))}</div></div>
   <div><div class="text-[10.5px] text-muted">HRV</div><div class="num text-[18px] font-bold">${r(last.hrv)}</div><div class="text-[10.5px] text-muted">7日平均 ${r(av(x=>x.hrv))}</div></div></div>
   <div class="mt-1 text-[11px] text-muted">7日平均の睡眠 ${h(av(x=>x.t))}。7時間に届かない日が続くと、トレーニングステータスが上がりにくくなります。</div></div>`;}
/* 12/17 洋平さん「友だちにもカラーパレットを」：洋平さんの画面と同じデザイン設定（色・明るさ・文字・この端末に保存）を、右上の🎨から開く */
const PALETTE_HTML="<div id=\"palette\" class=\"fixed inset-0 z-40 hidden items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center\" onclick=\"if(event.target===this)closePalette()\">\n  <div class=\"max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-surface p-5 shadow-2xl sm:rounded-[28px]\" style=\"padding-bottom:calc(env(safe-area-inset-bottom,0px) + 20px)\">\n    <div class=\"mb-4 flex items-center justify-between\"><div><div class=\"font-display text-xl\">デザイン設定</div><div class=\"text-[12px] text-muted\">押すとすぐ全体の色が変わります（この端末に保存）</div></div><button class=\"btn-sm shrink-0 whitespace-nowrap\" onclick=\"closePalette()\">閉じる</button></div>\n    <div class=\"hero mb-4 p-4\"><div class=\"text-[11px] font-bold opacity-80\">プレビュー</div><div class=\"font-display text-2xl\">今日も一歩前へ</div><div class=\"mt-2 flex gap-2\"><span class=\"rounded-full bg-white/20 px-3 py-1 text-[12px] font-bold\">目標 95</span><span class=\"rounded-full bg-pop-fill px-3 py-1 text-[12px] font-bold text-black/80\">🔥 連続 7日</span></div></div>\n    <div class=\"lbl mb-1.5\">明るさ</div>\n    <div class=\"seg mb-4 grid grid-cols-3\" id=\"pal-mode\"><button data-m=\"auto\" onclick=\"THEME.mode('auto');openPalette()\">自動</button><button data-m=\"light\" onclick=\"THEME.mode('light');openPalette()\">ライト</button><button data-m=\"dark\" onclick=\"THEME.mode('dark');openPalette()\">ダーク</button></div>\n    <div class=\"lbl mb-1.5\">文字（フォント）</div>\n    <div id=\"font-grid\" class=\"mb-4 grid grid-cols-2 gap-2\"></div>\n    <div class=\"lbl mb-1.5\">カラーパレット</div>\n    <div id=\"pal-grid\" class=\"grid grid-cols-3 gap-2 sm:grid-cols-4\"></div>\n    <div id=\"pal-custom-box\" class=\"card mt-4 grid gap-3 p-4\">\n      <div class=\"flex items-center justify-between gap-2\"><div><div class=\"font-bold\">自分で作る</div><div class=\"text-[12px] text-muted\">色の丸を押して好きな色を選ぶ</div></div><button class=\"btn-sm\" onclick=\"palCopy()\">今の色から作る</button></div>\n      <div id=\"pal-custom\" class=\"grid grid-cols-3 gap-2\"></div>\n    </div>\n    <div class=\"card mt-4 grid gap-2 p-4\"><div class=\"font-bold\">アカウント</div><p class=\"text-[13px] text-muted\" id=\"acct-email2\"></p><button class=\"btn-sub\" onclick=\"if(confirm('ログアウトしますか？（もう一度メールアドレスとパスワードで入ります）'))AUTH.signOut()\">ログアウト</button></div>\n  </div>\n</div>\n<div id=\"toast\" class=\"pointer-events-none fixed left-1/2 z-50 -translate-x-1/2 translate-y-2 rounded-full bg-fg px-5 py-2.5 text-sm font-bold text-bg opacity-0 transition\" style=\"bottom:calc(env(safe-area-inset-bottom,0px) + 140px)\"></div>\n";
function ensurePalette(){if(!document.getElementById('palette'))document.body.insertAdjacentHTML('beforeend',PALETTE_HTML);}
function openPalette(){ensurePalette();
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
function frWrap(root){let cur=null;[...root.children].forEach(c=>{if(c.tagName==='H2'&&c.classList.contains('h2')){cur=document.createElement('div');cur.className='grid gap-2';root.insertBefore(cur,c);cur.appendChild(c);}
  else if(cur&&!(c.dataset&&c.dataset.rsfixed)&&!(c.querySelector&&c.querySelector('h2.h2'))&&c.id!=='fr-tools')cur.appendChild(c);else cur=null;});}
function renderAcc(){const A=ACC,t=today();const R=A.runs.slice().sort((a,b)=>a.d<b.d?1:-1);const name=A.goal.name||(A.email.split('@')[0]);
  const g=toSec(A.goal.goal);const x=window.RUNPRED(R,t);
  const others=((A.fr&&A.fr.people)||[]).filter(p=>p.uid!==A.uid);
  window.FRIEND_SLEEP=A.sleep||{};window.RUN_FRIENDS_LIVE={people:[{name,me:false,self:true,runs:R},...others.map(p=>({name:p.name,me:false,runs:p.runs||[]}))]};
  const D=(A.sleep&&A.sleep.days)||{};const rk=Object.keys(D).sort().slice(-14).map(k=>D[k].rhr).filter(v=>v>=35&&v<=80);const rest=rk.length?rk.reduce((a,b)=>a+b,0)/rk.length:60;
  const st=A.stat;const conn=A.cred?(st?(st.ok?`<span style="color:var(--accent)">Garminとつながっています（${esc(st.at)}）</span>`:`<span style="color:#d32f2f">Garminにつながりませんでした：${esc(st.msg||'')}。メールとパスワードを確かめて、もう一度保存してください</span>`):'Garminのログインを受け取りました。次の取り込み（毎時23分ごろ）を待っています'):'まだGarminとつながっていません';
  $('fp').innerHTML=`
  <div class="flex items-baseline justify-between"><h1 class="text-[20px] font-bold">${esc(name)}のラン</h1><div class="flex items-center gap-2"><button onclick="openPalette()" class="pal-btn" aria-label="デザイン設定"><svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4.2-4-7.6-9-7.6z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/></svg></button><button class="text-[11px] text-muted underline" onclick="AUTH.signOut()">ログアウト</button></div></div>
  <div id="fr-tools" class="flex flex-wrap gap-1.5"></div>
  <details class="card p-4" ${A.cred&&g?'':'open'}><summary class="cursor-pointer text-[13px] font-bold">⚙️ 目標タイムとGarmin <span class="font-normal text-[11.5px]">${conn}</span></summary>
   <div class="mt-2 grid gap-2 text-[12.5px]">
    <label>表示する名前<input id="acc-name" class="inp" value="${esc(A.goal.name||'')}" placeholder="${esc(name)}"></label>
    <label>篠山の目標タイム（3時間59分なら359）<input id="acc-goal" class="inp" inputmode="numeric" value="${esc(A.goal.goal||'')}" placeholder="359" onblur="if(toSec(this.value))this.value=goalTime(this.value)"></label>
    <label class="flex items-start gap-2 rounded-xl p-2"><input id="acc-runs" type="checkbox" ${A.goal.shareRuns?'checked':''}><span>洋平さんの仲間欄にランを表示する<small class="block">表示名と過去400日分のラン（日付・距離・時間・心拍・上り・ピッチ・VO₂max）を共有します。</small></span></label>
    <label class="flex items-start gap-2 rounded-xl p-2" style="background:var(--line)"><input id="acc-rec" type="checkbox" class="mt-0.5" ${A.goal.shareRec?'checked':''}><span>ランナーカードの「回復力」を仲間に見せる<span class="block text-[10.5px] text-muted">オンにすると、回復力の点数と元の7日平均（安静時心拍・睡眠スコア・睡眠時間）が仲間にも見えます。毎日の睡眠の中身やHRVは見えません。オフなら自分だけ。</span></span></label>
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
  ${window.TSTATUS?`<h2 class="h2">トレーニングステータス</h2>${TSTATUS.card(R,t,{rest,max:190,race:PLAN.RACE},'friend')}`:''}
  ${(c=>c?`<h2 class="h2">睡眠</h2>${c}`:'')(sleepCard(A.sleep))}
  ${window.runnerCardFor&&R.length?`<h2 class="h2">ランナーカード</h2>${runnerCardFor(name,t)}`:''}
  <h2 class="h2">週の距離（8週）</h2><div class="card p-4">${bars(weekKm(R,t),k=>md(k).replace(/（.*）/,'〜'))}</div>
  <h2 class="h2">最近のラン</h2><div class="card p-4 text-[12.5px] leading-relaxed">${R.slice(0,10).map(r=>`${md(r.d)} ${km1(r.km)}km・${paceStr(r.sec/r.km)}/km${r.hr?'・心拍'+r.hr:''}`).join('<br>')||'まだありません（Garminとつながると入ります）'}</div>
  ${others.length?`<h2 class="h2">仲間（走りだけ）</h2>${others.map(p=>{const pr=window.RUNPRED((p.runs||[]).slice().sort((a,b)=>a.d<b.d?1:-1),t);const w7=(p.runs||[]).filter(r=>r.d>addDays(t,-7)).reduce((a,r)=>a+r.km,0);const S=TSTATUS.statusAt(p.runs||[],t,{rest:60,max:190,race:PLAN.RACE});
    return `<div class="card p-4 text-[12.5px]"><div class="flex items-baseline justify-between"><b class="text-[14px]">${esc(p.name)}</b><span style="color:${TSTATUS.TS[S.key].c}">● ${TSTATUS.TS[S.key].jp}</span></div><div class="mt-1 grid grid-cols-3 gap-2 text-center"><div><div class="text-[10.5px] text-muted">フルの予想</div><div class="num font-bold">${pr.pro?FMTT(pr.pro):'—'}</div></div><div><div class="text-[10.5px] text-muted">直近7日</div><div class="num font-bold">${km1(w7)}km</div></div><div><div class="text-[10.5px] text-muted">目標</div><div class="num font-bold">${esc(p.goal||'—')}</div></div></div></div>`;}).join('')}`:''}
  <div data-rsfixed="1" class="text-[11px] leading-relaxed text-muted">自分のGarminから、毎時23分ごろに自動で取り込みます。睡眠・安静時心拍・HRVは自分だけに出て、仲間には走りの記録だけが見えます。</div>`;
  /* 12/17 洋平さん「友だちのページにも、たたむ・並べかえを」：見出しごとに欄にまとめて、洋平さんの画面と同じ rsFold／rsOrder を使う（覚える場所は fr〜） */
  frWrap($('fp'));window.RS_KEY='fr';window.RS_HOST='#fr-tools';if(window.rsFold){window.rsFold($('fp'));window.rsOrder($('fp'));}}
async function startAccount(){try{$('fp').innerHTML='<div class="card p-4 text-[13px] text-muted">読み込み中…</div>';await loadAcc();if(ACC.uid===AUTH.OWNER){location.replace('/index.html');return;}renderAcc();}
  catch(e){$('fp').innerHTML=`<div class="card p-4 text-[13px]">${esc(e.message||'開けませんでした')}</div>`;}}
window.AFTER_LOGIN=()=>startAccount();
window.RUNNER_RERENDER=()=>{const y=scrollY;if(ACC&&ACC.uid)renderAcc();scrollTo(0,y);}; /* 12/10 物差しの切り替えボタンが友だちのページで動かなかった */
async function startFriend(){
  if(!window.AUTH){await new Promise(r=>{const x=document.createElement('script');x.src='auth.js';x.onload=x.onerror=r;document.head.appendChild(x);});} /* 古い friend.html がスマホに残っていても動くように */
  if(location.hash)history.replaceState(null,'',location.pathname); /* 12/11 本人用リンク（#ファイル名.鍵）はやめて、全員ログインで入る */
  if(AUTH.session())return startAccount(); /* ログイン画面は auth.js が出す */
}
