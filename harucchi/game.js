// はしるもん：育ち方の計算（12/9 洋平さんとグリルミーで決めたルール）
//   キャラの状態は「走った記録」だけから毎回計算し直す（保存しない＝どの端末で開いても同じ）
//   メーター3つ：おなか＝走った距離／ごきげん＝今週の予定どおりか／進化＝体力の伸び
(function(root){
const START='2026-12-01';                       // 3人のはしるもんが生まれた日
const MY_MONTH_KM={'2026-12':150,'2027-01':200}; // 洋平さんの篠山の計画（月の距離）
const RUN_FREE=1;          // 走らない日が1日ならおなかは減らない（2日目から減る）
const BELLY_DOWN=14;       // 走らない日のおなかの減り（1日あたり）
const BELLY_PER_KM=7;      // 1kmで増えるおなか
const FAT=40,SICK=15;      // おなか40未満＝ぽっちゃり、15未満＝寝込む
const REST_MAX=14;
// 12/12 記念の姿：その距離を初めて走った日から3日間（生まれてから。いちばん長い距離のものを出す）
const KINEN=[['k5',5,'5km'],['k10',10,'10km'],['kh',21,'ハーフ'],['kf',42,'フル'],['ku',43,'ウルトラ']],KINEN_DAYS=3;
const LEGEND_SEC={me:3.5*3600,pal:4*3600};   // 12/12 伝説の姿：フル（42km以上）を洋平さんは3時間30分・2人は4時間以内で完走した完全体
const MOSS_DAYS=7,MOSS_KM=10;
const SORE_KM=15;
const WORN_KM=300,WORN_DAYS=3;   /* 12/15 ぼろぼろシューズ：合計300kmごとに、こえた日から3日間（こども） */
const HILL_M=20;   /* 12/15 坂でへろへろ：3km以上で1kmあたり20m以上のぼった日と次の日（こども） */
const PB_KM=5,SUN_KM=15,SUN_SEC=7200,LONELY_DAYS=3;   /* 12/15 日焼け：夏に15km以上か2時間以上／さみしんぼ：仲間がだれも3日走っていない */
const FULL_WIN=10,FULL_DAYS=4,FULL_KM=10,LATE_H=23;   /* 12/15 食べすぎ：ぽっちゃりが5日続いたこども（合計10kmで戻る）／夜ふかし：前の日に23時以降に走り始めた */
const BD_DAYS=[30,100,365];   // 12/14 お誕生日：生まれてから30日・100日・1年の日   // 12/14 筋肉痛：前の日に15km以上走った翌日（こども）   // 12/14 きのこ・苔：サボり育ちのおとなが7日走らないと。合計10kmで戻る
const ZOMBIE_DAYS=3,ZOMBIE_KM=10;   // ひみつ：寝込みが3日続くとゾンビに。合計10km走るまで戻らない（こども以降）         // おやすみモードは最大2週間
const HATCH_DAYS=14;       // たまごは2週間あたためる（この間の走り方で、生まれる子が決まる）
// 進化の条件（合計距離と体力の伸び。完全体はフル完走）
const GATES=[{km:15,fit:null},{km:60,fit:1},{km:150,fit:2},{full:true}];
// コース（12/10 洋平さん「ウォーキングも入れて2タイプ。ランはプロか市民ランナーか。最初から良い状態の人でも、自分の日常からどれだけ伸びたかで育つように」）
//   どのコースも体力の点は「始めた時の自分」との差。距離の条件はコースごとの重さ。
//   active＝その日「やった」と数える量（ウォーキングは1日5,000歩＝約3.75km）
const STEP_KM=0.00075;     // 1歩＝75cm
const COURSES={
  run:{name:'ランニング（市民ランナー）',short:'ラン',gates:[15,60,150],fit:[null,1,2],final:{long:42},perKm:7,active:0.5,streakTired:true},
  pro:{name:'ランニング（上級・プロ）',short:'ラン',gates:[60,250,600],fit:[null,0.5,1],final:{total:1500},perKm:2.5,active:3,streakTired:true},
  walk:{name:'ウォーキング',short:'ウォーキング',gates:[30,120,300],fit:[null,1,2],final:{total:800},perKm:2.5,active:5000*STEP_KM,streakTired:false}};
function courseOf(p){return COURSES[p.course]||COURSES.run;}

const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const diff=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5);
const monday=s=>{const w=new Date(s+'T00:00:00Z').getUTCDay();return addDays(s,-((w+6)%7));};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const r1=x=>Math.round(x*10)/10;
function isSpring(d){const m=+d.slice(5,7);return m>=3&&m<=5;}
function isSummer(d){const m=+d.slice(5,7);return m>=6&&m<=8;}   // 12/14 夏の姿：6〜8月
const SHELL_DAYS=3;   // 12/14 ぬけがら：完全体になった日から3日間
function isPollen(d){const m=+d.slice(5,7);return m>=2&&m<=4;}   /* 12/15 花粉の姿：2〜4月 */
function isNewYear(d){const m=d.slice(5);return m>='01-01'&&m<='01-03';}   /* 12/16 お正月の姿：1/1〜1/3 */
function isHalloween(d){const m=d.slice(5);return m>='10-25'&&m<='10-31';}   /* 12/16 ハロウィンの姿：10/25〜10/31 */
function isValentine(d){const m=d.slice(5);return m>='02-10'&&m<='02-14';}   /* 12/16 バレンタインの姿：2/10〜2/14 */
function isHanami(d){const m=d.slice(5);return m>='03-25'&&m<='04-07';}   /* 12/16 お花見の姿：3/25〜4/7 */
/* 12/16 やきもち：その週（月曜から）に仲間のだれかが自分より10km以上・1.5倍以上多く走った */
function jealOn(mine,pals,d){const mon=monday(d),wk=rs=>(rs||[]).filter(r=>r.d>=mon&&r.d<=d).reduce((a,r)=>a+(+r.km||0),0),m=wk(mine);return pals.some(rs=>{const k=wk(rs);return k>=m+10&&k>=m*1.5;});}
const SOUL_KM=25,HUNGRY=55;   /* 12/16 魂が抜けた：その日に25km以上走ったこども／はらぺこ：おなか40〜54のこども */
const KOTA_DAYS=2;   /* 12/16 こたつむり：12〜2月に2日以上走っていないこども */
const amRun=(byDay,d)=>(byDay[d]||[]).some(r=>r.t&&r.km>0&&+r.t.slice(0,2)>=5&&+r.t.slice(0,2)<9);   /* 12/16 寝ぐせ：その日の5〜8時台に走り始めた */
const noonRun=(byDay,d)=>(byDay[d]||[]).some(r=>r.t&&r.km>0&&+r.t.slice(0,2)>=11&&+r.t.slice(0,2)<14);   /* 12/17 お昼休みラン：その日の11〜13時台に走り始めた */
const SNOW_DAYS=7;function isSnowM(d){const m=+d.slice(5,7);return m===1||m===2;}   /* 12/17 雪うもれ：1〜2月に7日以上走っていないこども */
const DIZZY_SEC=120;const dizzyRun=(byDay,d)=>(byDay[d]||[]).some(r=>r.dz);   /* 12/17 ペースめちゃくちゃ：その日のランで一番速い1kmと一番遅い1kmが2分以上ちがう（洋平さんだけ・ランの中身[DETAIL]から） */
function isSetsu(d){const m=d.slice(5);return m>='02-01'&&m<='02-03';}   /* 12/17 節分：2/1〜2/3 */
const REN_DAYS=3;   /* 12/17 3日つづけて走ったこども（その日も走った） */
function isTanabata(d){const m=d.slice(5);return m>='07-01'&&m<='07-07';}   /* 12/17 七夕：7/1〜7/7 */
function isHina(d){const m=d.slice(5);return m>='03-01'&&m<='03-03';}   /* 12/18 ひな祭り：3/1〜3/3 */
function isXmas(d){const m=d.slice(5);return m>='12-20'&&m<='12-25';}   /* 12/18 クリスマス：12/20〜12/25 */
function isTsuyu(d){return d.slice(5,7)==='06';}   /* 12/18 梅雨：6月 */
function isSoba(d){return d.slice(5)==='12-31';}   /* 12/19 年越しそば：12/31（大そうじより先） */
function isGogatsu(d){const m=d.slice(5);return m>='05-06'&&m<='05-12';}   /* 12/19 五月病：5/6〜5/12 */
const GOGATSU_DAYS=3;   /* 12/19 五月病：3日以上走っていない */
function isTsukimi(d){const m=d.slice(5);return m>='09-15'&&m<='09-21';}   /* 12/19 お月見：9/15〜9/21 */
function isKodomo(d){const m=d.slice(5);return m>='05-01'&&m<='05-05';}   /* 12/19 こどもの日：5/1〜5/5 */
const lostRun=(byDay,d)=>(byDay[d]||[]).some(r=>r.lost),pitaRun=(byDay,d)=>(byDay[d]||[]).some(r=>r.pt);   /* 12/19 迷子（今までと違う道・洋平さんだけ）・ぴったりペース（1kmごとの差15秒以内・5km以上） */
const YU_KM=15;   /* 12/18 ほかほか湯上がり：その日に15〜24.9km走ったこども（25km以上は魂ぬけ） */
/* 12/18 ねぼすけ：前の3日とも朝ラン（5〜8時台）だったのに、今日は朝に走らず14時以降に走った（お昼休みランと重ねない） */
const ovsRun=(byDay,d)=>{if(amRun(byDay,d))return false;if(!(byDay[d]||[]).some(r=>r.t&&r.km>0&&+r.t.slice(0,2)>=14))return false;for(let i=1;i<=3;i++)if(!amRun(byDay,addDays(d,-i)))return false;return true;};
/* 12/18 ひとりじめ：その週（月曜から）に仲間全員より10km以上多く走った（やきもちの逆） */
function topOn(mine,pals,d){if(!pals.length)return false;const mon=monday(d),wk=rs=>(rs||[]).filter(r=>r.d>=mon&&r.d<=d).reduce((a,r)=>a+(+r.km||0),0),m=wk(mine);return m>0&&pals.every(rs=>wk(rs)<=m-10);}
function isOsoji(d){const m=d.slice(5);return m>='12-28'&&m<='12-31';}   /* 12/17 年末の大そうじ：12/28〜12/31 */
const SULK_GOKI=30,SULK_DAYS=3;   /* 12/16 へそ曲がり：ごきげん30未満が3日続いたこども */
function isWinter(d){const m=+d.slice(5,7);return m===12||m<=2;}
function todayJST(){return new Date(Date.now()+9*3600e3).toISOString().slice(0,10);}

function kmBetween(runs,a,b,min){let km=0;const by={};for(const r of runs)if(r.d>=a&&r.d<=b){km+=r.km;by[r.d]=(by[r.d]||0)+r.km;}return{km,n:Object.values(by).filter(x=>x>=(min||0)).length};}
// 予定：洋平さんは篠山の計画、2人は直近4週の平均（無理のない目安）。忙しい週は6割・回数-1
function target(p,mon,opt){
  let km,n,src;const mm=addDays(mon,3).slice(0,7);
  const C=courseOf(p);
  if(p.me&&(p.course||'run')==='run'&&MY_MONTH_KM[mm]){const [y,m]=mm.split('-').map(Number);const dim=new Date(Date.UTC(y,m,0)).getUTCDate();km=Math.round(MY_MONTH_KM[mm]/dim*7);n=4;src='篠山の計画';}
  else{const w=kmBetween(p.runs,addDays(mon,-28),addDays(mon,-1),C.active);km=Math.max(p.course==='walk'?26:10,Math.round(w.km/4));n=clamp(Math.round(w.n/4),2,p.course==='walk'?7:6);src='直近4週の平均';}
  if(opt&&opt.busy&&opt.busy.includes(mon)){km=Math.round(km*.6);n=Math.max(1,n-1);src+='（忙しい週）';}
  return{km,n,src};
}
// 体力：GarminのVO2maxがあればその伸び（+1で1点）、なければ「心拍1拍で進む距離」の伸び（+3%で1点）
const effOf=r=>r.km>=3&&r.hr>60&&r.sec>0?(r.km*1000/(r.sec/60))/r.hr:0;
function vo2At(runs,day){let v=0;for(const r of runs)if(r.d<=day&&r.vo2>0)v=r.vo2;return v;}
function effAt(runs,day){const e=runs.filter(r=>r.d<=day&&effOf(r)).slice(-6).map(effOf);return e.length>=3?e.reduce((a,b)=>a+b,0)/e.length:0;}
function fitBase(runs){
  let v=vo2At(runs,START);if(!v){const f=runs.find(r=>r.d>=START&&r.vo2>0);v=f?f.vo2:0;}
  let e=effAt(runs,addDays(START,-1));if(!e){const f=runs.filter(r=>r.d>=START&&effOf(r)).slice(0,6).map(effOf);e=f.length>=3?f.reduce((a,b)=>a+b,0)/f.length:0;}
  return{v,e};
}
// ウォーキングの体力：1日の歩数の平均（直近14日）が、始める前の14日（なければ最初の14日）より+10%で1点
function walkAvg(runs,a,b){const k=kmBetween(runs,a,b).km;return k/(diff(a,b)+1);}
function walkBase(runs){const pre=runs.filter(r=>r.d<START&&r.d>=addDays(START,-14));return pre.length>=7?walkAvg(runs,addDays(START,-14),addDays(START,-1)):walkAvg(runs,START,addDays(START,13));}
function fitPts(runs,base,day,walk){
  if(walk){const b=base.w,n=diff(START,day)>=13?walkAvg(runs,addDays(day,-13),day):0;return b&&n?{pts:(n/b-1)*10,how:'walk',now:n/STEP_KM,base:b/STEP_KM}:{pts:0,how:'none'};}
  const v=vo2At(runs,day);if(base.v&&v)return{pts:v-base.v,how:'vo2',now:v,base:base.v};
  const e=effAt(runs,day);if(base.e&&e)return{pts:(e/base.e-1)*100/3,how:'eff',now:e,base:base.e};
  return{pts:0,how:'none'};
}
// 生まれる子のタイプ（12/10 洋平さんと決定：最初の2週間の走り方で決まる）
//   コツコツ＝走った日数、じっくり＝1回の距離、スピード＝いつもより速いか、山のぼり＝1kmあたりの上り
const TYPES={ko:'コツコツ',sp:'スピード',me:'じっくり',mt:'山のぼり'};
// おとな・完全体は育て方で3通りに分かれる（12/10 洋平さん「進化の振り幅をもっと大きく」）
//   b ちょうどいい育ち／o 走りすぎ育ち（つかれ顔の日が多い）／l サボり育ち（2日以上走らない日・ぽっちゃりの日が多い）
const BRANCHES={b:'ちょうどいい育ち',o:'走りすぎ育ち',l:'サボり育ち',m:'朝ラン育ち',n:'夜ラン育ち'};
//   12/12：m 朝ラン育ち（生まれてからのランの6割以上が5〜8時台に走り始め）／n 夜ラン育ち（6割以上が20時以降）。走りすぎ・サボりに当てはまらない時だけ
const TIME_SHARE=0.6,TIME_MIN=5;   // 開始時刻のわかるランが5本以上の時だけ判定
const BR_SHARE=0.2;   // 生まれてからの日のうち2割以上で分かれる
function branchOf(c){if(!c.days)return 'b';const o=c.tired/c.days,l=c.lazy/c.days;if(o>=BR_SHARE&&o>=l)return 'o';if(l>=BR_SHARE)return 'l';
  if(c.timed>=TIME_MIN){if(c.am/c.timed>=TIME_SHARE)return 'm';if(c.pm/c.timed>=TIME_SHARE)return 'n';}return 'b';}
const paceOf=rs=>{const km=rs.reduce((a,r)=>a+r.km,0),sec=rs.reduce((a,r)=>a+(r.sec||0),0);return km&&sec?sec/km:0;};
function typeOf(runs,to,walk){
  const w=runs.filter(r=>r.d>=START&&r.d<=to),pre=runs.filter(r=>r.d<START&&r.d>=addDays(START,-60));
  if(!w.length)return{type:'ko',why:'まだ走っていないので、まずはコツコツの子'};
  const days=new Set(w.map(r=>r.d)).size,km=w.reduce((a,r)=>a+r.km,0),avgKm=km/days;
  const pace=paceOf(w),base=paceOf(pre);
  const upR=w.filter(r=>r.up>0),upPerKm=upR.length?upR.reduce((a,r)=>a+r.up,0)/upR.reduce((a,r)=>a+r.km,0):0;
  // ウォーキングの4タイプ（12/10）：コツコツ＝歩いた日数／じっくり＝1日の平均歩数／スピード＝一気にたくさん歩く日がある（いちばん多い日÷平均）／山のぼり＝後半の週ほど増やした（2週目÷1週目）
  const half=addDays(START,6),w1=w.filter(r=>r.d<=half).reduce((a,r)=>a+r.km,0),w2=w.filter(r=>r.d>half).reduce((a,r)=>a+r.km,0),mx=Math.max(...w.map(r=>r.km));
  const sc=walk?{ko:w.filter(r=>r.km>=COURSES.walk.active).length/10,me:avgKm/7,sp:avgKm?mx/avgKm/2:0,mt:w1&&w2?(w2/w1)/1.25:0}:{ko:days/6,me:avgKm/10,sp:base&&pace?0.8+(base/pace-1)*6.67:(pace&&pace<300?1:0.6),mt:upPerKm/15};
  const type=Object.keys(sc).sort((a,b)=>sc[b]-sc[a])[0];
  const why=walk?{ko:'毎日コツコツ歩いた',me:`1日平均${Math.round(avgKm/STEP_KM).toLocaleString()}歩とたくさん歩いた`,sp:`1日で${Math.round(mx/STEP_KM).toLocaleString()}歩も一気に歩いた日があった`,mt:`2週目に1週目より${Math.round((w2/w1-1)*100)}%多く歩いた`}[type]:{ko:`${days}日も走った`,me:`1回あたり平均${r1(avgKm)}kmと長めに走った`,
    sp:base?`いつもより${Math.abs(Math.round((base/pace-1)*100))}%${pace<=base?'速い':'ゆっくりな'}ペースで走った`:'速いペースで走った',
    mt:`1kmあたり${Math.round(upPerKm)}mも上った`}[type];
  return{type,why,sc};
}
// 病み上がり：おやすみモードが明けてから3日間（12/11）
function healing(rest,d){return(rest||[]).some(x=>{const end=x.to?(x.to<addDays(x.from,REST_MAX-1)?x.to:addDays(x.from,REST_MAX-1)):addDays(x.from,REST_MAX-1);return d>end&&diff(end,d)<=3;})&&!resting(rest,d);}
function pbOn(runs,hatched,d){if(!hatched)return false;const pc=r=>r.sec/r.km,ok=r=>r.km>=PB_KM&&r.sec>0;const prev=runs.filter(r=>ok(r)&&r.d>=hatched&&r.d<d),now=runs.filter(r=>ok(r)&&r.d===d);if(prev.length<3||!now.length)return false;const best=Math.min(...prev.map(pc));return Math.min(...now.map(pc))<best;}   /* 12/15 自己ベスト：生まれてから5km以上のランで一番速いペース（前に3本以上ある時） */
function hillRun(byDay,d){return(byDay[d]||[]).some(r=>r.km>=3&&r.up>0&&r.up/r.km>=HILL_M);}
function sunRun(byDay,d){return isSummer(d)&&(byDay[d]||[]).some(r=>r.km>=SUN_KM||r.sec>=SUN_SEC);}
/* 12/15 さみしんぼ：自分は直近3日に走ったのに、仲間がだれも3日走っていない日（こども以降） */
function lonelyOn(mine,pals,d){if(!pals.length)return false;const from=addDays(d,-(LONELY_DAYS-1)),ran=rs=>(rs||[]).some(r=>r.km>0&&r.d>=from&&r.d<=d);return ran(mine)&&!pals.some(ran);}
function lateRun(byDay,d){return(byDay[addDays(d,-1)]||[]).some(r=>r.t&&+r.t.slice(0,2)>=LATE_H);}
function resting(rest,d){return(rest||[]).some(x=>d>=x.from&&d<=(x.to||addDays(x.from,REST_MAX-1))&&d<=addDays(x.from,REST_MAX-1));}

/* 12/16 その日のごきげん（simulate の最後と同じ計算）。へそ曲がりを毎日数えるため */
function gokiOn(p,runs,d,opt,C){const mon=monday(d),wk=kmBetween(runs,mon,d,C.active),tg=target({...p,runs},mon,opt);const expect=Math.max(0,(diff(mon,d)+1-2)/7);const ach=Math.min(1.2,wk.km/tg.km)*.6+Math.min(1.2,wk.n/tg.n)*.4;return Math.round(clamp(expect?ach/expect:1,0,1)*100);}
function simulate(p,today,opt){
  opt=opt||{};today=today||todayJST();
  const runs=(p.runs||[]).filter(r=>r.d&&r.km>0).sort((a,b)=>a.d<b.d?-1:1);
  const C=courseOf(p),walk=p.course==='walk',G3=C.gates;
  const base=fitBase(runs);base.w=walk?walkBase(runs):0;const byDay={};for(const r of runs)(byDay[r.d]=byDay[r.d]||[]).push(r);
  let wornDay='',wornEver=false,hillEver=false,fatDays=[],sunEver=false,pbEver=false,polEver=false,lateEver=false,full=false,fullEver=false,fuKm=0,fatRun=0,s4day='',shellEver=false,sumEver=false,sprEver=false,bdEver=false,soreEver=false,moss=false,mKm=0,mossEver=false,winEver=false,nyEver=false,hwEver=false,valEver=false,kotEver=false,bedEver=false,noonEver=false,snowEver=false,dizzyEver=false,osojiEver=false,setsuEver=false,renEver=false,tanaEver=false,baskEver=false,soulEver=false,hunEver=false,hinaEver=false,xmasEver=false,tsuyuEver=false,sobaEver=false,gogEver=false,lostEver=false,tsukiEver=false,kodoEver=false,pitaEver=false,yuEver=false,ovsEver=false,hanaEver=false,sulkRun=0,sulkEver=false,kinen={},legend=false,zombie=false,zKm=0,zEver=false,sickRun=0,branch='',cnt={days:0,tired:0,lazy:0,timed:0,am:0,pm:0},hatched='',cond='ok',belly=60,total=0,stage=0,last=addDays(START,-1),maxRun=0,streak=0;const ev=[];
  for(let d=START;d<=today;d=addDays(d,1)){
    const km=(byDay[d]||[]).reduce((a,r)=>a+r.km,0);
    if(km>=C.active){belly=Math.min(100,belly+km*C.perKm);total+=km;last=d;streak++;maxRun=Math.max(maxRun,...byDay[d].map(r=>r.km));}
    else if(km>0){belly=Math.min(100,belly+km*C.perKm);total+=km;streak=0;}
    else{streak=0;if(stage>0&&!resting(opt.rest,d)&&diff(last,d)>RUN_FREE)belly=Math.max(0,belly-BELLY_DOWN);}
    if(stage>=1){const k7=kmBetween(runs,addDays(d,-6),d).km,k28=kmBetween(runs,addDays(d,-34),addDays(d,-7)).km/4;
      cnt.days++;for(const r of byDay[d]||[])if(r.t&&r.km>=C.active){cnt.timed++;const h=+r.t.slice(0,2);if(h>=5&&h<9)cnt.am++;else if(h>=20)cnt.pm++;}   /* 朝ラン・夜ラン育ち */ if((k28>5&&k7>k28*1.3&&k7>15&&!walk)||(C.streakTired&&streak>=7))cnt.tired++;if((belly<FAT||diff(last,d)>=3)&&!resting(opt.rest,d))cnt.lazy++;}   // サボり＝2日以上空いた日・ぽっちゃりの日
    const f=fitPts(runs,base,d,walk).pts;const was=stage;
    if(stage===0&&total>=G3[0]&&diff(START,d)>=HATCH_DAYS-1){stage=1;hatched=d;}
    else if(stage===1&&total>=G3[1]&&f>=C.fit[1])stage=2;
    else if(stage===2&&total>=G3[2]&&f>=C.fit[2]){stage=3;branch=branchOf(cnt);}
    else if(stage===3&&(C.final.long?maxRun>=C.final.long:total>=C.final.total)){stage=4;if(!s4day){s4day=d;shellEver=true;}}   // 12/14 ぬけがら：はじめて完全体になった日
    if(stage>=1&&!walk){const mx=Math.max(0,...(byDay[d]||[]).map(r=>r.km));for(const[k,km,nm]of KINEN)if(mx>=km&&!kinen[k]){kinen[k]=d;ev.push({d,t:`はじめての${nm}！記念の姿に`});}}
    if(!legend&&stage===4&&!walk&&(byDay[d]||[]).some(r=>r.km>=42&&r.sec>0&&r.sec<=(p.me?LEGEND_SEC.me:LEGEND_SEC.pal))){legend=true;ev.push({d,t:'目標タイムでフル完走！伝説の姿になった'});}
    // 体力が本当に落ちた時だけ1段階戻る（その段階の条件より2点下）
    if(stage===3&&f<=C.fit[2]-2)stage=2;else if(stage===2&&f<=C.fit[1]-2)stage=1;
    if(stage!==was)ev.push({d,t:stage>was?(stage===1?`うまれた！（${TYPES[typeOf(runs,d,walk).type]}の子）`:(stage===3?`おとなに進化！（${BRANCHES[branch]}）`:`${root.STAGE_NAMES?root.STAGE_NAMES[stage]:stage}に進化！`)):`体力が落ちて${root.STAGE_NAMES?root.STAGE_NAMES[stage]:stage}に戻った`});
    const st=resting(opt.rest,d)?'ok':belly<SICK?'sick':belly<FAT?'fat':'ok';
    if(st!==cond&&stage>0)ev.push({d,t:st==='sick'?'寝込んでしまった':st==='fat'?'ごろごろして、ぽっちゃりしてきた':'元気になった！'});
    cond=st;
    if(stage>=2&&!walk&&Math.max(0,...(byDay[addDays(d,-1)]||[]).map(r=>r.km))>=SORE_KM)soreEver=true;   // 12/14 筋肉痛を見たことがある
    if(stage===2&&st==='ok'&&isWinter(d))winEver=true;
    if(stage===2&&!walk&&km>=SOUL_KM)soulEver=true;if(stage===2&&!walk&&st!=='sick'&&km>=YU_KM&&km<SOUL_KM)yuEver=true;if(stage===2&&!walk&&st!=='sick'&&ovsRun(byDay,d))ovsEver=true;if(stage===2&&st==='ok'&&isHina(d))hinaEver=true;if(stage===2&&st==='ok'&&isXmas(d))xmasEver=true;if(stage===2&&st==='ok'&&isTsuyu(d))tsuyuEver=true;if(stage===2&&st==='ok'&&isSoba(d))sobaEver=true;if(stage===2&&!walk&&isGogatsu(d)&&diff(last,d)>=GOGATSU_DAYS&&!resting(opt.rest,d))gogEver=true;if(stage===2&&!walk&&st!=='sick'&&lostRun(byDay,d))lostEver=true;if(stage===2&&st==='ok'&&isTsukimi(d))tsukiEver=true;if(stage===2&&st==='ok'&&isKodomo(d))kodoEver=true;if(stage===2&&!walk&&st!=='sick'&&pitaRun(byDay,d))pitaEver=true;   /* 12/19 年越しそば・五月病・迷子・お月見・こどもの日・ぴったりペース */   /* 12/18 湯上がり・ねぼすけ・ひな祭り・クリスマス・梅雨 */if(stage===2&&st==='ok'&&km<C.active&&belly<HUNGRY&&!resting(opt.rest,d))hunEver=true;   /* 12/16 魂が抜けた・はらぺこを見たことがある */
    if(stage===2&&st==='ok'&&isHanami(d))hanaEver=true;
    if(stage===2&&st==='ok'&&isValentine(d))valEver=true;if(stage===2&&st==='ok'&&!walk&&isWinter(d)&&diff(last,d)>=KOTA_DAYS&&!resting(opt.rest,d))kotEver=true;if(stage===2&&!walk&&st!=='sick'&&amRun(byDay,d))bedEver=true;if(stage===2&&!walk&&st!=='sick'&&noonRun(byDay,d))noonEver=true;if(stage===2&&!walk&&st!=='sick'&&dizzyRun(byDay,d))dizzyEver=true;if(stage===2&&st==='ok'&&isOsoji(d))osojiEver=true;if(stage===2&&st==='ok'&&isSetsu(d))setsuEver=true;if(stage===2&&st==='ok'&&isTanabata(d))tanaEver=true;if(!baskEver&&stage===2&&!walk&&st==='ok'&&km<C.active&&belly>=70&&!resting(opt.rest,d)&&gokiOn(p,runs,d,opt,C)>=80)baskEver=true;   /* 12/17 ひなたぼっこ：走らない日にごきげん80以上・おなか70以上 */if(stage===2&&!walk&&st==='ok'&&last===d&&streak>=REN_DAYS)renEver=true;if(stage===2&&!walk&&isSnowM(d)&&diff(last,d)>=SNOW_DAYS&&!resting(opt.rest,d))snowEver=true;   /* 12/16 バレンタイン・こたつむり・寝ぐせを見たことがある */
    if(stage===2&&st==='ok'&&isNewYear(d))nyEver=true;if(stage===2&&st==='ok'&&isHalloween(d))hwEver=true;
    if(stage===2&&st!=='sick'&&!resting(opt.rest,d)){const g=gokiOn(p,runs,d,opt,C);sulkRun=g<SULK_GOKI?sulkRun+1:0;if(sulkRun===SULK_DAYS){sulkEver=true;ev.push({d,t:'ごきげんななめが続いて、へそを曲げちゃった…'});}}else sulkRun=0;   /* 12/16 へそ曲がり：毎日のごきげんを数える（ぽっちゃりの日も数える・寝込みとおやすみモードで0に戻る） */
    if(stage===2&&st==='ok'&&!walk&&isPollen(d)){const a=kmBetween(runs,addDays(d,-6),d).km,b=kmBetween(runs,addDays(d,-34),addDays(d,-7)).km/4;if((b>5&&a>b*1.3&&a>15)||(C.streakTired&&streak>=7))polEver=true;}   /* 12/15 花粉の姿を見たことがある */
    if(stage>=2&&branch!=='n'&&lateRun(byDay,d))lateEver=true;
    if(stage>=2&&!walk&&pbOn(runs,hatched,d))pbEver=true;
    {const t0=total-km;if(!walk&&km>0&&Math.floor(total/WORN_KM)>Math.floor(t0/WORN_KM)){wornDay=d;if(stage===2)wornEver=true;}}
    if(stage===2&&!walk&&(hillRun(byDay,d)||hillRun(byDay,addDays(d,-1))))hillEver=true;
    if(stage===2&&!walk&&(sunRun(byDay,d)||sunRun(byDay,addDays(d,-1))))sunEver=true;   /* 12/15 日焼けを見たことがある */   /* 12/15 自己ベストを見たことがある */   /* 12/15 夜ふかしを見たことがある */
    if(st==='fat'&&stage>0)fatDays.push(d);fatRun=fatDays.filter(x=>diff(x,d)<FULL_WIN).length;   /* 12/15 食べすぎ：直近10日でぽっちゃりの日が4日以上のこども（ぽっちゃりは2日ほどで寝込みに変わるので、続けては数えない）。なってからの合計10kmで戻る */
    if(full){fuKm+=km;if(fuKm>=FULL_KM||stage!==2){full=false;if(fuKm>=FULL_KM)ev.push({d,t:'おなかがへっこんだ！'});}}
    else if(stage===2&&fatRun>=FULL_DAYS&&st!=='ok'){full=true;fullEver=true;fuKm=0;ev.push({d,t:'ごろごろ食べすぎて、おなかがぽっこり…'});}
    if(stage===2&&st==='ok'&&isSpring(d))sprEver=true;
    if(stage===2&&st==='ok'&&isSummer(d))sumEver=true;   // 12/14 夏の姿   // 12/14 春の姿
    if(hatched&&stage>=2&&BD_DAYS.includes(diff(hatched,d)))bdEver=true;   // 12/14 お誕生日の姿   // 12/14 冬の姿（季節）を見たことがある
    // 12/14 きのこ・苔（失敗進化）：サボり育ちのおとなが7日以上走らないと。なってからの合計10kmで元に戻る
    if(moss){mKm+=km;if(mKm>=MOSS_KM||stage!==3||branch!=='l'){moss=false;if(mKm>=MOSS_KM)ev.push({d,t:'きのこと苔が取れた！'});}}
    else if(stage===3&&branch==='l'&&diff(last,d)>=MOSS_DAYS&&!resting(opt.rest,d)){moss=true;mossEver=true;mKm=0;ev.push({d,t:'じっとしすぎて、きのこが生えてきた…'});}
    // ゾンビ（ひみつの姿）：寝込みが3日続いたら。なってからの合計10kmで元に戻る
    sickRun=st==='sick'&&stage>0?sickRun+1:0;
    if(zombie){zKm+=km;if(zKm>=ZOMBIE_KM){zombie=false;ev.push({d,t:'ゾンビから元に戻った！'});}}
    else if(stage>=2&&sickRun>=ZOMBIE_DAYS){zombie=true;zEver=true;zKm=0;ev.push({d,t:'寝込みが続いて、ゾンビになっちゃった…'});}
  }
  const fit=fitPts(runs,base,today,walk);
  const ty=typeOf(runs,hatched||today,walk);
  const hatchIn=stage===0?Math.max(0,HATCH_DAYS-1-diff(START,today)):0;
  const mon=monday(today),wk=kmBetween(runs,mon,today,C.active),tg=target({...p,runs},mon,opt);
  // ごきげん：週の進み具合を、その日までに来ていてほしい分と比べる（2日の余裕あり）
  const expect=Math.max(0,(diff(mon,today)+1-2)/7);
  const ach=Math.min(1.2,wk.km/tg.km)*.6+Math.min(1.2,wk.n/tg.n)*.4;
  const gokigen=Math.round(clamp(expect?ach/expect:1,0,1)*100);
  // つかれ：直近7日が、その前の4週の平均の1.3倍をこえた（急な増やしすぎ）か、7日続けて走った
  const k7=kmBetween(runs,addDays(today,-6),today).km,k28=kmBetween(runs,addDays(today,-34),addDays(today,-7)).km/4;
  const tired=(!walk&&k28>5&&k7>k28*1.3&&k7>15)?'急に増やしすぎ':(C.streakTired&&streak>=7?'7日続けて走った':'');
  const rest=resting(opt.rest,today);
  let mood='normal';
  if(stage===0)mood=(hatchIn<=3||total>=G3[0]*.6)?'happy':'normal';
  else if(belly<SICK&&!rest)mood='sleep';else if(belly<FAT&&!rest)mood='fat';else if(tired)mood='tired';else if(gokigen>=80&&belly>=70)mood='happy';
  // 次の進化まで
  let next=null;
  if(stage===0){const dd=clamp((diff(START,today)+1)/HATCH_DAYS,0,1),kk=clamp(total/G3[0],0,1);next={kmLeft:Math.max(0,r1(G3[0]-total)),days:hatchIn,pct:Math.round((dd+kk)/2*100)};}
  else if(stage<3){const g={km:G3[stage],fit:C.fit[stage]};next={kmLeft:Math.max(0,r1(g.km-total)),fitNeed:g.fit,fitNow:r1(fit.pts),
    pct:Math.round((g.fit==null?clamp(total/g.km,0,1):(clamp(total/g.km,0,1)+clamp(fit.pts/g.fit,0,1))/2)*100)};} // 距離と体力の半分ずつ
  else if(stage===3)next=C.final.long?{full:true,pct:Math.round(clamp(maxRun/42.195,0,1)*100),longest:r1(maxRun)}:{finalKm:C.final.total,kmLeft:Math.max(0,r1(C.final.total-total)),pct:Math.round(clamp(total/C.final.total,0,1)*100)};
  const past=runs.filter(r=>r.d<=today&&r.km>=C.active);const lastRun=past.length?past[past.length-1].d:'';
  const spr=stage===2&&isSpring(today)&&(mood==='normal'||mood==='happy');   // 12/14 春の姿：3〜5月のこども
  const bd=!!hatched&&stage>=2&&mood!=='sleep'&&BD_DAYS.includes(diff(hatched,today));   // 12/14 お誕生日：生まれて30・100・365日の日
  const sum=stage===2&&isSummer(today)&&(mood==='normal'||mood==='happy');   // 12/14 夏の姿：6〜8月のこども
  const shell=stage===4&&!!s4day&&diff(s4day,today)<SHELL_DAYS;   // 12/14 ぬけがら：完全体になった日から3日間
  const win=stage===2&&isWinter(today)&&(mood==='normal'||mood==='happy');   // 12/14 冬の姿：12〜2月のこども（ふつう・ごきげんの日）
  const pb=stage===2&&!walk&&mood!=='sleep'&&mood!=='fat'&&(pbOn(runs,hatched,today)||pbOn(runs,hatched,addDays(today,-1)));   /* 12/15 自己ベストのドヤ顔：その日と次の日（こども） */
  const worn=stage===2&&!walk&&mood!=='sleep'&&!!wornDay&&diff(wornDay,today)<WORN_DAYS;
  const hill=stage===2&&!walk&&mood!=='sleep'&&mood!=='fat'&&(hillRun(byDay,today)||hillRun(byDay,addDays(today,-1)));
  const sun=stage===2&&!walk&&mood!=='sleep'&&(sunRun(byDay,today)||sunRun(byDay,addDays(today,-1)));   /* 12/15 日焼け：夏に長く走った日と次の日（こども） */
  const tKm=(byDay[today]||[]).reduce((a,r)=>a+r.km,0),soul=stage===2&&!walk&&tKm>=SOUL_KM&&mood!=='sleep',hun=stage===2&&tKm<C.active&&belly>=FAT&&belly<HUNGRY&&mood==='normal'&&!rest;   /* 12/16 魂が抜けた・はらぺこ */
  const hana=stage===2&&isHanami(today)&&(mood==='normal'||mood==='happy');   /* 12/16 お花見 */
  const val=stage===2&&isValentine(today)&&(mood==='normal'||mood==='happy'),kot=stage===2&&!walk&&isWinter(today)&&diff(last,today)>=KOTA_DAYS&&(mood==='normal'||mood==='happy')&&!rest,bed=stage===2&&!walk&&amRun(byDay,today)&&mood!=='sleep'&&mood!=='fat',noon=stage===2&&!walk&&noonRun(byDay,today)&&mood!=='sleep'&&mood!=='fat',dizzy=stage===2&&!walk&&dizzyRun(byDay,today)&&mood!=='sleep'&&mood!=='fat',tana=stage===2&&isTanabata(today)&&(mood==='normal'||mood==='happy'),bask=stage===2&&!walk&&tKm<C.active&&mood==='happy'&&!rest,setsu=stage===2&&isSetsu(today)&&(mood==='normal'||mood==='happy'),ren=stage===2&&!walk&&last===today&&streak>=REN_DAYS&&(mood==='normal'||mood==='happy'),osoji=stage===2&&isOsoji(today)&&(mood==='normal'||mood==='happy'),snow=stage===2&&!walk&&isSnowM(today)&&diff(last,today)>=SNOW_DAYS&&!rest;const nm=mood==='normal'||mood==='happy',hina=stage===2&&isHina(today)&&nm,xmas=stage===2&&isXmas(today)&&nm,tsuyu=stage===2&&isTsuyu(today)&&nm,soba=stage===2&&isSoba(today)&&nm,gog=stage===2&&!walk&&isGogatsu(today)&&diff(last,today)>=GOGATSU_DAYS&&!rest,lost=stage===2&&!walk&&lostRun(byDay,today)&&mood!=='sleep'&&mood!=='fat',tsuki=stage===2&&isTsukimi(today)&&nm,kodo=stage===2&&isKodomo(today)&&nm,pita=stage===2&&!walk&&pitaRun(byDay,today)&&mood!=='sleep'&&mood!=='fat',yu=stage===2&&!walk&&tKm>=YU_KM&&tKm<SOUL_KM&&mood!=='sleep'&&mood!=='fat',ovs=stage===2&&!walk&&ovsRun(byDay,today)&&mood!=='sleep'&&mood!=='fat';   /* 12/18 */   /* 12/16 バレンタイン・こたつむり・寝ぐせ */
  const ny=stage===2&&isNewYear(today)&&(mood==='normal'||mood==='happy'),hw=stage===2&&isHalloween(today)&&(mood==='normal'||mood==='happy'),sulk=stage===2&&sulkRun>=SULK_DAYS&&mood!=='sleep';   /* 12/16 お正月・ハロウィン・へそ曲がり */
  const pol=stage===2&&!walk&&isPollen(today)&&mood==='tired';   /* 12/15 花粉の姿：2〜4月の「つかれ」のこども */
  const late=stage>=2&&branch!=='n'&&mood!=='sleep'&&lateRun(byDay,today);   /* 12/15 夜ふかし：前の日のランの開始が23時以降（夜ラン育ちは除く） */
  const sore=stage===2&&!walk&&mood!=='sleep'&&mood!=='fat'&&Math.max(0,...(byDay[addDays(today,-1)]||[]).map(r=>r.km))>=SORE_KM;   // 12/14 筋肉痛：前の日に15km以上
  return{soba,sobaEver:sobaEver||soba,gog,gogEver:gogEver||gog,lost,lostEver:lostEver||lost,tsuki,tsukiEver:tsukiEver||tsuki,kodo,kodoEver:kodoEver||kodo,pita,pitaEver:pitaEver||pita,hina,hinaEver:hinaEver||hina,xmas,xmasEver:xmasEver||xmas,tsuyu,tsuyuEver:tsuyuEver||tsuyu,yu,yuEver:yuEver||yu,ovs,ovsEver:ovsEver||ovs,hana,hanaEver:hanaEver||hana,soul,soulEver:soulEver||soul,hun,hunEver:hunEver||hun,val,valEver:valEver||val,kot,kotEver:kotEver||kot,bed,bedEver:bedEver||bed,noon,noonEver:noonEver||noon,snow,snowEver:snowEver||snow,dizzy,dizzyEver:dizzyEver||dizzy,osoji,osojiEver:osojiEver||osoji,setsu,setsuEver:setsuEver||setsu,ren,renEver:renEver||ren,tana,tanaEver:tanaEver||tana,bask,baskEver:baskEver||bask,ny,nyEver:nyEver||ny,hw,hwEver:hwEver||hw,sulk,sulkEver:sulkEver||sulk,worn,wornEver:wornEver||worn,hill,hillEver:hillEver||hill,sun,sunEver:sunEver||sun,pb,pbEver:pbEver||pb,pol,polEver:polEver||pol,late,lateEver:lateEver||late,full:full&&stage===2,fullKm:full?r1(Math.max(0,FULL_KM-fuKm)):0,fullEver,sum,sumEver,shell,shellEver,bd,bdEver,bdN:bd?diff(hatched,today):0,spr,sprEver,sore,soreEver,moss:moss&&stage===3,mossKm:moss?r1(Math.max(0,MOSS_KM-mKm)):0,mossEver,win,winEver:winEver||win,kinen:(KINEN.filter(([k])=>kinen[k]&&diff(kinen[k],today)<KINEN_DAYS).map(([k])=>k).pop())||'',kinenEver:Object.keys(kinen),legend,heal:healing(opt.rest,today),zombie,zombieKm:zombie?r1(Math.max(0,ZOMBIE_KM-zKm)):0,zombieEver:zEver,branch:stage>=3?branch:'',lean:branchOf(cnt),type:stage?ty.type:'',typeWhy:stage?ty.why:'',hatchIn,hatched,stage,belly:Math.round(belly),gokigen,mood,tired,rest,fit,total:r1(total),week:{km:r1(wk.km),n:wk.n,target:tg},next,events:ev.slice(-8).reverse(),lastRun,
    needKm:(mood==='fat'||mood==='sleep')?Math.ceil((FAT-belly)/C.perKm):0,course:p.course||'run'};
}
const API={isSoba,isGogatsu,GOGATSU_DAYS,isTsukimi,isKodomo,lostRun,pitaRun,isHina,isXmas,isTsuyu,YU_KM,ovsRun,topOn,isTanabata,isSetsu,REN_DAYS,DIZZY_SEC,dizzyRun,isOsoji,noonRun,SNOW_DAYS,isSnowM,isHanami,jealOn,SOUL_KM,HUNGRY,isValentine,KOTA_DAYS,isNewYear,isHalloween,SULK_GOKI,SULK_DAYS,gokiOn,WORN_KM,HILL_M,lonelyOn,LONELY_DAYS,SUN_KM,PB_KM,isPollen,FULL_DAYS,FULL_KM,LATE_H,isSummer,SHELL_DAYS,isSpring,BD_DAYS,isWinter,KINEN,LEGEND_SEC,COURSES,STEP_KM,BRANCHES,TYPES,typeOf,HATCH_DAYS,START,simulate,target,monday,addDays,diff,todayJST,REST_MAX,FAT,SICK,ZOMBIE_DAYS,ZOMBIE_KM,MOSS_DAYS,MOSS_KM,SORE_KM};
root.HarucchiGame=API;if(typeof module!=='undefined')module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
