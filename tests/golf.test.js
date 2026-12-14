// ゴルフの数字のテスト（12/14 評価で追加）：node tests/golf.test.js
// 画面（DOM）なしで、番手表・ホールの距離・GPSの座標・当日の番手を確かめる
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,parseInt,parseFloat,isNaN,isFinite,
  window:{},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},
  document:{addEventListener(){},createElement:()=>({}),createElementNS:()=>({setAttribute(){}}),querySelectorAll:()=>[],querySelector:()=>null,getElementById:()=>null},
  navigator:{},addEventListener(){},setInterval(){},clearInterval(){},requestAnimationFrame(){},
  $:()=>null,esc:s=>String(s==null?'':s),today:()=>new Date().toISOString().slice(0,10)};
vm.createContext(ctx);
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
  assert.strictEqual(G(`gpsElev('arima',9,1)`),0);assert.strictEqual(G(`gpsElev('arima',9,2)`),15);assert.strictEqual(G(`gpsElev('arima',9,3)`),15);
  assert.strictEqual(G(`gpsElev('arima',14,1)`),-15);assert.strictEqual(G(`gpsElev('arima',17,1)`),5);assert.strictEqual(G(`gpsElev('arima',9)`),0);
});

// ⑤ sw.js の版が数字で入っている
t('sw.js の版（yohei-training-vN）がある',()=>{const m=/yohei-training-v(\d+)/.exec(R('sw.js'));assert.ok(m&&+m[1]>0);});

console.log(`${ok}/${ok+ng} OK`);process.exit(ng?1:0);
