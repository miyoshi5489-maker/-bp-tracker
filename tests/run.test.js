// ランと「今日」の数字のテスト（12/14 評価で追加）：node tests/run.test.js
// 画面（DOM）なしで、関門の合否・ページが落ちないか・走った記録の当てはめ・予想タイム・週のメニューを確かめる
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const ROOT=path.join(__dirname,'..');
const R=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const pad=n=>String(n).padStart(2,'0');
// app.js は DOM がないと読めないので、ラン画面が使う道具だけを用意する
const ctx={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,parseInt,parseFloat,isNaN,isFinite,Boolean,Promise,
  localStorage:{getItem:()=>null,setItem(){},removeItem(){}},
  document:{addEventListener(){},getElementById:id=>id==='p-runstats'?ctx.EL:null,querySelectorAll:()=>[],querySelector:()=>null,createElement:()=>({}),body:{appendChild(){}}},
  setInterval:()=>1,clearInterval(){},setTimeout:()=>1,addEventListener(){},navigator:{},scrollY:0,scrollTo(){},
  EL:{innerHTML:'',insertAdjacentHTML(pos,h){this.innerHTML+=h;}},
  pad,km1:n=>(Math.round(n*10)/10).toFixed(1),esc:s=>String(s==null?'':s),
  paceStr:sec=>{const t=Math.round(sec),m=Math.floor(t/60),s=t%60;return `${m}'${pad(s)}"`;}};
vm.createContext(ctx);vm.runInContext('window=this;globalThis.window=this;',ctx);
vm.runInContext(R('plan.js'),ctx,{filename:'plan.js'});
vm.runInContext(`var PLAN=window.PLAN,U=PLAN.util;
 var TODAY='2026-12-14';var addDays=U.addDays,diffDays=U.diffDays,mondayOf=U.mondayOf,parse=U.parse,ymd=U.ymd,today=()=>TODAY;
 var RACE=PLAN.RACE,plannedKm=PLAN.plannedKm;var DOW=['日','月','火','水','木','金','土'];
 var md=s=>{const d=parse(s);return (d.getMonth()+1)+'/'+d.getDate()+'（'+DOW[d.getDay()]+'）';};
 var bar=()=>'';var RECS=[];var getRecs=async()=>RECS;var $=id=>document.getElementById(id);
 var byDate=r=>{const m={};(r||[]).forEach(x=>(m[x.date]=m[x.date]||[]).push(x));return m;};`,ctx);
for(const f of ['runstats.js','tstatus.js','rundetail.js','runner.js','fplan.js'])vm.runInContext(R(f),ctx,{filename:f});
const G=s=>vm.runInContext(s,ctx);
const PLANX=ctx.window.PLAN;
const G2=(fn,recs,t)=>{ctx.__a=recs;return vm.runInContext(`PLAN.${fn}('2026-12-14',this.__a,'${t}')`,ctx);};
let ng=0,ok=0;const t=(n,fn)=>{try{fn();ok++;console.log('ok   '+n);}catch(e){ng++;console.log('NG   '+n+'\n     '+(e&&e.message));}};
const mk=(d,km,sec,hr,cat)=>({id:+d.replace(/-/g,''),date:d,cat:cat||'run',exercises:[],runDist:km,runTime:sec,runHr:hr||0,note:''});
// 直近8週ぶんの地ならし（週3本・約30km）
const base=(()=>{const out=[];let d='2026-10-19';for(let w=0;w<8;w++){[1,3,6].forEach((o,i)=>out.push(mk(G(`PLAN.util.addDays('${d}',${o})`),[8,7,15][i],[8,7,15][i]*400,140)));d=G(`PLAN.util.addDays('${d}',7)`);}return out;})();
async function page(recs,extra){ctx.RECS=recs;G('RECS=this.RECS;EL.innerHTML="";window.RUN_RECS=RECS.filter(r=>r.runDist>0);');
  G(`window.RUN_FRIENDS_LIVE=${JSON.stringify((extra&&extra.friends)||null)};window.FRIEND_REC=null;window.RUN_DETAIL=null;window.GARMIN_WELL=null;window.GARMIN_SLEEP=null;`);
  await G('window.renderRunStats()');return String(G('EL.innerHTML'));}

