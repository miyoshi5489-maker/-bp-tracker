// ── ランの中身（12/6 洋平さん「1kmごとより、1kmの中の上がり下がりも細かく評価して」）
// garmin_sync.py の details() が100mごとに [かかった秒, 平均心拍, ピッチ, 終わりの高さ] を入れる → window.RUN_DETAIL
// 評価の決まり：ペースのばらつき（100mごとの変動係数）、心拍のずれ（前半と後半のペース÷心拍の差：フリールの「5%以内なら有酸素の土台OK」）、
// 坂（その100mで2m以上上る・下る）と合わせて「上りで遅い＝正常／平らで遅い＝疲れか集中切れ」を分ける。
(function(){
const P=s=>{if(!s||!isFinite(s))return '—';s=Math.round(s);return `${Math.floor(s/60)}'${String(s%60).padStart(2,'0')}"`;};
const avg=a=>a.length?a.reduce((p,c)=>p+c,0)/a.length:0;
const sd=a=>{const m=avg(a);return Math.sqrt(avg(a.map(x=>(x-m)**2)));};
function analyze(R){const S=(((R||{}).s)||[]).filter(x=>x&&x[0]>0);const n=S.length;if(n<5)return null;
  const pace=S.map(x=>x[0]*10);// 1kmあたりの秒
  const hr=S.map(x=>x[1]).filter(Boolean),cadRaw=S.map(x=>x[2]).filter(Boolean),cad=cadRaw.map(c=>c<120?c*2:c);
  const el=S.map(x=>x[3]);const dEl=S.map((x,i)=>i&&x[3]!=null&&S[i-1][3]!=null?x[3]-S[i-1][3]:0);
  const med=[...pace].sort((a,b)=>a-b)[Math.floor(n/2)];const stop=pace.map(p=>p>med*1.8);// 信号待ち・止まった100m（中央値の1.8倍より遅い）は評価から外す
  const body=pace.slice(2).filter((p,i)=>!stop[i+2]);const cv=body.length?sd(body)/avg(body)*100:0;const nStop=stop.filter(Boolean).length;
  const half=Math.floor(n/2);const ef=(a,b)=>{const ix=[...Array(Math.max(0,b-a)).keys()].map(i=>i+a).filter(i=>!stop[i]);const p=avg(ix.map(i=>pace[i])),h=avg(ix.map(i=>S[i][1]).filter(Boolean));return p&&h?(1000/p)/h:null;};
  const e1=ef(2,half),e2=ef(half,n);const dec=e1&&e2?(e1-e2)/e1*100:null;
  const t1=S.slice(0,half).reduce((p,x)=>p+x[0],0),t2=S.slice(half,half*2).reduce((p,x)=>p+x[0],0);
  const kms=[];for(let k=0;k*10<n;k++){const seg=S.slice(k*10,k*10+10);if(seg.length<5)break;const ps=seg.map(x=>x[0]*10);const pk=avg(ps);
    const up=seg.reduce((p,x,i)=>p+Math.max(0,dEl[k*10+i]),0),dn=seg.reduce((p,x,i)=>p+Math.min(0,dEl[k*10+i]),0);
    const fast=Math.min(...ps),slow=Math.max(...ps);const fi=ps.indexOf(fast),si=ps.indexOf(slow);
    const slowUp=dEl[k*10+si]>=2,fastDown=dEl[k*10+fi]<=-2;
    const notes=[];if(slow-fast>=40)notes.push(`中の差が大きい（${P(fast)}〜${P(slow)}）`);
    if(slow-pk>=25)notes.push(slowUp?`${si*100+100}m地点で上りで落ちた（正常）`:`${si*100+100}m地点で平らなのに落ちた`);
    if(pk-fast>=25)notes.push(fastDown?`${fi*100+100}m地点は下りで速い`:`${fi*100+100}m地点で上げた`);
    kms.push({k:k+1,len:seg.length/10,pace:pk,hr:Math.round(avg(seg.map(x=>x[1]).filter(Boolean)))||null,cad:Math.round(avg(seg.map(x=>x[2]).filter(Boolean).map(c=>c<120?c*2:c)))||null,up:Math.round(up),dn:Math.round(dn),fast,slow,notes});}
  return {S,n,pace,hr,cad,el,dEl,cv,dec,t1,t2,kms,nStop,avgP:avg(pace),avgH:Math.round(avg(hr))||null,avgC:Math.round(avg(cad))||null};}
function chart(A){const W=358,H=150,pad=4,n=A.n;const ps=A.pace;const lo=Math.min(...ps),hi=Math.max(...ps.slice(1))||lo+1;const bw=(W-pad*2)/n;
  const ey=A.el.filter(v=>v!=null);const emin=Math.min(...ey),emax=Math.max(...ey);
  const elev=ey.length>1?`<path d="M${pad},${H} ${A.el.map((v,i)=>v==null?'':`L${pad+i*bw+bw/2},${H-8-((v-emin)/Math.max(1,emax-emin))*40}`).join(' ')} L${W-pad},${H} Z" fill="var(--line)" opacity=".6"/>`:'';
  const bars=ps.map((p,i)=>{const r=(hi-p)/Math.max(1,hi-lo);const h=20+r*80;const c=p<A.avgP*0.96?'var(--accent)':p>A.avgP*1.04?'#e65100':'#90a4ae';return `<rect x="${pad+i*bw+0.5}" y="${H-12-h}" width="${Math.max(1,bw-1)}" height="${h}" rx="1" fill="${c}" opacity=".85"/>`;}).join('');
  const hrs=A.S.map(x=>x[1]);const hl=hrs.filter(Boolean);const hmin=Math.min(...hl),hmax=Math.max(...hl);
  const hrLine=hl.length?`<polyline fill="none" stroke="var(--warn)" stroke-width="1.6" points="${hrs.map((v,i)=>v?`${pad+i*bw+bw/2},${8+(1-(v-hmin)/Math.max(1,hmax-hmin))*40}`:'').filter(Boolean).join(' ')}"/>`:'';
  const grid=A.kms.map((k,i)=>`${k.len>=1&&(i+1)*10<n?`<line x1="${pad+(i+1)*10*bw}" y1="0" x2="${pad+(i+1)*10*bw}" y2="${H}" stroke="var(--muted)" stroke-opacity=".5" stroke-dasharray="2 3"/>`:''}<text x="${pad+(i*10+Math.min(10,k.len*10)/2)*bw}" y="${H-1}" font-size="9" text-anchor="middle" fill="var(--muted)">${k.len<1?'〜'+(i+k.len).toFixed(1):(i+1)}km</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="w-full" style="height:auto">${elev}${grid}${bars}${hrLine}</svg>
   <div class="flex flex-wrap gap-3 text-[10.5px] text-muted"><span><i class="inline-block h-2 w-2 rounded-sm" style="background:var(--accent)"></i> 平均より速い100m</span><span><i class="inline-block h-2 w-2 rounded-sm" style="background:#e65100"></i> 遅い100m</span><span style="color:var(--warn)">― 心拍</span><span>灰色の山＝高さ</span></div>`;}
function verdict(A){const out=[];
  out.push(A.cv<5?`<b style="color:var(--accent)">ペースはとても安定</b>（100mごとのばらつき ${A.cv.toFixed(1)}%）`:A.cv<10?`<b>ペースはふつう</b>（ばらつき ${A.cv.toFixed(1)}%。5%以内が目標）`:`<b style="color:#e65100">ペースの上がり下がりが大きい</b>（ばらつき ${A.cv.toFixed(1)}%。坂か、途中で上げ下げした分）`);
  if(A.nStop)out.push(`止まった・とても遅い100mが${A.nStop}か所（信号待ちなど）。評価からは外しています`);
  if(A.dec!=null&&A.cv>=12)out.push(`心拍のずれ ${A.dec.toFixed(1)}%：途中でペースを上げ下げしたランなので参考まで（一定ペースのランで見る数字）`);
  else if(A.dec!=null&&A.t1&&A.t2&&A.t2<A.t1*0.97)out.push(`心拍のずれ ${A.dec.toFixed(1)}%：後半にペースを上げた（ビルドアップ）ので、心拍が上がるのは当たり前。疲れの目安には使わない`);
  else if(A.dec!=null)out.push(A.dec<=5?`<b style="color:var(--accent)">心拍のずれ ${A.dec.toFixed(1)}%</b>：後半もペースと心拍の関係が崩れていない（5%以内＝有酸素の土台OK）`:`<b style="color:#e65100">心拍のずれ ${A.dec.toFixed(1)}%</b>：後半、同じ心拍で遅くなった（5%超）。疲れ・暑さ・水分不足のサイン`);
  const sp=A.t2-A.t1;if(A.n>=20)out.push(sp<0?`後半が ${Math.round(-sp)}秒 速い（ネガティブスプリット）`:`後半が ${Math.round(sp)}秒 遅い`);
  if(A.avgC)out.push(`ピッチ 平均${A.avgC}歩/分${A.avgC<172?'<b class="text-warn">（172を割っています。ひざ（お皿の上）対策は172以上）</b>':'（172以上・ひざ対策の目安をクリア）'}`);
  return out;}
/* ランごとの評価（洋平さんが「読み取って評価も入れて」と言ったラン）。日付ごと */
window.RUN_NOTES={
  '2026-12-17':['12/17 10km本気走リベンジ 49分34秒（50分切り）','大雨の中、リングロード（いつもの平谷川とは違うコース。上り計102m・下り計128m、4.9〜6.4kmに30mの上り）で50分切り。12/8は6kmで中止→今日は10km走りきった。2〜9kmを4\'51"〜5\'20"でほぼそろえられた（12/8は入り4\'33"で失速）。','いちばん良かった所：9〜10kmが3\'58"（ランニング再開後はじめての3分台）。このコースは最後の2kmが下り（上り11m・下り47m）で、最後の1kmも下り33mあるので下りの助けもあるが、最後に一番速く走れた＝ペース配分が当たった証拠（洋平さん「練習の成果が出てうれしい」）。6kmの上り22mも4\'57"で耐えた。','ピッチは175〜181で、ひざ対策の172以上をずっと守れた。心拍は5kmから170台・最後186（全力の手前まで使い切った）。','これで練習ペースが「測った10km」から自動で入れ替わった：イージー6\'01"〜6\'36"、テンポ5\'06"〜5\'11"、インターバル4\'41"〜4\'46"、マラソンペース5\'21"〜5\'26"。','3時間30分プランの条件①（47分以内）にはあと2分半。次の測る機会（ハーフ 12/23〜24）までに、1月の量（週50km台）で持久力を上げるのが近道。明日はリカバリージョグ、ひざの違和感を入れてください。'],
  '2026-12-16':['12/16 軽いジョグ＋流し5本','メニューは流し100m×3本だったが、5本実施（洋平さん）。明日の10km本気走に向けて脚を目覚めさせる目的。流しは全力の8〜9割・本数が少し多くても距離が短いので疲れは残りにくい。今夜は早めに寝て、明日の朝のアップでも流しを2本入れる。'],
 '2026-12-10':['ビルドアップ走として◎（12/10 朝）',
  '6\'15"/km・心拍142で10km。前半6kmは心拍114〜141のゆっくり、7km（5\'47"）から上げて、最後の2kmは心拍166〜174（テンポ走の強さ）。だんだん速くするビルドアップ走になっていた。',
  '伸びた所：同じ心拍140前後で、12/3のLSDは6\'30〜6\'40/km、今日は6\'00〜6\'36/km（4〜6km）。約20秒速く、同じ坂のコースで体力が上がっている（12/3は長く走った後半なので、少し割り引いて見る）。12/8の本気走（6kmで中止・心拍170台）の刺激が効いている、という感覚は数字と合う。',
  'ピッチ：平均176（12/3のLSDは168）。ひざを守る「172以上」ができている。ピッチを5〜10%上げると、ひざにかかる負担が減る（Heiderscheitほか 2011）。',
  '気をつける所：最後は心拍174まで上がったので、今日はジョグではなくポイント練習1回分の疲れ。夜は40分以内・心拍135以下のゆっくりか、お休みでOK。今週のLSDはこの10kmでやったことにした。12/17の10kmリベンジまでは、速く走るのはこの1回だけにする。',
  '左ひざ：今日も少し違和感（お皿の上あたり・洋平さん）。ピッチ176でも出たので、LSDだけの問題ではない。お皿の上は太ももの前の筋肉の付け根で、下り坂と、12月に急に増えた量（11月65km→12月は10日で54km）と、月曜の脚トレの重なりで負担が集まりやすい。距離は下げない（洋平さんの決定）代わりに、①走っている間の違和感が10段階の3以下、②次の朝に悪くなっていない、の2つを守る。どちらかを超えたら、その日・次の日は量を減らす。急な下りは小股でゆっくり、脚トレのブルガリアンは深さと重さを控えめに。靴はペガサス41（約440km）のまま。']
};

/* 12/17 洋平さん「地図と標高で、どっち回りが走りやすいか」：garmin_sync.py が100mごとに緯度経度も入れる（s[i][4],[5]）。
   同じ道のランをまとめて「コース」にし、向き（いつもの向き／逆回り）と、逆に回った時の上り下りを出す。 */
const rdPts=r=>(r.s||[]).filter(x=>x[4]!=null&&x[5]!=null).map(x=>[x[4],x[5],x[3]]);
const rdD=(a,b)=>{const k=111320,dx=(a[1]-b[1])*k*Math.cos(a[0]*Math.PI/180),dy=(a[0]-b[0])*k;return Math.hypot(dx,dy);};
function rdMatch(A,B){/* Aの点のうちBから60m以内の割合と、その時のBでの位置 */let n=0;const idx=[];for(const p of A){let best=1e9,bi=-1;for(let j=0;j<B.length;j++){const d=rdD(p,B[j]);if(d<best){best=d;bi=j;}}if(best<=60){n++;idx.push(bi);}}let inc=0,dec=0;for(let i=1;i<idx.length;i++){const d=idx[i]-idx[i-1];if(d>0&&d<15)inc++;else if(d<0&&d>-15)dec++;}return{f:A.length?n/A.length:0,dir:inc>=dec?1:-1};}
/* 12/17 洋平さん：コースの名前。そのコースを走ったランを1本ずつ書けば、同じ道のランにも同じ名前が付く。新しいコースの名前を言われたらここに足す */
const COURSE_NAMES={'25418549283':'リングロード','25347405842':'平谷川','25325238452':'平谷川'};
function rdCourses(){const D=window.RUN_DETAIL;if(!D||!D.runs)return{};if(window._RDC&&window._RDC.k===D.at)return window._RDC.v;
  const L=Object.entries(D.runs).map(([k,r])=>[k,r,rdPts(r)]).filter(x=>x[2].length>=10).sort((a,b)=>a[1].d!==b[1].d?(a[1].d<b[1].d?-1:1):b[2].length-a[2].length);const C=[];const out={};
  for(const [k,r,p] of L){let hit=null;for(const c of C){const m1=rdMatch(p,c.p),m2=rdMatch(c.p,p);/* 3km未満（アップ・ダウン）は、その道の一部なら同じコースに入れる */if(m1.f>=.6&&(m2.f>=.6||p.length<30)){hit={c,dir:m1.dir};break;}}
    if(!hit&&p.length<30){out[k]={name:'短いラン',dir:1,runs:[[k,r.d,1]]};continue;}if(!hit){C.push({p,k,runs:[]});hit={c:C[C.length-1],dir:1};}hit.c.runs.push([k,r.d,hit.dir]);}
  const nL=c=>c.runs.filter(x=>(D.runs[x[0]].km||0)>=3).length;C.sort((a,b)=>nL(b)-nL(a));let nx=0;C.forEach((c,i)=>{const nm=c.runs.map(x=>COURSE_NAMES[x[0]]).find(Boolean);c.name=nm||(i===0&&nL(c)>1?'いつものコース':'コース'+String.fromCharCode(65+nx++));for(const [k,d,dir] of c.runs)out[k]={name:c.name,dir,runs:c.runs};});
  window._RDC={k:D.at,v:out};return out;}
function rdElev(h){let up=0,dn=0;for(let i=1;i<h.length;i++){const d=h[i]-h[i-1];d>0?up+=d:dn-=d;}/* 続いている上り：途中で5m以上下ったら区切る */let best=[0,0,0],lo=0,hi=0;for(let i=1;i<h.length;i++){if(h[i]>h[hi])hi=i;if(h[hi]-h[i]>5){lo=i;hi=i;}if(h[i]<h[lo]){lo=i;hi=i;}const g=h[hi]-h[lo];if(g>best[0])best=[g,lo,hi];}const n=h.length,l2=Math.max(1,n-20);let u2=0,d2=0;for(let i=l2;i<n;i++){const d=h[i]-h[i-1];d>0?u2+=d:d2-=d;}return{up:Math.round(up),dn:Math.round(dn),climb:Math.round(best[0]),cFrom:(best[1]/10).toFixed(1),cTo:(best[2]/10).toFixed(1),u2:Math.round(u2),d2:Math.round(d2),net:Math.round(h[n-1]-h[0])};}
function routeCard(k,R){const p=rdPts(R);
  if(p.length<10)return `<div class="card p-4 text-[12.5px] text-muted">🗺️ 走った道：次のGarminの取り込みから地図が出ます（前のランも1時間に5本ずつ読み直します）。</div>`;
  const c=rdCourses()[k];const h=(R.s||[]).map(x=>x[3]).filter(x=>x!=null);const F=rdElev(h),B=rdElev([...h].reverse());
  const D0=window.RUN_DETAIL.runs;const same=c?c.runs.filter(x=>x[0]!==k&&(D0[x[0]].km||0)>=3):[];const dirTxt=c&&same.length?(c.dir===1?'前に走った時と同じ向き':'前に走った時と逆回り'):'';
  const easier=(F.up+F.climb*1.5+F.u2)<=(B.up+B.climb*1.5+B.u2);
  setTimeout(()=>rdMapInit(k),60);
  return `<div class="card p-4 text-[12.5px] leading-relaxed"><div class="mb-1 flex flex-wrap items-baseline justify-between gap-1"><b class="text-[14px]">🗺️ 走った道とコース</b><span class="text-[12px]">${c?c.name:''}${same.length?`（${same.length+1}回目・${dirTxt}）`:(Object.values(D0).some(x=>!x.s||!x.s[0]||x.s[0][4]==null)?'（前のランの道は1時間に5本ずつ読み込み中）':'（はじめての道）')}</span></div>
   <div id="rd-map" style="height:260px;border-radius:12px;overflow:hidden;background:var(--line)"></div>
   <div class="mt-1 text-[11px] text-muted">線の色：<span style="color:#e11d48">■</span>上り（1.5%以上）<span style="color:#16a34a">■</span>平ら <span style="color:#2563eb">■</span>下り　●緑＝スタート ●赤＝ゴール　© OpenStreetMap</div>
   <table class="mt-2 w-full text-[12px]"><thead><tr class="text-[10.5px] text-muted"><th class="text-left"></th><th class="text-right">今日の向き</th><th class="text-right">逆回り</th></tr></thead><tbody>
    <tr class="border-t border-line"><td class="py-1">上り／下りの合計</td><td class="num text-right">+${F.up}／−${F.dn}m</td><td class="num text-right">+${B.up}／−${B.dn}m</td></tr>
    <tr class="border-t border-line"><td class="py-1">いちばん長い上り</td><td class="num text-right">${F.climb}m（${F.cFrom}→${F.cTo}km）</td><td class="num text-right">${B.climb}m（${B.cFrom}→${B.cTo}km）</td></tr>
    <tr class="border-t border-line"><td class="py-1">最後の2km</td><td class="num text-right">+${F.u2}／−${F.d2}m</td><td class="num text-right">+${B.u2}／−${B.d2}m</td></tr>
    <tr class="border-t border-line"><td class="py-1">スタート→ゴールの高さ</td><td class="num text-right">${F.net>0?'+':''}${F.net}m</td><td class="num text-right">${B.net>0?'+':''}${B.net}m</td></tr></tbody></table>
   <p class="mt-2"><b>${easier?'今日の向きのほうが走りやすい':'逆回りのほうが走りやすい'}</b>。タイムを測る日は走りやすい向き、後半の上りでペースを保つ練習（マラソンペース走）は反対の向きがおすすめ。高さは時計の気圧から測るので、雨や天気の変わる日は少しずれます。</p></div>`;}
function rdMapInit(k){const el=document.getElementById('rd-map');if(!el)return;const R=window.RUN_DETAIL.runs[k];const p=rdPts(R);if(p.length<2)return;
  const go=()=>{if(el._map){el._map.remove();}const m=L.map(el,{zoomControl:false,attributionControl:false});el._map=m;L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18}).addTo(m);
    for(let i=1;i<p.length;i++){const g=(p[i][2]-p[i-1][2]);const col=g>=1.5?'#e11d48':g<=-1.5?'#2563eb':'#16a34a';L.polyline([[p[i-1][0],p[i-1][1]],[p[i][0],p[i][1]]],{color:col,weight:5,opacity:.9}).addTo(m);}
    for(let i=10;i<p.length;i+=10)L.marker([p[i][0],p[i][1]],{icon:L.divIcon({className:'',html:`<div style="font:700 10px system-ui;background:#fff;border:1px solid #999;border-radius:8px;padding:0 3px">${i/10}</div>`})}).addTo(m);
    L.circleMarker([p[0][0],p[0][1]],{radius:7,color:'#fff',weight:2,fillColor:'#16a34a',fillOpacity:1}).addTo(m);L.circleMarker([p[p.length-1][0],p[p.length-1][1]],{radius:7,color:'#fff',weight:2,fillColor:'#dc2626',fillOpacity:1}).addTo(m);
    m.fitBounds(p.map(x=>[x[0],x[1]]),{padding:[16,16]});};
  if(window.L&&L.map)return go();if(window._rdLeaf)return window._rdLeaf.then(go);
  window._rdLeaf=new Promise(res=>{const c=document.createElement('link');c.rel='stylesheet';c.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(c);const s=document.createElement('script');s.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';s.onload=res;document.head.appendChild(s);});window._rdLeaf.then(go);}
window.runDetailCard=function(){const D=window.RUN_DETAIL;const L=D&&D.runs?Object.entries(D.runs).sort((a,b)=>a[1].d<b[1].d?1:-1):[];
  if(!L.length)return `<div class="grid gap-2"><h2 class="h2">ランの中身（100mごと）</h2><div class="card p-4 text-[12.5px] text-muted">次のGarminの取り込みから、走ったランを100mごとに分けて、1kmの中の上がり下がりまで評価します。</div></div>`;
  const sel=window.RD_SEL&&D.runs[window.RD_SEL]?window.RD_SEL:L[0][0];const R=D.runs[sel];const A=analyze(R);
  const tabs=L.slice(0,6).map(([k,r])=>`<button class="pill ${k===sel?'text-surface':''}" style="background:${k===sel?'var(--accent)':'var(--line)'}" onclick="RD_SEL='${k}';document.getElementById('rd-card').outerHTML=runDetailCard()">${md(r.d)} ${km1(r.km)}km</button>`).join('');
  if(!A)return `<div id="rd-card" class="grid gap-2"><h2 class="h2">ランの中身（100mごと）</h2><div class="flex flex-wrap gap-1.5">${tabs}</div><div class="card p-4 text-[12.5px] text-muted">短すぎて評価できません。</div></div>`;
  const rows=A.kms.map(k=>`<tr class="border-t border-line align-top"><td class="px-2 py-1.5 font-bold">${k.len<1?k.k-1+'.'+Math.round(k.len*10)+'km':k.k+'km'}</td><td class="num py-1.5 text-right">${P(k.pace)}</td><td class="num py-1.5 text-right text-[11px]">${P(k.fast)}<br>${P(k.slow)}</td><td class="num py-1.5 text-right">${k.hr??'—'}</td><td class="num py-1.5 text-right text-[11px]">${k.up?'+'+k.up:''}${k.dn?'<br>'+k.dn:''}</td><td class="px-2 py-1.5 text-[11px]">${k.notes.join('・')||'<span class="text-muted">安定</span>'}</td></tr>`).join('');
  return `<div id="rd-card" class="grid gap-2"><h2 class="h2">ランの中身（100mごと）</h2><div class="flex flex-wrap gap-1.5">${tabs}</div>
   <div class="card p-4 text-[12.5px] leading-relaxed"><div class="mb-1 flex items-baseline justify-between"><b class="text-[14px]">${md(R.d)} ${km1(R.km)}km</b><span class="num text-[12px]">平均 ${P(A.avgP)}/km・心拍${A.avgH??'—'}</span></div>
    ${chart(A)}<div class="mt-2 grid gap-1">${verdict(A).map(v=>`<div>・${v}</div>`).join('')}</div></div>${routeCard(sel,R)}${(()=>{const N=(window.RUN_NOTES||{})[R.d];return N?`<div class="card p-4 text-[12.5px] leading-relaxed" style="border-left:4px solid var(--accent)"><b class="text-[13.5px]">📝 ${N[0]}</b>${N.slice(1).map(x=>`<p class="mt-1.5">${x}</p>`).join('')}</div>`:'';})()}
   <div class="card overflow-x-auto"><table class="w-full text-[12px]"><thead><tr class="text-[10.5px] text-muted"><th class="px-2 py-1 text-left">区間</th><th class="text-right">ペース</th><th class="text-right">中の最速<br>最遅</th><th class="text-right">心拍</th><th class="text-right">上り<br>下りm</th><th class="px-2 text-left">1kmの中で</th></tr></thead><tbody>${rows}</tbody></table></div>
   <div class="text-[11px] text-muted">100mごとの数字はGarminの記録から。上りで遅くなるのは正常、平らな所で遅くなるのは疲れか集中切れのサインとして分けています。</div></div>`;};
})();
