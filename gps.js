// コースで使うGPS（12/11 洋平さんとグリルミーで決定：自分たちで作る・お金をかけない）
// ヤーデージブックの「当日」のいちばん上に、今いる所から グリーン手前・まん中・奥／今日のピン／実際の距離→番手／バンカー・池 を出す。ホールは場所から自動で判定してページをめくる。
// HOLE_GPS[コース][ホール]={t:ティー,w:曲がり角,g:[手前,まん中,奥],hz:[[種類 b/w,緯度,経度,半径y]]}
// 位置は衛星写真（Esri World Imagery・12/11）で付け、ティー→曲がり角→グリーンまん中の長さが公式（レギュラー）と±5y以内で合うことを全ホールで確かめた。
// 12/15：6番の左手前と16番のグリーン脇のバンカー（計3つ）だけは衛星写真で見つからなかったので、公式のホール図の位置から計算して入れた（ほかは衛星写真）。
const HOLE_GPS={arima:{"1":{"t":[34.905471,135.173925],"w":[[34.90621,135.172745]],"g":[[34.907442,135.171189],[34.907574,135.171055],[34.907706,135.170921]],"hz":[["b",34.907521,135.17134,13],["b",34.907362,135.170948,11],["b",34.907081,135.171205,12]]},"2":{"t":[34.908255,135.171292],"w":[[34.909636,135.17152],[34.911004,135.171292]],"g":[[34.911626,135.170807],[34.911782,135.170761],[34.911925,135.170731]],"hz":[["b",34.911658,135.170595,11],["b",34.911409,135.170799,11],["b",34.91172,135.170989,8],["w",34.910693,135.172279,34],["w",34.909262,135.170837,42]]},"3":{"t":[34.913373,135.171123],"w":[[34.91217,135.17199],[34.911123,135.172692]],"g":[[34.910093,135.173151],[34.909972,135.173151],[34.909842,135.173151]],"hz":[["b",34.910166,135.172998,10],["b",34.910192,135.173298,10],["b",34.911725,135.17215,11]]},"4":{"t":[34.909368,135.172353],"w":[],"g":[[34.908181,135.171983],[34.908058,135.171924],[34.907943,135.17186]],"hz":[["b",34.908146,135.17171,10],["b",34.908211,135.172176,10],["b",34.907838,135.171871,10]]},"5":{"t":[34.907345,135.172101],"w":[[34.908365,135.172756],[34.909113,135.173346]],"g":[[34.909311,135.173925],[34.909355,135.17407],[34.909399,135.174215]],"hz":[["w",34.909223,135.173679,11],["b",34.909597,135.174097,12],["b",34.909157,135.174134,11],["b",34.908277,135.17312,8],["b",34.908937,135.173292,6]]},"6":{"t":[34.911045,135.173732],"w":[],"g":[[34.910082,135.174516],[34.909999,135.174638],[34.909915,135.174746]],"hz":[["v",34.910286,135.174223,25],["b",34.910146,135.174639,8]]},"7":{"t":[34.911621,135.173995],"w":[[34.912353,135.172756],[34.912505,135.172547],[34.913209,135.17201]],"g":[[34.913693,135.171672],[34.913803,135.171592],[34.913913,135.171517]],"hz":[["b",34.913737,135.17186,9],["b",34.913935,135.171806,6],["w",34.913539,135.171538,15],["b",34.912593,135.172198,8],["b",34.91232,135.172493,5]]},"8":{"t":[34.911689,135.170033],"w":[[34.910569,135.170534],[34.90976,135.170572],[34.909014,135.170079]],"g":[[34.908118,135.170503],[34.907987,135.170534],[34.907856,135.170564]],"hz":[["w",34.909262,135.170837,42],["b",34.909698,135.170139,11],["b",34.908236,135.170344,9],["b",34.90864,135.170268,8]]},"9":{"t":[34.907477,135.170256],"w":[[34.906122,135.171082]],"g":[[34.905176,135.172665],[34.905066,135.172799],[34.904969,135.172917]],"hz":[["b",34.906276,135.17134,16],["b",34.905088,135.172557,10],["b",34.905264,135.17289,7]]},"10":{"t":[34.903166,135.174306],"w":[[34.901989,135.174274],[34.900911,135.174319]],"g":[[34.900257,135.173987],[34.900137,135.173968],[34.900011,135.173955]],"hz":[["w",34.902512,135.173955,51],["b",34.900346,135.173923,8],["b",34.900168,135.174223,8]]},"11":{"t":[34.899252,135.173606],"w":[[34.89797,135.174274],[34.896539,135.174615]],"g":[[34.895581,135.174782],[34.89545,135.174805],[34.895313,135.174828]],"hz":[["b",34.897565,135.174274,11],["b",34.895637,135.174388,9],["b",34.895792,135.175071,8],["w",34.896321,135.174274,11],["w",34.89797,135.175071,26]]},"12":{"t":[34.894436,135.174775],"w":[[34.895245,135.175875],[34.89624,135.177544]],"g":[[34.896333,135.177923],[34.896396,135.17809],[34.896452,135.178264]],"hz":[["b",34.896564,135.177862,9],["b",34.896178,135.177885,9],["b",34.89568,135.176724,8]]},"13":{"t":[34.895518,135.177847],"w":[[34.895991,135.179289],[34.897111,135.180502]],"g":[[34.897659,135.18073],[34.897796,135.180829],[34.89792,135.180927]],"hz":[["b",34.897659,135.180518,8],["b",34.897453,135.180882,8]]},"14":{"t":[34.898567,135.180548],"w":[],"g":[[34.89764,135.179668],[34.897547,135.179554],[34.897453,135.17944]],"hz":[["w",34.89764,135.179326,9],["w",34.897509,135.179235,8],["b",34.89759,135.179804,6]]},"15":{"t":[34.897509,135.17853],"w":[[34.897285,135.177195]],"g":[[34.896601,135.175966],[34.896557,135.175791],[34.896508,135.175617]],"hz":[["b",34.896837,135.175586,9],["b",34.896713,135.176019,8]]},"16":{"t":[34.896663,135.175222],"w":[[34.89797,135.175905]],"g":[[34.899637,135.177164],[34.899774,135.177248],[34.899899,135.177331]],"hz":[["b",34.89969,135.17704,9],["b",34.899641,135.17737,9]]},"17":{"t":[34.900268,135.177075],"w":[],"g":[[34.899985,135.175531],[34.899943,135.175403],[34.899891,135.175256]],"hz":[["b",34.899776,135.175435,8],["b",34.900179,135.175614,6]]},"18":{"t":[34.900194,135.174912],"w":[[34.901518,135.175741],[34.902512,135.17555],[34.903611,135.174784]],"g":[[34.903914,135.174567],[34.904003,135.174453],[34.904082,135.174351]],"hz":[["b",34.903862,135.17467,8],["b",34.90212,135.175422,9]]}}};
let GPS={on:false,id:null,pos:null,acc:null,hole:null,manual:null,err:''};
function gpsD(a,b){const R=6371000,r=Math.PI/180,p1=a[0]*r,p2=b[0]*r,dp=p2-p1,dl=(b[1]-a[1])*r;return 2*R*Math.asin(Math.sqrt(Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2))/0.9144;}
// 点から線分までの距離（y）
function gpsSeg(p,a,b){const k=Math.cos(p[0]*Math.PI/180),ax=(a[1]-p[1])*k,ay=a[0]-p[0],bx=(b[1]-p[1])*k,by=b[0]-p[0],dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/L)):0;return Math.hypot(ax+t*dx,ay+t*dy)*111195/0.9144;}
function gpsHoleDist(key,n,p){const h=HOLE_GPS[key]&&HOLE_GPS[key][n];if(!h)return 1e9;const pts=[h.t,...h.w,h.g[1]];let bd=gpsD(p,h.g[1]);for(let i=1;i<pts.length;i++)bd=Math.min(bd,gpsSeg(p,pts[i-1],pts[i]));return bd;}
function gpsHoleAt(key,p){const C=HOLE_GPS[key];if(!C)return null;let best=null,bd=1e9;for(const n in C){const h=C[n],pts=[h.t,...h.w,h.g[1]];for(let i=1;i<pts.length;i++){const d=gpsSeg(p,pts[i-1],pts[i]);if(d<bd){bd=d;best=+n;}}const dg=gpsD(p,h.g[1]);if(dg<bd){bd=dg;best=+n;}}return bd<70?best:null;}
// 今日のピン（PIN_SHEETS：グリーン手前からf y・左右x y）→ 緯度経度
function gpsPin(h,pin){if(!pin)return null;const F=h.g[0],B=h.g[2],k=Math.cos(F[0]*Math.PI/180);const ux=(B[1]-F[1])*k,uy=B[0]-F[0],L=Math.hypot(ux,uy)||1e-9,ex=ux/L,ey=uy/L,m=0.9144/111195;
 return [F[0]+(ey*(pin.f||0)-ex*(pin.x||0))*m,F[1]+(ex*(pin.f||0)+ey*(pin.x||0))*m/k];}
