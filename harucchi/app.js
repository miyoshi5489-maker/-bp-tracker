// はしるもん：画面（庭に3人のはしるもんを並べ、タップした子の様子を下に出す）
//   数字（距離・回数・体力の値）は洋平さんの分だけ出す。2人の分はキャラの様子だけ（12/9 グリルミーで決定）
(function(){
const G=window.HarucchiGame;
const SB='https://nuqhddzwjknoxrykfcrb.supabase.co';
const NM={'西田勇貴':'西田くん','大喜多佑介':'大喜多くん','岡洋平':'岡洋平くん'};
const ld=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v;}catch{return d;}};
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md=s=>s?`${+s.slice(5,7)}/${+s.slice(8,10)}`:'—';
const $=id=>document.getElementById(id);
let PEOPLE=[],SEL=ld('harucchi_sel','me'),AT='',BUSY=false;

const vo2Of=n=>{const m=String(n||'').match(/VO2max\s*([\d.]+)/);return m?+m[1]:0;};
// 12/12 ランのメモの「｜上り Nm」（山のぼり）と「｜開始 HH:MM」（朝ラン・夜ラン育ち）
const upOf=n=>{const m=String(n||'').match(/上り\s*(\d+)m/);return m?+m[1]:0;},tOf=n=>{const m=String(n||'').match(/開始\s*(\d{1,2}:\d{2})/);return m?m[1].padStart(5,'0'):'';};
function dizzyDays(D){const out=new Set();for(const v of Object.values((D&&D.runs)||{})){const s=v.s||[];const km=[];for(let i=0;i+10<=s.length;i+=10)km.push(s.slice(i,i+10).reduce((a,x)=>a+(+x[0]||0),0));if(km.length>=3&&Math.max(...km)-Math.min(...km)>=G.DIZZY_SEC)out.add(String(v.d).slice(0,10));}return out;}   /* 12/17 1kmごと（100m×10）の一番速い・遅いの差が2分以上の日 */
function rtPts(v){return(v.s||[]).filter(x=>x&&x[4]!=null&&x[5]!=null).map(x=>[+x[4],+x[5]]);}
function rtNear(A,B){/* Aの点のうちBから60m以内の割合 */let n=0;for(const p of A){const cl=Math.cos(p[0]*Math.PI/180);for(const q of B){const dy=(p[0]-q[0])*111320,dx=(p[1]-q[1])*111320*cl;if(dx*dx+dy*dy<=3600){n++;break;}}}return A.length?n/A.length:0;}
function lostDays(D){/* 12/19 迷子：前に走ったどの道とも6割以上重ならないラン（3km以上）の日。いちばん古い道は数えない */const L=Object.values((D&&D.runs)||{}).map(v=>[String(v.d).slice(0,10),rtPts(v)]).filter(x=>x[1].length>=10).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);const out=new Set();for(let i=0;i<L.length;i++){const [d,p]=L[i];if(p.length<30)continue;const prev=L.filter(x=>x[0]<d);if(!prev.length)continue;if(!prev.some(x=>rtNear(p,x[1])>=.6))out.add(d);}return out;}
function pitaDays(D){/* 12/19 ぴったりペース：5km以上で、1km（100m×10）ごとの時間の差が15秒以内 */const out=new Set();for(const v of Object.values((D&&D.runs)||{})){const s=v.s||[];const km=[];for(let i=0;i+10<=s.length;i+=10)km.push(s.slice(i,i+10).reduce((a,x)=>a+(+x[0]||0),0));if(km.length>=5&&Math.max(...km)-Math.min(...km)<=15)out.add(String(v.d).slice(0,10));}return out;}
function fromRows(rows){return rows.filter(r=>String(r.cat)==='run'&&+r.run_dist>0).map(r=>({d:String(r.date).slice(0,10),km:+r.run_dist,sec:+r.run_time||0,hr:+r.run_hr||0,vo2:vo2Of(r.note),up:upOf(r.note),t:tOf(r.note)}));}
async function fetchAll(){
  const H=await window.AUTH.headers();const since=G.addDays(G.START,-120);
  const a=await fetch(`${SB}/rest/v1/training_logs?select=date,cat,run_dist,run_time,run_hr,note&cat=eq.run&date=gte.${since}&order=date.asc&limit=2000`,{headers:H});
  if(!a.ok)throw new Error(a.status);
  const mine=fromRows(await a.json());
  let FL=null;try{const b=await fetch(`${SB}/rest/v1/training_logs?select=note&id=eq.900000000000000001`,{headers:H});const j=b.ok?await b.json():[];const n=(j[0]&&j[0].note)||'';if(n.startsWith('[FRIENDS]'))FL=JSON.parse(n.slice(9));}catch{}
  // ウォーキング用：Garminの1日の歩数（[WELL] の hist）。1歩75cmで距離にする
  let steps=[];try{const c=await fetch(`${SB}/rest/v1/training_logs?select=note&id=eq.900000000000000007`,{headers:H});const j=c.ok?await c.json():[];const n=(j[0]&&j[0].note)||'';
    if(n.startsWith('[WELL]')){const h=JSON.parse(n.slice(6)).hist||{};steps=Object.keys(h).sort().filter(d=>+h[d].steps>0).map(d=>({d,km:+h[d].steps*G.STEP_KM,steps:+h[d].steps}));}}catch{}
  try{const e=await fetch(`${SB}/rest/v1/training_logs?select=note&id=eq.900000000000000006`,{headers:H});const j=e.ok?await e.json():[];const n=(j[0]&&j[0].note)||'';if(n.startsWith('[DETAIL]')){const DT=JSON.parse(n.slice(8));const dz=dizzyDays(DT),lo=lostDays(DT),pt=pitaDays(DT);for(const r of mine){if(dz.has(r.d))r.dz=1;if(lo.has(r.d))r.lost=1;if(pt.has(r.d))r.pt=1;}}}catch{}   /* 12/17 ペースめちゃくちゃ：ランの中身（100mごと）から1kmごとの時間を出す */
  sv('harucchi_cache',{mine,FL,steps});return{mine,FL,steps};
}
function fromCache(){ // 通信できない時：はしるもんの前回分 → みよトレの記録
  const c=ld('harucchi_cache',null);if(c)return c;
  const recs=ld('yohei_bp_cache',[]);const mine=recs.filter(r=>r&&r.cat==='run'&&r.runDist>0).map(r=>({d:r.date,km:+r.runDist,sec:+r.runTime||0,hr:+r.runHr||0,vo2:vo2Of(r.note),up:upOf(r.note),t:tOf(r.note)}));
  return{mine,FL:ld('yohei_run_friends_live',null)};
}
function build(D){
  const course=ld('harucchi_course','run');
  const me={key:'me',name:'洋平さん',me:true,course,runs:course==='walk'?(D.steps||[]):D.mine};
  const fr=D.FL&&D.FL.people?D.FL.people.filter(p=>!p.me).map(p=>({key:p.name,name:NM[p.name]||NM[String(p.name||'').replace(/\s/g,'')]||p.name,runs:(p.runs||[]).map(r=>({d:r.d,km:+r.km||0,sec:+r.sec||0,hr:+r.hr||0,vo2:+r.vo2||0,up:+r.up||0,t:r.t||''}))})):[];
  AT=D.FL&&D.FL.at||'';
  const today=G.todayJST();
  const opt={rest:ld('harucchi_rest',[]),busy:ld('harucchi_busy',[])};
  PEOPLE=[me,...fr].map(p=>{const s=G.simulate(p,today,p.me?opt:{});return{...p,s,kind:s.stage?s.type:'egg'};});
  /* 12/15 さみしんぼ：仲間がだれも3日走っていない日（こども以降・寝込み・ぽっちゃりの日は除く）。図鑑用に、生まれてからの日もさかのぼって見る */
  for(const p of PEOPLE){const pals=PEOPLE.filter(x=>x!==p).map(x=>x.runs),s=p.s;s.lonely=s.stage>=2&&s.mood!=='sleep'&&s.mood!=='fat'&&G.lonelyOn(p.runs,pals,today);
    /* 12/16 やきもち：今週、仲間に10km以上・1.5倍以上多く走られた日（さみしんぼより先） */ s.jeal=s.stage===2&&s.mood!=='sleep'&&s.mood!=='fat'&&G.jealOn(p.runs,pals,today);if(s.jeal)s.lonely=false;s.jealEver=s.jeal;/* 12/18 ひとりじめ：今週、仲間全員より10km以上多い（ウォーキングの歩数は走った距離と比べないので外す） */ s.top=s.stage===2&&!s.jeal&&p.course!=='walk'&&s.mood!=='sleep'&&s.mood!=='fat'&&G.topOn(p.runs,pals,today);if(s.top)s.lonely=false;s.topEver=s.top;if(!s.topEver&&p.course!=='walk'&&s.hatched&&s.stage>=2)for(let d=s.hatched;d<=today;d=G.addDays(d,1))if(G.topOn(p.runs,pals,d)){s.topEver=true;break;}if(!s.jealEver&&s.hatched&&s.stage>=2)for(let d=s.hatched;d<=today;d=G.addDays(d,1))if(G.jealOn(p.runs,pals,d)){s.jealEver=true;break;}
    s.lonelyEver=s.lonely;if(!s.lonelyEver&&s.hatched&&s.stage>=2)for(let d=s.hatched;d<=today;d=G.addDays(d,1))if(G.lonelyOn(p.runs,pals,d)){s.lonelyEver=true;break;}}
  // 並び：洋平さんをまん中に
  if(PEOPLE.length===3)PEOPLE=[PEOPLE[1],PEOPLE[0],PEOPLE[2]];
  if(!PEOPLE.some(p=>p.key===SEL))SEL='me';
}

