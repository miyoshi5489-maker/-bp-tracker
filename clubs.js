// ─────────────────────────────────────────────
// マイ飛距離（キャディ用）… トラックマンのデータから、クラブごとの距離とブレを持つ
//   kind:'tm'   … トラックマン1回分のまとめ（クラブごとの平均）
//   kind:'clubs'… 手で直した値（トラックマンより優先）
// ─────────────────────────────────────────────
// 今のセット：D・5W・3H（19°・12/9購入、距離は仮）・4H（22°）・5H（25°・12/9購入、距離は仮。5Iと入れ替え）・6〜9I・PW・52°・58°・パター
const CLUB_ORDER=['1W','3W','5W','7W','3H','4H','5H','4I','5I','6I','7I','8I','9I','PW','52°','58°'];
// トラックマンを入れるまでの仮の値（聞いた話：ドライバー約250y・7番170y）
// トラックマン（2026-10-01の練習・スクショから読み取り）。PW・52°はまだ測っていないので仮
// トラックマン：10/6（1W・5W・4H・8I・9I・PW・52°）＋10/1（5I・6I・7I）＋10/3（58°）。10/6の左右は打ち出し方向×キャリーからの推定（曲がりは含まない）。大きなミス（キャリーが中央値の85%未満）は平均から除外。8Iはボールスピード38m/s未満の薄い当たり・加減した球6球を除いたフルショット8球の平均
const TM_BUILTIN={date:'2026-11-23',days:'11/23・11/27・12/1',clubs:[{"c": "1W", "n": 34, "miss": 8, "carry": 205, "sdCarry": 12, "total": 242, "side": 19.2, "sdSide": 24, "left": 3, "right": 17, "wide": 10, "date": "2026-12-01", "best": 276, "note": "11/27の当たった24球と12/1の当たった10球（キャリーがその日の中央値の85%以上）を合わせた平均（洋平さんの指示で、1日の調子に振り回されないよう2日分を合わせる）。12/1だけだとキャリー202y・トータル241y、最高261.6y。11/27は右が多く（32球中25球）、12/1は左が多い（15球中10球）。最高トータルは11/5の276y"}, {"c": "5W", "n": 3, "miss": 0, "carry": 173, "sdCarry": 7, "total": 205, "side": 18.7, "sdSide": 3, "left": 0, "right": 10, "wide": 5, "date": "2026-11-23", "best": 212, "note": "11/23の当たりの良い3球（芯に当たった球（ボールスピードがその日の最高の95%以上）。まっすぐの球が少ないので左右は問わず）の平均。"}, {"c": "4H", "n": 7, "miss": 5, "carry": 165, "sdCarry": 5, "total": 189, "side": 2.4, "sdSide": 5, "left": 0, "right": 4, "wide": 0, "date": "2026-12-01", "best": 200, "note": "11/23の当たりの良い5球（トータル平均193y）と12/1の2球（同179y）を合わせた平均（洋平さんの指示で2日分を合わせる）。芯に当たった球（ボールスピードがその日の最高の95%以上）で左右のずれ15y以内。12/1は8球中4球が左右20y以上ずれた"}, {"c": "5I", "n": 9, "miss": 0, "carry": 144, "sdCarry": 7, "total": 163, "side": 2.5, "sdSide": 7, "left": 0, "right": 2, "wide": 0, "date": "2026-12-01", "best": 165, "note": "11/23の5球と12/1の4球を合わせた平均（芯に当たって左右15y以内）。12/1は12球中10球が右"}, {"c": "6I", "n": 5, "miss": 2, "carry": 156, "sdCarry": 1, "total": 170, "side": -3.5, "sdSide": 10, "left": 1, "right": 2, "wide": 0, "date": "2026-12-01", "best": 172, "note": "11/23の3球と12/1の2球を合わせた平均（芯に当たって左右15y以内）。12/1は1〜8球目が良く、9〜16球目に崩れてトップが2球"}, {"c": "7I", "n": 5, "miss": 1, "carry": 139, "sdCarry": 2, "total": 152, "side": -6, "sdSide": 12, "left": 2, "right": 4, "wide": 1, "date": "2026-12-01", "best": 160, "note": "11/23の2球（トータル155y以上を採用）と12/1の3球（芯に当たって左右15y以内・トータル平均148y）を合わせた平均。12/1は10球中6球が左右15y以上"}, {"c": "8I", "n": 6, "miss": 1, "carry": 133, "sdCarry": 3, "total": 144, "side": -3.8, "sdSide": 7, "left": 2, "right": 0, "wide": 0, "date": "2026-12-01", "best": 149, "note": "11/23の4球と12/1の2球を合わせた平均（芯に当たって左右15y以内）。12/1は4球とも左右6y以内"}, {"c": "9I", "n": 8, "miss": 0, "carry": 122, "sdCarry": 2, "total": 131, "side": -4.5, "sdSide": 3, "left": 0, "right": 0, "wide": 0, "date": "2026-12-01", "best": 137, "note": "11/23の6球と12/1の2球を合わせた平均（芯に当たって左右15y以内）"}, {"c": "PW", "n": 7, "miss": 0, "carry": 106, "sdCarry": 2, "total": 114, "side": -1.7, "sdSide": 6, "left": 0, "right": 0, "wide": 0, "date": "2026-12-01", "best": 115, "note": "11/23の5球と12/1の2球を合わせた平均（芯に当たって左右15y以内）。12/1だけだとトータル118y"}, {"c": "52°", "n": 8, "miss": 6, "carry": 88, "sdCarry": 2, "total": 94, "side": -4.5, "sdSide": 5, "left": 1, "right": 0, "wide": 0, "date": "2026-11-23", "best": 102, "note": "11/23の当たりの良い8球（芯に当たった球（ボールスピードがその日の最高の95%以上）で、左右のずれが15y以内）の平均。"}, {"c": "58°", "n": 3, "miss": 2, "carry": 78, "sdCarry": 2, "total": 83, "side": -4.7, "sdSide": 1, "left": 0, "right": 0, "wide": 0, "date": "2026-11-23", "best": 87, "note": "11/23の当たりの良い3球（芯に当たった球（ボールスピードがその日の最高の95%以上）で、左右のずれが15y以内）の平均。"}]};

