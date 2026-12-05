// ── からだ（12/5 洋平さんの指示）：体力年齢（Garmin）・体組成（InBody）・人間ドックをまとめてプロの目で評価する
// 人間ドック・InBodyの数字は公開リポジトリに置けないので、body.enc（暗号）に入れる。解く鍵は洋平さんのログインでしか読めない行（[KEY]）。
// 判定は 日本人間ドック・予防医療学会「判定区分」2026年4月改定版（A 異常なし／B 軽度異常／C 要再検査・生活改善／D 要精密検査・治療）。
(function(){
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let BODY_DATA=null,BODY_ERR='';
async function loadBody(){
  if(BODY_DATA)return BODY_DATA;
  let enc;try{const r=await fetch('body.enc?t='+Date.now(),{cache:'no-store'});if(!r.ok)return null;enc=await r.json();}catch{return null;}
  const K=window.BODY_KEY;if(!K||!K.pkcs8){BODY_ERR='鍵がまだ読めません（ログインしてから開き直してください）';return null;}
  try{const pk=await crypto.subtle.importKey('pkcs8',b64(K.pkcs8),{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt']);
    const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},pk,b64(enc.k));
    const ak=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);
    const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(enc.iv)},ak,b64(enc.ct));
    BODY_DATA=JSON.parse(new TextDecoder().decode(pt));return BODY_DATA;}
  catch(e){BODY_ERR='暗号を解けませんでした';return null;}
}
// 判定区分（2026年4月改定）。[A,B,C] の範囲に入らなければD
const R=(lo,hi)=>v=>v>=lo&&v<=hi;
const J={
  bmi:{n:'BMI',u:'',A:[R(18.5,24.9)],C:[R(0,99)]},
  waist:{n:'腹囲',u:'cm',A:[R(0,84.9)],C:[R(0,999)]},
  sbp:{n:'血圧（上）',u:'mmHg',A:[R(0,129)],B:[R(130,139)],C:[R(140,159)]},
  dbp:{n:'血圧（下）',u:'mmHg',A:[R(0,84)],B:[R(85,89)],C:[R(90,99)]},
  hr:{n:'心拍数',u:'回/分',A:[R(45,85)],B:[R(40,44),R(86,99)]},
  tp:{n:'総たんぱく',u:'g/dL',A:[R(6.5,7.9)],B:[R(8.0,8.3)],C:[R(6.2,6.4)]},
  alb:{n:'アルブミン',u:'g/dL',A:[R(3.9,99)],B:[R(3.7,3.8)]},
  cre:{n:'クレアチニン',u:'mg/dL',A:[R(0,1.00)],B:[R(1.01,1.09)],C:[R(1.10,1.29)]},
  egfr:{n:'eGFR',u:'',A:[R(60,999)],B:[R(45,59.9)]},
  ua:{n:'尿酸',u:'mg/dL',A:[R(2.1,7.0)],B:[R(7.1,7.9)],C:[R(0,2.0),R(8.0,8.9)]},
  hdl:{n:'HDLコレステロール',u:'mg/dL',A:[R(40,999)],B:[R(30,39)]},
  nonhdl:{n:'non-HDLコレステロール',u:'mg/dL',A:[R(90,149)],B:[R(150,169)],C:[R(170,209)]},
  ldl:{n:'LDLコレステロール',u:'mg/dL',A:[R(60,119)],B:[R(120,139)],C:[R(140,179)]},
  tg:{n:'中性脂肪',u:'mg/dL',A:[R(30,149)],B:[R(150,299)],C:[R(300,499)]},
  ast:{n:'AST',u:'U/L',A:[R(0,30)],B:[R(31,35)],C:[R(36,50)]},
  alt:{n:'ALT',u:'U/L',A:[R(0,30)],B:[R(31,40)],C:[R(41,50)]},
  ggt:{n:'γ-GT',u:'U/L',A:[R(0,50)],B:[R(51,80)],C:[R(81,100)]},
  wbc:{n:'白血球',u:'×10³/µL',A:[R(3.1,8.4)],B:[R(8.5,8.9)],C:[R(9.0,9.9)]},
  hb:{n:'血色素',u:'g/dL',A:[R(13.1,16.3)],B:[R(16.4,18.0)],C:[R(12.1,13.0)]},
  plt:{n:'血小板',u:'×10⁴/µL',A:[R(14.5,32.9)],B:[R(12.3,14.4),R(33.0,39.9)],C:[R(10.0,12.2)]},
};
const ORDER=['bmi','waist','sbp','dbp','hr','fpg','a1c','ldl','hdl','nonhdl','tg','ast','alt','ggt','ua','cre','egfr','tp','alb','wbc','hb','plt'];
function judge(k,v,all){
  if(v==null||v==='')return null;
  if(k==='fpg'||k==='a1c'){const f=all.fpg,a=all.a1c;
    if(f!=null&&a!=null){if(f>=126&&a>=6.5||f<=53)return 'D';if(f>=110&&f<=125||a>=6.0)return 'C';if(f>=100&&f<=109&&a<=5.9||f<=99&&a>=5.6)return 'B';return f>=70?'A':'C';}
    if(k==='fpg')return f<=53||f>=126?'D':f>=110?'C':f>=100?'B':f>=70?'A':'C';
    return a>=6.5?'D':a>=6.0?'C':a>=5.6?'B':'A';}
  const j=J[k];if(!j)return null;for(const g of ['A','B','C'])if((j[g]||[]).some(f=>f(+v)))return g;return 'D';
}
const NAME=k=>k==='sbp'?'血圧（上・2回の平均）':k==='dbp'?'血圧（下・2回の平均）':k==='fpg'?'空腹時血糖':k==='a1c'?'HbA1c':(J[k]||{}).n||k;
const UNIT=k=>k==='fpg'?'mg/dL':k==='a1c'?'%':(J[k]||{}).u||'';
const GC={A:'var(--accent)',B:'#e08a00',C:'#e65100',D:'#d32f2f'};
const chip=g=>g?`<span class="inline-block rounded-md px-1.5 text-[11px] font-bold text-white" style="background:${GC[g[0]]}">${g}</span>`:'';
const md2=d=>`${+d.slice(5,7)}/${+d.slice(8)}`;

