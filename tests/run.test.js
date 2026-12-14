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
    if(sc.dropped.length)bad.push(`${w.mon} 入る日がなくて見送り：${sc.dropped.map(k=>k.name)}`);
    const tot=sc.days.reduce((a,d)=>a+d.plan.reduce((b,p)=>b+(p.km||0),0),0);
    const normal=w.mon>='2026-12-14'&&w.mon!==P.util.mondayOf(P.RACE); // 過ぎた週とレース週は形が特別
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
  const bad=[];
  const files=fs.readdirSync(ROOT).filter(x=>x.endsWith('.js'));
  for(const f of files){R(f).split('\n').forEach((ln,i)=>{
    let q=null,at=-1;
    for(let j=0;j<ln.length;j++){const c=ln[j];
      if(q){if(c==='\\'){j++;continue;}if(c===q)q=null;continue;}
      if(c==='"'||c==="'"||c==='`'){q=c;continue;}
      if(c==='/'&&ln[j+1]==='/'){at=j;break;}
      if(c==='/'&&ln[j+1]==='*'){const e=ln.indexOf('*/',j+2);if(e<0)break;j=e+1;continue;}}
    if(at<0)return;
    const rest=ln.slice(at+2);
    if(!/;/.test(rest))return;
    if(/(^|[^0-9A-Za-z_$.])(return|if\s*\(|for\s*\(|while\s*\()/.test(rest)||/[A-Za-z_$][A-Za-z0-9_$.]*\s*\([^()]*\)\s*;/.test(rest))
      bad.push(`${f}:${i+1}  …${rest.trim().slice(0,70)}`);});}
  assert.deepStrictEqual(bad,[],'コメントの後ろにコードが残っている（そこは動かない）：\n     '+bad.join('\n     '));
});
// ⑦ getRecs が記録を返す（返さないと「今日」もラン画面も「読み込み中…」で止まる）
t('app.js の getRecs が記録を返し、未送信バッジも出す',()=>{
  const m=/async function getRecs\(force\)\{[\s\S]*?\n\}/.exec(R('app.js'));
  assert.ok(m,'getRecs が見つからない');
  assert.ok(/\n\s*CACHE=mergePend\(list\)[\s\S]*return CACHE;/.test(m[0]),'getRecs の中で「return CACHE;」が生きていない（記録が undefined で返る）');
  assert.ok(/pendBadge\(\);/.test(m[0]),'getRecs の中で pendBadge() が生きていない');
});
console.log(`${ok}/${ok+ng} OK`);process.exit(ng?1:0);
})();