const CLUB_DEFAULT={'PW':{carry:115,total:120},'52°':{carry:100,total:104},'3H':{carry:173,total:198,src:'推定'},'5H':{carry:157,total:179,src:'推定'}};/* 5H（5U 25°・同じRBZ RB-55 S、12/9購入・5Iと入れ替え）は4Hと6Iのあいだの仮の値 *//* 3H（3U 19°・RBZ RB-55 S、12/9購入）は打つまで4Hより約10y長い仮の値。トラックマンが来たら置き換わる */
const isClubRec=r=>(r.exercises||[]).some(e=>e.kind==='tm'||e.kind==='clubs');

function clubNorm(s){s=String(s||'').trim().toUpperCase().replace(/\s+/g,'');
  if(/^(DR|DRIVER|1W|ドライバー|D)$/.test(s))return '1W';
  let m=s.match(/^(\d)(W|WOOD|ウッド)$/);if(m)return m[1]+'W';
  if(/^(3(H|U|UT)|H3|U3|UT3)$/.test(s))return '3H';
  if(/^(5(H|U|UT)|H5|U5|UT5)$/.test(s))return '5H';
  if(/(HYBRID|UT|ユーティリティ|ハイブリッド|^\dH$|^H\d$)/.test(s))return '4H';
  m=s.match(/^(\d)(I|IRON|アイアン|番)?$/);if(m&&+m[1]>=3)return m[1]+'I';
  if(/^(PW|P|PITCHING|ピッチング)/.test(s))return 'PW';
  if(/^(AW|GW|A|G|GAP|GAPWEDGE|APPROACH|アプローチ|ギャップ.*|5[0-3]°?(度)?)$/.test(s))return '52°';
  if(/^(SW|S|LW|L|SAND|LOB|LOBWEDGE|サンド|ロブ.*|5[4-9]°?(度)?|6\d°?(度)?)$/.test(s))return '58°';
  return s;}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const sd=a=>{if(a.length<2)return 0;const m=mean(a);return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(a.length-1));};
