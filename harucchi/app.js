// 走るっち：画面（庭に3人の走るっちを並べ、タップした子の様子を下に出す）
//   数字（距離・回数・体力の値）は洋平さんの分だけ出す。2人の分はキャラの様子だけ（12/9 グリルミーで決定）
(function(){
const G=window.HarucchiGame;
const SB='https://nuqhddzwjknoxrykfcrb.supabase.co';
const NM={'西田勇貴':'西田くん','大喜多佑介':'大喜多くん'};
const DEF_KIND={me:'pom_y','西田勇貴':'pom_b','大喜多佑介':'pom_p'};
const ld=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v;}catch{return d;}};
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md=s=>s?`${+s.slice(5,7)}/${+s.slice(8,10)}`:'—';
const $=id=>document.getElementById(id);
let PEOPLE=[],SEL=ld('harucchi_sel','me'),AT='',BUSY=false;

const vo2Of=n=>{const m=String(n||'').match(/VO2max\s*([\d.]+)/);return m?+m[1]:0;};
function fromRows(rows){return rows.filter(r=>String(r.cat)==='run'&&+r.run_dist>0).map(r=>({d:String(r.date).slice(0,10),km:+r.run_dist,sec:+r.run_time||0,hr:+r.run_hr||0,vo2:vo2Of(r.note)}));}
async function fetchAll(){
  const H=await window.AUTH.headers();const since=G.addDays(G.START,-120);
  const a=await fetch(`${SB}/rest/v1/training_logs?select=date,cat,run_dist,run_time,run_hr,note&cat=eq.run&date=gte.${since}&order=date.asc&limit=2000`,{headers:H});
  if(!a.ok)throw new Error(a.status);
  const mine=fromRows(await a.json());
  let FL=null;try{const b=await fetch(`${SB}/rest/v1/training_logs?select=note&id=eq.900000000000000001`,{headers:H});const j=b.ok?await b.json():[];const n=(j[0]&&j[0].note)||'';if(n.startsWith('[FRIENDS]'))FL=JSON.parse(n.slice(9));}catch{}
  sv('harucchi_cache',{mine,FL});return{mine,FL};
}
function fromCache(){ // 通信できない時：走るっちの前回分 → みよトレの記録
  const c=ld('harucchi_cache',null);if(c)return c;
  const recs=ld('yohei_bp_cache',[]);const mine=recs.filter(r=>r&&r.cat==='run'&&r.runDist>0).map(r=>({d:r.date,km:+r.runDist,sec:+r.runTime||0,hr:+r.runHr||0,vo2:vo2Of(r.note)}));
  return{mine,FL:ld('yohei_run_friends_live',null)};
}
function build(D){
  const me={key:'me',name:'洋平さん',me:true,runs:D.mine};
  const fr=D.FL&&D.FL.people?D.FL.people.filter(p=>!p.me).map(p=>({key:p.name,name:NM[p.name]||p.name,runs:(p.runs||[]).map(r=>({d:r.d,km:+r.km||0,sec:+r.sec||0,hr:+r.hr||0,vo2:+r.vo2||0}))})):[];
  AT=D.FL&&D.FL.at||'';
  const today=G.todayJST(),kinds=ld('harucchi_kind',{});
  const opt={rest:ld('harucchi_rest',[]),busy:ld('harucchi_busy',[])};
  PEOPLE=[me,...fr].map(p=>({...p,kind:(CHARA_KINDS[kinds[p.key]]?kinds[p.key]:null)||DEF_KIND[p.key]||'pom_y',s:G.simulate(p,today,p.me?opt:{})}));
  // 並び：洋平さんをまん中に
  if(PEOPLE.length===3)PEOPLE=[PEOPLE[1],PEOPLE[0],PEOPLE[2]];
  if(!PEOPLE.some(p=>p.key===SEL))SEL='me';
}