// 単位：ウォーキングは歩数、ランはkm（12/10 洋平さん「ウォーキングも」）
const isWalk=p=>p.course==='walk';
const U=(p,km)=>isWalk(p)?`${Math.round(km/G.STEP_KM).toLocaleString()}歩`:`${Math.round(km*10)/10}km`;
const V=p=>isWalk(p)?'歩':'走';
function eggOf(s){return s.stage?'':(s.hatchIn===0?'egg3':s.hatchIn<=3?'egg2':'egg');}
function icons(v,ch){const n=Math.round(v/20);return Array.from({length:5},(_,i)=>`<span class="${i<n?'':'dim'}">${ch}</span>`).join('');}
function restLeft(){const r=ld('harucchi_rest',[]);const x=r[r.length-1];if(!x||x.to)return 0;const end=G.addDays(x.from,G.REST_MAX-1);const t=G.todayJST();return t<=end?G.diff(t,end)+1:0;}

// 「〜もん」のセリフ（12/10 洋平さん「だって走るもん・やっぱり走るもん・ついつい走るもん…いろいろ入れて」）
//   その日・その子で1つに決まり、吹き出しをタップすると次のセリフ。
const MON={
  egg:['……コロコロ','からの中でも走りたいもん','まだ生まれないもん','あったかいもん…zzz','早く外に出たいもん','走ってくれたら割れるもん'],
  walked:['歩いたもん！えらいもん！','てくてく歩いたもん','だって歩くのも好きだもん','今日もいっぱい歩いたもん','明日はちょっと走ってみるもん？'],
  ran:['走ったもん！えらいもん！','ほらね、だって走るもん','やっぱり走るもん！','今日も走っちゃったもん','汗かいたもん。気持ちいいもん','もんもんもんもん♪（ごきげん）'],
  happy:['だって走るもん！','やっぱり走るもん！','ついつい走っちゃうもん','走るの、好きだもん','もんもんもんもん♪','明日も走るもん！','止まらないもん！'],
  normal:['走らなきゃいけないもん','やらなきゃいけないもん','今日は走るもん？','くつ、はいてもいいもん？','ちょっとだけでも走るもん','走ったら、ごきげんになるもん','だって走るもん'],
  fat:['おなかがぷにぷにだもん…','走らなきゃいけないもん…わかってるもん','あしたは走るもん（たぶん）','おやつ食べすぎたもん…','もんもん…（ごろごろ）','ズボンがきついもん…'],
  heal:['やっと外に出られたもん！','ゆっくりでいいもん、また一緒に走るもん','包帯はもうすぐ取れるもん','おかえりなさいだもん'],
  zombie:['うう…走るもん…','つぎはぎだけど、まだ走れるもん…','10km走ったら元に戻れるもん…','おなか…すいたもん…','ゾンビでも友だちだもん…？'],
  sleep:['もう動けないもん…','走ってくれたら起きるもん…','おふとんから出られないもん…','さみしいもん…','……もん……'],
  tired:['走りすぎたもん…','今日は休むもん。休むのも練習だもん','脚がじんじんするもん','がんばりすぎたもん…ちょっと寝るもん'],
  rest:['おやすみだもん','ゆっくり治すもん','おなかは減らないもん。安心だもん'],
  ko:['今日もちょっとだけ走るもん','コツコツが一番だもん','毎日えらいもん'],
  sp:['はやく走りたいもん！','待ちきれないもん！','ころんでも走るもん！'],
  me:['ゆっくり行くもん…','のんびりでも遠くまで行くもん','あわてないもん'],
  mt:['坂があるなら登るもん','べ、べつに泣いてないもん','てっぺんまで行くもん'],
  b:['ちょうどいいのが一番だもん','走って、休んで、また走るもん'],
  o:['もっと走るもん！止まらないもん！','休むってなにもん？'],
  l:['明日から本気出すもん','ソファがあったかいもん…'],
  x:['伝説になったもん…うれし涙が止まらないもん','金メダル、ずっと首にかけておくもん'],
  m:['朝日といっしょに走るもん！','ねぐせのまま走るもん','早起きは三文の得だもん'],
  moss:['きのこが生えてきたもん…','ここ、ふかふかで動けないもん','10km走ったらきのこ取れるもん…','苔のおふとん、あったかいもん'],
  sore:['脚がぷるぷるするもん…','きのう、がんばりすぎたもん','湿布はったもん。えらいもん？','階段がこわいもん…でも誇らしいもん'],
  spr:['はなびらがのってるもん','はっ…はっ…くしゅんだもん','春は走るのにちょうどいいもん'],
  sum:['とけちゃうもん…','氷のう、つめたくてしあわせだもん','夏は朝か夜に走るもん','汗がとまらないもん'],
  shell:['ぬけがら、とっておくもん','むかしのぼく、ちっちゃいもん','ぬいだら軽くなったもん'],
  bd:['きょうはお誕生日だもん！','ケーキ、落とさないもん…そーっと','生まれてきてよかったもん'],
  worn:['くつに穴があいたもん！見て見てもん','いっぱい走った証拠だもん','つま先がすずしいもん','このくつ、たからものだもん'],
  hill:['坂、きつかったもん…','脚ががくがくするもん','はあ…はあ…てっぺん見えたもん','坂は友だち…じゃないもん'],
  sun:['こんがり焼けたもん！','目のまわりだけ白いもん…','夏の長距離はたのしいもん','水、いっぱい飲んだもん'],
  lonely:['みんな、どこ行ったもん…','ひとりで走ってきたもん…ほめてほしいもん','だれか来ないかなもん','さみしくないもん…ちょっとだけさみしいもん'],
  pb:['ふふん、自己ベストだもん','見たもん？いまの見たもん？','速すぎて自分でもこわいもん','もっとほめていいもん'],
  hana:['はなびら…はな…はっくしゅんだもん','さくらの下を走るもん','お花見ランだもん','ピンクがきれいだもん'],
  jeal:['くやしいもん！あしたは負けないもん','ずるいもん…いっぱい走ってるもん','ぷくーっ…やきもちだもん','追いつくもん、見てるもん'],
  soul:['た…たましいが…ぬけたもん…','ぜんぶ出しきったもん…','もう一歩もうごけないもん…でもえらいもん','ふわぁ…いま、空を飛んでるもん'],
  hun:['おなか…すいたもん…','ぐうぐう鳴ってるもん','ちょっとだけ走ってほしいもん…','ごはん（ラン）まだかなもん'],
  val:['チョコ…もらえるかなもん','走ったごほうびはチョコだもん','ど…どきどきするもん','ハートのぶんだけ走るもん'],
  kot:['こたつから出られないもん…','あと5分だけ…だもん','さむいけど…走るもん…あしたから','ぬくぬくだもん'],
  noon:['お昼休みに走ったもん！','おにぎり、ごほうびだもん','午後もがんばれるもん','汗かいたあとのごはんはおいしいもん'],
  snow:['さ、さむいもん…ずっと走ってなかったもん','雪にうもれちゃったもん…','走ったら雪がとけるもん…たぶん','だれか掘り出してほしいもん'],
  dizzy:['め、目がまわるもん〜','速かったり遅かったり…ぐるぐるだもん','つぎはおんなじペースで走るもん','ふらふらだもん'],
  osoji:['大そうじ中だもん！','ほこりで鼻がむずむずするもん','走るのもそうじも年内に終わらせるもん','くしゅん！…だもん'],
  setsu:['鬼じゃないもん！','豆、ひとつぶだけ食べるもん','おにはそと…ぼくはうち…だもん','つの、生えちゃったもん'],
  ren:['3日つづけて走ったもん！ふんす！','もう止まらないもん','あしたも走るもん…たぶん','つづけるって、えらいもん'],
  tana:['おねがいごと、なにかくもん？','もっと速く走れますように…だもん','星がきれいだもん','短冊、まだまっしろだもん'],
  top:['…べつに、たまたまだもん','メダル、ちょっと重いもん','みんなも走るもん、まってるもん','てれるもん…見ないでほしいもん'],
  hina:['おすましだもん','ひなあられより、走るもん','きょうはおひなさまの日だもん','おもち、あとで食べるもん'],
  xmas:['メリークリスマスだもん！','プレゼントは新しいシューズがいいもん','サンタさんより速いもん','ケーキの分、走るもん'],
  soba:['ちゅるん…年越しそば、ながいもん！','来年もほそく長く走るもん','おそば、のびちゃうもん〜','今年もいっぱい走ったもん'],
  gog:['なんだか…やる気が出ないもん…','ぺしゃんこだもん…','ちょっとだけ走ったら、ふくらむかもしれないもん','五月はむずかしいもん…'],
  lost:['ここ、どこだもん…？','地図、さかさまかもしれないもん','知らない道もたのしいもん…たぶん','新しいコース、見つけたもん！'],
  tsuki:['お月さま、まんまるだもん','おだんご、ひとつだけ食べたもん','月夜のランもいいもん','うさぎさん、いるかもしれないもん'],
  kodo:['こいのぼり、およいでるもん！','こどもの日は走るもん','ぐんぐん大きくなるもん','風がきもちいいもん'],
  pita:['いち、に、いち、に…ぴったりだもん','ペース、ずっといっしょだもん','メトロノームみたいだもん','すまし顔で走れたもん'],
  tsuyu:['かたつむりさん、どいてほしいもん…','じめじめだもん','雨でも走るもん…たぶん','いっしょにゆっくり行くもん'],
  yu:['ほかほかだもん〜','いっぱい走ったから、ごほうびだもん','とけちゃいそうだもん','あしたの脚、だいじょうぶかもん'],
  ovs:['ねぼうしたもん…','まくら、はなせないもん','朝は走れなかったけど、走ったもん','あしたは起きるもん…たぶん'],
  bask:['ぽかぽかだもん…','きょうはお休みの日だもん','とけちゃうもん〜','ひなた、さいこうだもん'],
  bed:['ふぁぁ…朝ラン、えらいもん…','ねむいけど走ったもん','寝ぐせのまま来ちゃったもん','おふとんがよんでるもん'],
  ny:['あけましておめでとうだもん！','おもち、落とさないもん…','ことしもいっぱい走るもん','おとそは飲まないもん、走るもん'],
  hw:['こ…こわくないもん…','おばけが出たら走って逃げるもん','おかしくれないと走っちゃうもん','かぼちゃ、ちょっと重いもん'],
  sulk:['…しらないもん','どうせ走らないんでしょ、だもん','ちらっ…まだ見てるもん？','いっしょに走ってくれたら許すもん'],
  pol:['は…はっ…はくしゅんだもん！','目がしょぼしょぼするもん…','鼻がむずむずするもん','花粉に負けないで走るもん…'],
  late:['ねむいもん…きのう遅くまで走ったもん','目の下がくろいもん…','きょうは早く寝るもん','ねぐせ、なおらないもん'],
  full:['おなかいっぱいで動けないもん…','ごはん粒ついてるもん？','10km走ったらへっこむもん…','もう食べられないもん…むにゃ'],
  win:['マフラーあったかいもん！','白い息がでるもん、ほわ〜','さむくても走るもん','ほっぺがつめたいもん'],
  n:['夜はこれからだもん','お月さまが見てるもん','目がさえて眠れないもん…']};