// Garminのフィットネス年齢（VO2max・安静時心拍・運動の量・BMIか体脂肪から出す年齢）
function garminPart(){const G=window.GARMIN_BODY;const ks=G&&G.days?Object.keys(G.days).sort():[];if(!ks.length)return {html:'',fa:null,ca:null};
  const x=G.days[ks[ks.length-1]];const fa=x.fitnessAge!=null?Math.round(x.fitnessAge*10)/10:null,ca=x.chronologicalAge??null,af=x.achievableFitnessAge!=null?Math.round(x.achievableFitnessAge*10)/10:null;
  const prev=ks.slice(0,-1).map(k=>G.days[k]).filter(d=>d.fitnessAge!=null).pop();
  const diff=fa!=null&&ca!=null?Math.round((fa-ca)*10)/10:null;
  const html=`<div class="card p-4 text-[13px]"><div class="mb-1 flex items-baseline justify-between"><b class="text-[15px]">⌚ 体力年齢（Garminのフィットネス年齢）</b><span class="text-[11px] text-muted">${md2(ks[ks.length-1])}</span></div>
   <div class="flex items-end gap-4"><div><div class="num text-[36px] font-bold leading-none" style="color:${diff!=null&&diff<=0?'var(--accent)':'#e65100'}">${fa??'—'}<span class="text-[14px]">歳</span></div>${ca!=null?`<div class="text-[12px]">実年齢 ${ca}歳 → <b style="color:${diff<=0?'var(--accent)':'#d32f2f'}">${diff<=0?Math.abs(diff)+'歳若い':diff+'歳上'}</b></div>`:''}</div>
   <div class="text-[12px] text-muted">${x.vo2?`VO2max ${x.vo2}<br>`:''}${af!=null?`目指せる年齢 ${af}歳<br>`:''}${prev&&fa!=null?`前回 ${Math.round(prev.fitnessAge*10)/10}歳`:''}</div></div>
   <div class="mt-2 text-[11.5px] text-muted">Garminのフィットネス年齢はVO2max（心肺の力）をもとに、安静時心拍・激しい運動の日数・BMI（体脂肪）で直した数字です。<b>下がる＝若くなる＝良い</b>。筋肉の量は入っていないので、筋肉はInBodyで見ます。</div></div>`;
  return {html,fa,ca,diff};}