function icons(v,ch){const n=Math.round(v/20);return Array.from({length:5},(_,i)=>`<span class="${i<n?'':'dim'}">${ch}</span>`).join('');}
function restLeft(){const r=ld('harucchi_rest',[]);const x=r[r.length-1];if(!x||x.to)return 0;const end=G.addDays(x.from,G.REST_MAX-1);const t=G.todayJST();return t<=end?G.diff(t,end)+1:0;}
function say(p){const s=p.s,num=p.me,w=s.week,tg=w.target;
  if(s.rest)return `おやすみ中だよ。おなかは減らないから、ゆっくり治してね。${num?`（あと${restLeft()}日）`:''}`;
  if(s.stage===0)return num?`たまごの中で待ってるよ。あと<b>${s.next.kmLeft}km</b>走ったら生まれる！`:(s.mood==='happy'?'もうすぐ生まれそう！たまごがゆれてるよ':'まだたまごの中。走ると生まれるよ');
  if(s.mood==='sleep')return num?`走らない日が続いて、寝込んじゃった…。<b>${s.needKm}km</b>走ってくれたら元気になるよ`:'走らない日が続いて、寝込んじゃった…';
  if(s.mood==='fat')return num?`ごろごろしすぎて、ぽっちゃりしてきた…。<b>${s.needKm}km</b>走ったら元に戻るよ`:'ごろごろしすぎて、ぽっちゃりしてきた…';
  if(s.mood==='tired')return s.tired==='急に増やしすぎ'?'ちょっと走りすぎかも。急に増やすとケガのもと。今日は軽めか、お休みにしよう':'7日続けて走ったね。1日休むと、もっと強くなれるよ';
  if(s.mood==='happy')return '今週もいい調子！このままいこう';
  if(num&&(w.km<tg.km||w.n<tg.n))return `今週はあと<b>${Math.max(0,Math.round((tg.km-w.km)*10)/10)}km</b>・<b>${Math.max(0,tg.n-w.n)}回</b>で予定どおりだよ`;
  return 'いい感じ。次のランも待ってるね';}
function fitText(s){const f=s.fit;if(f.how==='vo2')return `VO2max ${f.now}（はじめ ${f.base}）`;if(f.how==='eff')return `心拍1拍で ${f.now.toFixed(2)}m（${f.pts>=0?'+':''}${(f.pts*3).toFixed(1)}％）`;return '心拍のあるランがまだ足りない';}
function nextText(p){const s=p.s,n=s.next;if(!n)return '完全体になったよ！（フル完走）';
  if(n.full)return p.me?`完全体まで：フルマラソンを完走する（今までの最長 ${n.longest}km）`:'完全体まで：フルマラソンを完走する';
  if(!p.me)return `次の進化（${STAGE_NAMES[s.stage+1]}）まで ${n.pct}％`;
  const parts=[];if(n.kmLeft>0)parts.push(`あと${n.kmLeft}km`);if(n.fitNeed!=null&&n.fitNow<n.fitNeed)parts.push(`体力 +${n.fitNeed}（今 ${n.fitNow>=0?'+':''}${n.fitNow}）`);
  return `次の進化（${STAGE_NAMES[s.stage+1]}）まで：${parts.join('・')||'もうすぐ'}`;}

