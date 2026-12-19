// ゴルフの数字のテスト（12/14 評価で追加）：node tests/golf.test.js
// 画面（DOM）なしで、番手表・ホールの距離・GPSの座標・当日の番手を確かめる
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,parseInt,parseFloat,isNaN,isFinite,
  window:{},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},
  GPSEL:{innerHTML:''},
  document:{addEventListener(){},createElement:()=>({}),createElementNS:()=>({setAttribute(){}}),querySelectorAll:()=>[],querySelector:()=>null,
    getElementById(id){return id==='yb-gps'?ctx.GPSEL:null;}},
  navigator:{},addEventListener(){},setInterval(){},clearInterval(){},requestAnimationFrame(){},
  $:()=>null,esc:s=>String(s==null?'':s),today:()=>new Date().toISOString().slice(0,10)};
ctx.window=ctx.window||{};ctx.fetch=()=>Promise.reject(new Error('offline'));ctx.setInterval=()=>1;vm.createContext(ctx);
for(const f of ['clubs.js','holemaps.js','hazards.js','rounds.js','yardage.js','gps.js'])vm.runInContext(R(f),ctx,{filename:f});
const G=s=>vm.runInContext(s,ctx);
G('buildClubs([])'); // トラックマンの組み込みの数字だけで番手表を作る
let ng=0,ok=0;const t=(n,fn)=>{try{fn();ok++;console.log('ok   '+n);}catch(e){ng++;console.log('NG   '+n+'\n     '+e.message);}};

// ① 番手表：すき間も重なりもなく、表の番手は必ず飛距離を持つ
t('番手表がつながっていて、番手の飛距離がある',()=>{
  const rows=G('COURSE_YARDS.rows'),MY=G('MYCLUBS');
  rows.forEach((r,i)=>{if(i)assert.strictEqual(r[1],rows[i-1][2],`${r[0]} の下の境目が ${rows[i-1][0]} の上と合わない`);assert.ok(MY[r[0]],`${r[0]} の飛距離が MYCLUBS にない`);});
});
t('遠すぎる残りに短い番手をすすめない（400yで3Hと出さない）',()=>{const c=G('clubFor(400)');assert.ok(!c,`400yで ${c&&c.c} をすすめている`);});
t('番手表のいちばん上の番手は、その飛距離なら出る',()=>{const top=G('COURSE_YARDS.rows.slice(-1)[0][0]');const c=G(`clubFor(MYCLUBS['${top}'].total)`);assert.strictEqual(c&&c.c,top);});

// ② ホールの距離：作戦（ROUND_DEFS）とホールマップ（TEES）が同じ。GPSの線の長さも公式と±6y
t('ホールの距離が作戦とホールマップで同じ・GPSの線が公式と±6y',()=>{
  G('ROUND_DEFS').filter(x=>x.holes).forEach(x=>{
    const T=G('TEES')[x.mapKey];if(!T)return;const reg=T.find(r=>r[0]==='レギュラー');assert.ok(reg,`${x.mapKey} に「レギュラー」のティーがない`);
    x.holes.forEach(h=>assert.strictEqual(h[2],reg[1][h[0]-1],`${x.date} ${h[0]}番の距離が2か所で違う`));
    const g=G('typeof HOLE_GPS!=="undefined"?HOLE_GPS:{}')[x.mapKey];if(!g)return;
    x.holes.forEach(h=>{const q=g[h[0]];if(!q)return;const pts=[q.t,...q.w,q.g[1]];let L=0;
      for(let i=1;i<pts.length;i++)L+=G(`gpsD(${JSON.stringify(pts[i-1])},${JSON.stringify(pts[i])})`);
      assert.ok(Math.abs(L-h[2])<=6,`${x.date} ${h[0]}番のGPSの長さ ${Math.round(L)}y が公式 ${h[2]}y と合わない`);});});
});