function inbodyPart(D){const L=(D&&D.inbody||[]).slice().sort((a,b)=>a.date<b.date?-1:1);if(!L.length)return {html:'',last:null};
  const x=L[L.length-1],p=L.length>1?L[L.length-2]:null;const dl=(k,inv)=>p&&x[k]!=null&&p[k]!=null?(()=>{const d=Math.round((x[k]-p[k])*10)/10;const good=inv?d<0:d>0;return d?`<span class="text-[11px]" style="color:${good?'var(--accent)':'#d32f2f'}">${d>0?'+':''}${d}</span>`:'';})():'';
  const cell=(l,k,u,inv,note)=>x[k]!=null?`<div class="rounded-xl px-1.5 py-2 text-center" style="background:color-mix(in srgb,var(--accent) 7%,transparent)"><div class="text-[11px] text-muted">${l}</div><div class="num text-[17px] font-bold">${x[k]}<span class="text-[11px]">${u}</span></div>${note?`<div class="text-[10px] text-muted">${note}</div>`:''}${dl(k,inv)}</div>`:'';
  const html=`<div class="card p-4 text-[13px]"><div class="mb-2 flex items-baseline justify-between"><b class="text-[15px]">🧍 体組成${x.device?`（${esc(x.device)}）`:''}</b><span class="text-[11px] text-muted">${x.date}</span></div>
   ${x.type?`<div class="mb-2 text-[12.5px]">体型判定：<b style="color:var(--accent)">${esc(x.type)}</b></div>`:''}
   <div class="grid grid-cols-3 gap-2">${cell('体重','weight','kg',1)}${cell('筋肉量','mm','kg')}${cell('体脂肪率','pbf','%',1,x.pbfStd?`標準 ${x.pbfStd}%`:'')}${cell('内臓脂肪','vfl','',1,'9以下が標準')}${cell('アスリート指数','athlete','')}${cell('SMI','smi','',0,'7.0未満で筋肉が少ない')}${cell('四肢骨格筋量','asm','kg')}${cell('脚の筋肉点数','leg','点')}${cell('基礎代謝','bmr','kcal')}${cell('骨格筋量','smm','kg')}${cell('InBody点数','score','点')}${cell('体内年齢','bodyAge','歳',1)}</div>
   ${x.memo?`<div class="mt-2 text-[12px]">${esc(x.memo)}</div>`:''}</div>`;
  return {html,last:x};}