function gpsElev(key,n,shot){const E=(typeof HOLE_ELEV!=='undefined'&&HOLE_ELEV[key]||{})[n];if(!E)return 0;const t=E.join(' ');
  // 12/14 評価：「2打目は＋10y・3打目は＋15y」のように打数ごとに書けるので、その打数以下で一番大きい打数の分を使う。打数なしの分はいつでも。ティーショットに2打目の分は足さない
  let best=null;for(const m of t.matchAll(/(?:(\d)打目[^。]{0,6})?約(\d+)y(長く|短く)見る/g)){const k=m[1]?+m[1]:0;if(k&&(!shot||shot<k))continue;if(!best||k>=best.k)best={k,v:m[3]==='長く'?+m[2]:-m[2]};}
  return best?best.v:0;}
function gpsStart(){if(!navigator.geolocation){GPS.err='この端末では場所が取れません';gpsDraw();return;}GPS.on=true;GPS.err='';try{localStorage.setItem('yb_gps','1');}catch(e){}
 GPS.id=navigator.geolocation.watchPosition(p=>{GPS.pos=[p.coords.latitude,p.coords.longitude];GPS.acc=p.coords.accuracy;gpsUpdate();},e=>{GPS.err=e.code===1?'場所の許可がありません（設定→Safari→位置情報）':'場所が取れません';gpsDraw();},{enableHighAccuracy:true,maximumAge:3000,timeout:20000});gpsDraw();}