// ③ 次のラウンドの作戦：使う番手は今バッグにあるもの。当日の行に番手が出る
t('作戦の番手は今バッグにある（5W・5Iは使わない）',()=>{
  const bag=['1W','3H','4H','5H','6I','7I','8I','9I','PW','52°','58°'];
  G('ROUND_DEFS').filter(x=>x.holes&&x.date>='2026-12-15').forEach(x=>x.holes.forEach(h=>{
    assert.ok(bag.includes(h[5])||h[5]==='ドライバー',`${x.date} ${h[0]}番のティーの番手 ${h[5]}`);
    [...String(h[6]||'').matchAll(/(?<![A-Za-z0-9])(1W|3W|5W|7W|3H|4H|5H|[4-9]I|PW|52°|58°)(?![A-Za-z0-9])/g)].forEach(m=>assert.ok(bag.includes(m[1]),`${x.date} ${h[0]}番の作戦に ${m[1]}（今は使わない番手）`));}));
});
t('当日の行：作戦の文から最後の番手が拾える（3H・5Hも）',()=>{
  assert.strictEqual(G(`ybDayFinal('→残り約206y→2打目は3H（約192y）で真ん中へ')`),null); // 「2打目は」が間にあるので拾わない（仕様）
  const f=G(`ybDayFinal('残り約91y→52°で3オン')`);assert.strictEqual(f&&f.club,'52°');assert.strictEqual(f&&f.adj,'');
  assert.strictEqual(G(`ybDayFinal('残り約175y→5H')`).club,'5H');assert.strictEqual(G(`ybDayFinal('残り約160y・きつい上りで約15y長い→約175y→4H')`).adj,'きつい上りで約15y長い'.replace(/^きつい/,''));
});

// ④ 高低差：「2打目は＋15y」をティーショットに足さない
t('高低差は書いてある打数からだけ足す',()=>{
  assert.strictEqual(G(`gpsElev('arima',8,2)`),10);assert.strictEqual(G(`gpsElev('arima',8,3)`),15);assert.strictEqual(G(`gpsElev('arima',9,1)`),0);assert.strictEqual(G(`gpsElev('arima',9,2)`),15);assert.strictEqual(G(`gpsElev('arima',9,3)`),15);
  assert.strictEqual(G(`gpsElev('arima',14,1)`),-15);assert.strictEqual(G(`gpsElev('arima',17,1)`),5);assert.strictEqual(G(`gpsElev('arima',9)`),0);
});

