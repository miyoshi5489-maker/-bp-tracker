// 朝5時の通知用：今日（日本時間）の筋トレメニューを文字で出す（12/10 洋平さんの指示）
// 使い方：node scripts/today_gym.js [YYYY-MM-DD]
const vm=require('vm'),fs=require('fs'),path=require('path');
const ctx={console,localStorage:{getItem(){return null},setItem(){}}};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','plan.js'),'utf8'),ctx);
const d=process.argv[2]||new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const W='日月火水木金土'[new Date(d+'T00:00:00Z').getUTCDay()];
const p=ctx.PLAN.planFor(d);const gym=p.items.filter(i=>i.kind==='gym');const genie=p.items.filter(i=>i.kind==='genie'||i.kind==='goltore');
const md=d.slice(5).replace('-','/').replace(/^0/,'');
let out=`💪 ${md}（${W}）の筋トレ\n`;
if(!gym.length){out+=`今日は筋トレなし。${genie.length?'（'+genie.map(g=>g.label).join('・')+'）':''}\n筋トレは 月＝脚・お尻＋飛ばす力／水＝胸・背中／金＝肩・腕＋回旋（各40分）`;}
else gym.forEach(g=>{out+=`【${g.label}】\n`+g.ex.map((e,i)=>`${i+1}. ${e[0]} ${e[1]}×${e[2]}${e[3]?'（'+e[3]+'）':''}`).join('\n')+(g.extra?`\n※${g.extra}`:'')+'\n';});
if(gym.length&&genie.length)out+=`＋ ${genie.map(g=>g.label).join('・')}\n`;
out+='\nアプリ：https://bp-tracker-xi.vercel.app';
console.log(out.trim());