const r1=n=>Math.round(n*10)/10;

// トラックマンのCSV（英語・日本語どちらの列名でも）→ クラブごとの平均
function parseTM(text){
  const rows=text.trim().split(/\r?\n/).map(l=>l.split(/[,\t;]/).map(x=>x.replace(/^"|"$/g,'').trim())).filter(r=>r.some(Boolean));
  if(rows.length<2)return {err:'データが読み取れませんでした'};
  let hi=rows.findIndex(r=>r.some(x=>/club|クラブ/i.test(x)));if(hi<0)return {err:'「Club（クラブ）」の列が見つかりません'};
  const H=rows[hi].map(x=>x.toLowerCase());
  const col=(...keys)=>H.findIndex(h=>keys.some(k=>h.includes(k)));
  const C={club:col('club','クラブ'),carry:col('carry','キャリー'),total:col('total','トータル'),
    side:H.findIndex(h=>/(side|左右|サイド)/.test(h)&&!/spin|スピン/.test(h)),
    bs:col('ball speed','ボールスピード','ボール速度'),cs:col('club speed','クラブスピード','ヘッドスピード'),
    la:col('launch angle','打ち出し角','打出角'),spin:H.findIndex(h=>/(spin rate|スピン量|^spin$)/.test(h)),smash:col('smash','ミート')};
  if(C.carry<0)return {err:'「Carry（キャリー）」の列が見つかりません'};
  const meters=H.some(h=>/\(m\)|\[m\]|meter|メートル/.test(h));const k=meters?1.0936:1;
  const by={};
  rows.slice(hi+1).forEach(r=>{const c=clubNorm(r[C.club]);const carry=parseFloat(r[C.carry]);if(!c||!(carry>0))return;
    const g=by[c]=by[c]||{carry:[],total:[],side:[],bs:[],cs:[],la:[],spin:[],smash:[]};
    const v=(i)=>{if(i<0)return NaN;let s=String(r[i]||'');let n=parseFloat(s.replace(/[^\d.\-]/g,''));if(/L/i.test(s)&&n>0)n=-n;return n;};
    g.carry.push(carry*k);const t=v(C.total);if(t>0)g.total.push(t*k);const sd0=v(C.side);if(!isNaN(sd0))g.side.push(sd0*k);
    [['bs',C.bs],['cs',C.cs],['la',C.la],['spin',C.spin],['smash',C.smash]].forEach(([n,i])=>{const x=v(i);if(!isNaN(x))g[n].push(x);});});
  const clubs=Object.entries(by).map(([c,g])=>({c,n:g.carry.length,carry:r1(mean(g.carry)),sdCarry:r1(sd(g.carry)),total:g.total.length?r1(mean(g.total)):0,side:g.side.length?r1(mean(g.side)):null,sdSide:g.side.length?r1(sd(g.side)):null,
    bs:g.bs.length?r1(mean(g.bs)):null,cs:g.cs.length?r1(mean(g.cs)):null,la:g.la.length?r1(mean(g.la)):null,spin:g.spin.length?Math.round(mean(g.spin)):null,smash:g.smash.length?Math.round(mean(g.smash)*100)/100:null}));
  if(!clubs.length)return {err:'ショットが1つも読み取れませんでした'};
  clubs.sort((a,b)=>CLUB_ORDER.indexOf(a.c)-CLUB_ORDER.indexOf(b.c));
  return {clubs,shots:clubs.reduce((s,x)=>s+x.n,0)};
}

