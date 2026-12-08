// みよトレ ラン（ベータ）の画面。記録はこの端末の中だけに保存（本人だけが見られる）。
// 洋平さんに届くのは、本人が「まとめをコピー」して送った使われ方とアンケートだけ。
const M=window.MIYO;const {addDays,diffDays,dow,mondayOf,today,DOW,md,fmtT,paceStr,parseTime,r1}=M;
const K={S:'miyo_beta_settings',R:'miyo_beta_runs',U:'miyo_beta_usage',Q:'miyo_beta_survey'};
const load=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch{return d;}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{toast('この端末に保存できませんでした');}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S=load(K.S,null),R=load(K.R,[]),U=load(K.U,{days:{},ai:{}}),Q=load(K.Q,{});
const $=id=>document.getElementById(id);
function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,2600);}
async function copy(text,msg){try{await navigator.clipboard.writeText(text);toast(msg||'コピーしました');}catch{const a=document.createElement('textarea');a.value=text;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();toast(msg||'コピーしました');}}
let CUR='today';
function go(p){if(!S&&p!=='settings')p='settings';CUR=p;const t=today();U.days[t]=U.days[t]||{};U.days[t][p]=(U.days[t][p]||0)+1;save(K.U,U);
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.p===p));PAGES[p]();scrollTo(0,0);}
const plan=()=>M.buildPlan(S,today());
const doneOn=d=>R.filter(r=>r.d===d);
const pill=t=>`<span class="pill ${t}">${{q:'ポイント',l:'ロング',e:'イージー',race:'本番'}[t]||''}</span>`;
function dayRow(d,items,t){const done=doneOn(d);return `<div class="day ${d===t?'today':''}"><div class="d">${md(d)}</div><div style="flex:1">${items.length?items.map(p=>`<div>${pill(p.type)} <b>${esc(p.name)}</b> <span class="num">${p.km}km</span>${p.moved?` <span class="small muted">（${md(p.moved)}から移動）</span>`:''}<div class="small muted">${esc(p.detail)}</div></div>`).join(''):'<span class="muted small">休み</span>'}${done.length?`<div class="done">✓ ${done.map(r=>`${r1(r.km)}km ${paceStr(r.sec/r.km)}/km`).join('・')}</div>`:''}</div></div>`;}