// 日・季節・仲間で変わるセリフ（12/10：1週間で同じにならないように）
function monExtra(p){const t=G.todayJST(),m=+t.slice(5,7),d=+t.slice(8,10),w=new Date(t+'T00:00:00Z').getUTCDay(),h=new Date(Date.now()+9*3600e3).getUTCHours(),L=[];
  const go=isWalk(p)?'歩く':'走る';
  if(w===1)L.push(`月曜日も${go}もん`,'週のはじまりだもん！');if(w===5)L.push('金曜日だもん、あとちょっとだもん');if(w===0||w===6)L.push(`お休みの日こそ${go}もん`,'今日はのんびりでもいいもん？');
  if(h<9)L.push('おはようだもん','朝の空気、つめたいもん');else if(h>=21)L.push('もう寝るもん…','夜ふかしはだめだもん');
  if(m===12||m<=2)L.push(`さむいけど${go}もん`,'手袋ほしいもん','こたつから出られないもん…');
  if(m>=3&&m<=5)L.push(`さくらを見ながら${go}もん`);if(m>=6&&m<=8)L.push('あついもん…水を飲むもん');if(m>=9&&m<=11)L.push(`秋は${go}のにちょうどいいもん`);
  if(m===12&&(d===24||d===25))L.push(`サンタさんより先に${go}もん`);if(m===12&&d>=29)L.push('今年もいっぱいがんばったもん');if(m===1&&d<=3)L.push('あけましておめでとうだもん','今年も一緒に走るもん');
  const pals=PEOPLE.filter(x=>x.key!==p.key&&x.s.lastRun===t);if(pals.length)L.push(`${pals[0].name.replace('さん','').replace('くん','')}の子も今日がんばったもん`,'なかまも走ってたもん、負けないもん');
  return L;}
function monList(p){const s=p.s;
  if(s.rest)return MON.rest;if(s.stage===0)return MON.egg;
  if(s.zombie)return MON.zombie;
  if(s.moss&&s.mood!=='sleep')return MON.moss;
  if(s.heal&&s.mood!=='sleep')return MON.heal;
  if(s.full&&s.mood!=='sleep')return MON.full;if(s.snow)return MON.snow;if(s.soul)return MON.soul;if(s.dizzy)return [...MON.dizzy,...MON.dizzy,...monExtra(p)];if(s.jeal)return [...MON.jeal,...MON.jeal,...monExtra(p)];if(s.yu)return [...MON.yu,...MON.yu,...monExtra(p)];if(s.ovs)return [...MON.ovs,...MON.ovs,...monExtra(p)];if(s.gog)return MON.gog;if(s.soba)return [...MON.soba,...MON.soba,...monExtra(p)];if(s.lost)return [...MON.lost,...MON.lost,...monExtra(p)];if(s.pita)return [...MON.pita,...MON.pita,...monExtra(p)];if(s.xmas)return [...MON.xmas,...MON.xmas,...monExtra(p)];if(s.tsuki)return [...MON.tsuki,...MON.tsuki,...monExtra(p)];if(s.kodo)return [...MON.kodo,...MON.kodo,...monExtra(p)];if(s.hina)return [...MON.hina,...MON.hina,...monExtra(p)];if(s.tsuyu)return [...MON.tsuyu,...MON.tsuyu,...monExtra(p)];if(s.hana)return [...MON.hana,...MON.hana,...monExtra(p)];if(s.sulk)return MON.sulk;if(s.hun)return [...MON.hun,...MON.hun,...monExtra(p)];if(s.kot)return [...MON.kot,...MON.kot,...monExtra(p)];if(s.val)return [...MON.val,...MON.val,...monExtra(p)];if(s.tana)return [...MON.tana,...MON.tana,...monExtra(p)];if(s.bask)return [...MON.bask,...MON.bask,...monExtra(p)];if(s.setsu)return [...MON.setsu,...MON.setsu,...monExtra(p)];if(s.noon)return [...MON.noon,...MON.noon,...monExtra(p)];if(s.osoji)return [...MON.osoji,...MON.osoji,...monExtra(p)];if(s.bed)return [...MON.bed,...MON.bed,...monExtra(p)];if(s.ny)return [...MON.ny,...MON.ny,...monExtra(p)];if(s.hw)return [...MON.hw,...MON.hw,...monExtra(p)];if(s.top)return [...MON.top,...MON.top,...monExtra(p)];if(s.ren)return [...MON.ren,...MON.ren,...monExtra(p)];if(s.pol)return MON.pol;if(s.lonely)return [...MON.lonely,...MON.lonely,...monExtra(p)];if(s.sun)return [...MON.sun,...MON.sun,...monExtra(p)];if(s.hill)return [...MON.hill,...MON.hill,...monExtra(p)];if(s.worn)return [...MON.worn,...MON.worn,...monExtra(p)];if(s.pb)return [...MON.pb,...MON.pb,...monExtra(p)];if(s.late&&s.mood!=='sleep'&&s.mood!=='fat')return MON.late;
  if(s.mood==='sleep')return MON.sleep;if(s.mood==='fat')return MON.fat;if(s.mood==='tired')return MON.tired;
  const base=s.lastRun===G.todayJST()?(isWalk(p)?MON.walked:MON.ran):s.mood==='happy'?MON.happy:MON.normal;
  return [...base,...(MON[s.type]||[]),...(s.branch?MON[s.branch]:[]),...(s.legend?MON.x:[]),...(s.sore?MON.sore:[]),...(s.sore?MON.sore:[]),...(s.win?MON.win:[]),...(s.spr?MON.spr:[]),...(s.sum?MON.sum:[]),...(s.shell?MON.shell:[]),...(s.bd?[...MON.bd,...MON.bd,...MON.bd]:[]),...monExtra(p)];}