// 今使うクラブ表：仮の値 → トラックマン（新しい順）→ 手で直した値
let MYCLUBS={};
function buildClubs(recs){
  const T={};Object.entries(CLUB_DEFAULT).forEach(([c,v])=>T[c]={c,src:'仮',...v});TM_BUILTIN.clubs.forEach(x=>{T[x.c]={...x,src:'TM',date:x.date||TM_BUILTIN.date};});
  recs.filter(r=>(r.exercises||[]).some(e=>e.kind==='tm')).sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id).forEach(r=>{
    const e=r.exercises.find(x=>x.kind==='tm');(e.clubs||[]).forEach(x=>{const cur=T[x.c];if(cur&&cur.src==='TM'&&cur.date&&r.date<cur.date)return;T[x.c]={...(cur||{}),...x,src:'TM',date:r.date};});});
  const man=recs.filter(r=>(r.exercises||[]).some(e=>e.kind==='clubs')).sort((a,b)=>b.id-a.id)[0];
  if(man)(man.exercises.find(x=>x.kind==='clubs').clubs||[]).forEach(x=>{const cur=T[x.c];if(cur&&cur.src==='TM'&&cur.date&&man.date&&man.date<cur.date)return;if(x.carry>0)T[x.c]={...(T[x.c]||{c:x.c}),carry:x.carry,total:x.total||T[x.c]&&T[x.c].total||x.carry,src:T[x.c]&&T[x.c].src==='TM'?'TM+手':'手'};});
  MYCLUBS=T;return T;
}
const clubList=()=>CLUB_ORDER.filter(c=>MYCLUBS[c]).map(c=>MYCLUBS[c]);
function clubCode(s){const m=String(s||'').match(/1W|3W|5W|7W|3H|5H|UT|4H|[4-9]I|PW|AW|SW|LW|52°|58°/);if(!m)return null;return {UT:'4H',AW:'52°',SW:'58°',LW:'58°'}[m[0]]||m[0];}
// 残り距離にいちばん合うクラブ（キャリーが残り距離以上で一番短いもの）
// コースで使う番手の距離。11/23：5Wは調子が悪いので表から外し、180y〜は4H（洋平さんの指示）。11/23のトラックマンの当たりの良い球（芯に当たって左右15y以内）のトータルから作り直した（洋平さんの指示）。残り距離のクラブ選びはこの表を優先
const COURSE_YARDS={date:'2026-12-01',rows:[['58°',0,85],['52°',85,100],['PW',100,122],['9I',122,137],['8I',137,148],['7I',148,161],['6I',161,172],['5H',172,185],['4H',185,195],['3H',195,999]]};
function clubFor(dist,skip){
  if(typeof COURSE_YARDS!=='undefined'&&typeof MYCLUBS!=='undefined'){const row=COURSE_YARDS.rows.find(r=>dist<r[2]&&!(skip||[]).includes(r[0]))||COURSE_YARDS.rows.filter(r=>!(skip||[]).includes(r[0])).slice(-1)[0];
    if(row){const c=MYCLUBS[row[0]]||{c:row[0],carry:(row[1]+Math.min(row[2],row[1]+20))/2};return {...c,c:row[0],course:[row[1],row[2]]};}}
const L=clubList().filter(x=>x.carry>0&&!(skip||[]).includes(x.c)).sort((a,b)=>a.carry-b.carry);if(!L.length)return null;
  return L.find(x=>x.carry>=dist-3)||L[L.length-1];}