(async()=>{
// ① 関門：目標より遅いランを「✓ 達成」にしない／記録を直したら判定も変わる
await (async()=>{const n='関門の合否（速さを見る・記録を直したら判定も変わる）';try{
  G("TODAY='2026-12-18'"); // 関門は日が過ぎてから出る
  const slow=base.concat([mk('2026-12-17',10.2,55*60,168)]);
  const gateSeg=h=>{const i=h.indexOf('次の関門');assert.ok(i>0,'「次の関門」の欄が出ていない');const j=h.indexOf('10km本気走',i);return h.slice(j,j+900);};
  const h=await page(slow);
  assert.ok(!/✓ 達成/.test(gateSeg(h)),'55分の10kmを「✓ 達成」にしている');
  assert.strictEqual(G('PLAN.sub330Status(RECS)').okTen,false,'sub330Status も達成にしている');
  const fast=base.concat([mk('2026-12-17',10.1,46*60+30,172)]);
  const h2=await page(fast);
  assert.ok(/✓ 達成/.test(gateSeg(h2)),'46分30秒の10kmが「達成」にならない');
  assert.strictEqual(G('PLAN.sub330Status(RECS)').okTen,true,'記録を直したのに古い判定のまま（キャッシュが中身を見ていない）');
  G("TODAY='2026-12-14'");ok++;console.log('ok   '+n);}catch(e){G("TODAY='2026-12-14'");ng++;console.log('NG   '+n+'\n     '+e.message);}})();

// ② ランのページが本当に描ける（記録0件・1件・仲間の形がそろわない）
await (async()=>{const n='ランのページが描ける（0件／1件／仲間の形がそろわない）';try{
  assert.ok((await page([])).length>1000,'記録0件で描けない');
  assert.ok((await page([mk('2026-12-10',10,3750,142)])).length>1000,'記録1件で描けない');
  const cases=[{at:'2026-12-14 20:00',people:[]},{people:[{name:'西田 勇貴',score:1000}]},
    {at:'2026-12-14 20:00',people:[{name:'西田 勇貴'},{me:true}]},{at:'2026-12-14 20:00',challenge:null,people:[{name:'大喜多 佑介',score:1,runs:[]}]}];
  for(const f of cases){const h=await page(base,{friends:f});
    assert.ok(h.length>1000,'仲間の形 '+JSON.stringify(f).slice(0,40)+' で描けない');
    assert.ok(!/NaN|Infinity/.test(h),'NaN・Infinity が画面に出た：'+JSON.stringify(f).slice(0,40));}
  ok++;console.log('ok   '+n);}catch(e){ng++;console.log('NG   '+n+'\n     '+e.message);}})();

// ⑰ 12/17：アップ・本番・ダウンを3本に分けて記録した本気走も「やった」と数える（日曜に動かしていた）
t('3本に分けて記録した本気走を数える',()=>{
  const mk2=(d,km,sec,hr,id)=>Object.assign(mk(d,km,sec,hr),{id});
  const R3=base.concat([mk2('2026-12-17',1.6,1.6*521,140,1),mk2('2026-12-17',10.03,2974,164,2),mk2('2026-12-17',1.42,1.42*465,116,3),mk2('2026-12-14',3.5,1351,139,4),mk2('2026-12-15',2.02,851,130,5),mk2('2026-12-16',2.79,1090,135,6)]);
  const sc=G('PLAN').weekSchedule('2026-12-14',R3,'2026-12-17');
  assert.ok(sc.keys.find(k=>k.type==='gate').done,'3本に分けた本気走を「やった」と数えていない');
  assert.ok(!sc.days.flatMap(d=>d.plan.map(p=>p.name)).some(x=>/本気走/.test(x)),'走ったのに本気走が別の日に残っている');
  const d18=sc.days.find(d=>d.d==='2026-12-18');
  /* 12/17 洋平さん：抜歯で12/18〜20は激しい運動なし（plan.js の REST_PIN）。翌日のリカバリーは⑱の1〜2月で見張る */
  assert.ok(d18.blocked&&!d18.plan.length,'抜歯のあとの12/18にランが入っている：'+JSON.stringify(d18.plan.map(p=>p.name)));
  assert.ok(!sc.days.filter(d=>d.d>='2026-12-18').some(d=>d.plan.length),'抜歯のあとの12/18〜20にランが入っている');
});

// ⑱ 12/17 精度：メニューどおりに走ったら週の目標に届く（前は1/11週が48.5/52km・2/1週が42/46km。アップ・ダウンをイージー1回に数えて残りが消えた分も）
t('メニューどおりに走れば週の目標に届く',()=>{
  const P=G('PLAN'),U=P.util;let recs=base.slice();let id=900;const day=(d,km,sp,hr)=>recs.push(Object.assign(mk(d,km,km*sp,hr),{id:id++}));
  const tot={},tgt={};
  for(let d='2027-01-04';d<='2027-02-14';d=U.addDays(d,1)){const mon=U.mondayOf(d);const sc=P.weekSchedule(mon,recs,d);if(d===mon)tgt[mon]=sc.target;
    for(const p of sc.days.find(x=>x.d===d).plan){if(p.km>=8&&p.type!=='easy'){day(d,2,400,130);day(d,p.km-3,p.type==='long'?430:300,p.type==='long'?140:160);day(d,1,420,120);}else day(d,p.km,p.type==='easy'?390:300,135);}}
  recs.filter(r=>r.date>='2027-01-04').forEach(r=>{const m=U.mondayOf(r.date);tot[m]=(tot[m]||0)+r.runDist;});
  for(const m of Object.keys(tgt))assert.ok(tot[m]>=tgt[m]*0.95,`${m}の週：メニューどおりで${(tot[m]||0).toFixed(1)}km、目標${tgt[m]}km`);
});

// ③ 走った記録の当てはめ：本気走はLSDではない／筋トレと同じ日のラン（cat='full'）も数える
t('走った記録の当てはめ（本気走をLSDに数えない）',()=>{
  const sc=G('PLAN').weekSchedule('2026-12-14',base.concat([mk('2026-12-17',13,13*282,172)]),'2026-12-18');
  const gate=sc.keys.find(k=>k.type==='gate'),lsd=sc.keys.find(k=>k.type==='long');
  assert.ok(gate.done,'本気走を「やった」と数えていない');
  assert.ok(!lsd.done,'本気走をLSDに数えている');
  assert.ok(!sc.days.flatMap(d=>d.plan.map(p=>p.name)).some(x=>/本気走/.test(x)),'走ったのに本気走が予定に残っている');
  const m=/window\.RUN_RECS=CACHE\.filter\(([^)]*)\)/.exec(R('app.js'));
  assert.ok(m&&!/cat===['"]run['"]/.test(m[1]),'RUN_RECS が cat==="run" のランしか数えていない（筋トレと同じ日のランが消える）');
  assert.ok(G('PLAN').weekSchedule('2026-12-14',base.concat([mk('2026-12-17',13,13*282,172,'full')]),'2026-12-18').keys.some(k=>k.done),'cat が full のランを週のメニューが数えていない');
});

// ④ 予想タイム：0件でnull・1件でも出る・遅いジョグで良くならない・ありえない値を出さない
t('予想タイムの筋が通っている',()=>{
  const P=(a,d)=>G('window.RUNPRED')(a,d||'2026-12-14');
  assert.strictEqual(P([]).pro,null,'記録0件でnullでない');
  assert.ok(P([{d:'2026-12-13',km:6,sec:2300,hr:140}]).pro>0,'記録1件で出ない');
  assert.strictEqual(P([{d:'2026-12-13',km:0,sec:0,hr:0}]).pro,null,'0kmの記録で出てしまう');
  const A=base.map(r=>({d:r.date,km:r.runDist,sec:r.runTime,hr:r.runHr})).concat([{d:'2026-12-05',km:8,sec:8*280,hr:174}]);
  const x=P(A).pro,y=P(A.concat([{d:'2026-12-13',km:5,sec:5*480,hr:120}])).pro;
  assert.ok(y>=x*0.99,`とても遅いジョグで予想が ${Math.round((1-y/x)*100)}% 良くなった`);
  assert.ok(x>2*3600&&x<7*3600,'予想が2〜7時間の外：'+x);
  // 心拍の外れ値1本で大きく良くならない（12/14 評価）
  const z=P(A.concat([{d:'2026-12-12',km:4,sec:4*330,hr:195}])).pro;
  assert.ok(z>=x*0.96,`心拍195の1本で予想が ${Math.round((1-z/x)*100)}% 良くなった`);
});

// ⑤ 週のメニュー：数字が読める・合計が目標に近い・見送りなし・靴の名前が1つ・走る日の数
t('週のメニューの数字（全部の週）',()=>{
  const P=G('PLAN');const bad=[];
  P.RUN_WEEKS.forEach(w=>{const sc=P.weekSchedule(w.mon,[],w.mon);
    assert.ok(sc,w.mon+' の週が作れない');
    sc.keys.forEach(k=>{if(!(k.km>0))bad.push(`${w.mon} ${k.name} の km が読めない`);});
    if(sc.dropped.length&&w.mon!=='2026-12-14')bad.push(`${w.mon} 入る日がなくて見送り：${sc.dropped.map(k=>k.name)}`);
    const tot=sc.days.reduce((a,d)=>a+d.plan.reduce((b,p)=>b+(p.km||0),0),0);
    const normal=w.mon>='2026-12-21'&&w.mon!==P.util.mondayOf(P.RACE); /* 過ぎた週・抜歯でお休みした12/14週・レース週は形が特別 */
    if(normal&&Math.abs(tot-sc.target)>sc.target*0.12)bad.push(`${w.mon} 日ごとの合計 ${Math.round(tot)}km が目標 ${sc.target}km と合わない`);
    sc.days.forEach(d=>d.plan.forEach(p=>{if(p.shoe!==P.shoeOf(p.name))bad.push(`${w.mon} ${p.name} の靴が shoeOf と違う（${p.shoe}／${P.shoeOf(p.name)}）`);
      if(/<[a-z/]/i.test(String(p.detail||'')))bad.push(`${w.mon} ${p.name} の文にタグが入っている（そのまま文字で出る）`);}));
    const nd=sc.days.filter(d=>d.plan.length).length;
    if(w.mon>='2027-01-04'&&w.mon<='2027-02-15'&&nd<5)bad.push(`${w.mon} 走る日が ${nd} 日（1月からは週5日の約束）`);
  });
  assert.deepStrictEqual(bad,[],'\n     '+bad.join('\n     '));
});

// ⑥ 行末コメントの事故：行の途中の「//」が後ろのコードを飲み込んでいないか
//    （gps.js・plan.js・app.js・holemaps.js で4回起きた。1行が長いので目では見つけられない）
t('行の途中の「//」が後ろのコードを消していない',()=>{
  // うしろから伸ばして「ASCIIだけ・;か}で終わる・JSとして読める」かたまりを探す。
  // 前の形は、代入だけ（HM.L=L;）・引数に()のある呼び出し・for(;;){ … を取りこぼしていた（実際に出荷した gps.js の形も）
  const CODEY=/[A-Za-z_$][A-Za-z0-9_$.\[\]]*\s*(=[^=>]|\(|\+\+|--)|\b(return|break|continue|throw|if|for|while)\b/;
  const liveCode=rest=>{const x=String(rest).replace(/\s+$/,'');
    for(let k=x.length-1;k>=0;k--){const cand=x.slice(k).trim();
      if(cand.length<4)continue;
      if(!/^[\x20-\x7E]+$/.test(cand))break;            /* 日本語が出たら、そこから先は説明文 */
      if(!/[;}]$/.test(cand)||!CODEY.test(cand))continue;
      try{new vm.Script('function __t(){'+cand+'\n}');return cand;}catch(e){}}
    return null;};
  const tailOf=ln=>{let q=null;for(let j=0;j<ln.length;j++){const c=ln[j];
      if(q){if(c==='\\'){j++;continue;}if(c===q)q=null;continue;}
      if(c==='"'||c==="'"||c==='`'){q=c;continue;}
      if(c==='/'&&ln[j+1]==='/')return ln.slice(j+2);
      if(c==='/'&&ln[j+1]==='*'){const e=ln.indexOf('*/',j+2);if(e<0)return null;j=e+1;}}
    return null;};
  /* 見張りの自己点検：実際に起きた形は必ず見つけ、ふつうの説明文は拾わない */
  ['x=1; // ふだを作る HM.L=L;','var a; // 説明 f(g());','// 説明 for(var i=0;i<3;i++){ q(); }']
    .forEach(z=>assert.ok(liveCode(tailOf(z)),'見張りが効いていない：'+z));
  ['var z=1; // 12/11 洋平さん：図のふだは出さない（OBは線だけ）','var y=2; // wxAdj（風の補正）を足した']
    .forEach(z=>assert.ok(!liveCode(tailOf(z)),'ふつうの説明文を誤って拾った：'+z));
  const bad=[];const walk=d=>fs.readdirSync(d,{withFileTypes:true}).forEach(e=>{
    if(e.name==='node_modules'||e.name[0]==='.')return;const q=path.join(d,e.name);
    if(e.isDirectory())walk(q);
    else if(e.name.endsWith('.js'))fs.readFileSync(q,'utf8').split('\n').forEach((ln,i)=>{
      const r=tailOf(ln);const code=r==null?null:liveCode(r);
      if(code)bad.push(path.relative(ROOT,q)+':'+(i+1)+'  …'+code.slice(0,80));});});
  walk(ROOT);
  assert.deepStrictEqual(bad,[],'コメントの後ろにコードが残っている（そこは動かない）：\n     '+bad.join('\n     '));
});
// ⑦ getRecs が記録を返す（返さないと「今日」もラン画面も「読み込み中…」で止まる）
t('app.js の getRecs が記録を返し、未送信バッジも出す',()=>{
  const m=/async function getRecs\(force\)\{[\s\S]*?\n\}/.exec(R('app.js'));
  assert.ok(m,'getRecs が見つからない');
  assert.ok(/\n\s*CACHE=mergePend\(list\)[\s\S]*return CACHE;/.test(m[0]),'getRecs の中で「return CACHE;」が生きていない（記録が undefined で返る）');
  assert.ok(/pendBadge\(\);/.test(m[0]),'getRecs の中で pendBadge() が生きていない');
});

// ⑧ ゆっくりのLSDを「本気走をやった」と数えない／タイムを直したらメニューも作り直す
t('ゆっくりのLSDを本気走に数えない（キャッシュの取り違えも）',()=>{
  const slow=base.concat([mk('2026-12-16',13,13*435,140)]); /* 7'15"/km の LSD */
  const fast=base.concat([mk('2026-12-16',13,13*282,172)]); /* 4'42"/km の本気走 */
  const a=G2('weekSchedule',slow,'2026-12-16'),b=G2('weekSchedule',fast,'2026-12-16');
  assert.notStrictEqual(a,b,'距離が同じでタイムだけ違う記録に、同じ答えを返している（キャッシュのキーにタイムが入っていない）');
  const gate=k=>k.keys.find(x=>x.type==='gate'),long=k=>k.keys.find(x=>x.type==='long');
  assert.ok(!gate(a).done,'7\'15"/km の LSD を「10km本気走をやった」と数えている');
  assert.ok(long(a).done,'7\'15"/km の13kmを LSD に数えていない');
  assert.ok(gate(b).done,'4\'42"/km の13kmを本気走に数えていない');
  assert.ok(a.days.some(d=>d.plan.some(p=>/本気走/.test(p.name))),'本気走をやっていないのに、予定から消えている');
  /* 距離だけ手で入れた記録（タイムなし）も本気走に化けない */
  const noT=base.concat([{id:1,date:'2026-12-16',cat:'run',exercises:[],runDist:13,runTime:0,runHr:0,note:''}]);
  assert.ok(!gate(G2('weekSchedule',noT,'2026-12-16')).done,'タイムなしの記録を本気走に数えている');
});
// ⑨ 関門（runstats.js の gates）の距離が、その週のポイント練習と合っている
t('関門の距離が週のプランと合っている',()=>{
  const src=R('runstats.js');const seg=src.slice(src.indexOf('const gates=['));
  const gs=[...seg.slice(0,seg.indexOf('].map')).matchAll(/\{d:(?:'([\d-]+)'|RACE)[\s\S]*?dist:([\d.]+)/g)].map(m=>({d:m[1],dist:+m[2]}));
  assert.ok(gs.length>=5,'関門が読み取れない');
  const bad=[];
  gs.forEach(g=>{if(!g.d||g.d>=PLANX.RACE)return;const w=PLANX.runWeek(g.d);if(!w)return bad.push(`${g.d} の週が RUN_WEEKS にない`);
    const kms=w.key.map(k=>+((String(k[1]).match(/約?(\d+(?:\.\d+)?)km/)||[])[1]||0));
    if(!kms.some(k=>Math.abs(k-g.dist)<=1.5))bad.push(`${g.d} の関門 ${g.dist}km が、その週のポイント練習（${kms.join('・')}km）にない`);});
  assert.deepStrictEqual(bad,[],'\n     '+bad.join('\n     '));
});
// ⑩ 月の目標が、週のプランの合計とも、画面に出る文とも合っている（前は4通りに割れていた）
t('月の目標が週のプランの合計と合っている',()=>{
  const src=R('runstats.js');const m=/const MON_GOAL=\[(.*?)\];/.exec(src);assert.ok(m,'MON_GOAL が読めない');
  const goals=[...m[1].matchAll(/\['(\d{4}-\d{2})',(\d+)\]/g)].map(x=>[x[1],+x[2]]);
  assert.ok(goals.length>=2,'MON_GOAL が2件ない');
  const U=PLANX.util,bad=[];
  goals.forEach(([k,g])=>{const end=U.addDays(U.addDays(k+'-01',31).slice(0,7)+'-01',-1);
    const plan=PLANX.plannedKm(k+'-01',end);
    if(Math.abs(plan-g)>g*0.1)bad.push(`${k} の目標 ${g}km が、週プランの合計 ${Math.round(plan)}km と1割以上ちがう`);});
  assert.deepStrictEqual(bad,[],'\n     '+bad.join('\n     '));
});
// ⑪ ランの中身が崩れていても部品が落ちない（1本に s がないだけでラン画面が全部止まっていた）
t('ランの中身が崩れても部品が落ちない',()=>{
  const cases=[null,{},{runs:{}},{runs:{a1:{d:'2026-12-10',km:10}}},{runs:{a1:{d:'2026-12-10',km:10,s:[]}}},
    {runs:{a1:{d:'2026-12-10',km:10,s:[null,[30,140,176,5]]}}}];
  for(const D of cases){const tag=JSON.stringify(D)||'null';
    ctx.__RD=D;G('window.RUN_DETAIL=this.__RD;window.RUN_RECS=[];');
    assert.doesNotThrow(()=>G('window.runDetailCard&&window.runDetailCard()'),'runDetailCard が落ちた：'+tag);
    ctx.__R2=base.concat([mk('2026-12-13',10,3600,140)]);G('window.RUN_RECS=this.__R2;');
    assert.doesNotThrow(()=>G("window.runnerButton&&window.runnerButton('me','2026-12-14')"),'runnerButton が落ちた：'+tag);
    const h=String(G('window.runDetailCard?window.runDetailCard():""'))+String(G('window.runnerButton?window.runnerButton("me","2026-12-14"):""'));
    assert.ok(!/NaN|Infinity|undefined/.test(h),'NaN・Infinity・undefined が出た：'+tag);}
  G('window.RUN_DETAIL=null;window.RUN_RECS=[];');
});

// ⑫〜⑯ 2回目の評価（12/15）で足した分。plan.js を別の箱に読み直して、localStorage と SCHED_CACHE を1件ずつ分ける
const KNEE={};
const fresh=()=>{const c={console,Math,Date,JSON,Number,String,Object,Array,Set,Map,RegExp,parseInt,parseFloat,isNaN,isFinite,Boolean,Promise,
  localStorage:{getItem:k=>(k in KNEE?KNEE[k]:null),setItem(k,v){KNEE[k]=String(v);},removeItem(k){delete KNEE[k];}},
  document:{addEventListener(){},getElementById:()=>null,querySelectorAll:()=>[],querySelector:()=>null,createElement:()=>({}),body:{appendChild(){}}},
  setInterval:()=>1,clearInterval(){},setTimeout:()=>1,addEventListener(){},navigator:{},scrollY:0,scrollTo(){}};
  vm.createContext(c);vm.runInContext('window=this;globalThis.window=this;',c);
  vm.runInContext(R('plan.js'),c,{filename:'plan.js'});return c;};
const bld=U=>{const o=[];let d='2026-10-19';for(let w=0;w<8;w++){[1,3,6].forEach((x,i)=>o.push(mk(U.addDays(d,x),[8,7,15][i],[8,7,15][i]*400,140)));d=U.addDays(d,7);}return o;};
const clrKnee=()=>{for(const k of Object.keys(KNEE))delete KNEE[k];};

// ⑫ ひざ：入れたら本当に量が減る／とびとびの日を「続けて」と数えない
t('ひざの違和感で週の量が減る（とびとびは「続けて」と数えない）',()=>{
  clrKnee();const c=fresh(),P=c.window.PLAN,U=P.util;const base=bld(U);
  const t0=P.weekSchedule('2026-12-14',base,'2026-12-14').target;
  KNEE['knee:2026-12-14']='4';KNEE['knee:2026-12-12']='4';KNEE['knee:2026-12-11']='4'; /* 12/13 は入力なし */
  const a=P.weekAdjust('2026-12-14',base,'2026-12-14');
  assert.ok(!a.notes.some(x=>/続けて/.test(x)),'12/13が抜けているのに「続けて4以上」と数えた：'+a.notes.filter(x=>/ひざ/.test(x)));
  KNEE['knee:2026-12-13']='4';
  const b=P.weekAdjust('2026-12-14',base,'2026-12-14');
  assert.ok(b.notes.some(x=>/続けて/.test(x)),'本当に4日続いた時に減らしていない');
  const t1=P.weekSchedule('2026-12-14',base,'2026-12-14').target;
  assert.ok(t1<t0,`ひざを入れても週の目標が変わらない（${t0}km → ${t1}km。キャッシュのキーにひざが入っていない）`);
  clrKnee();
});
// ⑬ ゆっくりの10kmジョグを「測った10km」にしない（ペース表ぜんぶが遅くなる）
t('10kmのジョグで練習ペースが崩れない',()=>{
  const c=fresh(),P=c.window.PLAN,base=bld(P.util);
  const jog=base.concat([mk('2026-12-18',10,10*390,135)]); /* 6'30"/km のふつうのジョグ */
  assert.strictEqual(P.paceAt('2026-12-19',jog),P.PACE_STAGES[0],'ジョグを「測った10km」にしてペースを作り直した');
  const hard=base.concat([mk('2026-12-16',10.1,46*60+30,172)]);
  assert.notStrictEqual(P.paceAt('2026-12-18',hard),P.PACE_STAGES[0],'12/16（水＝走ってよい日）の本気走をペースに反映していない');
  assert.strictEqual(P.sub330Status(hard).okTen,true,'3時間30分の判定と食い違っている');
});
// ⑭ 2月になっても、走れた記録がなければ速いペースを出さない
t('記録がなければ2月でもペースが上がらない',()=>{
  const c=fresh(),P=c.window.PLAN;
  assert.strictEqual(P.paceAt('2027-02-01',[]),P.PACE_STAGES[0],'日付だけで段階が上がった（インターバル4\'14"/kmが出る）');
  assert.ok(!/\bPACE\b/.test((/const \{[^}]*\}=window\.PLAN;/.exec(R('app.js'))||[''])[0]),
    'app.js が読み込み時の PACE を取り出している（記録が入っても「練習のペース」が変わらない）');
});
// ⑮ 週のメニューは渡した記録だけで決まる（グローバルで中身が変わらない）
t('週のメニューは渡した記録だけで決まる',()=>{
  const recs=(()=>{const c=fresh();return bld(c.window.PLAN.util).concat([mk('2026-12-17',10.1,46*60+30,172)]);})();
  const out=[[],recs].map(g=>{const c=fresh();c.window.RUN_RECS=g;
    return c.window.PLAN.weekSchedule('2027-01-04',recs,'2027-01-10').days.flatMap(d=>d.plan).map(p=>p.detail).join('|');});
  assert.strictEqual(out[0],out[1],'window.RUN_RECS の中身でメニューの文が変わる（渡した記録が使われていない）');
});
// ⑯ すべての .js が JS として読める（/* の閉じ忘れ。app.js・holemaps.js はここで動かさないので素通りしていた）
t('すべての .js が JS として読める',()=>{
  const bad=[];const walk=d=>fs.readdirSync(d,{withFileTypes:true}).forEach(e=>{
    if(e.name==='node_modules'||e.name[0]==='.')return;const q=path.join(d,e.name);
    if(e.isDirectory())walk(q);
    else if(e.name.endsWith('.js')){try{new vm.Script(fs.readFileSync(q,'utf8'),{filename:q});}catch(err){bad.push(path.relative(ROOT,q)+' … '+err.message);}}});
  walk(ROOT);assert.deepStrictEqual(bad,[],'\n     '+bad.join('\n     '));
});

// ⑰ 10kmテストを1本（アップ・ダウン込み13km）で記録してもペース表が動く
t('10kmテストを1本で記録してもペース表が動く',()=>{
  const c=fresh(),P=c.window.PLAN;
  const base=bld(P.util).filter(r=>r.date<='2026-12-16');
  /* アップ2km 6'40" ＋ 本番10km 5'00" ＋ ダウン1km 7'00" ＝ 13km・4220秒（平均5'25"） */
  const one=base.concat([mk('2026-12-17',13,4220,170)]);
  const p=P.paceAt('2026-12-18',one);
  assert.ok(/測った10km/.test(p.name),'1本にまとめて記録した10kmテストを捨てている：'+p.name);
});
// ⑱ 条件を満たしたら、決められた窓を過ぎていてもペースの段階が開く
t('窓を1日ずれてもペースの段階が開く',()=>{
  const P=fresh().window.PLAN;const base=bld(P.util).filter(r=>r.date<='2027-01-31');
  const rec=base.concat([mk('2027-01-10',10,10*290,172),mk('2027-01-14',25,25*335,170)]);
  assert.strictEqual(P.paceAt('2027-02-01',rec),P.PACE_STAGES[2],
    '10kmを4\'50"/km・25kmを5\'35"/km で走っても2月の段階が開かない：'+P.paceAt('2027-02-01',rec).name);
});
// ⑲ 関門は「距離8割・ゆっくり」では「やった」にしない（30km走が週から消えていた）
t('関門をゆっくりの8割で達成にしない',()=>{
  const P=fresh().window.PLAN,U=P.util;
  const a=P.weekSchedule('2027-01-04',bld(U).filter(r=>r.date<='2027-01-03').concat([mk('2027-01-07',24,24*420,140)]),'2027-01-08');
  assert.ok(!a.keys.find(k=>k.type==='gate').done,'24km 7\'00"/km を「30km走をやった」と数えている');
  assert.ok(a.days.some(d=>d.plan.some(p=>/30km走/.test(p.name))),'30km走が週から消えた');
});
// ⑳ 本体プランに固定ペースの数字が残っていない（4'58"など。3:30プランと切替条件は別）
t('本体プランに固定ペースの数字がない',()=>{
  const P=fresh().window.PLAN;const bad=[];
  P.RUN_WEEKS.forEach(w=>w.key.forEach(k=>{const m=String(k[1]).match(/\d+'\d\d"?\/km/);
    if(m&&!/条件|切り替え/.test(String(k[1])))bad.push(w.mon+' '+k[0]+'：'+m[0]);}));
  assert.deepStrictEqual(bad,[],'走れた記録と関係なく決め打ちのペースが残っている：\n     '+bad.join('\n     '));
});
// ㉑ ひざが続いた時に、消えるのが短いジョグだけで長い1本が残っていないか
t('ひざが続いたら長い1本から短くする',()=>{
  clrKnee();const c=fresh(),P=c.window.PLAN,U=P.util;
  const base=bld(U);
  ['2027-01-18','2027-01-17','2027-01-16'].forEach(d=>{KNEE['knee:'+d]='5';});
  const sc=P.weekSchedule('2027-01-18',base,'2027-01-18');
  const long=sc.days.flatMap(d=>d.plan).filter(p=>p.km>=20);
  /* 別のVMで作った配列は deepStrictEqual で必ず食い違うので、長さで見る */
  assert.strictEqual(long.length,0,'ひざが3日続けて4以上なのに20km以上の練習が残っている：'+long.map(p=>p.name+' '+p.km+'km').join('・'));
  clrKnee();
});
// ㉒ 疲れで差し替えたイージーが、どこかの日に必ず入る（前は7kmが行方不明だった）
t('疲れで差し替えたイージーが消えない',()=>{
  const c=fresh(),P=c.window.PLAN,U=P.util;
  const base=(()=>{const o=[];let d='2026-10-19';for(let w=0;w<12;w++){[1,3,6].forEach((x,i)=>o.push(mk(U.addDays(d,x),[8,7,15][i],[8,7,15][i]*(w>=10?430:400),w>=10?152:140)));d=U.addDays(d,7);}return o;})();
  const sc=P.weekSchedule('2027-01-11',base,'2027-01-11');
  const sum=sc.days.flatMap(d=>d.plan).reduce((a,p)=>a+p.km,0);
  assert.ok(Math.abs(sum-sc.target)<=2,`日ごとの合計 ${sum}km が目標 ${sc.target}km と合わない（差し替えたイージーがどの日にも入っていない）`);
});
console.log(`${ok}/${ok+ng} OK`);process.exit(ng?1:0);
})();