function gpsStop(){if(GPS.id!=null)navigator.geolocation.clearWatch(GPS.id);GPS={on:false,id:null,pos:null,acc:null,hole:null,manual:null,err:''};try{localStorage.removeItem('yb_gps');}catch(e){}gpsDraw();}
function gpsKey(){return YB&&YB.date&&typeof ROUND_BASE==='function'?(ROUND_BASE(YB.date)||{}).mapKey:null;}
function gpsUpdate(){const key=gpsKey();if(!key||!GPS.pos)return gpsDraw();if(GPS.manual)return gpsDraw(); // 手で固定中は自動でめくらない
 const n=gpsHoleAt(key,GPS.pos);
 if(n&&n!==GPS.hole){ // 12/14 評価：グリーン↔次のティーで行き来しないよう、今のホールより25y以上近く、かつ3回続いた時だけめくる
  if(GPS.hole){const cur=gpsHoleDist(key,GPS.hole,GPS.pos),cand=gpsHoleDist(key,n,GPS.pos);if(cur-cand<25){GPS._cand=null;return gpsDraw();}
   if(GPS._cand===n)GPS._cnt=(GPS._cnt||0)+1;else{GPS._cand=n;GPS._cnt=1;}if(GPS._cnt<3)return gpsDraw();}
  GPS._cand=null;GPS.hole=n;GPS.manual=null;const b=[...document.querySelectorAll('#yb .yb-jump button')].find(x=>x.textContent.trim()===String(n));if(b&&typeof ybGo==='function')ybGo(+b.dataset.i,true);}
 gpsDraw();}

// ── 天気予報（12/11 洋平さん「天気予報もその都度入れて」）：Open-Meteo（無料・鍵なし）をブックを開くたびに読み直す（30分以内は保存した分）。
// 風の補正（目安）：向かい風 1mph ごとに +1%、追い風 1mph ごとに −0.5%（Golf Monthly／Andrew Rice の目安。TrackMan も「向かい風は追い風の約2倍効く」）。1m/s＝2.24mph。予報は地上10mの風。
let WX={};
function wxCenter(key){const C=HOLE_GPS[key];const g=Object.values(C).map(h=>h.g[1]);return [g.reduce((a,b)=>a+b[0],0)/g.length,g.reduce((a,b)=>a+b[1],0)/g.length];}
async function wxLoad(key,date,force){const ck='wx:'+key+':'+date;let v=null;try{v=JSON.parse(localStorage.getItem(ck)||'null');}catch(e){}
 if(v&&!force&&Date.now()-v.at<30*60e3){WX[ck]=v;return v;}
 const [la,lo]=wxCenter(key);const u=`https://api.open-meteo.com/v1/forecast?latitude=${la.toFixed(4)}&longitude=${lo.toFixed(4)}&hourly=temperature_2m,precipitation_probability,precipitation,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code&wind_speed_unit=ms&timezone=Asia%2FTokyo&start_date=${date}&end_date=${date}`;
 try{const r=await fetch(u);const j=await r.json();if(!j.hourly)throw 0;v={at:Date.now(),h:j.hourly};localStorage.setItem(ck,JSON.stringify(v));}catch(e){if(!v)return null;}
 WX[ck]=v;return v;}