// パーの呼び方（ショート・ミドル・ロング）
const PAR_NAME=p=>({3:'ショート',4:'ミドル',5:'ロング'})[p]||'';
const PAR_COL=p=>p===3?'#1565c0':p===5?'#ad1457':'#2e7d32'; // ショート青・ミドル緑・ロング赤紫（洋平さんの指示 12/1：難易度ではなく種類で色分け）
const PAR_BADGE=p=>`<span class="rounded px-1.5 py-0.5 text-[11px] font-bold leading-none" style="${p===3?'background:#e3f2fd;color:#1565c0':p===5?'background:#fce4ec;color:#ad1457':'background:#e8f5e9;color:#2e7d32'}">${PAR_NAME(p)}</span>`;
// ── 作戦の文章の数字を、最新の飛距離（MYCLUBS）で書き換える ──
const LIVE_CL='(1W|ドライバー|3W|5W|7W|3H|4H|5H|4UT|[4-9]I|PW|52°|58°)';
function liveClub(n){if(typeof MYCLUBS==='undefined')return null;const c=n==='ドライバー'?'1W':n==='4UT'?'4H':clubCode(n);return c&&MYCLUBS[c]||null;}
function liveNum(v,k){return Math.round(k==='キャリー'?v.carry:k==='トータル'?(v.total||v.carry):v.sdCarry);}
function liveTxt(s,yd){if(!s||typeof s!=='string'||typeof MYCLUBS==='undefined'||!Object.keys(MYCLUBS).length)return s;
  s=s.replace(new RegExp(LIVE_CL+'（([^）]*)）','g'),(a,c,in_)=>{const v=liveClub(c);if(!v)return a;return `${c}（${in_.replace(/(キャリー|トータル)(\d+)y/g,(b,k)=>`${k}${liveNum(v,k)}y`).replace(/ブレ±(\d+)y/g,b=>v.sdCarry?`ブレ±${liveNum(v,'ブレ')}y`:b)}）`;});
  s=s.replace(new RegExp(LIVE_CL+'(は|の|で|＝)?(キャリー|トータル)(\\d+)y','g'),(a,c,j,k)=>{const v=liveClub(c);return v?`${c}${j||''}${k}${liveNum(v,k)}y`:a;});
  if(yd){const re=/残り約(\d+)y/g;let out='',last=0,m;
    while((m=re.exec(s))){const before=s.slice(0,m.index);const seg=before.slice(Math.max(before.lastIndexOf('。'),before.lastIndexOf('：'))+1);let rest=null;
      if(seg.endsWith('→')){let sum=0,ok=true,n=0;for(const e of seg.slice(0,-1).split('→')){if(/刻/.test(e)){ok=false;break;}const cs=[...e.matchAll(new RegExp(LIVE_CL,'g'))];if(!cs.length){if(!n){ok=false;break;}continue;}for(const cm of cs){const v=liveClub(cm[1]);if(!v){ok=false;break;}sum+=v.total||v.carry;n++;}if(!ok)break;}
        if(ok&&n){const r=Math.round((yd-sum)/5)*5;if(r>=10)rest=r;}}
      out+=s.slice(last,m.index)+(rest!=null?`残り約${rest}y`:m[0]);last=m.index+m[0].length;}
    s=out+s.slice(last);}
  return s;}