function dockPart(D){const L=(D&&D.dock||[]).slice().sort((a,b)=>a.date<b.date?1:-1);if(!L.length)return {html:'',last:null,g:null};
  const x=L[0],p=L[1];const v={...(x.v||{})};if(v.sbp1!=null&&v.sbp2!=null){v.sbp=(v.sbp1+v.sbp2)/2;v.dbp=(v.dbp1+v.dbp2)/2;}const keys=ORDER.filter(k=>v[k]!=null);const g={A:0,B:0,C:0,D:0};const gk=r=>r[0];const bad=[];
  const jd=x.jd||{};keys.forEach(k=>{const r=jd[k]||judge(k,v[k],v);if(r){g[gk(r)]++;if(r!=='A')bad.push([k,r]);}});
  const rows=keys.map(k=>{const r=jd[k]||judge(k,v[k],v);const pv=p&&p.v&&p.v[k]!=null?p.v[k]:null;return `<tr class="border-t border-line"><td class="px-3 py-1.5">${NAME(k)}</td><td class="num py-1.5 text-right font-bold">${v[k]}<span class="text-[10px] font-normal text-muted"> ${UNIT(k)}</span></td><td class="py-1.5 text-center">${chip(r)}</td><td class="num px-3 py-1.5 text-right text-muted">${pv??''}</td></tr>`;}).join('');
  const html=`<div class="card overflow-hidden text-[13px]"><div class="flex items-baseline justify-between px-4 pt-4"><b class="text-[15px]">🏥 人間ドック</b><span class="text-[11px] text-muted">${x.date}${x.place?`・${esc(x.place)}`:''}</span></div>
   <div class="flex gap-2 px-4 py-2">${['A','B','C','D'].map(k=>`<div class="flex-1 rounded-xl py-1.5 text-center" style="background:color-mix(in srgb,${GC[k]} 12%,transparent)"><div class="text-[11px] font-bold" style="color:${GC[k]}">${k}</div><div class="num text-[18px] font-bold">${g[k]}</div></div>`).join('')}</div>
   <table class="w-full text-[12.5px]"><thead><tr class="text-[11px] text-muted"><th class="px-3 py-1 text-left">項目</th><th class="py-1 text-right">値</th><th class="py-1">判定</th><th class="px-3 py-1 text-right">${p?p.date.slice(0,4)+'年':''}</th></tr></thead><tbody>${rows}</tbody></table>
   ${x.cat?`<div class="border-t border-line px-4 py-2 text-[12px]"><div class="mb-1 font-bold">病院の判定（検査ごと）${x.overall?`　総合 ${chip(x.overall)}`:''}${x.meta?`　メタボ：${esc(x.meta)}`:''}</div><div class="flex flex-wrap gap-x-3 gap-y-1">${Object.entries(x.cat).map(([n,r])=>`<span>${esc(n)} ${chip(r)}</span>`).join('')}</div></div>`:''}
   ${x.findings&&x.findings.length?`<div class="border-t border-line px-4 py-2 text-[12px]"><div class="mb-1 font-bold">所見</div>${x.findings.map(f=>`<div>・${esc(f)}</div>`).join('')}</div>`:''}
   ${x.other?`<div class="border-t border-line px-4 py-2 text-[12px]">${esc(x.other)}</div>`:''}
   ${x.pro&&x.pro.length?`<div class="border-t border-line px-4 py-2 text-[12.5px] leading-relaxed"><div class="mb-1 font-bold">🩺 プロの見方</div>${x.pro.map(f=>`<div class="mt-1">${esc(f)}</div>`).join('')}</div>`:''}
   <div class="px-4 pb-3 pt-1 text-[11px] text-muted">A 異常なし／B 軽度異常／C 要再検査・生活改善／D 要精密検査・治療（日本人間ドック・予防医療学会 判定区分 2026年4月改定）</div></div>`;
  return {html,last:x,g,bad};}

function summary(gp,ib,dk,D){const out=[];if(D&&D.verdict)out.push(`<b style="color:var(--accent)">${esc(D.verdict)}</b>`);
  if(gp.fa!=null&&gp.ca!=null)out.push(`<b>体力（心肺）</b>：フィットネス年齢 ${gp.fa}歳は実年齢より${gp.diff<=0?`<b style="color:var(--accent)">${Math.abs(gp.diff)}歳若い</b>`:`<b style="color:#d32f2f">${gp.diff}歳上</b>`}。`);
  else if(gp.fa!=null)out.push(`<b>体力（心肺）</b>：フィットネス年齢 ${gp.fa}歳。`);
  const x=ib.last;if(x){const s=[];if(x.type)s.push(`体型判定「${x.type}」`);if(x.smi!=null)s.push(`SMI ${x.smi}`);if(x.athlete!=null)s.push(`アスリート指数 ${x.athlete}`);if(x.score!=null)s.push(`InBody点数 ${x.score}点${x.score>=80?'（80点以上＝筋肉がしっかりある体）':''}`);if(x.pbf!=null)s.push(`体脂肪率 ${x.pbf}%`);if(x.vfl!=null)s.push(`内臓脂肪レベル ${x.vfl}${x.vfl<10?'（標準）':'（多め）'}`);out.push(`<b>体組成</b>：${s.join('・')}。`);}
  if(dk.last){const n=dk.bad.length;out.push(`<b>内側（${dk.last.date.slice(0,4)}年の人間ドック）</b>：${n?`A以外が${n}項目（${dk.bad.map(([k,r])=>NAME(k)+' '+r).join('・')}）`:'全部A（異常なし）'}。`);}
  return out;}

