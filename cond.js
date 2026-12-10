// ── 体調（12/6 洋平さん「Garminの隅々のデータをどこかに置いて、毎日分析できるように」）
// データ：garmin_sync.py の wellness() の hist（日ごとの大事な数字・400日）＋睡眠（GARMIN_SLEEP）＋ラン（RUN_RECS）。
// 毎日の見立て：安静時心拍（7日平均より+5以上＝疲れ：Buchheit 2014）、HRV（7日平均より-10%以下＝回復不足：Plews ほか 2013 のHRVで練習を決める考え方）、
// ボディバッテリーの最高値（朝の回復）、睡眠（7時間・3日平均）、ストレス平均で「ポイント練習OK／軽めに／休む」を出す。
(function(){
const avg=a=>{a=a.filter(v=>v!=null&&isFinite(v));return a.length?a.reduce((p,c)=>p+c,0)/a.length:null;};
const r1=v=>v==null?'—':Math.round(v*10)/10;
function rows(){const W=window.GARMIN_WELL||{},H=W.hist||{},S=(window.GARMIN_SLEEP||{}).days||{},R=window.RUN_RECS||[];
  const km={};R.forEach(r=>{km[r.date]=(km[r.date]||0)+(+r.runDist||0);});
  const ks=[...new Set([...Object.keys(H),...Object.keys(S),...Object.keys(km)])].sort();
  return ks.map(d=>{const h=H[d]||{},s=S[d]||{};return {d,rhr:h.rhr??s.rhr??null,rhr7:h.rhr7??null,hrv:h.hrv??s.hrv??null,bbHi:h.bbHi??null,bbLo:h.bbLo??null,bbWake:h.bbWake??null,st:h.st??null,steps:h.steps??null,
    im:h.vig!=null?h.vig*2+(h.mod||0):null,kcal:h.kcal??null,sScore:s.s??null,sH:s.t?s.t/3600:null,deep:s.dp?s.dp/3600:null,rem:s.rem?s.rem/3600:null,nap:(s.nap||[]).reduce((p,n)=>p+n.t,0)/60||null,km:km[d]||0};});}
function verdict(L,t){const i=L.findIndex(x=>x.d===t);const cur=i>=0?L[i]:L[L.length-1];if(!cur)return null;const prev=L.filter(x=>x.d<cur.d).slice(-7);
  const out=[];let bad=0,warn=0;
  const bR=avg(prev.map(x=>x.rhr));if(cur.rhr!=null&&bR!=null){const df=cur.rhr-bR;if(df>=5){bad++;out.push(['×',`安静時心拍 ${cur.rhr}（7日平均 ${r1(bR)}より +${r1(df)}）：疲れが残っているサイン`]);}else if(df>=3){warn++;out.push(['△',`安静時心拍 ${cur.rhr}（7日平均より +${r1(df)}）：少し高め`]);}else out.push(['○',`安静時心拍 ${cur.rhr}（7日平均 ${r1(bR)}）：ふだんどおり`]);}
  const bH=avg(prev.map(x=>x.hrv));if(cur.hrv!=null&&bH!=null){const pc=(cur.hrv-bH)/bH*100;if(pc<=-10){bad++;out.push(['×',`HRV ${cur.hrv}（7日平均より ${r1(pc)}%）：回復が追いついていない`]);}else if(pc<=-5){warn++;out.push(['△',`HRV ${cur.hrv}（7日平均より ${r1(pc)}%）：やや低め`]);}else out.push(['○',`HRV ${cur.hrv}（7日平均 ${r1(bH)}）：回復できている`]);}
  else if(cur.hrv!=null)out.push(['・',`HRV ${cur.hrv}（比べる日がまだ少ない）`]);
  const bb=cur.bbWake??cur.bbHi;if(bb!=null){if(bb<50){bad++;out.push(['×',`ボディバッテリー ${bb}：充電が足りない`]);}else if(bb<75){warn++;out.push(['△',`ボディバッテリー ${bb}：まずまず`]);}else out.push(['○',`ボディバッテリー ${bb}：よく充電できている`]);}
  if(cur.sH!=null){const s3=avg(L.filter(x=>x.d<=cur.d).slice(-3).map(x=>x.sH));if(cur.sH<6){bad++;out.push(['×',`昨夜の睡眠 ${r1(cur.sH)}時間：短い`]);}else if(s3!=null&&s3<7){warn++;out.push(['△',`睡眠の3日平均 ${r1(s3)}時間：7時間に届いていない`]);}else out.push(['○',`昨夜の睡眠 ${r1(cur.sH)}時間`]);}
  if(cur.st!=null&&cur.st>35){warn++;out.push(['△',`ストレス平均 ${cur.st}：高め（35超）`]);}
  const go=bad>=2?['休むかジョグ20〜30分','#d32f2f']:bad===1||warn>=2?['軽めに（ポイント練習はイージーに変える）','#e08a00']:['ポイント練習OK','var(--accent)'];
  return {cur,out,go};}
function spark(L,k,label,unit,good){const v=L.map(x=>x[k]);const vs=v.filter(x=>x!=null);if(vs.length<2)return '';const W=160,H=38,lo=Math.min(...vs),hi=Math.max(...vs);
  const pts=v.map((x,i)=>x==null?null:`${(i/(v.length-1))*W},${H-3-((x-lo)/Math.max(1e-9,hi-lo))*(H-6)}`).filter(Boolean).join(' ');
  const last=vs[vs.length-1],a7=avg(vs.slice(-8,-1));const up=a7!=null&&last>a7;const c=a7==null||good===0?'var(--muted)':(good>0?up:!up)?'var(--accent)':'#e65100';
  return `<div class="rounded-xl p-2" style="background:color-mix(in srgb,var(--accent) 5%,transparent)"><div class="flex items-baseline justify-between"><span class="text-[11px] text-muted">${label}</span><b class="num text-[15px]" style="color:${c}">${r1(last)}<span class="text-[10px] font-normal">${unit}</span></b></div><svg viewBox="0 0 ${W} ${H}" class="w-full" style="height:38px"><polyline fill="none" stroke="${c}" stroke-width="1.6" points="${pts}"/></svg><div class="text-[10px] text-muted">7日平均 ${r1(a7)}</div></div>`;}
function csv(){const L=rows();const head=['日付','安静時心拍','安静時心拍7日平均','HRV','ボディバッテリー最高','ボディバッテリー最低','起きた時のボディバッテリー','ストレス平均','歩数','強い運動(分)','消費kcal','睡眠スコア','睡眠(時間)','深い睡眠(時間)','レム(時間)','昼寝(分)','ラン(km)'];
  const ks=['d','rhr','rhr7','hrv','bbHi','bbLo','bbWake','st','steps','im','kcal','sScore','sH','deep','rem','nap','km'];
  const body=L.map(x=>ks.map(k=>x[k]==null?'':typeof x[k]==='number'?Math.round(x[k]*100)/100:x[k]).join(',')).join('\n');
  const b=new Blob(['﻿'+head.join(',')+'\n'+body],{type:'text/csv'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`garmin_${today()}.csv`;document.body.appendChild(a);a.click();a.remove();}
window.condCsv=csv;window.condVerdict=()=>{try{return verdict(rows(),today());}catch(e){return null;}};
window.renderCond=async function(){const el=$('p-cond');if(!el)return;await getRecs();const t=today();const span=window.COND_SPAN||30;
  const all=rows();const L=all.filter(x=>x.d>addDays(t,-span)&&x.d<=t);const V=verdict(all.filter(x=>x.d<=t),t);
  const wk=[];const m0=mondayOf(t);for(let i=0;i<8;i++){const b=addDays(m0,-i*7),e=addDays(b,6);const w=all.filter(x=>x.d>=b&&x.d<=e);if(!w.length)continue;wk.push({b,e,rhr:avg(w.map(x=>x.rhr)),hrv:avg(w.map(x=>x.hrv)),bb:avg(w.map(x=>x.bbHi)),sH:avg(w.map(x=>x.sH)),st:avg(w.map(x=>x.st)),im:w.reduce((p,x)=>p+(x.im||0),0),km:w.reduce((p,x)=>p+(x.km||0),0)});}
  el.innerHTML=`<h2 class="h2">体調（Garmin・毎日の分析）</h2>
  ${V?`<div class="card p-4 text-[13px] leading-relaxed"><div class="flex items-baseline justify-between"><b class="text-[15px]">🩺 今日の見立て</b><span class="text-[11px] text-muted">${md(V.cur.d)}</span></div>
   <div class="mt-1 text-[17px] font-bold" style="color:${V.go[1]}">${V.go[0]}</div>
   <div class="mt-1 grid gap-0.5">${V.out.map(([m,s])=>`<div><b style="color:${m==='×'?'#d32f2f':m==='△'?'#e08a00':m==='○'?'var(--accent)':'var(--muted)'}">${m}</b> ${s}</div>`).join('')}</div>
   <div class="mt-2 text-[11px] text-muted">決まり：安静時心拍が7日平均より+5以上・HRVが-10%以下・ボディバッテリー50未満・睡眠6時間未満のうち2つで「休む」、1つで「軽めに」。</div></div>`:''}
  ${typeof wellCard==='function'?wellCard(t):''}
  <div class="flex items-center justify-between"><div class="flex gap-1.5">${[14,30,90,365].map(n=>`<button class="rounded-full px-3 py-1 text-[12px] ${n===span?'font-bold text-white':''}" style="background:${n===span?'var(--accent)':'var(--line)'}" onclick="COND_SPAN=${n};renderCond()">${n}日</button>`).join('')}</div><button class="rounded-full px-3 py-1 text-[12px]" style="background:var(--line)" onclick="condCsv()">CSVで保存</button></div>
  <div class="grid grid-cols-2 gap-2">${spark(L,'rhr','安静時心拍','拍',-1)}${spark(L,'hrv','HRV（昨夜）','ms',1)}${spark(L,'bbHi','ボディバッテリー最高','',1)}${spark(L,'st','ストレス平均','',-1)}${spark(L,'sScore','睡眠スコア','',1)}${spark(L,'sH','睡眠時間','h',1)}${spark(L,'steps','歩数','',0)}${spark(L,'im','強い運動','分',0)}${spark(L,'km','ラン','km',0)}${spark(L,'kcal','消費カロリー','kcal',0)}</div>
  ${wk.length?`<div class="card overflow-x-auto"><div class="px-4 pt-3 text-[13px] font-bold">週ごとのまとめ</div><table class="w-full text-[12px]"><thead><tr class="text-[10.5px] text-muted"><th class="px-3 py-1 text-left">週</th><th class="text-right">安静時心拍</th><th class="text-right">HRV</th><th class="text-right">BB最高</th><th class="text-right">睡眠</th><th class="text-right">ストレス</th><th class="text-right">強い運動</th><th class="px-3 text-right">ラン</th></tr></thead><tbody>${wk.map(w=>`<tr class="border-t border-line"><td class="px-3 py-1.5">${md(w.b)}〜</td><td class="num text-right">${r1(w.rhr)}</td><td class="num text-right">${r1(w.hrv)}</td><td class="num text-right">${r1(w.bb)}</td><td class="num text-right">${w.sH!=null?r1(w.sH)+'h':'—'}</td><td class="num text-right">${r1(w.st)}</td><td class="num text-right">${w.im}分</td><td class="num px-3 text-right">${r1(w.km)}km</td></tr>`).join('')}</tbody></table></div>`:''}
  <p class="text-[11px] text-muted">Garminから1時間に1回自動で取り込み、日ごとの数字を400日分ためています（さかのぼって90日分も少しずつ入れています）。「CSVで保存」でExcelやスプレッドシートでも分析できます。</p>`;};
})();