// ── 画面 ──
let TM_OPEN=false,CLUB_EDIT=false;
async function renderClubs(){
  const el=$('golf-body');const recs=await getRecs();buildClubs(recs);const L=clubList();
  const ses=recs.filter(r=>(r.exercises||[]).some(e=>e.kind==='tm')).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
  const tmN=L.filter(x=>x.src.startsWith('TM')).length;
  el.innerHTML=`
  <div class="grid gap-1"><div class="font-display text-2xl">マイ飛距離</div><div class="text-[12px] text-muted">ラウンドのマップのクラブ選び・残り距離のおすすめ・ブレの範囲は、この表を使います。</div></div>
  <div class="card grid gap-2 p-4"><div class="font-bold">コースの番手表（${+COURSE_YARDS.date.slice(5,7)}/${+COURSE_YARDS.date.slice(8)} 更新・11/23と12/1のトラックマンの当たりの良い球のトータルから）</div><div class="text-[12px] text-muted">残り距離からのクラブ選び（キャディ）は、この表を優先します。</div>
   <div class="grid grid-cols-3 gap-1.5 text-center sm:grid-cols-9">${COURSE_YARDS.rows.map(r=>`<div class="rounded-lg bg-accent-soft px-1 py-1.5"><div class="text-[13px] font-bold">${r[0]}</div><div class="num text-[12px] text-muted">${r[1]===0?'〜'+r[2]:r[2]>=999?r[1]+'〜':r[1]+'〜'+r[2]}y</div></div>`).join('')}</div></div>
  ${tmN?'':`<div class="rounded-xl bg-warn-soft px-3 py-2 text-[13px] text-warn">まだトラックマンのデータがありません。いまは<b>仮の距離</b>です。セット：D・5W・3H（19°）・4H（22°）・5H（25°）・6〜9I・PW・52°・58°</div>`}
  <div class="card overflow-hidden">
   <div class="grid grid-cols-[3rem_1fr_1fr_1.3fr] gap-2 border-b border-line bg-field px-3 py-2 text-[11px] font-bold text-muted"><span>クラブ</span><span class="text-right">キャリー</span><span class="text-right">トータル</span><span class="text-right">左右のブレ</span></div>
   ${L.map(x=>`<div class="grid grid-cols-[3rem_1fr_1fr_1.3fr] items-center gap-2 border-b border-line px-3 py-2 last:border-0">
     <span class="font-mono font-bold">${x.c}</span>
     ${CLUB_EDIT?`<input data-cl="${x.c}" data-k="carry" type="number" inputmode="numeric" value="${Math.round(x.carry)}" class="inp !px-2 !py-1 text-right"><input data-cl="${x.c}" data-k="total" type="number" inputmode="numeric" value="${Math.round(x.total||x.carry)}" class="inp !px-2 !py-1 text-right">`:
      `<span class="text-right"><b class="num text-lg">${Math.round(x.carry)}</b><span class="text-[11px] text-muted">y</span>${x.sdCarry?`<div class="text-[10px] text-muted">±${Math.round(x.sdCarry)}</div>`:''}</span><span class="num text-right">${Math.round(x.total||x.carry)}<span class="text-[11px] text-muted">y</span></span>`}
     <span class="text-right text-[12px]">${x.side!=null?`<b class="${Math.abs(x.side)>=8?'text-warn':''}">${x.side>0?'右':'左'}${Math.abs(Math.round(x.side))}y</b> <span class="text-muted">±${Math.round(x.sdSide||0)}</span>`:`<span class="chip ${x.src==='仮'?'k-off':'k-genie'}">${x.src==='仮'?'仮':x.src}</span>`}</span>
   </div>`).join('')}
  </div>
  <div class="flex gap-2">${CLUB_EDIT?`<button class="btn-main flex-1" onclick="busy(this,saveClubEdit)">この距離で保存</button><button class="btn-sub" onclick="CLUB_EDIT=false;renderClubs()">やめる</button>`:`<button class="btn-sub flex-1" onclick="CLUB_EDIT=true;renderClubs()">距離を手で直す</button><button class="btn-main flex-1" onclick="TM_OPEN=!TM_OPEN;renderClubs()">トラックマンを入れる</button>`}</div>
  ${TM_OPEN?`<div class="card grid gap-3 p-4">
    <div class="font-bold">トラックマンのデータを入れる</div>
    <ol class="list-decimal pl-5 text-[13px] leading-relaxed text-muted">
     <li><b class="text-fg">いちばん簡単：</b>トラックマンのアプリで、その日のセッションの「クラブごとの平均」や「ショット一覧」の画面をスクショして、Claudeに送る → 私が読み取って入れます。</li>
     <li><b class="text-fg">CSVがある時：</b>CSVの中身をそのまま下に貼り付けて「読み込む」。</li>
    </ol>
    <label class="grid gap-1"><span class="lbl">日付</span><input id="tm-date" type="date" value="${today()}" class="inp"></label>
    <textarea id="tm-csv" rows="6" class="inp font-mono text-[12px]" placeholder="Club,Carry,Total,Side,Ball Speed,Launch Angle,Spin Rate&#10;Driver,228.4,247.1,12.3R,...&#10;7 Iron,165.2,172.0,3.1L,..."></textarea>
    <div id="tm-prev" class="text-[13px]"></div>
    <div class="flex gap-2"><button class="btn-sub flex-1" onclick="tmPreview()">読み込む</button><button class="btn-main flex-1" onclick="busy(this,tmSave)">保存</button></div>
   </div>`:''}
  ${clubAdvice(L)}
  ${ses.length?`<div class="grid gap-2"><h2 class="h2">トラックマンの記録</h2>${ses.slice(0,10).map((r,i)=>{const e=r.exercises.find(x=>x.kind==='tm');const prev=ses[i+1]&&ses[i+1].exercises.find(x=>x.kind==='tm');
     return `<div class="card grid gap-1.5 p-3"><div class="flex items-center gap-2"><b>${md(r.date)}</b><span class="text-[12px] text-muted">${e.shots||''}球・${(e.clubs||[]).length}本</span><button class="btn-sm ml-auto !text-warn" onclick="busy(this,()=>tmDel(${r.id}))">削除</button></div>
      <div class="flex flex-wrap gap-1">${(e.clubs||[]).map(x=>{const p=prev&&(prev.clubs||[]).find(y=>y.c===x.c);const d=p?Math.round(x.carry-p.carry):0;return `<span class="chip k-off">${x.c} ${Math.round(x.carry)}y${d?`<span class="${d>0?'text-accent':'text-warn'}"> ${d>0?'+':''}${d}</span>`:''}</span>`;}).join('')}</div>
      ${e.note?`<div class="text-[12px] text-muted">${esc(e.note)}</div>`:''}</div>`;}).join('')}</div>`:''}`;
}
// ブレと傾向からのアドバイス
function clubAdvice(L){
  const T=L.filter(x=>x.side!=null&&x.n>=3);if(!T.length)return '';
  const tips=[];
  const woods=T.filter(x=>/W|UT/.test(x.c));const irons=T.filter(x=>/I$/.test(x.c));
  const avg=a=>a.length?mean(a.map(x=>x.side)):0;
  if(woods.length&&Math.abs(avg(woods))>=6)tips.push(`ウッド・UTは平均<b>${avg(woods)>0?'右':'左'}${Math.abs(Math.round(avg(woods)))}y</b>。ティーショットは、その分だけ${avg(woods)>0?'左':'右'}に向けて構える（マップの黄色い楕円がボールの集まる範囲です）。`);
  if(irons.length&&Math.abs(avg(irons))>=5)tips.push(`アイアンは平均<b>${avg(irons)>0?'右':'左'}${Math.abs(Math.round(avg(irons)))}y</b>。グリーンを狙う時は、ピンより${avg(irons)>0?'左':'右'}を向く。`);
  const wide=T.filter(x=>x.sdSide>=15);if(wide.length)tips.push(`${wide.map(x=>x.c).join('・')}は左右のブレが大きい（±15y以上）。狭いホールでは使わず、ブレの小さいクラブで置く。`);
  const best=T.slice().sort((a,b)=>a.sdSide-b.sdSide)[0];if(best)tips.push(`一番まっすぐ飛ぶのは<b>${best.c}</b>（左右±${Math.round(best.sdSide)}y）。困ったらこのクラブ。`);
  const gaps=[];const s=L.filter(x=>x.carry>0).sort((a,b)=>b.carry-a.carry);for(let i=1;i<s.length;i++){const g=s[i-1].carry-s[i].carry;if(g>=20)gaps.push(`${s[i-1].c}と${s[i].c}の間が${Math.round(g)}y空いている`);if(g<=4)gaps.push(`${s[i-1].c}と${s[i].c}がほぼ同じ距離`);}
  if(gaps.length)tips.push('番手の間隔：'+gaps.join('、')+'。');
  return `<div class="card grid gap-2 p-4"><div class="font-bold">キャディのひとこと</div><ul class="grid gap-1.5 pl-4 text-[13px] leading-relaxed list-disc [&_b]:text-accent">${tips.map(t=>`<li>${t}</li>`).join('')}</ul></div>`;
}
let TM_PARSED=null;
function tmPreview(){const r=parseTM($('tm-csv').value);const el=$('tm-prev');
  if(r.err){TM_PARSED=null;el.innerHTML=`<span class="text-warn">${esc(r.err)}</span>`;return;}
  TM_PARSED=r;el.innerHTML=`<div class="font-bold">${r.shots}球・${r.clubs.length}本を読み取りました</div><div class="flex flex-wrap gap-1 pt-1">${r.clubs.map(x=>`<span class="chip k-genie">${x.c} ${Math.round(x.carry)}y${x.side!=null?` ${x.side>0?'右':'左'}${Math.abs(Math.round(x.side))}`:''}（${x.n}球）</span>`).join('')}</div>`;}
