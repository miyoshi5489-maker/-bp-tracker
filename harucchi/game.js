// 走るっち：育ち方の計算（12/9 洋平さんとグリルミーで決めたルール）
//   キャラの状態は「走った記録」だけから毎回計算し直す（保存しない＝どの端末で開いても同じ）
//   メーター3つ：おなか＝走った距離／ごきげん＝今週の予定どおりか／進化＝体力の伸び
(function(root){
const START='2026-12-01';                       // 3人の走るっちが生まれた日
const MY_MONTH_KM={'2026-12':150,'2027-01':200}; // 洋平さんの篠山の計画（月の距離）
const RUN_FREE=1;          // 走らない日が1日ならおなかは減らない（2日目から減る）
const BELLY_DOWN=14;       // 走らない日のおなかの減り（1日あたり）
const BELLY_PER_KM=7;      // 1kmで増えるおなか
const FAT=40,SICK=15;      // おなか40未満＝ぽっちゃり、15未満＝寝込む
const REST_MAX=14;         // おやすみモードは最大2週間
// 進化の条件（合計距離と体力の伸び。完全体はフル完走）
const GATES=[{km:15,fit:null},{km:60,fit:1},{km:150,fit:2},{full:true}];

const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const diff=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5);
const monday=s=>{const w=new Date(s+'T00:00:00Z').getUTCDay();return addDays(s,-((w+6)%7));};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const r1=x=>Math.round(x*10)/10;
function todayJST(){return new Date(Date.now()+9*3600e3).toISOString().slice(0,10);}

function kmBetween(runs,a,b){let km=0;const days=new Set();for(const r of runs)if(r.d>=a&&r.d<=b){km+=r.km;days.add(r.d);}return{km,n:days.size};}
// 予定：洋平さんは篠山の計画、2人は直近4週の平均（無理のない目安）。忙しい週は6割・回数-1
function target(p,mon,opt){
  let km,n,src;const mm=addDays(mon,3).slice(0,7);
  if(p.me&&MY_MONTH_KM[mm]){const [y,m]=mm.split('-').map(Number);const dim=new Date(Date.UTC(y,m,0)).getUTCDate();km=Math.round(MY_MONTH_KM[mm]/dim*7);n=4;src='篠山の計画';}
  else{const w=kmBetween(p.runs,addDays(mon,-28),addDays(mon,-1));km=Math.max(10,Math.round(w.km/4));n=clamp(Math.round(w.n/4),2,6);src='直近4週の平均';}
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
function fitPts(runs,base,day){
  const v=vo2At(runs,day);if(base.v&&v)return{pts:v-base.v,how:'vo2',now:v,base:base.v};
  const e=effAt(runs,day);if(base.e&&e)return{pts:(e/base.e-1)*100/3,how:'eff',now:e,base:base.e};
  return{pts:0,how:'none'};
}
function resting(rest,d){return(rest||[]).some(x=>d>=x.from&&d<=(x.to||addDays(x.from,REST_MAX-1))&&d<=addDays(x.from,REST_MAX-1));}

function simulate(p,today,opt){
  opt=opt||{};today=today||todayJST();
  const runs=(p.runs||[]).filter(r=>r.d&&r.km>0).sort((a,b)=>a.d<b.d?-1:1);
  const base=fitBase(runs);const byDay={};for(const r of runs)(byDay[r.d]=byDay[r.d]||[]).push(r);
  let cond='ok',belly=60,total=0,stage=0,last=addDays(START,-1),maxRun=0,streak=0;const ev=[];
  for(let d=START;d<=today;d=addDays(d,1)){
    const km=(byDay[d]||[]).reduce((a,r)=>a+r.km,0);
    if(km>0){belly=Math.min(100,belly+km*BELLY_PER_KM);total+=km;last=d;streak++;maxRun=Math.max(maxRun,...byDay[d].map(r=>r.km));}
    else{streak=0;if(stage>0&&!resting(opt.rest,d)&&diff(last,d)>RUN_FREE)belly=Math.max(0,belly-BELLY_DOWN);}
    const f=fitPts(runs,base,d).pts;const was=stage;
    if(stage===0&&total>=GATES[0].km)stage=1;
    else if(stage===1&&total>=GATES[1].km&&f>=GATES[1].fit)stage=2;
    else if(stage===2&&total>=GATES[2].km&&f>=GATES[2].fit)stage=3;
    else if(stage===3&&maxRun>=42)stage=4;
    // 体力が本当に落ちた時だけ1段階戻る（その段階の条件より2点下）
    if(stage===3&&f<=GATES[2].fit-2)stage=2;else if(stage===2&&f<=GATES[1].fit-2)stage=1;
    if(stage!==was)ev.push({d,t:stage>was?(stage===1?'うまれた！':`${root.STAGE_NAMES?root.STAGE_NAMES[stage]:stage}に進化！`):`体力が落ちて${root.STAGE_NAMES?root.STAGE_NAMES[stage]:stage}に戻った`});
    const st=resting(opt.rest,d)?'ok':belly<SICK?'sick':belly<FAT?'fat':'ok';
    if(st!==cond&&stage>0)ev.push({d,t:st==='sick'?'寝込んでしまった':st==='fat'?'ごろごろして、ぽっちゃりしてきた':'元気になった！'});
    cond=st;
  }
  const fit=fitPts(runs,base,today);
  const mon=monday(today),wk=kmBetween(runs,mon,today),tg=target({...p,runs},mon,opt);
  // ごきげん：週の進み具合を、その日までに来ていてほしい分と比べる（2日の余裕あり）
  const expect=Math.max(0,(diff(mon,today)+1-2)/7);
  const ach=Math.min(1.2,wk.km/tg.km)*.6+Math.min(1.2,wk.n/tg.n)*.4;
  const gokigen=Math.round(clamp(expect?ach/expect:1,0,1)*100);
  // つかれ：直近7日が、その前の4週の平均の1.3倍をこえた（急な増やしすぎ）か、7日続けて走った
  const k7=kmBetween(runs,addDays(today,-6),today).km,k28=kmBetween(runs,addDays(today,-34),addDays(today,-7)).km/4;
  const tired=(k28>5&&k7>k28*1.3&&k7>15)?'急に増やしすぎ':(streak>=7?'7日続けて走った':'');
  const rest=resting(opt.rest,today);
  let mood='normal';
  if(stage===0)mood=next0(total);
  else if(belly<SICK&&!rest)mood='sleep';else if(belly<FAT&&!rest)mood='fat';else if(tired)mood='tired';else if(gokigen>=80&&belly>=70)mood='happy';
  // 次の進化まで
  let next=null;
  if(stage<3){const g=GATES[stage];next={kmLeft:Math.max(0,r1(g.km-total)),fitNeed:g.fit,fitNow:r1(fit.pts),
    pct:Math.round((g.fit==null?clamp(total/g.km,0,1):(clamp(total/g.km,0,1)+clamp(fit.pts/g.fit,0,1))/2)*100)};} // 距離と体力の半分ずつ
  else if(stage===3)next={full:true,pct:Math.round(clamp(maxRun/42.195,0,1)*100),longest:r1(maxRun)};
  const lastRun=runs.length?runs[runs.length-1].d:'';
  return{stage,belly:Math.round(belly),gokigen,mood,tired,rest,fit,total:r1(total),week:{km:r1(wk.km),n:wk.n,target:tg},next,events:ev.slice(-8).reverse(),lastRun,
    needKm:mood==='fat'?Math.ceil((FAT-belly)/BELLY_PER_KM):mood==='sleep'?Math.ceil((FAT-belly)/BELLY_PER_KM):0};
}
function next0(total){return total>=GATES[0].km*.6?'happy':'normal';} // たまごはお腹がすかない。生まれそうな時はゆれる
const API={START,simulate,target,monday,addDays,diff,todayJST,REST_MAX,FAT,SICK};
root.HarucchiGame=API;if(typeof module!=='undefined')module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