// ── 予想タイムの推移グラフ（タップで日付と予想）
let PTS=null;
function predChart(){let span=+(load('miyo_beta_span',90))||90;const t=today();const L=M.predTrend(R,t,span);if(L.length<2)return `<div class="card small muted">記録が増えると、予想タイムの推移がここに出ます。</div>`;
  const W=358,H=170,l=40,r=10,tp=14,b=22,N=span;const goal=S.race.goal;const vs=L.map(p=>p.v);let lo=Math.min(...vs,goal),hi=Math.max(...vs,goal);lo=Math.floor((lo-300)/600)*600;hi=Math.ceil((hi+300)/600)*600;
  const X=k=>l+k/N*(W-l-r),Y=v=>tp+(hi-v)/(hi-lo)*(H-tp-b);PTS={L,X,Y,W,l,r,N};
  const yt=[];for(let v=lo;v<=hi;v+=hi-lo>3600?1800:600)yt.push(v);const hm=v=>{v=Math.round(v/60);return `${Math.floor(v/60)}:${String(v%60).padStart(2,'0')}`;};
  const segs=[];L.forEach((p,i)=>{const q=L[i-1];const adj=q&&p.k-q.k===1;if(!q||q.both!==p.both||!adj){if(adj&&p.both)segs[segs.length-1].pts.push(p);segs.push({both:p.both,pts:adj&&!p.both?[q]:[]});}segs[segs.length-1].pts.push(p);});
  const lines=segs.map(g=>g.pts.length<2?`<circle cx="${X(g.pts[0].k)}" cy="${Y(g.pts[0].v)}" r="1.6" fill="${g.both?'var(--accent)':'var(--muted)'}"/>`:`<polyline fill="none" stroke="${g.both?'var(--accent)':'var(--muted)'}" stroke-width="${g.both?2.2:1.4}" ${g.both?'':'stroke-dasharray="3 3"'} points="${g.pts.map(p=>`${X(p.k).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ')}"/>`).join('');
  const last=L[L.length-1];const LB=L.filter(p=>p.both);const first=LB[0]||L[0];const diff=Math.round((last.v-first.v)/60);
  const xt=[0,Math.round(N/2),N].map(k=>`<text x="${X(k)}" y="${H-6}" font-size="10" text-anchor="${k?k===N?'end':'middle':'start'}" fill="var(--muted)">${md(addDays(t,k-N))}</text>`).join('');
  return `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="flex:none">予想タイムの推移</h3><div class="chips" style="flex:none">${[30,90,365].map(n=>`<button class="${n===span?'on':''}" onclick="save('miyo_beta_span',${n});go('runs')">${n===365?'1年':n+'日'}</button>`).join('')}</div></div>
   <div class="row small" style="justify-content:space-between"><span class="muted" style="flex:none">${md(first.d)} ${fmtT(first.v)} → 今</span><b class="num" style="flex:none;color:${diff<=0?'var(--ok)':'var(--warn)'}">${fmtT(last.v)}（${diff<=0?'':'+'}${diff}分）</b></div>
   <svg id="psvg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;touch-action:pan-y" onpointerdown="tip(event)" onpointermove="if(event.buttons||event.pointerType==='touch')tip(event)">
    ${yt.map(v=>`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l-4}" y="${Y(v)+3}" font-size="10" text-anchor="end" fill="var(--muted)">${hm(v)}</text>`).join('')}
    <line x1="${l}" x2="${W-r}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="var(--bad)" stroke-dasharray="4 3"/><text x="${W-r}" y="${Y(goal)-4}" font-size="10" text-anchor="end" fill="var(--bad)">目標 ${hm(goal)}</text>
    ${lines}<circle cx="${X(last.k)}" cy="${Y(last.v)}" r="3.5" fill="var(--accent)"/>${xt}
    <g id="ptip" style="display:none;pointer-events:none"><line y1="${tp}" y2="${H-b}" stroke="var(--muted)" stroke-dasharray="2 2"/><circle r="4.5" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.2"/><rect rx="6" height="34" fill="var(--surface)" stroke="var(--line)"/><text font-size="10" fill="var(--muted)"></text><text font-size="12.5" font-weight="700" fill="var(--accent)"></text></g></svg>
   <div class="small muted">その日までの記録だけで毎日計算し直した線です。点線は5km以上のランが直近6週にない日で、値が飛びやすいので参考に。</div></div>`;}
function tip(ev){const P=PTS,svg=$('psvg');if(!P||!svg)return;const bb=svg.getBoundingClientRect();const x=(ev.clientX-bb.left)/bb.width*P.W;const kx=(x-P.l)/(P.W-P.l-P.r)*P.N;
  const p=P.L.reduce((a,c)=>Math.abs(c.k-kx)<Math.abs(a.k-kx)?c:a,P.L[0]);const cx=P.X(p.k),cy=P.Y(p.v);const g=$('ptip');g.style.display='';const [ln,c,rc,t1,t2]=g.children;
  ln.setAttribute('x1',cx);ln.setAttribute('x2',cx);c.setAttribute('cx',cx);c.setAttribute('cy',cy);t1.textContent=md(p.d);t2.textContent='予想 '+fmtT(p.v)+(p.both?'':'（参考）');
  const w=Math.max(t1.getComputedTextLength(),t2.getComputedTextLength())+16;let bx=cx+8;if(bx+w>P.W-2)bx=cx-8-w;let by=cy-42;if(by<2)by=cy+10;
  rc.setAttribute('x',bx);rc.setAttribute('y',by);rc.setAttribute('width',w);t1.setAttribute('x',bx+8);t1.setAttribute('y',by+13);t2.setAttribute('x',bx+8);t2.setAttribute('y',by+28);}

// ── 週1回のアンケート（日曜〜。回答はこの端末に保存し、本人がコピーして洋平さんに送る）
const QW=[['screen','この1週間で一番よく見た画面は？',['今日','プラン','記録','予想の推移','AIに相談']],['days','メニューどおりに走れた日は？',['0','1','2','3','4','5','6','7']],['ai','「AIに相談」は何回使った？',['0回','1回','2〜3回','4回以上']],['aiUse','AIの答えは役に立った？',['1','2','3','4','5']],['next','来週も使いたい？',['1','2','3','4','5']]];
function surveyCard(t){const wk=mondayOf(t);if(dow(t)!==0&&!Q[wk])return '';const a=Q[wk]||{};
  return `<div class="card"><h3>今週のアンケート（1分）</h3>${QW.map(([k,q,o])=>`<div style="margin:8px 0"><div class="small" style="font-weight:600">${q}</div><div class="chips" style="flex-wrap:wrap">${o.map(v=>`<button class="${a[k]===v?'on':''}" onclick="ans('${wk}','${k}','${v}')">${v}</button>`).join('')}</div></div>`).join('')}
   <label>わかりにくかった・使いにくかった所<input value="${esc(a.hard||'')}" onchange="ans('${wk}','hard',this.value)"></label>
   <button class="btn w" style="margin-top:10px" onclick="sendSummary('${wk}')">回答をコピーして洋平さんにLINEで送る</button>
   <div class="small muted" style="margin-top:4px">送るのは、アンケートの答えと使った日数・画面の回数だけです。走った記録の中身は入りません。</div></div>`;}
function ans(wk,k,v){Q[wk]={...(Q[wk]||{}),[k]:v};save(K.Q,Q);if(k!=='hard')go(CUR);}
function sendSummary(wk){const u=M.usageSummary(U,today());const a=Q[wk]||{};
  copy([`【みよトレ ベータ 週のまとめ ${md(wk)}の週】`,`ニックネーム：${S.nick||'（なし）'}`,`使った日：${u.daysUsed}日／7日`,`開いた画面：${Object.entries(u.pages).map(([k,v])=>`${({today:'今日',plan:'プラン',runs:'記録',ai:'AIに相談',settings:'設定'})[k]||k} ${v}回`).join('・')}`,`AIに相談（コピー）：${u.ai}回`,
    ...QW.map(([k,q])=>`${q} → ${a[k]||'未回答'}`),`わかりにくかった所 → ${a.hard||'なし'}`].join('\n'),'コピーしました。LINEに貼って送ってください');}

const PAGES={
today(){const t=today();const p=plan();const D=M.dayPlan(p,S);const x=M.runPred(R,t);const left=diffDays(t,S.race.date);
  $('main').innerHTML=`<div class="hero"><div class="row small" style="justify-content:space-between"><b style="flex:none">${esc(S.race.name||'大会')} ${md(S.race.date)}</b><span style="flex:none">${left>=0?`あと ${left} 日`:'終了'}</span></div>
    <div class="grid2"><div class="box"><div class="small">目標</div><div class="big num">${fmtT(S.race.goal)}</div><div class="small">${paceStr(S.race.goal/42.195)}/km</div></div><div class="box"><div class="small">今の予想（練習から）</div><div class="big num">${x.pro?fmtT(x.pro):'—'}</div><div class="small">${x.pro?paceStr(x.pro/42.195)+'/km':'5km以上のランを記録すると出ます'}</div></div></div>
    ${x.pro?`<b>${x.pro>S.race.goal?`あと ${Math.round((x.pro-S.race.goal)/60)} 分 縮める`:'目標ペースに届いています'}</b>`:''}</div>
   <div class="card"><h3>今日のメニュー</h3>${dayRow(t,D[t]||[],t)}<button class="btn sub w" style="margin-top:8px" onclick="go('runs')">走った記録を入れる</button></div>
   <div class="card"><h3>この先6日</h3>${[...Array(6)].map((_,i)=>addDays(t,i+1)).map(d=>dayRow(d,D[d]||[],t)).join('')}</div>
   ${surveyCard(t)}`;},
plan(){const t=today();const p=plan();const D=M.dayPlan(p,S);if(!p||!p.weeks.length){$('main').innerHTML='<div class="card">大会の日付を設定するとプランができます。</div>';return;}
  $('main').innerHTML=`<div class="card small">大会まで${p.weeks.length}週。週の距離は少しずつ増やし、4週目ごとに軽い週、最後の3週は減らします（ペースは目標タイムから：イージー ${M.rng(p.P.easy)}・マラソンペース ${paceStr(p.P.mp)}/km）。練習の日を動かす時は、その日をタップ。</div>`+
   p.weeks.filter(w=>w.mon>=mondayOf(t)).map(w=>{const ds=Object.keys(w.days);const km=ds.reduce((s,d)=>s+(D[d]||[]).reduce((a,x)=>a+(x.type==='race'?0:x.km),0),0);const done=ds.reduce((s,d)=>s+doneOn(d).reduce((a,r)=>a+r.km,0),0);
    return `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="flex:none">${md(w.mon)}の週 <span class="pill">${{build:'積み上げ',recovery:'軽い週',taper:'調整',race:'レース週'}[w.kind]}</span></h3><span class="small num" style="flex:none">${r1(done)} / ${km}km</span></div>
     ${ds.map(d=>`<div onclick="moveAsk('${d}')">${dayRow(d,D[d]||[],t)}</div>`).join('')}</div>`;}).join('');},
runs(){const t=today();const L=R.slice().sort((a,b)=>a.d<b.d?1:-1);
  $('main').innerHTML=`${predChart()}
   <div class="card"><h3>走った記録を入れる</h3><div class="grid2"><label>日付<input id="rd" type="date" value="${t}"></label><label>距離（km）<input id="rk" inputmode="decimal" placeholder="10.0"></label><label>タイム<input id="rt" placeholder="52:30 か 1:05:00"></label><label>平均心拍<input id="rh" inputmode="numeric" placeholder="155"></label></div>
    <label style="margin-top:6px">メモ（体調・坂など）<input id="rm"></label><button class="btn w" style="margin-top:8px" onclick="addRun()">記録する</button>
    <details style="margin-top:10px"><summary class="small">Garmin Connectのデータをまとめて入れる（CSV）</summary><div class="small muted">Garmin Connect（パソコン）の「アクティビティ」一覧で「CSVをエクスポート」したファイルを選んでください。ランだけ取り込みます。</div><input type="file" accept=".csv,text/csv" onchange="importCsv(this.files[0])"></details></div>
   <div class="card"><h3>記録（${L.length}件）</h3>${L.length?`<table><tr><th>日付</th><th class="r">km</th><th class="r">タイム</th><th class="r">ペース</th><th class="r">心拍</th><th></th></tr>${L.slice(0,60).map(r=>`<tr><td>${md(r.d)}</td><td class="r num">${r1(r.km)}</td><td class="r">${fmtT(r.sec)}</td><td class="r">${paceStr(r.sec/r.km)}</td><td class="r">${r.hr||'—'}</td><td class="r"><button class="icon" style="width:28px;height:28px;font-size:12px" onclick="delRun('${r.id}')" aria-label="消す">✕</button></td></tr>`).join('')}</table>`:'<div class="small muted">まだ記録がありません。</div>'}</div>`;},
ai(){const t=today();
  $('main').innerHTML=`<div class="card"><h3>① 相談したいことを書く（空でもOK）</h3><textarea id="ask" placeholder="例：今日の10km本気走、6kmで止めてしまった。原因と来週の走り方は？"></textarea>
    <button class="btn w" style="margin-top:8px" onclick="copyPrompt()">② 質問文をコピー</button>
    <div class="small muted" style="margin-top:6px">あなたの目標・直近14日のラン・この先7日の予定が入った質問文がコピーされます。アプリからAIには何も送りません。</div>
    <div class="row" style="margin-top:8px"><a class="btn sub" style="text-align:center;text-decoration:none" href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a><a class="btn sub" style="text-align:center;text-decoration:none" href="https://gemini.google.com/" target="_blank" rel="noopener">Gemini</a><a class="btn sub" style="text-align:center;text-decoration:none" href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a></div>
    <div class="small muted" style="margin-top:4px">③ 好きなAIを開いて貼り付けて送る</div></div>
   <div class="card"><h3>④ 予定を変える時（AIの答えを貼る）</h3><div class="small muted">AIの答えの最後に「"miyo":1」で始まるコードがあれば、答えをまるごと貼ってください。</div><textarea id="code" placeholder="AIの答えをここに貼る"></textarea><button class="btn w" style="margin-top:8px" onclick="applyCode()">予定に反映する</button>
    ${(S.changes&&((Object.keys(S.changes.moves||{}).length)||(S.changes.skip||[]).length))?`<button class="btn sub w" style="margin-top:8px" onclick="resetChanges()">変更を全部取り消す</button>`:''}</div>
   <details class="card"><summary class="small">コピーされる質問文を見る</summary><pre>${esc(M.aiPrompt(S,R,plan(),t,''))}</pre></details>`;},
settings(){const s=S||{race:{name:'',date:'',goal:4*3600},weeklyKm:20,days:[2,4,6,0],longDow:0,qDow:3,nick:''};const days=s.days.map(Number);
  $('main').innerHTML=`${S?'':`<div class="card"><h3>はじめに</h3><div class="small">大会と目標を入れると、今日から大会までの毎日のメニューが自動でできます。記録はこの端末の中だけに保存され、ほかの人（洋平さんも）は見られません。</div></div>`}
   <div class="card"><h3>大会と目標</h3><label>ニックネーム（アンケートを送る時だけ使います）<input id="sn" value="${esc(s.nick)}"></label>
    <label>大会名<input id="sr" value="${esc(s.race.name)}" placeholder="〇〇マラソン"></label><div class="grid2"><label>大会の日<input id="sd" type="date" value="${s.race.date}"></label><label>目標タイム<input id="sg" value="${fmtT(s.race.goal)}" placeholder="3:45:00"></label></div>
    <label>今の1週間の距離（だいたい・km）<input id="sk" inputmode="numeric" value="${s.weeklyKm}"></label></div>
   <div class="card"><h3>走れる曜日</h3><div class="chips" style="flex-wrap:wrap">${[1,2,3,4,5,6,0].map(d=>`<button class="${days.includes(d)?'on':''}" onclick="this.classList.toggle('on')" data-d="${d}">${DOW[d]}</button>`).join('')}</div>
    <div class="grid2" style="margin-top:8px"><label>ロング走の曜日<select id="sl">${[1,2,3,4,5,6,0].map(d=>`<option value="${d}" ${+s.longDow===d?'selected':''}>${DOW[d]}</option>`).join('')}</select></label><label>ポイント練習の曜日<select id="sq">${[1,2,3,4,5,6,0].map(d=>`<option value="${d}" ${+s.qDow===d?'selected':''}>${DOW[d]}</option>`).join('')}</select></label></div></div>
   <button class="btn w" onclick="saveSettings()">保存してプランを作る</button>
   ${S?`<div class="card"><h3>データ</h3><button class="btn sub w" onclick="exportAll()">記録をファイルに書き出す</button><button class="btn sub w" style="margin-top:8px;color:var(--bad)" onclick="wipe()">この端末の記録を全部消す</button></div>`:''}`;},
};
function saveSettings(){const g=parseTime($('sg').value);const date=$('sd').value;const days=[...document.querySelectorAll('[data-d]')].filter(b=>b.classList.contains('on')).map(b=>+b.dataset.d);
  if(!date){toast('大会の日を入れてください');return;}if(!g||g<2*3600||g>8*3600){toast('目標タイムは 3:45:00 の形で');return;}if(days.length<2){toast('走れる曜日を2つ以上選んでください');return;}
  const l=+$('sl').value,q=+$('sq').value;if(l===q){toast('ロング走とポイント練習は別の曜日に');return;}
  S={...(S||{}),nick:$('sn').value.trim(),race:{name:$('sr').value.trim(),date,goal:g},weeklyKm:+$('sk').value||20,days:[...new Set([...days,l,q])],longDow:l,qDow:q,changes:(S&&S.changes)||{moves:{},skip:[]}};save(K.S,S);toast('保存しました');go('today');}
function addRun(){const d=$('rd').value,km=parseFloat($('rk').value),sec=parseTime($('rt').value),hr=parseInt($('rh').value)||null;
  if(!d||!(km>0)||!sec){toast('日付・距離・タイムを入れてください');return;}if(sec/km<150||sec/km>1200){toast('ペースがおかしいようです。タイムを確かめてください');return;}
  R.push({id:Date.now().toString(36),d,km,sec,hr,memo:$('rm').value.trim()});save(K.R,R);toast('記録しました');go('runs');}
function delRun(id){if(!confirm('この記録を消しますか？'))return;R=R.filter(r=>r.id!==id);save(K.R,R);go('runs');}
function importCsv(f){if(!f)return;const rd=new FileReader();rd.onload=()=>{const lines=String(rd.result).replace(/^﻿/,'').split(/\r?\n/).filter(Boolean);const cells=l=>{const o=[];let c='',q=false;for(const ch of l){if(ch==='"')q=!q;else if(ch===','&&!q){o.push(c);c='';}else c+=ch;}o.push(c);return o;};
  const h=cells(lines[0]).map(x=>x.trim());const col=(...n)=>h.findIndex(x=>n.some(k=>x===k||x.includes(k)));
  const ci={type:col('アクティビティタイプ','Activity Type'),date:col('日付','Date'),dist:col('距離','Distance'),time:col('タイム','Time'),hr:col('平均心拍','Avg HR')};
  if(ci.date<0||ci.dist<0||ci.time<0){toast('Garmin ConnectのCSVではないようです');return;}let n=0;
  lines.slice(1).forEach(l=>{const c=cells(l);if(ci.type>=0&&!/ラン|ランニング|Running|Run/i.test(c[ci.type]||''))return;const d=(c[ci.date]||'').slice(0,10).replace(/\//g,'-');const km=parseFloat(String(c[ci.dist]).replace(/,/g,''));const sec=parseTime(String(c[ci.time]).split('.')[0]);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!(km>0)||!sec)return;if(R.some(r=>r.d===d&&Math.abs(r.km-km)<0.05))return;R.push({id:(Date.now()+n).toString(36),d,km,sec,hr:parseInt(c[ci.hr])||null});n++;});
  save(K.R,R);toast(`${n}件取り込みました`);go('runs');};rd.readAsText(f);}
function copyPrompt(){const t=today();U.ai[t]=(U.ai[t]||0)+1;save(K.U,U);copy(M.aiPrompt(S,R,plan(),t,$('ask').value.trim()),'コピーしました。AIに貼って送ってください');}
function applyCode(){const o=M.parseChange($('code').value);if(!o){toast('変更コードが見つかりませんでした');return;}const r=M.applyChange(S,o);if(!r.did.length){toast('変える内容がありませんでした');return;}
  S=r.S;save(K.S,S);toast('反映：'+r.did.join('、'));go('plan');}
function resetChanges(){if(!confirm('AIで変えた予定を全部元に戻しますか？'))return;S.changes={moves:{},skip:[]};save(K.S,S);go('ai');}
function moveAsk(d){const D=M.dayPlan(plan(),S);if(!(D[d]||[]).length)return;const wk=mondayOf(d);const opts=[...Array(7)].map((_,i)=>addDays(wk,i)).filter(x=>x!==d&&x>=today());
  const ans=prompt(`${md(d)}の練習を何日に動かしますか？\n${opts.map((x,i)=>`${i+1}：${md(x)}`).join('\n')}\n0：休みにする`);if(ans===null)return;const i=parseInt(ans);
  const o=i===0?{miyo:1,skip:[d]}:opts[i-1]?{miyo:1,moves:[[d,opts[i-1]]]}:null;if(!o){toast('番号で選んでください');return;}const r=M.applyChange(S,o);S=r.S;save(K.S,S);toast(r.did.join('、'));go('plan');}
function exportAll(){const b=new Blob([JSON.stringify({settings:S,runs:R},null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`miyotore_${today()}.json`;document.body.appendChild(a);a.click();a.remove();}
function wipe(){if(!confirm('この端末の記録・設定を全部消します。元に戻せません。よろしいですか？'))return;Object.values(K).forEach(k=>localStorage.removeItem(k));S=null;R=[];U={days:{},ai:{}};Q={};go('settings');}
go(S?'today':'settings');