async function tmSave(){if(!TM_PARSED)tmPreview();if(!TM_PARSED){toast('先にデータを読み込んでください',true);return;}
  const d=$('tm-date').value||today();
  const rec={id:uid(),date:d,cat:'full',exercises:[{name:'トラックマン',kind:'tm',clubs:TM_PARSED.clubs,shots:TM_PARSED.shots}],runDist:0,runTime:0,walkDist:0,walkTime:0,note:'[トラックマン]'};
  if(await upsertRec(rec)){TM_PARSED=null;TM_OPEN=false;toast('保存しました。マップにも反映されます');renderClubs();}}
async function tmDel(id){if(!confirm('この記録を削除しますか？'))return;await deleteRec(id);renderClubs();}
async function saveClubEdit(){
  const clubs=CLUB_ORDER.filter(c=>document.querySelector(`[data-cl="${c}"]`)).map(c=>({c,carry:parseFloat(document.querySelector(`[data-cl="${c}"][data-k=carry]`).value)||0,total:parseFloat(document.querySelector(`[data-cl="${c}"][data-k=total]`).value)||0}));
  const rec={id:uid(),date:today(),cat:'full',exercises:[{name:'マイ飛距離',kind:'clubs',clubs}],runDist:0,runTime:0,walkDist:0,walkTime:0,note:'[マイ飛距離]'};
  if(await upsertRec(rec)){CLUB_EDIT=false;toast('保存しました');renderClubs();}}