function wxHourIdx(v,date,hour){return v.h.time.indexOf(`${date}T${String(hour).padStart(2,'0')}:00`);}
function wxNowHour(date,start){const now=new Date();const today=now.toLocaleDateString('sv-SE',{timeZone:'Asia/Tokyo'});const h=+now.toLocaleString('en-US',{timeZone:'Asia/Tokyo',hour:'2-digit',hour12:false})%24;return today===date?Math.max(start,Math.min(h,23)):start;}
const WX_DIR=['北','北東','東','南東','南','南西','西','北西'];
function wxDir(d){return WX_DIR[Math.round(((d%360)+360)%360/45)%8];}
function wxIcon(c,p){return c>=71&&c<=86?'❄️':(c>=51||p>=50)?'☔':c>=3?'☁️':c>=1?'🌤':'☀️';}
function gpsBearing(a,b){const r=Math.PI/180,y=Math.sin((b[1]-a[1])*r)*Math.cos(b[0]*r),x=Math.cos(a[0]*r)*Math.sin(b[0]*r)-Math.sin(a[0]*r)*Math.cos(b[0]*r)*Math.cos((b[1]-a[1])*r);return (Math.atan2(y,x)/r+360)%360;}
// 打つ向き（bearing）と風（from の向き・m/s）→ 何y足すか・横風
function wxAdj(dist,bear,wd,ws){const rel=(wd-bear)*Math.PI/180,head=ws*Math.cos(rel),cross=ws*Math.sin(rel),mph=head*2.237;const add=Math.round(dist*(mph>0?0.01*mph:0.005*mph));return {add,head,cross};}
function wxStrip(key,date,start){const v=WX['wx:'+key+':'+date];if(!v)return `<div class="text-[12px] text-muted">天気予報を読み込み中…</div>`;
 const hs=[];for(let h=start;h<=Math.min(start+6,23);h++){const i=wxHourIdx(v,date,h);if(i>=0)hs.push([h,i]);}if(!hs.length)return '';const H=v.h;
 const at=new Date(v.at).toLocaleTimeString('ja-JP',{timeZone:'Asia/Tokyo',hour:'2-digit',minute:'2-digit'});
 const tv=hs.map(([h,i])=>H.temperature_2m[i]),pv=hs.map(([h,i])=>H.precipitation_probability[i]),wv=hs.map(([h,i])=>H.wind_speed_10m[i]);const mid=hs[Math.floor(hs.length/2)][1];return `<details class="text-[12.5px]"${WX._open?' open':''} ontoggle="WX._open=this.open"><summary class="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2"><span><b>天気 ${+date.slice(5,7)}/${+date.slice(8)}</b>　${wxIcon(H.weather_code[mid],H.precipitation_probability[mid])}${Math.round(Math.min(...tv))}〜${Math.round(Math.max(...tv))}°・雨${Math.max(...pv)}%・${wxDir(H.wind_direction_10m[mid])}${Math.min(...wv).toFixed(0)}〜${Math.max(...wv).toFixed(0)}m/s</span><span class="text-muted">▾</span></summary><div class="text-right text-muted">${at}更新・Open-Meteo</div>
 <div class="grid text-center" style="grid-template-columns:repeat(${hs.length},1fr)">${hs.map(([h,i])=>`<div><div class="text-muted">${h}時</div><div>${wxIcon(H.weather_code[i],H.precipitation_probability[i])}<span class="num">${Math.round(H.temperature_2m[i])}°</span></div><div class="num" style="color:${H.precipitation_probability[i]>=50?'#1565c0':'inherit'}">${H.precipitation_probability[i]}%</div><div class="num">${wxDir(H.wind_direction_10m[i])}${H.wind_speed_10m[i].toFixed(1)}</div></div>`).join('')}</div>
 <div class="text-[10.5px] text-muted">風は「どこから吹くか」とm/s（地上10m）。最大の突風 ${Math.max(...hs.map(([h,i])=>H.wind_gusts_10m[i])).toFixed(1)}m/s。</div></details>`;}