function render(){
  $('hc-date').textContent=`${md(G.todayJST())}（${'日月火水木金土'[new Date(G.todayJST()+'T00:00:00Z').getUTCDay()]}）`;
  $('pals').innerHTML=PEOPLE.map(p=>`<button class="pal${p.key===SEL?' sel':''}" data-k="${esc(p.key)}">${drawChara({kind:p.kind,stage:p.s.stage,mood:p.s.mood,size:p.me?112:96})}<span class="tag">${esc(p.name)}</span></button>`).join('');
  document.querySelectorAll('.pal').forEach(b=>b.onclick=()=>{SEL=b.dataset.k;sv('harucchi_sel',SEL);render();});
  const p=PEOPLE.find(x=>x.key===SEL);if(!p){$('detail').innerHTML='<div class="loading">まだ誰もいません</div>';return;}
  const s=p.s,w=s.week,tg=w.target,K=CHARA_KINDS[p.kind];
  const busyOn=ld('harucchi_busy',[]).includes(G.monday(G.todayJST()));
  let h=`<div class="card2"><div class="who">${drawChara({kind:p.kind,stage:s.stage,mood:s.mood,size:96})}<div><b>${esc(p.name)}の走るっち</b><div>
      <span class="pill" style="background:#fff1e8;color:#e8590c">${STAGE_NAMES[s.stage]}</span><span class="pill" style="background:#eef3f8">${K.name}</span><span class="pill" style="background:${s.mood==='sleep'||s.mood==='fat'?'#fde8e8':s.mood==='tired'?'#fff4d6':'#e6f6ee'}">${s.rest?'おやすみ中':MOOD_NAMES[s.mood]}</span></div></div></div>
    <div class="say">${say(p)}</div></div>`;
  h+=`<div class="card2"><p class="h3">メーター</p>
    <div class="meter"><b>おなか</b><span class="icons">${icons(s.stage?s.belly:60,'🍙')}</span><span class="num">${p.me?`最後のラン ${md(s.lastRun)}`:''}</span></div>
    <div class="meter"><b>ごきげん</b><span class="icons">${icons(s.gokigen,'❤️')}</span><span class="num">${p.me?`今週 ${w.km}/${tg.km}km<br>${w.n}/${tg.n}回`:''}</span></div>
    <div class="meter"><b>進化</b><div><div class="bar"><i style="width:${s.next?s.next.pct:100}%"></i></div></div><span class="num">${s.next?s.next.pct:100}％</span></div>
    <div class="note">${esc(nextText(p))}${p.me?`<br>体力：${esc(fitText(s))}・生まれてからの合計 ${s.total}km`:''}</div>
    ${p.me?'':'<div class="note">距離や回数などの数字は、本人だけが見られます。</div>'}</div>`;
  if(p.me)h+=`<div class="card2"><p class="h3">今週の予定（${esc(tg.src)}）</p>
    <div style="font-size:15px"><b>${tg.n}回・${tg.km}km</b> を目安に走ると、ごきげんが上がります。</div>
    <div class="btns"><button class="btn${busyOn?' on':''}" id="b-busy">${busyOn?'忙しい週：ON':'今週は忙しい'}</button><button class="btn${s.rest?' on':''}" id="b-rest">${s.rest?'おやすみ：ON':'おやすみモード'}</button></div>
    <div class="note">「今週は忙しい」…今週の目安を6割・回数を1回減らします。<br>「おやすみモード」…ケガや体調不良の時に。最大2週間、おなかが減りません。</div></div>`;
  if(s.events.length)h+=`<div class="card2"><p class="h3">できごと</p>${s.events.map(e=>`<div class="ev"><span>${md(e.d)}</span><b>${esc(e.t)}</b></div>`).join('')}</div>`;
  h+=`<div class="card2"><p class="h3">見た目をえらぶ（${esc(p.name)}）</p><div class="kinds">${Object.entries(CHARA_KINDS).map(([k,c])=>`<button class="kind${k===p.kind?' on':''}" data-kind="${k}">${drawChara({kind:k,stage:Math.max(2,s.stage),mood:'normal',size:72})}<br>${c.name}</button>`).join('')}</div>
    <div class="note">${esc(K.about)}</div></div>`;
  h+=`<div class="card2"><p class="h3">育ち方のきまり</p><div class="note" style="margin-top:0;font-size:12.5px">
    🍙 <b>おなか</b>：走った距離で増えます。走らない日が2日目に入ると減りはじめ、減るとぽっちゃり→寝込みます。走れば戻ります。<br>
    ❤️ <b>ごきげん</b>：今週の予定（回数と距離）どおりに走れているか。<br>
    ✨ <b>進化</b>：たまご→あかちゃん→こども→おとなは「合計の距離」と「体力の伸び」（GarminのVO2max。ない時は心拍1拍で進む距離）がそろうと進みます。完全体はフル完走。体力が本当に落ちた時だけ1段階戻ります。<br>
    😵 <b>つかれ顔</b>：急に走る量を増やした時や、7日続けて走った時に止めてくれます。<br>
    3人は12/1に生まれました。${AT?`仲間の記録は ${esc(AT.slice(5).replace('-','/'))} に取り込み（1日1回・20時すぎ）。`:''}</div></div>`;
  $('detail').innerHTML=h;
  document.querySelectorAll('.kind').forEach(b=>b.onclick=()=>{const k=ld('harucchi_kind',{});k[p.key]=b.dataset.kind;sv('harucchi_kind',k);p.kind=b.dataset.kind;render();});
  const bb=$('b-busy');if(bb)bb.onclick=()=>{const m=G.monday(G.todayJST());let a=ld('harucchi_busy',[]);a=a.includes(m)?a.filter(x=>x!==m):[...a,m];sv('harucchi_busy',a);HC.load(false);};
  const br=$('b-rest');if(br)br.onclick=()=>{const t=G.todayJST();const r=ld('harucchi_rest',[]);const x=r[r.length-1];
    if(s.rest&&x&&!x.to){x.to=t;}else r.push({from:t});sv('harucchi_rest',r);HC.load(false);};
}
let DATA=null;
async function load(net){
  if(BUSY)return;BUSY=true;
  try{if(net||!DATA){try{DATA=await fetchAll();}catch(e){DATA=fromCache();}}build(DATA);render();}
  finally{BUSY=false;}
}
window.HC={load};
if(window.AUTH&&window.AUTH.session()){DATA=ld('harucchi_cache',null);if(DATA){build(DATA);render();}load(true);}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&window.AUTH&&window.AUTH.session())load(true);});
})();