// ── 画面のゴルフ表記を日本語に（1W→ドライバー など）。ゴルフの画面・ホールマップ・ヤーデージブックだけ
const JP_CLUB={'1W':'ドライバー','3W':'3番ウッド','5W':'5番ウッド','7W':'7番ウッド','3H':'3番ユーティリティ','4H':'4番ユーティリティ','5H':'5番ユーティリティ','UT':'ユーティリティ','4UT':'4番ユーティリティ','4I':'4番アイアン','5I':'5番アイアン','6I':'6番アイアン','7I':'7番アイアン','8I':'8番アイアン','9I':'9番アイアン','PW':'ピッチング','AW':'アプローチ','SW':'サンド','FW':'フェアウェイ','HC':'ハンデ'};
const JP_RE=/(?<![A-Za-z0-9])(4UT|1W|3W|5W|7W|3H|4H|5H|UT|[4-9]I|PW|AW|SW|FW|HC)(?![A-Za-z])|(?<![A-Za-z])Par(?=\s*\d|の|$)|(?<![0-9])(52|58)°/g;
function jpGolf(s){return s.replace(JP_RE,(m,c,d)=>c?JP_CLUB[c]:d?d+'度':'パー');}
function jpWalk(root){if(!root)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{const p=n.parentNode&&n.parentNode.nodeName;return /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(p)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;}});
  const L=[];while(w.nextNode())L.push(w.currentNode);L.forEach(n=>{const v=n.nodeValue;if(!/[A-Z]|°/.test(v))return;const t=jpGolf(v);if(t!==v)n.nodeValue=t;});}
if(typeof MutationObserver!=='undefined'&&typeof document!=='undefined'&&document.addEventListener){
  const JP_ROOTS=['golf-body','holemap','yb'];let jpT=0;
  const jpRun=()=>{jpT=0;JP_ROOTS.forEach(id=>jpWalk(document.getElementById(id)));};
  document.addEventListener('DOMContentLoaded',()=>{new MutationObserver(()=>{if(!jpT)jpT=requestAnimationFrame(jpRun);}).observe(document.body,{childList:true,subtree:true,characterData:true});jpRun();});
}