// ④b GPSの枠の番手：1打目は作戦・刻むホールは作戦の2打目・番手表より遠ければ作戦・ほかは表
t('GPSの枠の番手の決め方（gpsClub）',()=>{
  const H=n=>JSON.stringify(G(`ROUND_BASE('2026-12-15').holes.find(h=>h[0]===${n})`));
  const r=(n,act,shot)=>G(`(({c,why})=>[c,why])(gpsClub('arima',${n},${H(n)},${act},${shot},clubFor(${act})))`);
  assert.deepStrictEqual([...r(4,165,1)],['4H','作戦']);   // 表なら5Hでも作戦の4H
  assert.deepStrictEqual([...r(12,173,2)],['58°','刻む']);
  assert.deepStrictEqual([...r(18,334,2)],['3H','作戦']);   // 番手表より遠い
  assert.deepStrictEqual([...r(1,143,2)],['7I','表']);
  assert.strictEqual(G(`gpsClub('arima',4,${H(4)},165,1,clubFor(165)).alt.c`),'6I'); /* 12/19の番手表：6I 152〜167y */
});
// ④c GPSの枠を実際に描く（12/14：コメントが行の続きを消して ReferenceError になった版を一度公開したので、描けることを機械で見る）
t('GPSの枠が本当に描ける（1打目・2打目・手で固定）',()=>{
  G(`YB={date:'2026-12-15',plan:'',hole:null};GPS.on=true;GPS.acc=8;GPS.hole=null;GPS.manual=null;`);
  const draw=pos=>{G(`GPS.hole=null;GPS.manual=null;GPS._cand=null;GPS.pos=${pos};gpsUpdate();`);return String(G('GPSEL.innerHTML'));}; // ホールの行き来止めを通さず、その場所の表示だけを見る
  const tee=draw('HOLE_GPS.arima["1"].t');
  assert.ok(/📍 1番/.test(tee),'1番と出ない');
  assert.ok(/ホール 383y/.test(tee)&&/1打目は/.test(tee)&&/ドライバー/.test(tee),'ティーで「ホール◯y → 1打目は ドライバー」が出ない：'+tee.slice(0,200));
  const mid=draw('(()=>{const h=HOLE_GPS.arima["9"],t=h.t,g=h.g[1],k=240/400;return [t[0]+(g[0]-t[0])*k,t[1]+(g[1]-t[1])*k];})()');
  assert.ok(/高低差\+15y/.test(mid),'9番の2打目に高低差+15yが出ない');
  assert.ok(/作戦：/.test(mid)&&/58°/.test(mid),'9番の2打目に「作戦：58°で刻む」が出ない：'+mid.slice(0,200));
  const six=draw('HOLE_GPS.arima["6"].t');
  assert.ok(/谷/.test(six)&&!/池/.test(six),'6番は「谷」であって「池」ではない：'+six.slice(0,220));
  const man=draw('HOLE_GPS.arima["5"].t');void man;
  G('GPS.manual=5;gpsUpdate();');
  assert.ok(/手で固定/.test(String(G('GPSEL.innerHTML'))),'手で固定の表示が出ない');
  G('GPS.manual=null;GPS.on=false;GPS.pos=null;');
});
// ④d GPSの池は、ほかの資料（図・作戦の文・左右）にも池があるホールだけ（12/14：衛星写真から付けた時に、となりのホールの池を拾っていた）
t('GPSの池は、ほかの資料にも池があるホールだけ',()=>{
  const bad=[];
  for(let n=1;n<=18;n++){
    if(!G(`HOLE_GPS.arima["${n}"].hz.filter(z=>z[0]==='w').length`))continue;
    const h=G(`ROUND_BASE('2026-12-15').holes.find(r=>r[0]===${n})`);
    const say=/池/.test(h[6])||/池/.test(JSON.stringify(G(`HOLE_SIDES.arima[${n}]||{}`)))||G(`(HOLE_MAPS.arima[${n}].hz||[]).some(z=>z.t==='w')`);
    if(!say)bad.push(n+'番');}
  assert.deepStrictEqual(bad,[],'GPSにだけ池があるホール：'+bad.join('・'));
});
// ④e 今が何打目か（8番：残239なら2打目・残47なら3打目＝3打目の高低差+15yが付く）
t('今が何打目か（gpsShot）',()=>{
  const at=r=>G(`(()=>{const h=HOLE_GPS.arima["8"],t=h.t,g=h.g[1],k=1-${r}/479,p=[t[0]+(g[0]-t[0])*k,t[1]+(g[1]-t[1])*k];
    const X=ROUND_BASE('2026-12-15');return gpsShot(p,h,X,X.holes.find(x=>x[0]===8),'arima',8,${r});})()`);
  assert.strictEqual(at(239),2);assert.strictEqual(at(47),3);
  assert.strictEqual(G(`gpsElev('arima',8,3)`),15);
});
// ⑤ 高低差：作戦の文の「上りで約Ny長い」と HOLE_ELEV が同じ数字
t('高低差：作戦の文と HOLE_ELEV が同じ数字',()=>{
  G("ROUND_BASE('2026-12-15')").holes.forEach(h=>{const m=/(上り|打ち上げ)で約(\d+)y長/.exec(h[6]);if(!m)return;
    const k=/(\d)打目[^。]{0,12}(上り|打ち上げ)で約/.exec(h[6]);const sh=k?+k[1]:2;const e=G(`gpsElev('arima',${h[0]},${sh})`);assert.strictEqual(e,+m[2],`${h[0]}番：文は${sh}打目+${m[2]}y・HOLE_ELEVは${e}`);});
});
// ⑥ 当日の行（作戦の文の番手）と番手表（clubFor）の食い違いが増えていない（12/14：7・10・18番の3つ（高低差込み）。表は「となりとのまん中で区切る」・文は「届く番手」）
t('当日の行と番手表の番手の食い違いが増えていない',()=>{
  /* 12/19：終わった有馬ではなく、次のラウンド（ぜん 1/11）で見る。番手表が変わったら作戦の文も直す */
  const x=G("ROUND_BASE('2027-01-11')");const bad=[];
  x.holes.forEach(h=>{const fin=G(`ybDayFinal(${JSON.stringify(h[6])})`);if(!fin)return;
    const auto=G(`(()=>{const x=ROUND_BASE('${x.date}'),h=x.holes.find(r=>r[0]===${h[0]});let m=HOLE_MAPS[x.mapKey][${h[0]}];
      const tc=teeCodeOf(x,h);if(tc&&h[1]>3&&m.t&&m.t[0])m={...m,t:[[m.t[0][0],m.t[0][1],tc,m.t[0][3]],...m.t.slice(1)]};
      m=tmAdjust(m);m=teeChord(x.mapKey,${h[0]},m);m=ybShotsAdj(x.mapKey,${h[0]},m);
      const ps=planShots(x,h,m,null,null),L=ps[ps.length-1];return L&&L.rest>=15?(clubFor(L.rest+gpsElev(x.mapKey,${h[0]},2))||{}).c:null;})()`);
    if(auto&&auto!==fin.club)bad.push(`${h[0]}番 作戦${fin.club}/表${auto}`);});
  assert.ok(bad.length<=3,'食い違いが増えた：'+bad.join('・'));
});
// ⑥b 図のバンカー・池の距離（出典つき）が、衛星写真で付けたGPSの位置と合っている（12/15：図だけ白ティーの数字で10〜20y手前だった）
t('図のハザードの距離とGPSの位置が合っている',()=>{
  const g=G('HOLE_GPS.arima'),bad=[];
  /* ティーショットの飛球線（ティー→最初の曲がり角）に沿った距離と、ルート全体に沿った距離の2通りで測る */
  const frames=(h,p)=>{const k=Math.cos(h.t[0]*Math.PI/180),Y=111195/0.9144;
    const xy=q=>[(q[1]-h.t[1])*k*Y,(q[0]-h.t[0])*Y];const P=xy(p);
    const A=xy(h.w&&h.w.length?h.w[0]:h.g[1]),L=Math.hypot(A[0],A[1]),u=[A[0]/L,A[1]/L];
    const line=P[0]*u[0]+P[1]*u[1];
    const pts=[h.t,...h.w,h.g[1]].map(xy);let acc=0,best=null;
    for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),v=[(b[0]-a[0])/l,(b[1]-a[1])/l];
      const tt=Math.max(i===1?-1e9:0,Math.min(i===pts.length-1?1e9:l,(P[0]-a[0])*v[0]+(P[1]-a[1])*v[1]));
      const q=[a[0]+v[0]*tt,a[1]+v[1]*tt],d=Math.hypot(P[0]-q[0],P[1]-q[1]);
      if(!best||d<best.d)best={d,along:acc+tt};acc+=l;}
    return [line,best.along];};
  for(let n=1;n<=18;n++){const h=g[n];if(!h)continue;
    G(`hzSrc("arima",${n})`).forEach(z=>{const c=(z.f+z.c)/2,r=(z.c-z.f)/2;
      const hit=(h.hz||[]).some(q=>q[0]===z.t&&frames(h,[q[1],q[2]]).some(d=>Math.abs(d-c)<=8)&&Math.abs(q[3]-r)<=4);
      if(!hit)bad.push(`${n}番の${z.t==='b'?'バンカー':'池'} 図は${z.f}〜${z.c}y`);});}
  assert.deepStrictEqual(bad,[],'図とGPSが合わない：'+bad.join('・'));
});
// ⑥c 図にグリーン脇のバンカーがあるホールは、GPSにもバンカーが入っている（12/15：16番だけ空だった）
t('図にバンカーがあるホールはGPSにも入っている',()=>{
  const g=G('HOLE_GPS.arima'),bad=[];
  for(let n=1;n<=18;n++){const h=g[n];if(!h)continue;
    const fig=G(`((HOLE_MAPS.arima[${n}]||{}).hz||[]).filter(z=>z.t==='b').length`);
    if(fig&&!(h.hz||[]).some(q=>q[0]==='b'))bad.push(n+'番');}
  assert.deepStrictEqual(bad,[],'GPSにバンカーがないホール：'+bad.join('・'));
});
// ⑥d ヤーデージブックのホールの行が、ホールマップと同じ（種類の色・ミドル/ロング/ショート・難易度の丸）
t('ヤーデージブックのホールの行がホールマップと同じ',()=>{
  const html=G('(()=>{const x=ROUND_BASE("2026-12-15");return ybJump(x,x.holes,19);})()');
  const x=G('ROUND_BASE("2026-12-15")');
  x.holes.forEach(h=>{
    const re=new RegExp(`<button style="--jc:([^"]+)" data-i="\\d+" data-n="${h[0]}"[^>]*>(.*?)</button>`);
    const m=re.exec(html);assert.ok(m,`${h[0]}番のボタンがない`);
    assert.strictEqual(m[1],G(`PAR_COL(${h[1]})`),`${h[0]}番の色が種類の色と違う`);
    assert.ok(m[2].includes(`>${G(`PAR_NAME(${h[1]})`)}<`),`${h[0]}番に ${G(`PAR_NAME(${h[1]})`)} が出ていない`);
    const rk=G(`RANKOF("arima",${h[0]})`);
    if(rk)assert.ok(m[2].includes(`>${rk}</i>`),`${h[0]}番に難易度${rk}位の丸が出ていない`);});
  /* 中に字を入れたので、ホール番号は data-n で見つける（textContent だと「1ミドル」になる） */
  assert.ok(/dataset\.n/.test(R('gps.js'))&&/dataset\.n/.test(R('yardage.js')),'ホール番号を文字から読んでいる');
});
// ⑨ ゴルフ場マップ：行った所が新しい順・スイッチでオフにすると数えないが行は残る（12/15 洋平さんの指示）
t('ゴルフ場マップが新しい順で、オンオフで数を外せる',()=>{
  vm.runInContext(R('gmap.js'),ctx,{filename:'gmap.js'});
  G(`GMAP_PREFS=[['28','兵庫','M0 0']];GM_DATA={'28':[['有馬カンツリー倶楽部',0,0,'神戸市北区','',''],['宝塚クラシックゴルフ倶楽部',0,0,'宝塚市','',''],['三田ゴルフクラブ',0,0,'三田市','',''],['ヤシロカントリークラブ',0,0,'加東市','',''],['妙見富士カントリークラブ',0,0,'川西市','',''],['東条湖カントリー倶楽部',0,0,'加東市','','']]};window.GMAP_USER={v:{},x:{}};`);
  const dates=()=>G('(()=>{const V=gmVisits([]);return Object.keys(V).filter(n=>V[n].d.length).sort((a,b)=>gmSortKey(V[a])<gmSortKey(V[b])?1:-1).map(n=>V[n].d[V[n].d.length-1]);})()');
  const d=dates();assert.ok(d.length>=3,'行ったゴルフ場が少なすぎる');
  d.forEach((x,i)=>{if(i)assert.ok(d[i-1]>=x,`新しい順になっていない：${d[i-1]} のあとに ${x}`);});
  const k=()=>G('Object.values(gmVisits([])).filter(gmPlayed).length');
  const before=k();const name=G('(()=>{const V=gmVisits([]);return Object.keys(V).find(n=>V[n].d.length);})()');
  G(`window.GMAP_USER={v:{},x:{${JSON.stringify(name)}:1}}`);
  assert.strictEqual(k(),before-1,'オフにしても制覇の数が減らない');
  assert.ok(G(`gmHasRec(gmVisits([])[${JSON.stringify(name)}])`),'オフにしたら行ごと消えてしまう（戻せない）');
  assert.ok(/aria-checked="false"/.test(G('gmPrefHtml("28",gmVisits([]))')),'オフのスイッチが出ていない');
  G('window.GMAP_USER={v:{},x:{}}');assert.strictEqual(k(),before,'オンに戻しても数が戻らない');
});
// ⑩ 市区町村の地図：47都道府県ぶんそろっていて、ゴルフ場の緯度経度が正しい市区町村に入る
//    （国土地理院の逆ジオコーダ LonLatToAddress で確かめた答えと同じになること）
t('市区町村の形がそろっていて、ゴルフ場の場所が合っている',()=>{
  const dir=path.join(__dirname,'..','cities');
  const files=fs.readdirSync(dir).filter(f=>/^\d\d\.json$/.test(f));
  assert.strictEqual(files.length,47,`市区町村のファイルが ${files.length} 個しかない`);
  const D=JSON.parse(R('cities/28.json'));
  ['pc','n','w','h','lon','lat','kx','ky','c'].forEach(k=>assert.ok(D[k]!==undefined,`cities/28.json に ${k} がない`));
  assert.ok(D.c.length>=40,`兵庫の区画が ${D.c.length} しかない`);
  D.c.forEach(c=>{c[3]=G(`gmRings(${JSON.stringify(c[2])})`);});
  ctx.CITY28=D;
  const at=(lat,lon)=>G(`(()=>{const D=CITY28;const p=gmXY(D,${lat},${lon});const h=D.c.find(c=>gmIn(c[3],p[0],p[1]));return h?h[0]:'';})()`);
  [[34.90417,135.17516,'三田市','有馬カンツリー倶楽部'],
   [34.90428,135.23503,'三田市','三田ゴルフクラブ'],
   [34.84191,135.32843,'宝塚市','宝塚クラシックゴルフ倶楽部'],
   [34.94319,134.99044,'加東市','ヤシロCC'],
   [35.08544,134.92466,'多可郡多可町','妙見富士CC']].forEach(([la,lo,want,nm])=>{
     assert.strictEqual(at(la,lo),want,`${nm} の市区町村が ${at(la,lo)} になっている（国土地理院は ${want}）`);});
});
// ⑦ sw.js の版：JSを変えたのに版が前のコミットのままなら止める
t('sw.js の版が前のコミットより上がっている',()=>{
  const cp=require('child_process'),cwd=path.join(__dirname,'..');
  const v=+/yohei-training-v(\d+)/.exec(R('sw.js'))[1];let old=0,changed=false;
  try{old=+/yohei-training-v(\d+)/.exec(cp.execSync('git show HEAD:sw.js',{cwd,stdio:['ignore','pipe','ignore']}).toString())[1];
    changed=cp.execSync('git status --porcelain -- . ":!sw.js" ":!tests" ":!CLAUDE.md"',{cwd,stdio:['ignore','pipe','ignore']}).toString().trim()!=='';}catch{}
  if(changed)assert.ok(v>old,`JSを変えたのに sw.js の版が v${old} のまま`);
});
// ⑨ ホール図のショットの位置は「線からの左右」。ドッグレッグで曲がった先の横の位置を入れると、線から大きく外れる（12/18 吉川7番の2打目）
t('ホール図のあるコースのショットは線から30y以内',()=>{const H=G('HOLE_MAPS'),I=G('ILLUS');const bad=[];
  for(const k in H){if(!I[k]||k==='taka')continue;for(const n in H[k])(H[k][n].t||[]).forEach((q,i)=>{if(Math.abs(q[0])>30)bad.push(`${k} ${n}番 ${i+1}打目 x=${q[0]}`);});}
  assert.ok(!bad.length,bad.join('、'));});
// ⑧ sw.js の版が数字で入っている
t('sw.js の版（yohei-training-vN）がある',()=>{const m=/yohei-training-v(\d+)/.exec(R('sw.js'));assert.ok(m&&+m[1]>0);});

console.log(`${ok}/${ok+ng} OK`);process.exit(ng?1:0);