// GPSの枠に出す番手（12/14 評価で関数に）：1打目＝作戦の番手（表と違えば「表なら」も）／刻む作戦のホールで160〜205y＝作戦の2打目で刻む／番手表より遠い＝作戦の2打目／それ以外＝番手表
function gpsClub(key,n,HH,act,shot,cf){
 const M=typeof HOLE_MAPS!=='undefined'&&HOLE_MAPS[key]&&HOLE_MAPS[key][n];const lay=M&&M.t&&M.t[1]?M.t[1][2]:null;
 const code=c=>typeof clubCode==='function'?clubCode(c):c;
 if(shot===1&&HH)return {c:HH[5],why:'作戦',alt:cf&&cf.c!==code(HH[5])?cf:null};
 if(HH&&lay&&/刻/.test(HH[6])&&act>=160&&act<=205)return {c:lay,why:'刻む'};
 if(HH&&lay&&!cf)return {c:lay,why:'作戦'};
 return cf?{c:cf.c,why:'表',yd:Math.round(cf.total||cf.carry)}:null;}
// 今が何打目か：ティーから40y以内は1打目。それ以外は、作戦の落とし所（planShots の残り）のうち今の残りより20y以上大きいものの数＋1（8番の3打目に3打目の高低差を使うため）
function gpsShot(p,h,X,HH,key,n,raw){if(gpsD(p,h.t)<40)return 1;let PS=[];try{if(HH&&typeof planShots==='function'&&typeof HOLE_MAPS!=='undefined')PS=planShots(X,HH,HOLE_MAPS[key][n],null,null)||[];}catch(e){}
 return Math.max(2,PS.filter(s=>s&&s.rest!=null&&s.rest>raw-20).length+1);}