// 毎年の変化（人間ドック・体組成を年ごとに並べる）と数字のまとめ（12/5 洋平さん「数字でまとめて、毎年の変化も」）
const TREND=[['体重','c','weight','kg',-1],['体脂肪率','c','pbf','%',-1],['筋肉量','c','mm','kg',1],['SMI','c','smi','',1],['内臓脂肪','c','vfl','',-1],['アスリート指数','c','athlete','',1],['基礎代謝','c','bmr','kcal',1],
  ['腹囲','d','waist','cm',-1],['血圧（上）','d','sbp','mmHg',-1],['血圧（下）','d','dbp','mmHg',-1],['安静時心拍','d','hr','',-1],['空腹時血糖','d','fpg','mg/dL',-1],['HbA1c','d','a1c','%',-1],['LDL','d','ldl','mg/dL',-1],['HDL','d','hdl','mg/dL',1],['中性脂肪','d','tg','mg/dL',-1],['AST','d','ast','U/L',-1],['ALT','d','alt','U/L',-1],['γ-GT','d','ggt','U/L',-1],['尿酸','d','ua','mg/dL',-1],['eGFR','d','egfr','',1],['血色素','d','hb','g/dL',0]];
function dv(x){const v={...(x.v||{})};if(v.sbp1!=null&&v.sbp2!=null){v.sbp=(v.sbp1+v.sbp2)/2;v.dbp=(v.dbp1+v.dbp2)/2;}return v;}
function trendPart(D){const dock=(D&&D.dock||[]).slice().sort((a,b)=>a.date<b.date?1:-1),comp=(D&&D.inbody||[]).slice().sort((a,b)=>a.date<b.date?1:-1);
  const yrs=[...new Set([...dock,...comp].map(x=>x.date.slice(0,4)))].sort().reverse().slice(0,5);if(!yrs.length)return '';
  const at=(t,y)=>{const L=t==='d'?dock:comp;const x=L.find(z=>z.date.startsWith(y));return x?(t==='d'?dv(x):x):null;};
  const fmt=v=>v==null?'—':Math.round(v*10)/10;
  const rows=TREND.map(([n,t,k,u,good])=>{const vals=yrs.map(y=>{const x=at(t,y);return x?x[k]:null;});if(vals.every(v=>v==null))return '';
    const j=t==='d'?(()=>{const x=at('d',yrs[0]);return x&&x[k]!=null?(dock[0].jd&&dock[0].jd[k])||judge(k,x[k],x):null;})():null;
    const cells=vals.map((v,i)=>{const pv=vals[i+1];let ar='';if(v!=null&&pv!=null&&v!==pv&&good){const up=v>pv;const ok=good>0?up:!up;ar=`<span class="text-[10px]" style="color:${ok?'var(--accent)':'#d32f2f'}">${up?'▲':'▼'}${fmt(Math.abs(v-pv))}</span>`;}return `<td class="num px-2 py-1.5 text-right">${fmt(v)}${ar}</td>`;}).join('');
    return `<tr class="border-t border-line"><td class="px-3 py-1.5">${n}<span class="text-[10px] text-muted"> ${u}</span></td>${cells}<td class="py-1.5 pr-3 text-center">${chip(j)}</td></tr>`;}).join('');
  return `<div class="card overflow-x-auto text-[12.5px]"><div class="px-4 pt-4 text-[15px] font-bold">📊 数字のまとめと毎年の変化</div><div class="px-4 pb-1 text-[11px] text-muted">▲▼は前の年との差（緑＝良くなった・赤＝悪くなった）。判定は一番新しい年。</div>
   <table class="w-full"><thead><tr class="text-[11px] text-muted"><th class="px-3 py-1 text-left">項目</th>${yrs.map(y=>`<th class="px-2 py-1 text-right">${y}年</th>`).join('')}<th class="pr-3">判定</th></tr></thead><tbody>${rows}</tbody></table>
   ${yrs.length<2?'<div class="px-4 py-2 text-[11px] text-muted">来年の人間ドック・体組成を送ると、ここに年ごとの変化が並びます。</div>':''}</div>`;}

