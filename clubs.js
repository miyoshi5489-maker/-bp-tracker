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
// 12/11 洋平さん「トラックマンを完全に自動で」：トラックマンのポータル（洋平さんのログイン）から1球ずつ読み取り。11/20〜12/11の1,446球。距離の決め方は洋平さんの決定で「ふつうに振った球の平均」（今までの「当たりの良い球だけ」より5〜14y短い）。ハーフ・コントロールは ctl＝[球数, キャリーの真ん中]（ボールスピード65〜88%）、half＝[球数, キャリー25%・50%・75%]（65%未満）で別に持つ
const TM_BUILTIN={date:'2026-12-19',days:'11/20〜12/19',auto:'2026-12-19',clubs:[{"c": "1W", "n": 12, "miss": 4, "carry": 178, "sdCarry": 15, "total": 214, "side": 2.4, "sdSide": 31, "left": 5, "right": 5, "wide": 8, "date": "2026-12-19", "best": 265.2, "note": "12/19・12/14の12球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル265.2y（11/27）。12/19は28球中ふつうに振れたのは6球（はじめの10球はハーフ、後半は当たりが崩れた）。12/13までの240yより短い。", "ctl": [6, 150], "half": [17, 29, 34, 48]}, {"c": "5W", "n": 9, "miss": 0, "carry": 178, "sdCarry": 15, "total": 202, "side": 0.1, "sdSide": 24, "left": 4, "right": 4, "wide": 4, "date": "2026-12-03", "best": 218.6, "note": "12/3・11/24の9球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル218.6y（12/3）。今は使わない（12/11の「5W」は3Uを5Wのまま打った分なので3Hに入れた）。"}, {"c": "3H", "n": 9, "miss": 3, "carry": 134, "sdCarry": 16, "total": 170, "side": -1.1, "sdSide": 15, "left": 2, "right": 5, "wide": 2, "date": "2026-12-19", "best": 209.4, "note": "12/19・12/14の9球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル209.4y（12/13）。12/19は19球中トップ・薄い当たりが4球。4H・5Hより短く出たので、番手表から一時的に外した（12/19）。", "ctl": [10, 66], "half": [1, 81, 81, 81]}, {"c": "4H", "n": 6, "miss": 0, "carry": 161, "sdCarry": 7, "total": 192, "side": -14.3, "sdSide": 18, "left": 4, "right": 1, "wide": 3, "date": "2026-12-19", "best": 203.3, "note": "12/19・12/14の6球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル203.3y（12/11）。左が多い（6球中4球）。"}, {"c": "5H", "n": 14, "miss": 2, "carry": 152, "sdCarry": 12, "total": 176, "side": -2.9, "sdSide": 14, "left": 7, "right": 4, "wide": 6, "date": "2026-12-19", "best": 192.9, "note": "12/19・12/14の14球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル192.9y（12/19）。5U（25°）。12/19は25球中トップが5球。", "ctl": [10, 107], "half": [2, 38, 46, 46]}, {"c": "5I", "n": 20, "miss": 0, "carry": 143, "sdCarry": 7, "total": 160, "side": 6.4, "sdSide": 15, "left": 4, "right": 12, "wide": 3, "date": "2026-12-01", "best": 173.8, "note": "12/1・11/23の20球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル173.8y（12/1）。5Uと入れ替えたので今は使わない。"}, {"c": "6I", "n": 18, "miss": 0, "carry": 142, "sdCarry": 8, "total": 158, "side": 1, "sdSide": 15, "left": 7, "right": 6, "wide": 6, "date": "2026-12-19", "best": 173.3, "note": "12/19・12/1の18球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル173.3y（11/27）。", "ctl": [11, 109], "half": [6, 49, 63, 71]}, {"c": "7I", "n": 16, "miss": 1, "carry": 130, "sdCarry": 8, "total": 146, "side": -4.1, "sdSide": 14, "left": 8, "right": 7, "wide": 2, "date": "2026-12-11", "best": 163.5, "note": "12/11・12/3の16球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル163.5y（12/3）。", "ctl": [8, 87]}, {"c": "8I", "n": 15, "miss": 0, "carry": 122, "sdCarry": 10, "total": 137, "side": -4.1, "sdSide": 9, "left": 7, "right": 2, "wide": 1, "date": "2026-12-19", "best": 148.8, "note": "12/19・12/1の15球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル148.8y（11/23）。", "ctl": [5, 93], "half": [9, 36, 51, 54]}, {"c": "9I", "n": 9, "miss": 0, "carry": 119, "sdCarry": 5, "total": 131, "side": 1.3, "sdSide": 7, "left": 2, "right": 2, "wide": 0, "date": "2026-12-19", "best": 148.3, "note": "12/19・12/14の9球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル148.3y（12/19）。", "ctl": [19, 88], "half": [7, 35, 51, 55]}, {"c": "PW", "n": 7, "miss": 0, "carry": 105, "sdCarry": 5, "total": 110, "side": -2.1, "sdSide": 6, "left": 2, "right": 1, "wide": 0, "date": "2026-12-19", "best": 140.5, "note": "12/19・12/14の7球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル140.5y（12/11）。", "ctl": [7, 87], "half": [1, 61, 61, 61]}, {"c": "52°", "n": 11, "miss": 0, "carry": 93, "sdCarry": 6, "total": 96, "side": -3.2, "sdSide": 8, "left": 6, "right": 3, "wide": 0, "date": "2026-12-19", "best": 109.9, "note": "12/19・12/13の11球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル109.9y（12/3）。", "ctl": [13, 80], "half": [1, 39, 39, 39]}, {"c": "58°", "n": 13, "miss": 0, "carry": 73, "sdCarry": 4, "total": 77, "side": 4.2, "sdSide": 12, "left": 3, "right": 4, "wide": 2, "date": "2026-12-19", "best": 92.0, "note": "12/19・12/13の13球の平均（ふつうに振った球（その番手の直近30日のボールスピード上位10%の88%以上）から、キャリーがその日の中央値の85%未満のミス（トップ・チーピン）を除いた平均。ハーフ・コントロール（88%未満）は別に数える。トラックマンのポータルから自動で読み取り、ボールはプロの球に直した値（今までのアプリの画面と同じ））。最高トータル92.0y（12/19）。", "ctl": [6, 61], "half": [17, 9, 14, 27]}]};

