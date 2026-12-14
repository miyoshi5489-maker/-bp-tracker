// ── ランナーカード（12/9 洋平さん「Garminのデータでゲーム要素。友人と私も出るように」・グリルミーで決めた形）
// 洋平さんと仲間（西田くん・大喜多くん・岡洋平くん）を同じ物差しで比べる。物差しは「プロ基準（S＝プロ）」と「市民ランナー基準」を切り替え。
// 共通の5能力：スピード・持久力・心肺・安定感・継続力。洋平さんだけ回復力・効率も（睡眠・HRV・ピッチは本人のGarminだけ）。
// ゲーム要素：特殊能力（金・青・赤）、先週からの▲▼、週の対決（伸び＋走った日数、急増・休みなしは減点）、レベルと称号、ケガリスク。
(function(){
const fmtT=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;const P=n=>String(n).padStart(2,'0');return h?`${h}:${P(m)}:${P(x)}`:`${m}:${P(x)}`;};
const clamp=(x,a=0,b=100)=>Math.max(a,Math.min(b,x));
const lin=(v,lo,hi)=>clamp((v-lo)/(hi-lo)*100);
// 12/11 精度：坂の補正（上り1mを平地3m分。出発と戻りが同じコースで、下りで少し取り返す分を引いた値。ストラバのGAPの坂の重さから）
const UPM=3;
// ピッチは速く走るほど上がる（1km/hで約3歩/分）ので、時速12km（5'00"/km）に直してから比べる
const cadAt12=(cad,kmh)=>cad+(12-Math.max(7,Math.min(18,kmh)))*3;
const median=a=>{a=a.filter(v=>v!=null&&isFinite(v)).sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:null;};
const avg=a=>{a=a.filter(v=>v!=null&&isFinite(v));return a.length?a.reduce((p,c)=>p+c,0)/a.length:null;};
const SCALE_KEY='yohei_runner_scale';
// 物差し（S＝100点の所と0点の所）。プロ基準はプロランナーが上端、市民基準はサブスリー〜サブフォーの市民ランナーが上端。
const SC={
 pro:{label:'プロ基準',speed:[40*60,13*60+30],end:[160,35],cardio:[0.7,1.9],cont:[26],steady:[60,8],rec:[75,40],eff:[155,188]},
 cit:{label:'市民ランナー基準',speed:[40*60,18*60],end:[60,30],cardio:[0.7,1.45],cont:[20],steady:[60,15],rec:[75,48],eff:[152,180]}};
const RANKS=[[90,'S','var(--rk-s)'],[80,'A','var(--rk-a)'],[70,'B','var(--rk-b)'],[60,'C','var(--rk-c)'],[50,'D','var(--rk-d)'],[40,'E','var(--rk-e)'],[30,'F','var(--rk-f)'],[0,'G','var(--rk-f)']]; /* 12/15 評価：ライト専用の暗さだとダークで2.03:1。変数にしてライト／ダークで切り替える */
const rank=v=>RANKS.find(r=>v>=r[0]);
const AB=[['speed','スピード'],['end','持久力'],['cardio','心肺'],['steady','安定感'],['cont','継続力']];
const AB_ME=[['rec','回復力'],['eff','効率']];
function kmIn(R,a,b){return R.filter(r=>r.d>a&&r.d<=b).reduce((s,r)=>s+r.km,0);}
function daysIn(R,a,b){return new Set(R.filter(r=>r.d>a&&r.d<=b&&r.km>=1).map(r=>r.d)).size;}
// その日（t）までの記録だけで能力の元の数字を出す
function raw(R,t,me){const REC=R.rec;R=R.filter(r=>r.d<=t&&r.km>0&&r.sec>0);const y=addDays(t,-365);
  // スピード：直近1年で3km以上のランを5kmに直した一番速いタイム（リーゲル1.06）
  const c5=R.filter(r=>r.d>y&&r.km>=3&&r.sec/r.km>=170).map(r=>r.sec*Math.pow(5/r.km,1.06));const t5=c5.length?Math.min(...c5):null;
  // 持久力：直近4週の週平均km＋直近6週の一番長いラン
  const wk=kmIn(R,addDays(t,-28),t)/4;const long=Math.max(0,...R.filter(r=>r.d>addDays(t,-42)).map(r=>r.km));
  // 心肺：直近6週の3km以上のランの「心拍1拍あたりに進む距離（m）」の中央値
  const mb=R.filter(r=>r.d>addDays(t,-42)&&r.km>=3&&r.hr>90).map(r=>((r.km*1000+(r.up||0)*UPM)/(r.sec/60))/r.hr);const cardio=median(mb);const cardioN=mb.length;const upKnown=R.filter(r=>r.d>addDays(t,-42)&&r.km>=3&&r.up!=null).length;
  // 安定感：直近8週の週ごとの距離のばらつき（変動係数％、小さいほど良い）
  const wks=[...Array(8)].map((_,i)=>kmIn(R,addDays(t,-7*(i+1)),addDays(t,-7*i)));const m=avg(wks);
  // 12/11 精度：計画どおり少しずつ増やしている分はブレに数えない（8週の流れの直線を引いて、そこからのずれだけを見る）。0kmの週はそのまま大きなブレになる
  const ch=wks.slice().reverse(),xm=3.5,b1=ch.reduce((a,y,i)=>a+(i-xm)*(y-m),0)/ch.reduce((a,_,i)=>a+(i-xm)**2,0);const res=ch.map((y,i)=>y-(m+b1*(i-xm)));
  const sd=m?Math.sqrt(res.reduce((a,x)=>a+x*x,0)/res.length):null;const cv=m>0?sd/m*100:null;const zero=wks.filter(x=>x<1).length;
  // 継続力：直近28日で走った日数
  const days=daysIn(R,addDays(t,-28),t);
  const o={t5,wk,long,cardio,cardioN,upKnown,cv,zero,trend:b1,days,wks};
  if(me==='self'){/* 12/10 友だちの本人のカード：自分のGarminの睡眠（[SLEEP]）とランのピッチで回復力・効率も出す */const S=(window.FRIEND_SLEEP||{}).days||{};const ds=[...Array(7)].map((_,i)=>addDays(t,-i));
    o.rhr=avg(ds.map(d=>{const x=(S[d]||{}).rhr;return x>=35&&x<=70?x:null;}));o.sScore=avg(ds.map(d=>(S[d]||{}).s));o.sH=avg(ds.map(d=>(S[d]||{}).t?S[d].t/3600:null));
    const cr=R.filter(r=>r.d>addDays(t,-42)&&r.cad>0);o.cadRaw=cr.length?avg(cr.map(r=>r.cad)):null;o.cad=cr.length?avg(cr.map(r=>cadAt12(r.cad,r.km/(r.sec/3600)))):null;const lc=cr.filter(r=>r.km>=10);o.longCad=lc.length?avg(lc.map(r=>r.cad)):null;}
  if(!me&&REC){/* 12/11 本人が「回復力を仲間に見せる」を選んだ人だけ（7日平均） */o.rhr=REC.rhr;o.sScore=REC.s;o.sH=REC.h;o.recShared=true;}
  if(!me){/* 12/11 仲間のカードにも効率（ランの平均ピッチ・走りのデータなので見せ合ってよい）。回復力は睡眠なので本人だけ */const cr=R.filter(r=>r.d>addDays(t,-42)&&r.cad>0);if(cr.length){o.cadRaw=avg(cr.map(r=>r.cad));o.cad=avg(cr.map(r=>cadAt12(r.cad,r.km/(r.sec/3600))));}}
  if(me&&me!=='self'){const S=(window.GARMIN_SLEEP||{}).days||{},H=(window.GARMIN_WELL||{}).hist||{};const ds=[...Array(7)].map((_,i)=>addDays(t,-i));
    o.rhr=avg(ds.map(d=>{const x=(S[d]||{}).rhr??(H[d]||{}).rhr;return x>=35&&x<=70?x:null;}));/* 時計を夜つけていない日の昼の心拍（90〜130台）は外す */o.sScore=avg(ds.map(d=>(S[d]||{}).s));o.sH=avg(ds.map(d=>(S[d]||{}).t?S[d].t/3600:null));
    const D=Object.values((window.RUN_DETAIL||{}).runs||{}).filter(r=>r.d<=t&&r.d>addDays(t,-42));const segs=D.flatMap(r=>((r.s)||[]).filter(x=>x&&x[0]>0&&x[2]));const cc=c=>c<120?c*2:c;o.cadRaw=segs.length?avg(segs.map(x=>cc(x[2]))):null;o.cad=segs.length?avg(segs.map(x=>cadAt12(cc(x[2]),360/x[0]))):null;
    const lsd=D.filter(r=>r.km>=10);o.longCad=lsd.length?avg(lsd.flatMap(r=>((r.s)||[]).filter(x=>x&&x[2]).map(x=>x[2]<120?x[2]*2:x[2]))):null;}
  return o;}
function score(o,s,me){const S=SC[s];const v={};
  v.speed=o.t5?lin(5000/o.t5,5000/S.speed[0],5000/S.speed[1]):0;
  v.end=clamp(0.6*Math.min(1,o.wk/S.end[0])*100+0.4*Math.min(1,o.long/S.end[1])*100);
  v.cardio=o.cardio?lin(o.cardio,S.cardio[0],S.cardio[1]):0;
  v.steady=o.cv!=null&&o.wk>0?lin(o.cv,S.steady[0],S.steady[1]):0;
  v.cont=clamp(o.days/S.cont[0]*100);
  if(me||o.recShared){const parts=[];if(o.rhr)parts.push(lin(o.rhr,S.rec[0],S.rec[1]));if(o.sScore)parts.push(clamp(o.sScore));if(o.sH)parts.push(lin(o.sH,5,8));v.rec=parts.length?avg(parts):null;v._recN=parts.length;v.eff=o.cad?lin(o.cad,S.eff[0],S.eff[1]):null;}
  if(!me&&o.cad)v.eff=lin(o.cad,S.eff[0],S.eff[1]);
  Object.keys(v).forEach(k=>{if(v[k]!=null)v[k]=Math.round(v[k]*10)/10;});v.total=Math.round(avg(AB.map(([k])=>v[k]))*10)/10;return v;}
// 特殊能力（記録から自動で付く）
function skills(R,t,o,me){const out=[];const add=(c,n,why)=>out.push({c,n,why});R=R.filter(r=>r.d<=t);
  const wkDays=[0,1,2,3].map(i=>daysIn(R,addDays(t,-7*(i+1)),addDays(t,-7*i)));
  if(wkDays.every(d=>d>=5))add('gold','鉄人','4週続けて週5日以上走った');
  if(o.long>=30)add('gold','距離の鬼','6週以内に30km以上を走った');
  if(o.cardio>=1.4)add('gold','鉄の心臓','心拍1拍あたり1.4m以上進む（心肺が強い）');
  if(o.t5&&o.t5<20*60)add('gold','韋駄天','5km換算20分切り');
  else if(o.t5&&o.t5<22*60)add('blue','スピードスター','5km換算22分切り');
  if(o.long>=20&&o.long<30)add('blue','ロング巧者','6週以内に20km以上を走った');
  if(o.cv!=null&&o.cv<15&&o.wk>=15)add('blue','安定走','8週の週の距離のブレが15％未満');
  const w=o.wks;if(w[0]>w[1]&&w[1]>w[2]&&w[2]>w[3]&&w[0]<=avg(w.slice(1,5))*1.3)add('blue','積み上げ型','4週続けて週の距離が少しずつ増えた');
  if(me&&o.cadRaw>=175)add('blue','回転型','ピッチ平均175以上');
  if(me){const D=Object.values((window.RUN_DETAIL||{}).runs||{}).filter(r=>r.d<=t).sort((a,b)=>a.d<b.d?1:-1)[0];if(D&&(D.s||[]).length>=40){const h=Math.floor(D.s.length/2);const a=D.s.slice(0,h).reduce((s,x)=>s+x[0],0),b=D.s.slice(h,h*2).reduce((s,x)=>s+x[0],0);if(b<a)add('blue','後半型','最新のランで後半の方が速い');}}
  const acwr=riskBase(R,t).acwr;if(acwr>1.3)add('red','急増注意','直近7日の距離が4週平均の1.3倍を超えた');
  if(noRest(R,t)>=7)add('red','休みなし',`${noRest(R,t)}日続けて走っている`);
  if(me&&o.sH&&o.sH<6.5)add('red','睡眠不足',`7日平均の睡眠 ${o.sH.toFixed(1)}時間`);
  if(me&&o.longCad&&o.longCad<172)add('red','ひざ注意','長めのランでピッチが172未満（左ひざに負担がかかりやすい）');
  if(daysIn(R,addDays(t,-14),t)<=2)add('red','サボり気味','14日で走ったのが2日以下');
  return out;}
function noRest(R,t){let n=0;const s=new Set(R.filter(r=>r.km>=1).map(r=>r.d));for(let i=0;i<30;i++){if(s.has(addDays(t,-i)))n++;else break;}return n;}
function riskBase(R,t){const a=kmIn(R,addDays(t,-7),t),c=kmIn(R,addDays(t,-28),t)/4;return {acwr:c>0?a/c:0};}
// ケガリスク（％）：急な増え方（ガベットの急性/慢性比）＋休みなし＋睡眠（洋平さん）
function injury(R,t,o,me){const {acwr}=riskBase(R,t);let p=acwr<0.8?10:acwr<=1.3?15:acwr<=1.5?35:60;const nr=noRest(R,t);if(nr>=6)p+=15;if(me&&o.sH&&o.sH<6.5)p+=10;if(me&&o.longCad&&o.longCad<172)p+=5;p=Math.min(90,p);
  return {p,label:p>=60?'危険':p>=35?'高め':p>=20?'ふつう':'低い',color:p>=60?'var(--warn)':p>=35?'var(--warn2)':'var(--accent)'};}
// レベルと称号：直近365日の距離50kmで1レベル。称号は予想タイム（みよトレの予想の式）から
function level(R,t){const km=kmIn(R,addDays(t,-365),t);const lv=Math.floor(km/50)+1;const p=window.RUNPRED?window.RUNPRED(R.filter(r=>r.d<=t),t).pro:null;
  const title=!p?'見習いランナー':p<3*3600?'サブスリーランナー':p<3.5*3600?'サブ3.5ランナー':p<4*3600?'サブフォー候補':p<4.5*3600?'フルマラソン完走者':'挑戦者';
  return {lv,next:50-(km%50),title,km};}
// 週の対決：月〜日。能力の伸び（共通5つの▲の合計、▼は数えない）＋走った日数×3。急増は−10、休みなし7日以上は−5
function battle(P,t,s){const mon=mondayOf(t);const prev=addDays(mon,-1);
  return P.map(p=>{const now=score(raw(p.R,t,p.me),s,p.me),before=score(raw(p.R,prev,p.me),s,p.me);const up=AB.reduce((x,[k])=>x+Math.max(0,now[k]-before[k]),0);
    const days=daysIn(p.R,addDays(mon,-1),t);const upOk=days>0?up:0;/* 走っていない週は伸びを数えない */const {acwr}=riskBase(p.R,t);const pen=(acwr>1.3?10:0)+(noRest(p.R,t)>=7?5:0);
    return {name:p.name,up:Math.round(upOk*10)/10,days,pen,pt:Math.round((upOk+days*3-pen)*10)/10};}).sort((a,b)=>b.pt-a.pt);}
function people(){const upOf=n=>{const m=String(n||'').match(/上り\s*(\d+)m/);return m?+m[1]:null;};
  const me={key:'me',name:'洋平さん',me:true,R:(window.RUN_RECS||[]).map(r=>({d:r.date,km:+r.runDist||0,sec:+r.runTime||0,hr:+r.runHr||0,up:upOf(r.note)}))};
  const FL=window.runningFriends ? window.runningFriends() : window.RUN_FRIENDS_LIVE;const NM={'西田勇貴':'西田くん','大喜多佑介':'大喜多くん','岡洋平':'岡洋平くん'};const nmOf=n=>NM[n]||NM[String(n||'').replace(/\s/g,'')]||n;
  const FR=((window.FRIEND_REC||{}).people)||[];const recOf=p=>p.self?null:(p.rec||(FR.find(x=>x.gname===p.name||x.name===p.name)||{}).rec||null);
  const fr=FL&&FL.people?FL.people.filter(p=>!p.me).map(p=>{const R=(p.runs||[]).map(r=>({d:r.d,km:+r.km||0,sec:+r.sec||0,hr:+r.hr||0,cad:+r.cad||0,up:r.up!=null?+r.up:null}));R.rec=recOf(p);return {key:p.name,name:nmOf(p.name),me:p.self?'self':false,R};}):[];
  return window.FRIEND_MODE?fr:[me,...fr];} /* 仲間のページ（friend.html）では本人だけ */
function radar(v,keys,col){const N=keys.length,cx=110,cy=100,r=72;const pt=(i,s)=>{const a=-Math.PI/2+i*2*Math.PI/N;return [cx+Math.cos(a)*r*s,cy+Math.sin(a)*r*s];};
  const grid=[.33,.66,1].map(s=>`<polygon points="${keys.map((_,i)=>pt(i,s).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`).join('');
  const shape=keys.map(([k],i)=>pt(i,Math.max(.03,(v[k]||0)/100)).join(',')).join(' ');
  const lab=keys.map(([k,n],i)=>{const [x,y]=pt(i,1.25);return `<text x="${x}" y="${y+4}" font-size="10.5" text-anchor="middle" fill="var(--muted)">${n}</text>`;}).join('');
  return `<svg viewBox="0 0 220 200" class="mx-auto w-full" style="max-width:240px">${grid}<polygon points="${shape}" fill="${col}" fill-opacity=".25" stroke="${col}" stroke-width="2"/>${lab}</svg>`;}
const CHIP={gold:['金特','#b8860b','#fff4cc'],blue:['青特','#1e6fd9','#e3efff'],red:['赤特','#d32f2f','#fde8e8']};
function card(p,t,s){const o=raw(p.R,t,p.me),v=score(o,s,p.me),b=score(raw(p.R,addDays(t,-7),p.me),s,p.me);const keys=p.me?[...AB,...AB_ME]:[...AB,...(v.rec!=null?[['rec','回復力']]:[]),...(v.eff!=null?[['eff','効率']]:[])];const rk=rank(v.total);
  const sk=skills(p.R,t,o,p.me),inj=injury(p.R,t,o,p.me),lv=level(p.R,t);const fmt=x=>x==null?'—':x.toFixed(1);
  const why={speed:o.t5?`5km換算 ${fmtT(o.t5)}（直近1年で一番速いラン）`:'3km以上のランがない',end:`週平均 ${o.wk.toFixed(1)}km・最長 ${o.long.toFixed(1)}km`,cardio:o.cardio?`1拍あたり ${o.cardio.toFixed(2)}m（6週の3km以上 ${o.cardioN}本の真ん中・${o.upKnown?'上りを補正':'上りの記録なし'}）`:'心拍のあるランがない',
    steady:o.cv!=null?`8週の週の距離の波 ${o.cv.toFixed(0)}％（増やしている流れは除く${o.zero?`・走らなかった週 ${o.zero}`:''}）`:'—',cont:`28日で ${o.days}日`,rec:`安静時心拍 ${o.rhr?Math.round(o.rhr):'—'}・睡眠スコア ${o.sScore?Math.round(o.sScore):'—'}・睡眠 ${o.sH?o.sH.toFixed(1)+'時間':'—'}（7日平均）`,eff:o.cad?`ピッチ ${Math.round(o.cadRaw)}（速さをそろえると ${Math.round(o.cad)}：5'00"/kmで走った時の見込み）`:'—'};
  return `<div class="card p-4"><div class="flex items-start justify-between gap-2"><div><div class="text-[10.5px] tracking-widest text-muted">RUNNER CARD</div><b class="text-[18px]">${esc(p.name)}</b>
     <div class="mt-0.5 text-[12px]"><b>Lv.${lv.lv}</b> ${lv.title} <span class="text-muted">（次まで${lv.next.toFixed(0)}km）</span></div></div>
     <div class="text-right"><div class="text-[10.5px] text-muted">総合</div><b class="num" style="font-size:34px;color:${rk[2]}">${rk[1]}</b><b class="num text-[20px]"> ${fmt(v.total)}</b></div></div>
    <div class="mt-1 flex flex-wrap gap-1.5"><span class="rounded-full px-2 py-0.5 text-[11.5px] font-bold" style="color:${inj.color};background:color-mix(in srgb,${inj.color} 12%,transparent)">ケガリスク ${inj.p}％（${inj.label}）</span></div>
    ${radar(v,keys,'#9acd32')}
    <div class="grid gap-1.5">${keys.map(([k,n])=>{if(v[k]==null)return '';const r=rank(v[k]);const d=b[k]==null||(k==='rec'&&v._recN!==b._recN)?0:Math.round((v[k]-b[k])*10)/10;/* 先週と材料がそろわない時は▲▼を出さない */
      return `<div class="flex items-center gap-2"><b class="w-5 text-center text-[17px]" style="color:${r[2]}">${r[1]}</b><div class="flex-1"><div class="flex justify-between text-[13px]"><b>${n}</b><span class="num">${fmt(v[k])}${d?` <span style="color:${d>0?'var(--accent)':'#d32f2f'};font-size:11px">${d>0?'▲':'▼'}${Math.abs(d).toFixed(1)}</span>`:''}</span></div>
       <div class="h-2 rounded-full" style="background:var(--line)"><div class="h-2 rounded-full" style="width:${v[k]}%;background:#9acd32"></div></div><div class="text-[10.5px] text-muted">${why[k]}</div></div></div>`;}).join('')}</div>
    <div class="mt-3"><div class="text-[12px] font-bold">特殊能力</div>${sk.length?`<div class="mt-1 flex flex-wrap gap-1.5">${sk.map(x=>{const c=CHIP[x.c];return `<span class="rounded-full px-2.5 py-1 text-[12px] font-bold" style="color:${c[1]};background:${c[2]};border:1.5px solid ${c[1]}" title="${x.why}"><span class="text-[10px]">${c[0]}</span> ${x.n}</span>`;}).join('')}</div><div class="mt-1 grid gap-0.5 text-[10.5px] text-muted">${sk.map(x=>`<div>${x.n}：${x.why}</div>`).join('')}</div>`:'<div class="text-[11px] text-muted">まだありません</div>'}</div></div>`;}
function getScale(){let s='cit';try{s=localStorage.getItem(SCALE_KEY)||'cit';}catch{}return s;}
/* 仲間のカードの中に、押したら出す（12/8 洋平さんの指示） */
window.RCARD_OPEN=window.RCARD_OPEN||{};
window.runnerToggle=function(k){RCARD_OPEN[k]=!RCARD_OPEN[k];renderRunStats();};
window.runnerButton=function(key,t){const P=people();const p=P.find(x=>x.key===key);if(!p||!p.R.length)return '';const s=getScale();
  const v=score(raw(p.R,t,p.me),s,p.me),rk=rank(v.total),lv=level(p.R,t);const B=battle(P,t,s);const pl=B.findIndex(x=>x.name===p.name)+1;const open=RCARD_OPEN[key];
  return `<button class="mt-2 flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[12.5px]" style="background:color-mix(in srgb,#9acd32 14%,transparent);border:1px solid #9acd32" onclick="runnerToggle('${esc(key)}')"><span>🎮 <b>ランナーカード</b> <b style="color:${rk[2]}">${rk[1]}</b> ${v.total.toFixed(1)}・Lv.${lv.lv}・対決${pl}位</span><span class="text-muted">${open?'▲閉じる':'▼タップ'}</span></button>${open?runnerCardFor(key,t):''}`;};
// 12/11 洋平さん「各項目の基準をカードを開いた時に見えるように」：今の物差しの0点と100点（S）、今の値を表で出す
function criteria(p,t,s){const S=SC[s],o=raw(p.R,t,p.me),v=score(o,s,p.me);const mm=x=>fmtT(x);const r1=x=>x==null?'—':(Math.round(x*10)/10).toString();
  const rows=[['speed','スピード','直近1年で3km以上の一番速いランを、5kmのタイムに直す',mm(S.speed[0]),mm(S.speed[1]),o.t5?mm(o.t5):'—'],
   ['end','持久力','直近4週の週平均km（6割）＋6週で一番長いラン（4割）','0km',`週${S.end[0]}km・最長${S.end[1]}km`,`週${r1(o.wk)}km・最長${r1(o.long)}km`],
   ['cardio','心肺','心拍1拍で進む距離（上り1mを平地3m分に補正・6週の3km以上の真ん中）',`${S.cardio[0]}m`,`${S.cardio[1]}m`,o.cardio?o.cardio.toFixed(2)+'m':'—'],
   ['steady','安定感','8週の週の距離の波（計画どおり増やす分は除く。小さいほど良い）',`${S.steady[0]}%`,`${S.steady[1]}%`,o.cv!=null?Math.round(o.cv)+'%':'—'],
   ['cont','継続力','28日で走った日数','0日',`${S.cont[0]}日`,`${o.days}日`]];
  const effRow=['eff','効率','ピッチを5\'00"/kmの速さにそろえた値（1km/hで3歩/分）',`${S.eff[0]}`,`${S.eff[1]}`,o.cad?`${Math.round(o.cad)}（実際${Math.round(o.cadRaw)}）`:'—'];
  if(!p.me&&o.recShared)rows.push(['rec','回復力','安静時心拍・睡眠スコア・睡眠時間（7日平均）の平均（本人が見せると選んだ時だけ）',`心拍${S.rec[0]}・スコア0・5時間`,`心拍${S.rec[1]}・スコア100・8時間`,`心拍${o.rhr?Math.round(o.rhr):'—'}・${o.sScore?Math.round(o.sScore):'—'}・${o.sH?o.sH.toFixed(1)+'時間':'—'}`]);
  if(!p.me&&o.cad)rows.push(effRow);
  if(p.me)rows.push(['rec','回復力','安静時心拍・睡眠スコア・睡眠時間（7日平均）の平均',`心拍${S.rec[0]}・スコア0・5時間`,`心拍${S.rec[1]}・スコア100・8時間`,`心拍${o.rhr?Math.round(o.rhr):'—'}・${o.sScore?Math.round(o.sScore):'—'}・${o.sH?o.sH.toFixed(1)+'時間':'—'}`],
   ['eff','効率','ピッチを5\'00"/kmの速さにそろえた値（1km/hで3歩/分）',`${S.eff[0]}`,`${S.eff[1]}`,o.cad?`${Math.round(o.cad)}（実際${Math.round(o.cadRaw)}）`:'—']);
  return `<details class="card p-3" open><summary class="flex min-h-[44px] cursor-pointer list-none items-center text-[13px] font-bold">📏 各項目の基準（${S.label}）</summary>
   ${/* 12/15 評価：4列の表は390pxだと1列70pxで、どの行も3行に折れていた。1項目1ブロックの縦並びに */''}
   ${rows.filter(r=>v[r[0]]!=null||r[0]==='rec').map(r=>`<div class="border-t border-line py-2"><b class="text-[12.5px]">${r[1]}</b>
     <div class="text-[11px] leading-snug text-muted">${r[2]}</div>
     <div class="num mt-0.5 text-[11.5px]"><span class="text-muted">0点</span> ${r[3]}　<span class="text-muted">100点</span> ${r[4]}　<span class="text-muted">今</span> <b>${r[5]}</b></div></div>`).join('')}
   <div class="mt-1 text-[10.5px] text-muted">0点と100点の間を、そのまま点数にしています。90点以上S・80点A・70点B・60点C・50点D・40点E・30点F・それ未満G。総合は共通の5項目（スピード〜継続力）の平均（3人を同じ条件で比べるため）。</div></details>`;}
function runnerCardFor(key,t){const P=people();const p=P.find(x=>x.key===key);if(!p)return '';const s=getScale();
  const B=battle(P,t,s);const mvp=battle(P,addDays(mondayOf(t),-1),s)[0];
  const btn=k=>`<button ${k===s?'data-on':''} class="pill ${k===s?'text-surface':''}" style="background:${k===s?'var(--accent)':'var(--line)'}" onclick="try{localStorage.setItem('${SCALE_KEY}','${k}')}catch{};(window.RUNNER_RERENDER||window.renderRunStats)()">${SC[k].label}</button>`;
  return `<div class="mt-2 grid gap-2" data-swgroup><div class="flex items-center justify-between"><span class="text-[11px] text-muted">物差し</span><div class="flex gap-1" data-swbtns>${btn('cit')}${btn('pro')}</div></div>
   ${card(p,t,s)}
   ${criteria(p,t,s)}
   <div class="card p-3"><div class="flex items-baseline justify-between"><b class="text-[13px]">⚔️ 今週の対決（${md(mondayOf(t))}〜）</b>${mvp?`<span class="text-[11px] text-muted">先週のMVP：${esc(mvp.name)}</span>`:''}</div>
    <table class="mt-1 w-full text-[12px]"><tr class="text-[10.5px] text-muted"><td></td><td class="text-right">伸び</td><td class="text-right">走った日</td><td class="text-right">減点</td><td class="text-right">pt</td></tr>
    ${B.map((x,i)=>`<tr class="border-t border-line ${x.name===p.name?'font-bold':''}"><td class="py-1">${['🥇','🥈','🥉'][i]||''} ${esc(x.name)}</td><td class="num text-right">▲${x.up.toFixed(1)}</td><td class="num text-right">${x.days}日</td><td class="num text-right" style="color:${x.pen?'#d32f2f':'inherit'}">${x.pen?'−'+x.pen:'0'}</td><td class="num text-right">${x.pt.toFixed(1)}</td></tr>`).join('')}</table>
    <div class="mt-1 text-[10.5px] text-muted">ポイント＝能力の伸び（共通5つの先週からの▲の合計。その週に走った人だけ）＋走った日数×3。走る量が急に増えた（7日の距離が4週平均の1.3倍超）と−10、休みなし7日以上で−5。</div></div>
   <div class="text-[10.5px] text-muted">${s==='pro'?'プロランナーが上端（S）。市民ランナーはD〜Fが普通です。':'市民ランナーの上位（5km 18分・週60km・28日で20日）が上端（S）。'} スピード＝直近1年の一番速いラン（3km以上）を5kmに直したタイム、持久力＝週平均km（6割）と6週の最長（4割）、心肺＝心拍1拍で進む距離（上り1mを平地3m分として補正）、安定感＝8週の週の距離の波（計画どおり増やしている分は除く）、継続力＝28日で走った日数。${p.me==='self'?'回復力（安静時心拍・睡眠）と効率（ピッチを5\'00"/kmの速さにそろえた値）は自分のカードだけ（仲間には出ません）。':p.me?'回復力（安静時心拍・睡眠）と効率（ピッチを5\'00"/kmの速さにそろえた値）は洋平さんだけ。':''}3人とも同級生（31歳）なので年齢の補正はなし。</div></div>`;}
window.runnerCardFor=runnerCardFor;
})();

// 12/12 洋平さん：友だちのページ（app.js のスワイプがない所）でも、カードを左右にスワイプで物差しを切り替える
(function(){if(typeof document==='undefined')return;setTimeout(()=>{if(window.__swipeMain)return;let x0=0,y0=0,t0=0,g=null;
 document.addEventListener('touchstart',e=>{if(e.touches.length!==1){g=null;return;}const t=e.touches[0];x0=t.clientX;y0=t.clientY;t0=Date.now();g=e.target.closest&&e.target.closest('[data-swgroup]');if(e.target.closest&&e.target.closest('button,[data-noswipe]'))g=null;},{passive:true});
 document.addEventListener('touchend',e=>{if(!g)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;const G=g;g=null;if(Date.now()-t0>600||Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*0.6)return;
  const bs=[...G.querySelectorAll('[data-swbtns] button')];const i=bs.findIndex(b=>b.dataset.on!=null);const j=i+(dx<0?1:-1);if(i>=0&&j>=0&&j<bs.length)bs[j].click();},{passive:true});},0);})();