// 12/14 評価：アプリが読み込み直されても、GPSを使っていた時はそのまま続ける（自分で「止める」を押した時はフラグが消えているので再開しない）
function gpsResume(){try{if(localStorage.getItem('yb_gps')==='1'&&!GPS.on&&document.getElementById('yb-gps'))gpsStart();}catch(e){}}
function gpsSlot(x){return HOLE_GPS[x.mapKey]?'<div id="yb-gps" class="yb-gps"></div>':'';}
function gpsStartHour(){const x=YB&&typeof ROUND_BASE==='function'?ROUND_BASE(YB.date):null;return x&&x.time?+x.time.split(':')[0]:8;}
function gpsDraw(){const el=document.getElementById('yb-gps');if(!el)return;const key=gpsKey();const dt=YB.date,st=gpsStartHour(),ck='wx:'+key+':'+dt;
 if(!WX[ck]&&!WX._busy){WX._busy=1;wxLoad(key,dt).then(()=>{WX._busy=0;gpsDraw();});}
 if(!WX._timer){WX._timer=setInterval(()=>{if(!document.getElementById('yb-gps')){clearInterval(WX._timer);WX._timer=null;return;}wxLoad(gpsKey(),YB.date).then(gpsDraw);},30*60e3);}
 const ws=wxStrip(key,dt,st);
 if(!GPS.on){el.innerHTML=`${ws}<button class="btn !min-h-[40px] w-full" onclick="gpsStart()">📍 GPSを使う（今いる所からの距離）</button>`;return;}
 const n=GPS.manual||GPS.hole,h=n&&HOLE_GPS[key][n];
 if(!GPS.pos||!h){el.innerHTML=`${ws}<div class="flex items-center justify-between gap-2 text-[13px]"><span>${GPS.err||(GPS.pos?'コースの外です（ホールに近づくと出ます）':'場所を調べています…')}</span><button class="btn-sm !min-h-[44px]" onclick="gpsStop()">止める</button></div>`;return;}
 const p=GPS.pos,[F,C,B]=h.g.map(g=>Math.round(gpsD(p,g)));const pin=typeof pinSheetOf==='function'?pinSheetOf(dt,n):null,pp=gpsPin(h,pin);
 const raw=pp?Math.round(gpsD(p,pp)):C;const X=typeof ROUND_BASE==='function'?ROUND_BASE(dt):null,HH=X&&X.holes?X.holes.find(r=>r[0]===n):null;
 const shot=gpsShot(p,h,X,HH,key,n,raw),ev=gpsElev(key,n,shot); /* 高低差は作戦の文と同じ満額（12/14 評価：2か所で違う計算にしない） */
 const v=WX[ck],hi=v?wxHourIdx(v,dt,wxNowHour(dt,st)):-1;const wa=hi>=0?wxAdj(raw,gpsBearing(p,pp||h.g[1]),v.h.wind_direction_10m[hi],v.h.wind_speed_10m[hi]):null;
 const act=raw+ev+(wa?wa.add:0),cf=typeof clubFor==='function'&&act>15?clubFor(act):null,gc=gpsClub(key,n,HH,act,shot,cf);const JP=c=>typeof JP_CLUB!=='undefined'&&JP_CLUB[c]||c;
 const wtxt=wa&&(Math.abs(wa.head)>=0.5||Math.abs(wa.cross)>=1)?`${Math.abs(wa.head)>=0.5?`${wa.head>0?'向かい':'追い'}風${Math.abs(wa.head).toFixed(1)}m/s ${wa.add>0?'+':''}${wa.add}y`:''}${Math.abs(wa.cross)>=1?`${Math.abs(wa.head)>=0.5?'・':''}${wa.cross>0?'右':'左'}から${Math.abs(wa.cross).toFixed(1)}m/s`:''}`:'';
 const hz=h.hz.map(z=>{const q=[z[1],z[2]],d=gpsD(p,q);return {t:z[0],a:Math.round(d-z[3]),b:Math.round(d+z[3]),g:gpsD(q,h.g[1])};}).filter(z=>z.g<C-5&&z.a>0&&z.a<C).sort((a,b)=>a.a-b.a).slice(0,3);
 el.innerHTML=`${ws}<div class="flex items-center justify-between text-[12px]"><b>📍 ${n}番${GPS.manual?'<span class="text-muted">（手で固定）</span>':''}</b><span class="text-muted">誤差±${Math.round((GPS.acc||0)/0.9144)}y</span><span class="flex gap-1">${GPS.manual?`<button class="btn-sm !min-h-[44px]" onclick="GPS.manual=null;gpsUpdate()">自動に戻す</button>`:''}<button class="btn-sm !min-h-[44px]" onclick="gpsStop()">止める</button></span></div>
 <div class="grid grid-cols-3 text-center"><div><div class="text-[11px] text-muted">手前</div><div class="num text-[22px] font-bold">${F}</div></div><div><div class="text-[11px] text-muted">まん中</div><div class="num text-[34px] font-bold leading-none" style="color:#2e7d32">${C}</div></div><div><div class="text-[11px] text-muted">奥</div><div class="num text-[22px] font-bold">${B}</div></div></div>
 ${shot===1&&HH?`<div class="text-center text-[15px]"><span class="text-muted">ホール ${HH[2]}y</span>　→ 1打目は <mark class="yb-mark"><b>${esc(JP(gc.c))}</b></mark>${gc.alt?`<span class="text-[11px] text-muted">（表なら ${gc.alt.c} ${Math.round(gc.alt.total||gc.alt.carry)}y）</span>`:''}</div>`
 :`<div class="text-center text-[12.5px]">${pp?`⛳ 今日のピンまで <b class="num">${raw}</b>y　`:''}${ev?`<span style="color:#1565c0">高低差${ev>0?'+':''}${ev}y</span>　`:''}${wtxt?`<span style="color:#6a1b9a">${wtxt}</span>`:''}</div><div class="text-center text-[18px]">→ 実際 <b class="num">${act}</b>y${gc?(gc.why==='表'?` → <mark class="yb-mark"><b>${JP(gc.c)}</b></mark><span class="text-[12px] text-muted">（${gc.yd}y）</span>`:` → 作戦：<mark class="yb-mark"><b>${esc(JP(gc.c))}${gc.why==='刻む'?'で刻む':''}</b></mark>`):''}</div>`}
 ${hz.length?`<div class="text-[12.5px]">${hz.map(z=>z.t==='w'?`<b class="yb-red">池</b> 手前${z.a}・越え${z.b}`:z.t==='v'?`<b class="yb-red">谷</b> 手前${z.a}・越え${z.b}`:`バンカー 手前${z.a}・越え${z.b}`).join('　／　')}</div>`:''}`;}