const CLUB_DEFAULT={'PW':{carry:115,total:120},'52°':{carry:100,total:104}};/* 12/13：5Hもトラックマンの実測に置き換え *//* 12/11：3Hはトラックマンの実測に置き換え。5H（5U）はまだ打っていないので、4H（トータル181y）と6I（156y）のあいだの仮の値 *//* 5H（5U 25°・同じRBZ RB-55 S、12/9購入・5Iと入れ替え）は4Hと6Iのあいだの仮の値 *//* 3H（3U 19°・RBZ RB-55 S、12/9購入）は打つまで4Hより約10y長い仮の値。トラックマンが来たら置き換わる */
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
const COURSE_YARDS={date:'2026-12-19',rows:[['58°',0,87],['52°',87,103],['PW',103,120],['9I',120,134],['8I',134,142],['7I',142,152],['6I',152,167],['5H',167,184],['4H',184,999]]};/* 12/19：トラックマン（12/19・12/14）の「ふつうに振った球」のトータルの中間で区切る。3Hは4H・5Hより短く出たので一時的に外した（7Iは12/11・12/3のまま） */
function clubFor(dist,skip){
  if(typeof COURSE_YARDS!=='undefined'&&typeof MYCLUBS!=='undefined'){const row=COURSE_YARDS.rows.find(r=>dist<r[2]&&!(skip||[]).includes(r[0]))||COURSE_YARDS.rows.filter(r=>!(skip||[]).includes(r[0])).slice(-1)[0];
    if(row){const c=MYCLUBS[row[0]]||{c:row[0],carry:(row[1]+Math.min(row[2],row[1]+20))/2};
      if(row[2]>=999){const lim=c.total||c.carry;if(lim&&dist>lim+10)return null;} // 12/14 評価：400yで「3H」と出さない
      return {...c,c:row[0],course:[row[1],row[2]]};}}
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
    while((m=re.exec(s))){const before=s.slice(0,m.index);let st=0,dep=0;for(let k=0;k<before.length;k++){const ch=before[k];if('（(「'.includes(ch))dep++;else if('）)」'.includes(ch))dep=Math.max(0,dep-1);else if(!dep&&(ch==='。'||ch==='：'))st=k+1;}const seg=before.slice(st);let rest=null;
      if(seg.endsWith('→')){let sum=0,ok=true,n=0;for(const e of seg.slice(0,-1).split('→')){if(/刻/.test(e)){ok=false;break;}const cs=[...e.matchAll(new RegExp(LIVE_CL,'g'))];if(!cs.length){if(!n){ok=false;break;}continue;}for(const cm of cs){const v=liveClub(cm[1]);if(!v){ok=false;break;}sum+=v.total||v.carry;n++;}if(!ok)break;}
        if(ok&&n){const r=Math.round(yd-sum);if(r>=10)rest=r;} /* 12/11：ヤーデージブックの残りと1つの数字にそろえるため、5y単位に丸めない */}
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
  <div class="card grid gap-2 p-4"><div class="font-bold">コースの番手表（${+COURSE_YARDS.date.slice(5,7)}/${+COURSE_YARDS.date.slice(8)} 更新・トラックマンの「ふつうに振った球」のトータルから）</div><div class="text-[12px] text-muted">残り距離からのクラブ選び（キャディ）は、この表を優先します。</div>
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
  ${(()=>{const H=TM_BUILTIN.clubs.filter(x=>x.ctl||x.half);if(!H.length)return '';return `<div class="card grid gap-2 p-4"><div class="font-bold">ハーフ・コントロールの距離（キャリー）</div><div class="text-[12px] text-muted">ふつうに振った球とは分けて数えた球（${TM_BUILTIN.days}・トラックマン）。コントロール＝ボールスピードがふだんの65〜88%、ハーフ＝65%未満。上の番手表には入れていません。</div>
   <div class="grid gap-1 text-[13px]">${H.map(x=>`<div class="flex items-baseline gap-2 border-b border-line py-1 last:border-0"><b class="w-10 font-mono">${x.c}</b>${x.ctl&&x.ctl[0]?`<span>コントロール <b class="num">${x.ctl[1]}</b>y<span class="text-[11px] text-muted">（${x.ctl[0]}球）</span></span>`:''}${x.half&&x.half[0]>=5?`<span>ハーフ <b class="num">${x.half[1]}〜${x.half[3]}</b>y<span class="text-[11px] text-muted">（真ん中${x.half[2]}y・${x.half[0]}球）</span></span>`:''}</div>`).join('')}</div></div>`;})()}
  <div class="flex gap-2">${CLUB_EDIT?`<button class="btn-main flex-1" onclick="busy(this,saveClubEdit)">この距離で保存</button><button class="btn-sub" onclick="CLUB_EDIT=false;renderClubs()">やめる</button>`:`<button class="btn-sub flex-1" onclick="CLUB_EDIT=true;renderClubs()">距離を手で直す</button><button class="btn-main flex-1" onclick="TM_OPEN=!TM_OPEN;renderClubs()">トラックマンを入れる</button>`}</div>
  ${TM_OPEN?`<div class="card grid gap-3 p-4">
    <div class="font-bold">トラックマンのデータを入れる</div>
    <ol class="list-decimal pl-5 text-[13px] leading-relaxed text-muted">
     <li><b class="text-fg">いちばん簡単：</b>Claudeに「トラックマン入れて」と言うだけ。トラックマンのポータルから1球ずつ読み取って、ハーフ・コントロールを分けて入れます（スクショは不要）。</li>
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