// 体力年齢を目指せる年齢へ（Garminのフィットネス年齢の中身：VO2max・激しい運動・安静時心拍・BMIか体脂肪率）
const FA_NAME={vigorousDaysAvg:['激しい運動をした日（週平均）','日'],vigorousMinutesAvg:['激しい運動の時間（週平均）','分'],rhr:['安静時心拍','拍'],bmi:['BMI',''],bodyFat:['体脂肪率','%'],vo2Max:['VO2max','']};
function goalPart(){const G=window.GARMIN_BODY;const ks=G&&G.days?Object.keys(G.days).sort():[];const x=ks.length?G.days[ks[ks.length-1]]:{};
  const af=x.achievableFitnessAge!=null?Math.round(x.achievableFitnessAge*10)/10:null,fa=x.fitnessAge!=null?Math.round(x.fitnessAge*10)/10:null;
  const comp=x.components&&typeof x.components==='object'?Object.entries(x.components):[];
  const crow=comp.map(([k,c])=>{const nm=FA_NAME[k]||[k,''];const v=c&&typeof c==='object'?c.value:c,tg=c&&typeof c==='object'?(c.targetValue??c.target):null;if(v==null)return '';const r=n=>typeof n==='number'?Math.round(n*10)/10:n;const pa=c&&c.potentialAge!=null?Math.round(c.potentialAge*10)/10:null;return `<tr class="border-t border-line"><td class="px-3 py-1.5">${nm[0]}</td><td class="num py-1.5 text-right">${r(v)}${nm[1]}</td><td class="num px-2 py-1.5 text-right font-bold" style="color:var(--accent)">${tg!=null?r(tg)+nm[1]:'—'}</td><td class="num px-3 py-1.5 text-right">${pa!=null?pa+'歳':''}</td></tr>`;}).join('');
  const tgt=af??24;
  return `<div class="card p-4 text-[12.5px] leading-relaxed"><div class="text-[15px] font-bold">🎯 体力年齢を${tgt}歳に近づける</div>
   <div class="mt-1">今 <b class="num text-[16px]">${fa??'—'}歳</b> → 目指せる年齢 <b class="num text-[16px]" style="color:var(--accent)">${tgt}歳</b>（Garminの計算）</div>
   ${crow?`<table class="mt-2 w-full text-[12.5px]"><thead><tr class="text-[11px] text-muted"><th class="px-3 text-left">中身</th><th class="text-right">今</th><th class="px-2 text-right">目標</th><th class="px-3 text-right">これだけで</th></tr></thead><tbody>${crow}</tbody></table>`:''}
   ${(()=>{const c=x.components&&x.components.rhr;const S=window.GARMIN_SLEEP;const sk=S&&S.days?Object.keys(S.days).sort():[];const sr=sk.length?S.days[sk[sk.length-1]].rhr:null;return c&&c.value>70&&sr&&sr<60?`<div class="mt-2 rounded-xl p-2 text-[12px]" style="background:color-mix(in srgb,#e65100 10%,transparent)"><b>⚠ 安静時心拍が ${c.value} になっています</b>が、睡眠中の安静時心拍は ${sr} です。時計を着けて寝始めたのが最近なので、Garminは昼間の心拍で計算していると考えられます。毎晩着けて寝ると本当の値（40台）に入れ替わり、これだけで体力年齢が大きく下がります（目標65でも ${c.potentialAge!=null?Math.round(c.potentialAge*10)/10+'歳':'下がる'}）。</div>`:'';})()}
   <div class="mt-3 font-bold">どうやって下げるか（Garminの計算のしくみから）</div>
   <div class="mt-1"><b>① 心肺の力（VO2max）を上げる</b>：フィットネス年齢の土台です。VO2maxを一番上げるのは、きつい時間を何回か入れる練習（4分きつく走って3分ゆっくり、を4回 など）。今のプランの1kmインターバル・テンポ走・10km本気走がこれに当たるので、抜かずに続けるのが一番の近道です。</div>
   <div class="mt-1"><b>② 「話せないくらい」の時間を毎週ためる</b>：Garminは激しい運動の日数・時間を見ています（Garminの説明：30分の運動の中に、話すのが難しい強さを5分以上）。LSDやジョグだけの週は、この数字が下がります。</div>
   <div class="mt-1"><b>③ BMIの代わりに体脂肪率を使ってもらう</b>：洋平さんはBMI24.5でも体脂肪率16%（筋肉が多いだけ）。BMIで計算されると不利です。Garminの体組成計（Index S2）や、Garmin Connectに体脂肪率を入れると、BMIではなく体脂肪率で見てもらえる機種があります。</div>
   <div class="mt-1"><b>④ 安静時心拍：毎晩時計を着けて寝る</b>：Garminの安静時心拍は寝ている間に一番正しく測れます。睡眠7時間以上・疲れをためない（アプリの疲れの判定）で低く保ちます。</div>
   <div class="mt-1"><b>⑤ 体重は無理に減らさない</b>：マラソン練習で自然に1〜2kg落ちる分で十分です。筋肉を落とすと飛距離にも響きます。</div>
   <div class="mt-2 text-[11px] text-muted">フィットネス年齢は1時間に1回Garminから取り込み、下がっていくのがここで見えます。</div></div>`;}