const MON_TAP={};
function monLine(p){const L=monList(p);let h=0;const k=G.todayJST()+p.key;for(const c of k)h=(h*31+c.charCodeAt(0))>>>0;return L[(h+(MON_TAP[p.key]||0))%L.length];}
function say(p){const s=p.s,num=p.me,w=s.week,tg=w.target;
  if(s.rest)return `おやすみ中だよ。おなかは減らないから、ゆっくり治してね。${num?`（あと${restLeft()}日）`:''}`;
  if(s.stage===0){if(s.hatchIn>0)return `あと<b>${s.hatchIn}日</b>で生まれるよ。最初の2週間の走り方で、どの子が生まれるか決まる！`;
    return num?`もうすぐ生まれる！あと<b>${U(p,s.next.kmLeft)}</b>${V(p)}いたら、からが割れるよ`.replace('走いた','走った'):'もうすぐ生まれる！あと少し走ったら、からが割れるよ';}
  if(s.heal&&!s.zombie&&s.mood!=='sleep')return 'おやすみ明け、おかえり！まだ病み上がりだから、最初の3日はゆっくり短めにね';
  if(s.moss&&!s.zombie)return num?`7日じっとしていたら、きのこと苔が生えてきた…。あと<b>${U(p,s.mossKm)}</b>${isWalk(p)?'歩いたら':'走ったら'}取れるよ`:'じっとしすぎて、きのこが生えてきた…。たくさん走ったら取れるよ';
  if(s.zombie)return num?`寝込みが続いて、ゾンビになっちゃった…。あと<b>${U(p,s.zombieKm)}</b>${isWalk(p)?'歩いたら':'走ったら'}元に戻るよ`:'寝込みが続いて、ゾンビになっちゃった…。たくさん走ったら元に戻るよ';
  if(s.mood==='sleep')return num?`${isWalk(p)?'歩かない':'走らない'}日が続いて、寝込んじゃった…。<b>${U(p,s.needKm)}</b>${isWalk(p)?'歩いて':'走って'}くれたら元気になるよ`:'走らない日が続いて、寝込んじゃった…';
  if(s.mood==='fat')return num?`ごろごろしすぎて、ぽっちゃりしてきた…。<b>${U(p,s.needKm)}</b>${isWalk(p)?'歩いたら':'走ったら'}元に戻るよ`:'ごろごろしすぎて、ぽっちゃりしてきた…';
  if(s.mood==='tired')return s.tired==='急に増やしすぎ'?'ちょっと走りすぎかも。急に増やすとケガのもと。今日は軽めか、お休みにしよう':'7日続けて走ったね。1日休むと、もっと強くなれるよ';
  if(s.mood==='happy')return '今週もいい調子！このままいこう';
  if(num&&(w.km<tg.km||w.n<tg.n))return `今週はあと<b>${U(p,Math.max(0,tg.km-w.km))}</b>・<b>${Math.max(0,tg.n-w.n)}${isWalk(p)?'日':'回'}</b>で予定どおりだよ`;
  return 'いい感じ。次のランも待ってるね';}
function fitText(s){const f=s.fit;if(f.how==='walk')return `1日平均 ${Math.round(f.now).toLocaleString()}歩（はじめ ${Math.round(f.base).toLocaleString()}歩）`;if(f.how==='vo2')return `VO2max ${f.now}（はじめ ${f.base}）`;if(f.how==='eff')return `心拍1拍で ${f.now.toFixed(2)}m（${f.pts>=0?'+':''}${(f.pts*3).toFixed(1)}％）`;return '心拍のあるランがまだ足りない';}
function nextText(p){const s=p.s,n=s.next;if(!n)return '完全体になったよ！（フル完走）';
  if(s.stage===0){const a=[];if(n.days>0)a.push(`あと${n.days}日`);if(n.kmLeft>0)a.push(p.me?`あと${U(p,n.kmLeft)}`:'もう少し走る');return `生まれるまで：${a.join('・')||'もうすぐ'}`;}
  if(n.finalKm)return p.me?`完全体まで：生まれてからの合計 ${U(p,n.finalKm)}（あと${U(p,n.kmLeft)}）`:'完全体まで：もう少し';
  if(n.full)return p.me?`完全体まで：フルマラソンを完走する（今までの最長 ${n.longest}km）`:'完全体まで：フルマラソンを完走する';
  const lean=s.stage===2?`。おとなは育て方で5通りに分かれる（今は「${G.BRANCHES[s.lean]}」に向かっている）`:'';
  if(!p.me)return `次の進化（${STAGE_NAMES[s.stage+1]}）まで ${n.pct}％${lean}`;
  const parts=[];if(n.kmLeft>0)parts.push(`あと${U(p,n.kmLeft)}`);if(n.fitNeed!=null&&n.fitNow<n.fitNeed)parts.push(`体力 +${n.fitNeed}（今 ${n.fitNow>=0?'+':''}${n.fitNow}）`);
  return `次の進化（${STAGE_NAMES[s.stage+1]}）まで：${parts.join('・')||'もうすぐ'}${lean}`;}

function render(){
  $('hc-date').textContent=`${md(G.todayJST())}（${'日月火水木金土'[new Date(G.todayJST()+'T00:00:00Z').getUTCDay()]}）`;
  $('pals').innerHTML=PEOPLE.map(p=>`<button class="pal${p.key===SEL?' sel':''}" data-k="${esc(p.key)}">${drawChara({kind:p.kind,stage:p.s.stage,mood:p.s.mood,egg:eggOf(p.s),branch:p.s.branch,legend:p.s.legend,kinen:p.s.kinen,zombie:p.s.zombie,heal:p.s.heal,worn:p.s.worn,hill:p.s.hill,sun:p.s.sun,lonely:p.s.lonely,hana:p.s.hana,jeal:p.s.jeal,top:p.s.top,hina:p.s.hina,soba:p.s.soba,gog:p.s.gog,lost:p.s.lost,tsuki:p.s.tsuki,kodo:p.s.kodo,pita:p.s.pita,xmas:p.s.xmas,tsuyu:p.s.tsuyu,yu:p.s.yu,ovs:p.s.ovs,soul:p.s.soul,hun:p.s.hun,val:p.s.val,kot:p.s.kot,bed:p.s.bed,noon:p.s.noon,snow:p.s.snow,dizzy:p.s.dizzy,osoji:p.s.osoji,setsu:p.s.setsu,ren:p.s.ren,tana:p.s.tana,bask:p.s.bask,ny:p.s.ny,hw:p.s.hw,sulk:p.s.sulk,pb:p.s.pb,pol:p.s.pol,late:p.s.late,full:p.s.full,win:p.s.win,moss:p.s.moss,sore:p.s.sore,spr:p.s.spr,sum:p.s.sum,shell:p.s.shell,bd:p.s.bd,size:p.me?112:96})}<span class="tag">${esc(p.name)}</span>${p.key===SEL?`<span class="mon">${esc(monLine(p))}</span>`:''}</button>`).join('');
  // なかよしの日：3人とも今日走った時だけ、4タイプが一緒に走る絵を庭に出す（12/11）
  const tgEl=$('together');if(tgEl){const t=G.todayJST(),all=PEOPLE.length>=3&&PEOPLE.every(x=>x.s.lastRun===t);// 12/14 なかよし合体：日曜に、3人とも今週の目安（距離と回数）を達成していたら
    const sun=new Date(t+'T00:00:00Z').getUTCDay()===0,fus=sun&&PEOPLE.length>=3&&PEOPLE.every(x=>x.s.stage>0&&x.s.week&&x.s.week.target&&x.s.week.km>=x.s.week.target.km&&x.s.week.n>=x.s.week.target.n);
    tgEl.innerHTML=fus?'<img src="img/fusion.png" alt="なかよし合体" style="height:84px;margin-top:-4px">':all?'<img src="img/together.png" alt="なかよしの日">':'';}
  document.querySelectorAll('.pal').forEach(b=>b.onclick=()=>{if(SEL===b.dataset.k)MON_TAP[SEL]=(MON_TAP[SEL]||0)+1;SEL=b.dataset.k;sv('harucchi_sel',SEL);render();});
  const p=PEOPLE.find(x=>x.key===SEL);if(!p){$('detail').innerHTML='<div class="loading">まだ誰もいません</div>';return;}
  const s=p.s,w=s.week,tg=w.target,K=CHARA_KINDS[p.kind]||{name:'なぞのたまご',about:''};
  const busyOn=ld('harucchi_busy',[]).includes(G.monday(G.todayJST()));
  let h=`<div class="card2"><div class="who">${drawChara({kind:p.kind,stage:s.stage,mood:s.mood,egg:eggOf(s),branch:s.branch,legend:s.legend,kinen:s.kinen,zombie:s.zombie,heal:s.heal,worn:s.worn,hill:s.hill,sun:s.sun,lonely:s.lonely,hana:s.hana,jeal:s.jeal,top:s.top,hina:s.hina,soba:s.soba,gog:s.gog,lost:s.lost,tsuki:s.tsuki,kodo:s.kodo,pita:s.pita,xmas:s.xmas,tsuyu:s.tsuyu,yu:s.yu,ovs:s.ovs,soul:s.soul,hun:s.hun,val:s.val,kot:s.kot,bed:s.bed,noon:s.noon,snow:s.snow,dizzy:s.dizzy,osoji:s.osoji,setsu:s.setsu,ren:s.ren,tana:s.tana,bask:s.bask,ny:s.ny,hw:s.hw,sulk:s.sulk,pb:s.pb,pol:s.pol,late:s.late,full:s.full,win:s.win,moss:s.moss,sore:s.sore,spr:s.spr,sum:s.sum,bd:s.bd,size:96})}<div><b>${esc(p.name)}のはしるもん</b><div>
      <span class="pill" style="background:#fff1e8;color:#e8590c">${STAGE_NAMES[s.stage]}</span><span class="pill" style="background:#eef3f8">${K.name}</span>${s.branch?`<span class="pill" style="background:${s.branch==='b'?'#fff6d6':s.branch==='o'?'#ffe3e3':s.branch==='m'?'#ffefd6':s.branch==='n'?'#dfe6ff':'#ece6ff'}">${G.BRANCHES[s.branch]}</span>`:''}<span class="pill" style="background:${s.mood==='sleep'||s.mood==='fat'?'#fde8e8':s.mood==='tired'?'#fff4d6':'#e6f6ee'}">${s.rest?'おやすみ中':s.stage?MOOD_NAMES[s.mood]:'あたため中'}</span>${s.zombie?'<span class="pill" style="background:#e3e8e3;color:#4a5a4a">ゾンビ</span>':''}${s.moss?'<span class="pill" style="background:#e8efd8;color:#5a6b2a">きのこ</span>':''}${s.bd?`<span class="pill" style="background:#ffe8f0;color:#c2255c">お誕生日（${s.bdN}日）</span>`:''}${s.sore?'<span class="pill" style="background:#f1f3f5;color:#495057">筋肉痛</span>':''}${s.shell?'<span class="pill" style="background:#f3f0ff;color:#6741d9">ぬけがら</span>':''}${s.kinen?'<span class="pill" style="background:#e6f4ff;color:#1c6fb8">記念</span>':''}${s.legend?'<span class="pill" style="background:#fff3bf;color:#a07800">伝説</span>':''}</div></div></div>
    <div class="say"><div class="monq" id="monq">「${esc(monLine(p))}」</div>${say(p)}</div>${s.stage?`<div class="note">${esc(K.name)}の子：最初の2週間で${esc(s.typeWhy)}から生まれた。${esc(K.about)}</div>`:''}</div>`;
  h+=`<div class="card2"><p class="h3">メーター</p>
    <div class="meter"><b>おなか</b><span class="icons">${icons(s.stage?s.belly:60,'🍙')}</span><span class="num">${p.me?`最後の${isWalk(p)?'ウォーキング':'ラン'} ${md(s.lastRun)}`:''}</span></div>
    <div class="meter"><b>ごきげん</b><span class="icons">${icons(s.gokigen,'❤️')}</span><span class="num">${p.me?`今週 ${U(p,w.km)}/${U(p,tg.km)}<br>${w.n}/${tg.n}${isWalk(p)?'日':'回'}`:''}</span></div>
    <div class="meter"><b>進化</b><div><div class="bar"><i style="width:${s.next?s.next.pct:100}%"></i></div></div><span class="num">${s.next?s.next.pct:100}％</span></div>
    <div class="note">${esc(nextText(p))}${p.me?`<br>体力：${esc(fitText(s))}・生まれてからの合計 ${U(p,s.total)}`:''}</div>
    ${p.me?'':'<div class="note">距離や回数などの数字は、本人だけが見られます。</div>'}</div>`;
  if(p.me){const C=G.COURSES;h+=`<div class="card2"><p class="h3">コース</p>
    <div class="btns">${Object.keys(C).map(k=>`<button class="btn${(p.course||'run')===k?' on':''}" data-course="${k}">${C[k].name}</button>`).join('')}</div>
    <div class="note">育ち方は「始めた時の自分」からどれだけ伸びたかで決まります。もともと走れる人は「上級・プロ」、運動をこれから始める人は「ウォーキング」がおすすめ。変えると、12/1からの記録で計算し直します。<br>
    ウォーキング：Garminの歩数（1歩75cm）。たまご30km・こども120km・おとな300km、体力＝1日の歩数の平均が始める前より+10%で1点、完全体は合計800km。<br>
    上級・プロ：たまご60km・こども250km・おとな600km、体力＝VO2max+0.5で1点、完全体は合計1,500km。</div></div>`;}
  if(p.me)h+=`<div class="card2"><p class="h3">今週の予定（${esc(tg.src)}）</p>
    <div style="font-size:15px"><b>${tg.n}${isWalk(p)?'日':'回'}・${U(p,tg.km)}</b> を目安に${isWalk(p)?'歩く':'走る'}と、ごきげんが上がります。${isWalk(p)?'（1日5,000歩以上で「歩いた日」）':''}</div>
    <div class="btns"><button class="btn${busyOn?' on':''}" id="b-busy">${busyOn?'忙しい週：ON':'今週は忙しい'}</button><button class="btn${s.rest?' on':''}" id="b-rest">${s.rest?'おやすみ：ON':'おやすみモード'}</button></div>
    <div class="note">「今週は忙しい」…今週の目安を6割・回数を1回減らします。<br>「おやすみモード」…ケガや体調不良の時に。最大2週間、おなかが減りません。</div></div>`;
  if(s.events.length)h+=`<div class="card2"><p class="h3">できごと</p>${s.events.map(e=>`<div class="ev"><span>${md(e.d)}</span><b>${esc(e.t)}</b></div>`).join('')}</div>`;
  const seen=new Set(PEOPLE.filter(x=>x.s.stage>=3).map(x=>x.kind+x.s.branch)),zSeen=new Set(PEOPLE.filter(x=>x.s.zombieEver).map(x=>x.kind));const xSeen=new Set(PEOPLE.filter(x=>x.s.legend).map(x=>x.kind));const kSeen=new Set(PEOPLE.flatMap(x=>(x.s.kinenEver||[]).map(k=>x.kind+k)));const KT=Object.keys(CHARA_KINDS).filter(k=>window.POM_K&&POM_K.k5.has(k));const sSeen=new Set(PEOPLE.filter(x=>x.s.soreEver).map(x=>x.kind));const mSeen=new Set(PEOPLE.filter(x=>x.s.mossEver).map(x=>x.kind));const pSeen=new Set(PEOPLE.filter(x=>x.s.sprEver).map(x=>x.kind));const bSeen=new Set(PEOPLE.filter(x=>x.s.bdEver).map(x=>x.kind));const wSeen=new Set(PEOPLE.filter(x=>x.s.winEver).map(x=>x.kind));const uSeen=new Set(PEOPLE.filter(x=>x.s.sumEver).map(x=>x.kind));const oSeen=new Set(PEOPLE.filter(x=>x.s.polEver).map(x=>x.kind)),lSeen=new Set(PEOPLE.filter(x=>x.s.lateEver).map(x=>x.kind)),fSeen=new Set(PEOPLE.filter(x=>x.s.fullEver).map(x=>x.kind)),dSeen=new Set(PEOPLE.filter(x=>x.s.pbEver).map(x=>x.kind)),nySeen=new Set(PEOPLE.filter(x=>x.s.nyEver).map(x=>x.kind)),hwSeen=new Set(PEOPLE.filter(x=>x.s.hwEver).map(x=>x.kind)),suSeen=new Set(PEOPLE.filter(x=>x.s.sulkEver).map(x=>x.kind)),vaSeen=new Set(PEOPLE.filter(x=>x.s.valEver).map(x=>x.kind)),koSeen=new Set(PEOPLE.filter(x=>x.s.kotEver).map(x=>x.kind)),beSeen=new Set(PEOPLE.filter(x=>x.s.bedEver).map(x=>x.kind)),soSeen=new Set(PEOPLE.filter(x=>x.s.soulEver).map(x=>x.kind)),huSeen=new Set(PEOPLE.filter(x=>x.s.hunEver).map(x=>x.kind)),haSeen=new Set(PEOPLE.filter(x=>x.s.hanaEver).map(x=>x.kind)),jeSeen=new Set(PEOPLE.filter(x=>x.s.jealEver).map(x=>x.kind)),nSeen=new Set(PEOPLE.filter(x=>x.s.sunEver).map(x=>x.kind)),aSeen=new Set(PEOPLE.filter(x=>x.s.lonelyEver).map(x=>x.kind)),iSeen=new Set(PEOPLE.filter(x=>x.s.hillEver).map(x=>x.kind)),oWSeen=new Set(PEOPLE.filter(x=>x.s.wornEver).map(x=>x.kind));const hSeen=new Set(PEOPLE.filter(x=>x.s.shellEver).map(x=>x.kind));const WT=Object.keys(CHARA_KINDS).filter(k=>window.POM_WIN&&POM_WIN.has(k));const NYT=Object.keys(CHARA_KINDS).filter(k=>window.POM_NY&&POM_NY.has(k)),HWT=Object.keys(CHARA_KINDS).filter(k=>window.POM_HW&&POM_HW.has(k)),SUT=Object.keys(CHARA_KINDS).filter(k=>window.POM_SULK&&POM_SULK.has(k)),VAT=Object.keys(CHARA_KINDS).filter(k=>window.POM_VAL&&POM_VAL.has(k)),KOT=Object.keys(CHARA_KINDS).filter(k=>window.POM_KOT&&POM_KOT.has(k)),BET=Object.keys(CHARA_KINDS).filter(k=>window.POM_BED&&POM_BED.has(k)),SOT=Object.keys(CHARA_KINDS).filter(k=>window.POM_SOUL&&POM_SOUL.has(k)),HUT=Object.keys(CHARA_KINDS).filter(k=>window.POM_HUN&&POM_HUN.has(k)),HAT=Object.keys(CHARA_KINDS).filter(k=>window.POM_HANA&&POM_HANA.has(k)),JET=Object.keys(CHARA_KINDS).filter(k=>window.POM_JEAL&&POM_JEAL.has(k));const NOS=new Set(PEOPLE.filter(x=>x.s.noonEver).map(x=>x.kind)),SNS=new Set(PEOPLE.filter(x=>x.s.snowEver).map(x=>x.kind)),DZS=new Set(PEOPLE.filter(x=>x.s.dizzyEver).map(x=>x.kind)),OSS=new Set(PEOPLE.filter(x=>x.s.osojiEver).map(x=>x.kind)),SES=new Set(PEOPLE.filter(x=>x.s.setsuEver).map(x=>x.kind)),RES=new Set(PEOPLE.filter(x=>x.s.renEver).map(x=>x.kind)),TAS=new Set(PEOPLE.filter(x=>x.s.tanaEver).map(x=>x.kind)),BAS=new Set(PEOPLE.filter(x=>x.s.baskEver).map(x=>x.kind));const NOT=Object.keys(CHARA_KINDS).filter(k=>window.POM_NOON&&POM_NOON.has(k)),SNT=Object.keys(CHARA_KINDS).filter(k=>window.POM_SNOW&&POM_SNOW.has(k)),DZT=Object.keys(CHARA_KINDS).filter(k=>window.POM_DIZZY&&POM_DIZZY.has(k)),OST=Object.keys(CHARA_KINDS).filter(k=>window.POM_OSOJI&&POM_OSOJI.has(k)),SET=Object.keys(CHARA_KINDS).filter(k=>window.POM_SETSU&&POM_SETSU.has(k)),RET=Object.keys(CHARA_KINDS).filter(k=>window.POM_REN&&POM_REN.has(k)),TAT=Object.keys(CHARA_KINDS).filter(k=>window.POM_TANA&&POM_TANA.has(k)),BAT=Object.keys(CHARA_KINDS).filter(k=>window.POM_BASK&&POM_BASK.has(k));const NEWT=k=>Object.keys(CHARA_KINDS).filter(x=>window[k]&&window[k].has(x)),TOPT=NEWT('POM_TOP'),HINT=NEWT('POM_HINA'),OVT=NEWT('POM_OVS'),XMT=NEWT('POM_XMAS'),YUT=NEWT('POM_YU'),TST=NEWT('POM_TSUYU'),SBT=NEWT('POM_SOBA'),GGT=NEWT('POM_GOG'),LST=NEWT('POM_LOST'),TKT=NEWT('POM_TSUKI'),KDT=NEWT('POM_KODO'),PTT=NEWT('POM_PITA'),EvS=f=>new Set(PEOPLE.filter(x=>x.s[f]).map(x=>x.kind)),TOS=EvS('topEver'),HIS=EvS('hinaEver'),OVS=EvS('ovsEver'),XMS=EvS('xmasEver'),YUS=EvS('yuEver'),TSS=EvS('tsuyuEver'),SBS=EvS('sobaEver'),GGS=EvS('gogEver'),LSS=EvS('lostEver'),TKS=EvS('tsukiEver'),KDS=EvS('kodoEver'),PTS=EvS('pitaEver');   /* 12/18 */const zkF=(T,S,o,nm)=>T.map(k=>`<div class="zk-f${S.has(k)?'':' dark'}" style="width:25%" title="${nm}">${drawChara(Object.assign({kind:k,stage:2,mood:'normal',size:52},o))}<span>${S.has(k)?nm:'？'}</span></div>`).join('');   /* 12/17 お昼休みラン・雪うもれ・ペースめちゃくちゃ・大そうじ */
  h+=`<div class="card2"><p class="h3">はしるもん図鑑（${seen.size}/20）</p><div class="zukan">${Object.entries(CHARA_KINDS).map(([k,c])=>{const who=PEOPLE.filter(x=>x.kind===k).map(x=>x.name);
    return `<div class="zk${k===p.kind?' on':''}"><div class="zk-top">${drawChara({kind:k,stage:2,mood:'normal',size:58})}<div><b>${c.name}</b><div class="zk-who">${esc(who.join('・'))}</div></div></div>
      <div class="zk-row">${['b','o','l','m','n'].map(b=>`<div class="zk-f${seen.has(k+b)?'':' dark'}" title="${G.BRANCHES[b]}">${drawChara({kind:k,stage:4,branch:b,mood:'normal',size:52})}<span>${seen.has(k+b)?G.BRANCHES[b].replace('育ち',''):'？'}</span></div>`).join('')}</div></div>`;}).join('')}</div>
    <p class="h3" style="margin-top:12px">伝説（${xSeen.size}/4）</p><div class="zk-row">${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${xSeen.has(k)?'':' dark'}" style="width:25%" title="伝説">${drawChara({kind:k,stage:4,legend:true,mood:'normal',size:52})}<span>${xSeen.has(k)?'伝説':'？'}</span></div>`).join('')}</div>
    <div class="note" style="margin-top:2px">フルマラソンを目標タイム（洋平さん3時間30分・ほかの人4時間）で完走した完全体だけがなれる姿。</div>
    ${KT.map(k=>`<p class="h3" style="margin-top:12px">記念（${CHARA_KINDS[k].name}・${G.KINEN.filter(([x])=>kSeen.has(k+x)).length}/5）</p><div class="zk-row">${G.KINEN.map(([x,,nm])=>`<div class="zk-f${kSeen.has(k+x)?'':' dark'}" title="記念">${drawChara({kind:k,stage:2,kinen:x,mood:'normal',size:52})}<span>${kSeen.has(k+x)?nm:'？'}</span></div>`).join('')}</div>`).join('')}
    <div class="note" style="margin-top:2px">5km・10km・ハーフ・フル・ウルトラを生まれてから初めて走った日から3日間、記念の姿になります。</div>
    ${WT.length?`<p class="h3" style="margin-top:12px">季節（${WT.filter(k=>wSeen.has(k)).length+WT.filter(k=>pSeen.has(k)).length+WT.filter(k=>uSeen.has(k)).length+WT.filter(k=>oSeen.has(k)).length+WT.filter(k=>nSeen.has(k)).length+NYT.filter(k=>nySeen.has(k)).length+HWT.filter(k=>hwSeen.has(k)).length+VAT.filter(k=>vaSeen.has(k)).length+KOT.filter(k=>koSeen.has(k)).length+HAT.filter(k=>haSeen.has(k)).length+SNT.filter(k=>SNS.has(k)).length+OST.filter(k=>OSS.has(k)).length+SET.filter(k=>SES.has(k)).length+TAT.filter(k=>TAS.has(k)).length+HINT.filter(k=>HIS.has(k)).length+XMT.filter(k=>XMS.has(k)).length+TST.filter(k=>TSS.has(k)).length+SBT.filter(k=>SBS.has(k)).length+GGT.filter(k=>GGS.has(k)).length+TKT.filter(k=>TKS.has(k)).length+KDT.filter(k=>KDS.has(k)).length}/${HINT.length+XMT.length+TST.length+SBT.length+GGT.length+TKT.length+KDT.length+WT.length*5+NYT.length+HWT.length+VAT.length+KOT.length+HAT.length+SNT.length+OST.length+SET.length+TAT.length}）</p><div class="zk-row" style="flex-wrap:wrap">${WT.map(k=>`<div class="zk-f${wSeen.has(k)?'':' dark'}" style="width:25%" title="季節">${drawChara({kind:k,stage:2,win:true,mood:'normal',size:52})}<span>${wSeen.has(k)?'冬':'？'}</span></div>`).join('')}${WT.map(k=>`<div class="zk-f${pSeen.has(k)?'':' dark'}" style="width:25%" title="季節">${drawChara({kind:k,stage:2,spr:true,mood:'normal',size:52})}<span>${pSeen.has(k)?'春':'？'}</span></div>`).join('')}${WT.map(k=>`<div class="zk-f${uSeen.has(k)?'':' dark'}" style="width:25%" title="季節">${drawChara({kind:k,stage:2,sum:true,mood:'normal',size:52})}<span>${uSeen.has(k)?'夏':'？'}</span></div>`).join('')}${WT.map(k=>`<div class="zk-f${oSeen.has(k)?'':' dark'}" style="width:25%" title="季節">${drawChara({kind:k,stage:2,pol:true,mood:'tired',size:52})}<span>${oSeen.has(k)?'花粉':'？'}</span></div>`).join('')}${WT.map(k=>`<div class="zk-f${nSeen.has(k)?'':' dark'}" style="width:25%" title="季節">${drawChara({kind:k,stage:2,sun:true,mood:'normal',size:52})}<span>${nSeen.has(k)?'日焼け':'？'}</span></div>`).join('')}${NYT.map(k=>`<div class="zk-f${nySeen.has(k)?'':' dark'}" style="width:25%" title="季節">${drawChara({kind:k,stage:2,ny:true,mood:'normal',size:52})}<span>${nySeen.has(k)?'お正月':'？'}</span></div>`).join('')}${HWT.map(k=>`<div class="zk-f${hwSeen.has(k)?'':' dark'}" style="width:25%" title="季節">${drawChara({kind:k,stage:2,hw:true,mood:'normal',size:52})}<span>${hwSeen.has(k)?'ハロウィン':'？'}</span></div>`).join('')}${VAT.map(k=>`<div class="zk-f${vaSeen.has(k)?'':' dark'}" style="width:25%" title="バレンタイン">${drawChara({kind:k,stage:2,val:true,mood:'normal',size:52})}<span>${vaSeen.has(k)?'バレンタイン':'？'}</span></div>`).join('')}${KOT.map(k=>`<div class="zk-f${koSeen.has(k)?'':' dark'}" style="width:25%" title="こたつむり">${drawChara({kind:k,stage:2,kot:true,mood:'normal',size:52})}<span>${koSeen.has(k)?'こたつむり':'？'}</span></div>`).join('')}${HAT.map(k=>`<div class="zk-f${haSeen.has(k)?'':' dark'}" style="width:25%" title="お花見">${drawChara({kind:k,stage:2,hana:true,mood:'normal',size:52})}<span>${haSeen.has(k)?'お花見':'？'}</span></div>`).join('')}${zkF(SNT,SNS,{snow:true},'雪うもれ')}${zkF(OST,OSS,{osoji:true},'大そうじ')}${zkF(SET,SES,{setsu:true},'節分')}${zkF(TAT,TAS,{tana:true},'七夕')}${zkF(HINT,HIS,{hina:true},'ひな祭り')}${zkF(XMT,XMS,{xmas:true},'クリスマス')}${zkF(TST,TSS,{tsuyu:true},'梅雨')}${zkF(SBT,SBS,{soba:true},'年越しそば')}${zkF(GGT,GGS,{gog:true},'五月病')}${zkF(TKT,TKS,{tsuki:true},'お月見')}${zkF(KDT,KDS,{kodo:true},'こどもの日')}</div>
    <div class="note" style="margin-top:2px">こども（ふつう・ごきげんの日）は、12〜2月はマフラーの冬の姿、3〜5月は桜の春の姿、6〜8月は氷のうの夏の姿になります。2〜4月につかれていると、鼻水の花粉の姿に。夏に15km以上か2時間以上走ると、その日と次の日はこんがり日焼け。</div>
    <p class="h3" style="margin-top:12px">お誕生日（${bSeen.size}/4）</p><div class="zk-row">${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${bSeen.has(k)?'':' dark'}" style="width:25%" title="お誕生日">${drawChara({kind:k,stage:2,bd:true,mood:'normal',size:52})}<span>${bSeen.has(k)?'お誕生日':'？'}</span></div>`).join('')}</div>
    <div class="note" style="margin-top:2px">生まれて30日・100日・1年の日は、頭にケーキをのせたお誕生日の姿（おとな以上は🎂）。</div>`:''}
    <p class="h3" style="margin-top:12px">ひみつ（${zSeen.size+hSeen.size}/8）</p><div class="zk-row" style="flex-wrap:wrap">${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${zSeen.has(k)?'':' dark'}" style="width:25%" title="ひみつ">${drawChara({kind:k,stage:2,zombie:true,mood:'normal',size:46})}<span>${zSeen.has(k)?'ゾンビ':'？'}</span></div>`).join('')}${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${hSeen.has(k)?'':' dark'}" style="width:25%" title="ひみつ">${drawChara({kind:k,stage:4,shellOnly:true,mood:'normal',size:46})}<span>${hSeen.has(k)?'ぬけがら':'？'}</span></div>`).join('')}</div>
    <p class="h3" style="margin-top:12px">筋肉痛・坂（${sSeen.size+iSeen.size}/8）</p><div class="zk-row" style="flex-wrap:wrap">${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${sSeen.has(k)?'':' dark'}" style="width:25%" title="筋肉痛">${drawChara({kind:k,stage:2,sore:true,mood:'normal',size:52})}<span>${sSeen.has(k)?'筋肉痛':'？'}</span></div>`).join('')}${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${iSeen.has(k)?'':' dark'}" style="width:25%" title="坂でへろへろ">${drawChara({kind:k,stage:2,hill:true,mood:'normal',size:52})}<span>${iSeen.has(k)?'へろへろ':'？'}</span></div>`).join('')}</div>
    <div class="note" style="margin-top:2px">こどもの時に15km以上走ると、次の日は筋肉痛の姿に。1kmあたり20m以上のぼる坂の多いランをすると、その日と次の日はへろへろの姿になります。</div>
    <p class="h3" style="margin-top:12px">くらし（${lSeen.size+fSeen.size+dSeen.size+aSeen.size+oWSeen.size+SUT.filter(k=>suSeen.has(k)).length+BET.filter(k=>beSeen.has(k)).length+SOT.filter(k=>soSeen.has(k)).length+HUT.filter(k=>huSeen.has(k)).length+JET.filter(k=>jeSeen.has(k)).length+NOT.filter(k=>NOS.has(k)).length+DZT.filter(k=>DZS.has(k)).length+RET.filter(k=>RES.has(k)).length+BAT.filter(k=>BAS.has(k)).length+TOPT.filter(k=>TOS.has(k)).length+OVT.filter(k=>OVS.has(k)).length+YUT.filter(k=>YUS.has(k)).length+LST.filter(k=>LSS.has(k)).length+PTT.filter(k=>PTS.has(k)).length}/${TOPT.length+OVT.length+YUT.length+LST.length+PTT.length+20+SUT.length+BET.length+SOT.length+HUT.length+JET.length+NOT.length+DZT.length+RET.length+BAT.length}）</p><div class="zk-row" style="flex-wrap:wrap">${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${lSeen.has(k)?'':' dark'}" style="width:25%" title="夜ふかし">${drawChara({kind:k,stage:2,late:true,mood:'normal',size:52})}<span>${lSeen.has(k)?'夜ふかし':'？'}</span></div>`).join('')}${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${fSeen.has(k)?'':' dark'}" style="width:25%" title="食べすぎ">${drawChara({kind:k,stage:2,full:true,mood:'fat',size:52})}<span>${fSeen.has(k)?'食べすぎ':'？'}</span></div>`).join('')}${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${dSeen.has(k)?'':' dark'}" style="width:25%" title="自己ベスト">${drawChara({kind:k,stage:2,pb:true,mood:'normal',size:52})}<span>${dSeen.has(k)?'ドヤ顔':'？'}</span></div>`).join('')}${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${aSeen.has(k)?'':' dark'}" style="width:25%" title="さみしんぼ">${drawChara({kind:k,stage:2,lonely:true,mood:'normal',size:52})}<span>${aSeen.has(k)?'さみしんぼ':'？'}</span></div>`).join('')}${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${oWSeen.has(k)?'':' dark'}" style="width:25%" title="ぼろぼろシューズ">${drawChara({kind:k,stage:2,worn:true,mood:'normal',size:52})}<span>${oWSeen.has(k)?'ぼろぼろ':'？'}</span></div>`).join('')}${SUT.map(k=>`<div class="zk-f${suSeen.has(k)?'':' dark'}" style="width:25%" title="へそ曲がり">${drawChara({kind:k,stage:2,sulk:true,mood:'normal',size:52})}<span>${suSeen.has(k)?'へそ曲がり':'？'}</span></div>`).join('')}${BET.map(k=>`<div class="zk-f${beSeen.has(k)?'':' dark'}" style="width:25%" title="寝ぐせ">${drawChara({kind:k,stage:2,bed:true,mood:'normal',size:52})}<span>${beSeen.has(k)?'寝ぐせ':'？'}</span></div>`).join('')}${SOT.map(k=>`<div class="zk-f${soSeen.has(k)?'':' dark'}" style="width:25%" title="魂ぬけ">${drawChara({kind:k,stage:2,soul:true,mood:'normal',size:52})}<span>${soSeen.has(k)?'魂ぬけ':'？'}</span></div>`).join('')}${HUT.map(k=>`<div class="zk-f${huSeen.has(k)?'':' dark'}" style="width:25%" title="はらぺこ">${drawChara({kind:k,stage:2,hun:true,mood:'normal',size:52})}<span>${huSeen.has(k)?'はらぺこ':'？'}</span></div>`).join('')}${JET.map(k=>`<div class="zk-f${jeSeen.has(k)?'':' dark'}" style="width:25%" title="やきもち">${drawChara({kind:k,stage:2,jeal:true,mood:'normal',size:52})}<span>${jeSeen.has(k)?'やきもち':'？'}</span></div>`).join('')}${zkF(NOT,NOS,{noon:true},'お昼休み')}${zkF(DZT,DZS,{dizzy:true},'ぐるぐる')}${zkF(RET,RES,{ren:true},'3日つづけた')}${zkF(BAT,BAS,{bask:true,mood:'happy'},'ひなたぼっこ')}${zkF(TOPT,TOS,{top:true},'ひとりじめ')}${zkF(OVT,OVS,{ovs:true},'ねぼすけ')}${zkF(YUT,YUS,{yu:true},'湯上がり')}${zkF(LST,LSS,{lost:true},'迷子')}${zkF(PTT,PTS,{pita:true},'ぴったり')}</div>
    <div class="note" style="margin-top:2px">23時すぎに走りはじめた次の日は夜ふかしの姿（夜ラン育ちはへっちゃら）。10日のうち4日ぽっちゃりだったこどもは食べすぎの姿になり、合計10km走ると戻ります。生まれてから一番速いペースで5km以上走ると、その日と次の日はドヤ顔に。自分は走ったのに仲間がだれも3日走っていないと、さみしんぼに。合計300kmごとに3日間、くつがぼろぼろの姿に。</div>
    <p class="h3" style="margin-top:12px">失敗進化（${mSeen.size}/4）</p><div class="zk-row">${Object.keys(CHARA_KINDS).map(k=>`<div class="zk-f${mSeen.has(k)?'':' dark'}" style="width:25%" title="失敗進化">${drawChara({kind:k,stage:3,branch:'l',moss:true,mood:'normal',size:52})}<span>${mSeen.has(k)?'きのこ':'？'}</span></div>`).join('')}</div>
    <div class="note" style="margin-top:2px">サボり育ちのおとなが7日以上走らないと、きのこと苔が生えてきます。10km走ると元に戻ります。</div>
    <div class="note">最初の2週間の走り方で生まれる子が決まり（🟡コツコツ＝走った日数／🔵スピード＝いつもより速い／🟢じっくり＝1回の距離／🟤山のぼり＝坂）、おとな・完全体は育て方で5通りに大きく変身します（ちょうどいい／走りすぎ／サボり／朝ラン＝5〜8時のランが6割以上／夜ラン＝20時すぎのランが6割以上）。まだ誰も会っていない姿は影だけ。</div></div>`;
  h+=`<div class="card2"><p class="h3">育ち方のきまり</p><div class="note" style="margin-top:0;font-size:12.5px">
    🍙 <b>おなか</b>：走った距離で増えます。走らない日が2日目に入ると減りはじめ、減るとぽっちゃり→寝込みます。走れば戻ります。<br>
    ❤️ <b>ごきげん</b>：今週の予定（回数と距離）どおりに走れているか。<br>
    🥚 <b>たまご</b>：2週間あたためて、15km走ったら生まれます。どの子かは、その2週間の走り方で決まります。<br>
    ✨ <b>進化</b>：たまご→あかちゃん→こども→おとなは「合計の距離」と「体力の伸び」（GarminのVO2max。ない時は心拍1拍で進む距離）がそろうと進みます。完全体はフル完走。体力が本当に落ちた時だけ1段階戻ります。<br>
    🔀 <b>3つの育ち</b>：こどもからおとなになる時、生まれてからの日のうち、つかれ顔の日が2割以上なら「走りすぎ育ち」、2日以上走らない日やぽっちゃりの日が2割以上なら「サボり育ち」、どちらでもなければ「ちょうどいい育ち」に変身します。<br>
    😵 <b>つかれ顔</b>：急に走る量を増やした時や、7日続けて走った時に止めてくれます。<br>
    3人のたまごは12/1にやってきました。${AT?`仲間の記録は ${esc(AT.slice(5).replace('-','/'))} に取り込み（1日1回・20時すぎ）。`:''}</div></div>`;
  $('detail').innerHTML=h;const mq=$('monq');if(mq)mq.onclick=()=>{MON_TAP[p.key]=(MON_TAP[p.key]||0)+1;render();};
  document.querySelectorAll('[data-course]').forEach(b=>b.onclick=()=>{sv('harucchi_course',b.dataset.course);DATA&&build(DATA);render();});
  const bb=$('b-busy');if(bb)bb.onclick=()=>{const m=G.monday(G.todayJST());let a=ld('harucchi_busy',[]);a=a.includes(m)?a.filter(x=>x!==m):[...a,m];sv('harucchi_busy',a);HC.load(false);};
  const br=$('b-rest');if(br)br.onclick=()=>{const t=G.todayJST();const r=ld('harucchi_rest',[]);const x=r[r.length-1];
    if(s.rest&&x&&!x.to){x.to=t;}else r.push({from:t});sv('harucchi_rest',r);HC.load(false);};
}
let DATA=null;
async function load(net){
  if(BUSY)return;BUSY=true;
  try{if(net||!DATA){try{DATA=await fetchAll();}catch(e){DATA=fromCache();}}build(DATA);render();}
  finally{BUSY=false;}
}
window.HC={load};
if(window.AUTH&&window.AUTH.session()){DATA=ld('harucchi_cache',null);if(DATA){build(DATA);render();}load(true);}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&window.AUTH&&window.AUTH.session())load(true);});
})();