window.renderBody=async function(){const el=$('p-body');if(!el)return;await getRecs();const D=await loadBody();
  const gp=garminPart(),ib=inbodyPart(D),dk=dockPart(D);const sm=summary(gp,ib,dk,D);
  el.innerHTML=`<h2 class="h2">からだ（総合評価）</h2>
  <div class="card p-4 text-[13px] leading-relaxed"><div class="mb-1 text-[15px] font-bold">🩺 プロの目で見た今のからだ</div>${sm.length?sm.map(s=>`<div class="mt-1">${s}</div>`).join(''):'<div class="text-muted">まだ数字がありません。</div>'}
   <div class="mt-2 text-[11.5px] text-muted">「からだの年齢」は1つの数字では決まらないので、体力（心肺）・体組成（筋肉と脂肪）・内側（血液・血圧など）の3つに分けて見ます。</div></div>
  ${trendPart(D)}${gp.html}${goalPart()}${ib.html}${dk.html}
  ${D&&D.nutri&&D.nutri.length?`<div class="card p-4 text-[12.5px] leading-relaxed"><div class="mb-1 text-[15px] font-bold">🥗 栄養のサポート（検査の数字から）</div>${D.nutri.map(n=>`<div class="mt-2"><b>${esc(n.t)}</b><div>${esc(n.d)}</div>${n.src?`<div class="text-[11px] text-muted">根拠：${esc(n.src)}</div>`:''}</div>`).join('')}</div>`:''}
  ${D&&D.next&&D.next.length?`<div class="card p-4 text-[12.5px]"><div class="mb-1 font-bold">🧪 次の人間ドックで足したい検査</div>${D.next.map(n=>`<div>・${esc(n)}</div>`).join('')}</div>`:''}
  ${!ib.last||!dk.last?`<div class="card p-4 text-[12.5px] leading-relaxed"><b>写真を送ると、ここに入ります</b><div class="mt-1">${dk.last?'':'・人間ドックの結果（毎年）：全部のページの写真<br>'}${ib.last?'':'・体組成計（InBody・タニタなど）の結果用紙：1枚まるごとの写真<br>'}送ってもらった数字は暗号にして入れるので、洋平さんがログインしたこのアプリでしか見えません。</div>${BODY_ERR?`<div class="mt-1 text-[11px] text-muted">${BODY_ERR}</div>`:''}</div>`:''}`;
};
window.BODY_JUDGE=judge;
})();
