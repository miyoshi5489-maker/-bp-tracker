// はしるもん：キャラの絵（SVG）。見た目は3案（しずく・たまご・ほのお）から選べる。
// drawChara({kind, stage, mood, size}) → SVG文字列
//   stage: 0 たまご / 1 あかちゃん / 2 こども / 3 おとな / 4 完全体
//   mood : normal ふつう / happy ごきげん / fat ぽっちゃり / sleep 寝込む / tired つかれ顔
(function(){
const KINDS={
  drop :{name:'しずく',  body:'#4fb3f6',dark:'#2b86c9',light:'#bfe5ff',shoe:'#ff5a5f',about:'汗のしずくの子。走るほど澄んだ青になる'},
  egg  :{name:'たまご',  body:'#ffcf4a',dark:'#e0a514',light:'#fff1bf',shoe:'#2e7dff',about:'たまごっちのような丸い子。いちばん育てがいがある'},
  flame:{name:'ほのお',  body:'#ff8a3d',dark:'#e05a14',light:'#ffd2a8',shoe:'#2bb673',about:'心の火の子。走るほど燃え上がる'}
};
// 体の形（こども〜おとなの基本形。中心は x60、足もとは y104）
function bodyPath(kind){
  if(kind==='drop')return 'M60 22 C70 38 92 52 92 74 A32 30 0 0 1 28 74 C28 52 50 38 60 22 Z';
  if(kind==='flame')return 'M60 18 C66 34 78 30 76 44 C86 50 92 62 90 76 A30 28 0 0 1 30 76 C28 62 34 52 42 46 C40 36 52 34 50 24 C56 30 58 26 60 18 Z';
  return 'M60 30 C80 30 92 52 92 72 A32 30 0 0 1 28 72 C28 52 40 30 60 30 Z';
}
function face(mood,cx,cy,s){
  const k=s||1,ex=12*k,ey=cy-2*k;let eyes,mouth;
  if(mood==='sleep'){eyes=`<path d="M${cx-ex-5*k} ${ey} q5 ${4*k} ${10*k} 0 M${cx+ex-5*k} ${ey} q5 ${4*k} ${10*k} 0" stroke="#3a2a2a" stroke-width="${2.2*k}" fill="none" stroke-linecap="round"/>`;
    mouth=`<path d="M${cx-3*k} ${cy+9*k} h${6*k}" stroke="#3a2a2a" stroke-width="${2*k}" stroke-linecap="round"/>`;}
  else if(mood==='happy'){eyes=`<path d="M${cx-ex-5*k} ${ey+2*k} q5 ${-7*k} ${10*k} 0 M${cx+ex-5*k} ${ey+2*k} q5 ${-7*k} ${10*k} 0" stroke="#3a2a2a" stroke-width="${2.6*k}" fill="none" stroke-linecap="round"/>`;
    mouth=`<path d="M${cx-7*k} ${cy+6*k} q${7*k} ${9*k} ${14*k} 0 z" fill="#c0392b"/>`;}
  else if(mood==='tired'){eyes=`<path d="M${cx-ex-5*k} ${ey} h${10*k} M${cx+ex-5*k} ${ey} h${10*k}" stroke="#3a2a2a" stroke-width="${2.6*k}" stroke-linecap="round"/><path d="M${cx-ex-5*k} ${ey-4*k} l${10*k} ${2*k} M${cx+ex+5*k} ${ey-4*k} l${-10*k} ${2*k}" stroke="#3a2a2a" stroke-width="${1.6*k}" stroke-linecap="round"/>`;
    mouth=`<ellipse cx="${cx}" cy="${cy+10*k}" rx="${3.5*k}" ry="${4.5*k}" fill="#7a2a2a"/>`;}
  else{eyes=[-1,1].map(d=>`<ellipse cx="${cx+d*ex}" cy="${ey}" rx="${4.2*k}" ry="${5.4*k}" fill="#3a2a2a"/><circle cx="${cx+d*ex+1.6*k}" cy="${ey-2*k}" r="${1.6*k}" fill="#fff"/>`).join('');
    mouth=mood==='fat'?`<path d="M${cx-5*k} ${cy+9*k} q${5*k} ${-3*k} ${10*k} 0" stroke="#3a2a2a" stroke-width="${2*k}" fill="none" stroke-linecap="round"/>`
      :`<path d="M${cx-6*k} ${cy+7*k} q${6*k} ${6*k} ${12*k} 0" stroke="#3a2a2a" stroke-width="${2.2*k}" fill="none" stroke-linecap="round"/>`;}
  const cheek=[-1,1].map(d=>`<ellipse cx="${cx+d*21*k}" cy="${cy+5*k}" rx="${5*k}" ry="${3*k}" fill="#ff7b9c" opacity="${mood==='sleep'?.25:.55}"/>`).join('');
  return eyes+cheek+mouth;
}
function legs(c,sc){const y=104;return [-1,1].map(d=>{const x=60+d*13*sc;return `<rect x="${x-3}" y="${y-12}" width="6" height="11" rx="3" fill="${c.dark}"/><path d="M${x-8} ${y} q0 -7 7 -7 h4 q6 0 6 7 z" fill="${c.shoe}"/><rect x="${x-8}" y="${y-1.5}" width="17" height="3" rx="1.5" fill="#fff"/>`;}).join('');}
function arms(c,mood,sc){const y=mood==='happy'?60:72;const up=mood==='happy';
  return [-1,1].map(d=>{const x=60+d*31*sc;return `<ellipse cx="${x}" cy="${y}" rx="5" ry="9" fill="${c.body}" stroke="${c.dark}" stroke-width="1.5" transform="rotate(${d*(up?-35:25)} ${x} ${y})"/>`;}).join('');}
function egg(c,mood){
  const crack=mood==='happy'?`<path d="M40 62 l6 -6 l6 6 l6 -7 l6 7 l6 -6 l6 6 l4 -4" stroke="#7a5a2a" stroke-width="2" fill="none"/>`:'';
  return `<g class="hc-wobble"><ellipse cx="60" cy="68" rx="28" ry="35" fill="#fffdf6" stroke="#d9cfb8" stroke-width="2"/>
    <path d="M33 74 q9 -8 18 0 t18 0 t18 0" stroke="${c.body}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <circle cx="48" cy="52" r="5" fill="${c.body}"/><circle cx="70" cy="46" r="4" fill="${c.body}"/><circle cx="72" cy="90" r="4.5" fill="${c.light}"/>${crack}
    ${mood==='sleep'?'':''}</g>`;
}
function bodyGroup(c,kind,stage,mood){
  const sc=stage===1?.62:stage===2?.82:1;
  const fat=mood==='fat';const sx=sc*(fat?1.3:1),sy=sc*(fat?.95:1);
  const T=`translate(60 104) scale(${sx} ${sy}) translate(-60 -104)`;
  const cy=kind==='egg'?72:76;
  const pale=mood==='sleep'?' filter="url(#hc-pale)"':'';
  let g=`<g transform="${T}"${pale}><path d="${bodyPath(kind)}" fill="${c.body}" stroke="${c.dark}" stroke-width="2.4"/>`;
  if(kind==='flame')g+=`<path d="M60 44 C66 54 74 58 72 70 A12 12 0 0 1 48 70 C46 60 56 56 60 44 Z" fill="${c.light}" opacity=".55"/>`;
  else g+=`<ellipse cx="${fat?60:46}" cy="${fat?84:52}" rx="${fat?18:7}" ry="${fat?10:10}" fill="#fff" opacity="${fat?.25:.35}"/>`;
  if(kind==='egg')g+=`<path d="M60 30 q-4 -10 4 -14 q-2 8 4 10" fill="${c.dark}"/>`;
  g+=`</g>`;
  // 顔は横に伸ばさない（太っても顔はつぶれない）
  const fy=104-(104-cy)*sy;g+=`<g transform="translate(60 ${fy}) scale(${sc}) translate(-60 -${cy})">${face(mood,60,cy,stage===1?1.15:1)}</g>`;
  if(stage>=3){ // おとな：はちまき＋ゼッケン
    const hy=104-(104-(kind==='drop'?56:kind==='flame'?52:50))*sy;
    g+=`<path d="M${60-29*sx} ${hy} Q60 ${hy-6} ${60+29*sx} ${hy}" stroke="#ff3b3b" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M${60+28*sx} ${hy} l9 -6 M${60+28*sx} ${hy} l11 2" stroke="#ff3b3b" stroke-width="3.5" stroke-linecap="round"/>`;
    g+=`<g transform="translate(60 ${104-(104-93)*sy})"><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#fff" stroke="#999" stroke-width=".8"/><text y="4" text-anchor="middle" font-size="9" font-weight="900" fill="#222">走</text></g>`;
  }
  return g;
}
function extras(mood,stage){
  let s='';
  if(mood==='tired')s+=`<path d="M92 46 q4 7 0 10 q-4 -3 0 -10z" fill="#7cc7ff"/><path d="M26 54 q3 6 0 8 q-3 -2 0 -8z" fill="#7cc7ff"/><path d="M50 18 q4 -6 0 -12 M60 16 q4 -6 0 -12 M70 18 q4 -6 0 -12" stroke="#bbb" stroke-width="2" fill="none" stroke-linecap="round" class="hc-steam"/>`;
  if(mood==='happy'&&stage>0)s+=`<g class="hc-twinkle"><path d="M18 34 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z" fill="#ffd23f"/><path d="M98 26 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z" fill="#ffd23f"/></g>`;
  return s;
}
function pillow(){return `<rect x="22" y="70" width="76" height="22" rx="11" fill="#fff" stroke="#d8d8d8"/>`;}
function futon(){return `<rect x="8" y="90" width="104" height="24" rx="8" fill="#9ad0ec"/><path d="M8 97 h104" stroke="#fff" stroke-width="3" opacity=".7"/><circle cx="34" cy="104" r="3" fill="#fff" opacity=".6"/><circle cx="62" cy="106" r="3" fill="#fff" opacity=".6"/><circle cx="90" cy="104" r="3" fill="#fff" opacity=".6"/>
  <text x="92" y="30" font-size="14" font-weight="900" fill="#7a8db0" class="hc-zz">Z</text><text x="102" y="18" font-size="10" font-weight="900" fill="#7a8db0" class="hc-zz">z</text>`;}
function crown(){return `<g transform="translate(60 20)"><path d="M-14 6 l-3 -14 l9 7 l8 -12 l8 12 l9 -7 l-3 14 z" fill="#ffd23f" stroke="#c99a00" stroke-width="1.5"/><circle cx="0" cy="-2" r="2.5" fill="#ff3b6b"/></g>
  <path d="M28 60 q-18 -10 -22 -30 q14 6 24 20z M92 60 q18 -10 22 -30 q-14 6 -24 20z" fill="#fff" stroke="#e0c46a" stroke-width="1.5" class="hc-wing"/>`;}
function medal(){return `<g transform="translate(84 86)"><path d="M-4 -14 l4 8 l4 -8" stroke="#2e7dff" stroke-width="4" fill="none"/><circle r="7" fill="#ffd23f" stroke="#c99a00" stroke-width="1.5"/><text y="3" text-anchor="middle" font-size="7" font-weight="900" fill="#8a6a00">42</text></g>`;}

// ── 12/10：AI（Gemini Nano Banana 3）で作った絵。走り方の4タイプ×5段階＋こどもの気分4種、なぞのたまご3種 ──
const POM={ko:{name:'コツコツ',about:'ぽんぽん触覚の黄色い子。毎日こつこつ走る人から生まれる'},
  sp:{name:'スピード',about:'風になびく長い耳の水色の子。せっかちで、ちょっとどじ。速く走る人から生まれる'},
  me:{name:'じっくり',about:'頭に芽のある黄緑の子。いつも眠そうな半目でマイペース。長くゆっくり走る人から生まれる'},
  mt:{name:'山のぼり',about:'苔の生えた岩の子。むすっと頑固だけど涙もろい。坂をたくさん上る人から生まれる'}};
// おとな・完全体の寝込み・つかれの絵（できたものから足す。ないものは今までどおり）
const POM_MOOD=new Set(['ko','me','mt','sp'].flatMap(t=>['b3','o3','l3','b4','o4','l4'].flatMap(b=>[`${t}_${b}_sleep`,`${t}_${b}_tired`])).filter(f=>f!=='sp_l3_tired'));   // sp_l3_tired は靴が1足しか見えないので使わない
// 12/12 朝ラン育ち（m）・夜ラン育ち（n）の絵があるタイプ
const POM_BR={m:new Set(['ko','sp','me','mt']),n:new Set(['ko','sp','me','mt'])};
// 12/12 記念の姿（5km・10km・ハーフ・フル・ウルトラを初めて走った日から3日間）の絵があるタイプ
const POM_K=Object.fromEntries(['k5','k10','kh','kf','ku'].map(k=>[k,new Set(['ko','sp','me','mt'])]));
window.POM_K=POM_K;
// 12/14 冬の姿（季節）：12〜2月のこども（ふつう・ごきげんの日）の絵があるタイプ
const POM_WIN=new Set(['ko','sp','me','mt']);window.POM_WIN=POM_WIN;
const POM_HANA=new Set(['ko','sp','me','mt']),POM_JEAL=new Set(['ko','sp','me','mt']);window.POM_HANA=POM_HANA;window.POM_JEAL=POM_JEAL;   /* 12/16 お花見・やきもち（絵があるタイプだけ） */
const POM_SOUL=new Set(['ko','sp','me','mt']),POM_HUN=new Set(['ko','sp','me','mt']);window.POM_SOUL=POM_SOUL;window.POM_HUN=POM_HUN;   /* 12/16 魂が抜けた・はらぺこ（絵があるタイプだけ） */
const POM_VAL=new Set(['ko','sp','me','mt']),POM_KOT=new Set(['ko','sp','me','mt']),POM_BED=new Set(['ko','sp','me','mt']);window.POM_VAL=POM_VAL;window.POM_KOT=POM_KOT;window.POM_BED=POM_BED;const POM_NOON=new Set(['ko','sp','me','mt']),POM_SNOW=new Set(['ko','sp','me','mt']),POM_DIZZY=new Set(['ko','sp','me','mt']),POM_OSOJI=new Set(['ko','sp','me','mt']);window.POM_NOON=POM_NOON;window.POM_SNOW=POM_SNOW;window.POM_DIZZY=POM_DIZZY;window.POM_OSOJI=POM_OSOJI;const POM_SETSU=new Set(['ko','sp','me','mt']),POM_REN=new Set(['ko','sp','me','mt']);window.POM_SETSU=POM_SETSU;window.POM_REN=POM_REN;const POM_TANA=new Set(['ko','sp','me','mt']),POM_BASK=new Set(['ko','sp','me','mt']);window.POM_TANA=POM_TANA;window.POM_BASK=POM_BASK;const POM_TOP=new Set(['ko','sp','me','mt']),POM_HINA=new Set(['ko','sp','me','mt']),POM_OVS=new Set(['ko','sp','me','mt']),POM_XMAS=new Set(['ko','sp','me','mt']),POM_YU=new Set(['ko','sp','me','mt']),POM_TSUYU=new Set(['ko','sp','me','mt']);Object.assign(window,{POM_TOP,POM_HINA,POM_OVS,POM_XMAS,POM_YU,POM_TSUYU});   /* 12/18 ひとりじめ・ひな祭り・ねぼすけ・クリスマス・湯上がり・梅雨 */   /* 12/17 お昼休みラン・雪うもれ（絵があるタイプだけ） */   /* 12/16 バレンタイン・こたつむり・寝ぐせ（絵があるタイプだけ） */
const POM_NY=new Set(['ko','sp','me','mt']),POM_HW=new Set(['ko','sp','me','mt']),POM_SULK=new Set(['ko','sp','me','mt']);window.POM_NY=POM_NY;window.POM_HW=POM_HW;window.POM_SULK=POM_SULK;   /* 12/16 お正月・ハロウィン・へそ曲がり（絵があるタイプだけ） */
// 12/14 きのこ・苔（失敗進化）：サボり育ちのおとなが7日以上走らない時の絵があるタイプ
const POM_MOSS=new Set(['ko','sp','me','mt']);
// 12/14 春の姿（3〜5月のこども）・お誕生日（生まれて30・100・365日）の絵があるタイプ
const POM_SPR=new Set(['ko','sp','me','mt']),POM_BD=new Set(['ko','sp','me','mt']);window.POM_SPR=POM_SPR;window.POM_BD=POM_BD;
const POM_SUM=new Set(['ko','sp','me','mt']),POM_SHELL=new Set(['ko','sp','me','mt']);window.POM_SUM=POM_SUM;window.POM_SHELL=POM_SHELL;   // 12/14 夏の姿・ぬけがら
const POM_POL=new Set(['ko','sp','me','mt']),POM_LATE=new Set(['ko','sp','me','mt']),POM_FULL=new Set(['ko','sp','me','mt']);window.POM_POL=POM_POL;window.POM_LATE=POM_LATE;window.POM_FULL=POM_FULL;const POM_PB=new Set(['ko','sp','me','mt']),POM_SUN=new Set(['ko','sp','me','mt']),POM_LONELY=new Set(['ko','sp','me','mt']);window.POM_PB=POM_PB;window.POM_SUN=POM_SUN;window.POM_LONELY=POM_LONELY;const POM_HILL=new Set(['ko','sp','me','mt']),POM_WORN=new Set(['ko','sp','me','mt']);window.POM_HILL=POM_HILL;window.POM_WORN=POM_WORN;   /* 12/15 花粉・夜ふかし・食べすぎ */
const POM_SOBA=new Set(['ko','sp','me','mt']),POM_GOG=new Set(['ko','sp','me','mt']),POM_LOST=new Set(['ko','sp','me','mt']),POM_TSUKI=new Set(['ko','sp','me','mt']),POM_KODO=new Set(['ko','sp','me','mt']),POM_PITA=new Set(['ko','sp','me','mt']);window.POM_SOBA=POM_SOBA;window.POM_GOG=POM_GOG;window.POM_LOST=POM_LOST;window.POM_TSUKI=POM_TSUKI;window.POM_KODO=POM_KODO;window.POM_PITA=POM_PITA;   /* 12/19 年越しそば・五月病・迷子・お月見・こどもの日・ぴったりペース（絵があるタイプだけ） */
function pomImg(o){
  const st=o.stage||0,m=o.mood||'normal',size=o.size||120,t=POM[o.kind]?o.kind:'ko';
  let file,extra='',cls='hc-bob',tf='';
  if(o.shellOnly&&POM_SHELL.has(t)){file=t+'_shell';cls='';}   // 図鑑：ぬけがらだけ
  else if(st===0){file=o.egg||'egg';cls=file==='egg'?'hc-bob':'hc-wobble';}
  else{const br=POM_BR[o.branch]&&!POM_BR[o.branch].has(t)?'b':(o.branch||'b');   // 朝ラン・夜ラン育ちは絵ができたタイプだけ（ほかは今までの絵）
    file=st>=3?`${t}_${br}${st}`:t+'_s'+st;
    if(o.zombie&&st>=2){file=t+'_zombie';cls='hc-slow';}   // ひみつ：寝込みが3日続いた
    else if(o.moss&&st===3&&m!=='sleep'&&POM_MOSS.has(t)){file=t+'_l3x';cls='hc-slow';}   // きのこ・苔：サボりのおとなが7日走らない
    else if(o.kinen&&POM_K[o.kinen]&&POM_K[o.kinen].has(t)&&m!=='sleep'){file=t+'_'+o.kinen;cls='hc-jump';}   // 記念の姿：その距離を初めて走った日から3日間
    else if(o.legend&&st===4&&m!=='sleep'){file=t+'_x4';cls='hc-jump';}   // 伝説の姿：目標タイムでフル完走
    else if(o.full&&st===2&&m!=='sleep'&&POM_FULL.has(t)){file=t+'_full';cls='hc-slow';}   /* 食べすぎ：ぽっちゃりが5日続いたこども */
    else if(o.snow&&st===2&&POM_SNOW.has(t)){file=t+'_snow';cls='hc-slow';}   /* 雪うもれ：1〜2月に7日以上走っていないこども（ぽっちゃり・寝込みの日も） */
    else if(o.gog&&st===2&&POM_GOG.has(t)){file=t+'_gogatsu';cls='hc-slow';}   /* 五月病：5/6〜5/12に3日以上走っていないこども（ぽっちゃり・寝込みより先） */
    else if(m==='sleep'){file=st>=3&&POM_MOOD.has(file+'_sleep')?file+'_sleep':t+'_sleep';cls='';}
    else if(st>=3&&m==='tired'&&POM_MOOD.has(file+'_tired')){file+='_tired';cls='hc-slow';}   // おとな・完全体のつかれ（絵があるものだけ）
    else if(o.heal&&st>=2){file=t+'_heal';cls='hc-bob';}   // 病み上がり：おやすみモード明けの3日間
    else if(o.soul&&st===2&&POM_SOUL.has(t)){file=t+'_soul';cls='hc-slow';}
    else if(o.yu&&st===2&&POM_YU.has(t)){file=t+'_yu';cls='hc-slow';}   /* ほかほか湯上がり：その日に15〜24.9km走った（こども） */   /* 魂が抜けた：その日に25km以上走った（こども） */
    else if(o.sulk&&st===2&&POM_SULK.has(t)){file=t+'_sulk';cls='hc-slow';}   /* へそ曲がり：ごきげん30未満が3日続いたこども */
    else if(o.jeal&&st===2&&POM_JEAL.has(t)){file=t+'_jeal';cls='hc-jump';}
    else if(o.lonely&&st===2&&POM_LONELY.has(t)){file=t+'_lonely';cls='hc-slow';}   /* さみしんぼ：仲間がだれも3日走っていない（こども） */
    else if(o.worn&&st===2&&POM_WORN.has(t)){file=t+'_worn';cls='hc-jump';}   /* ぼろぼろシューズ：合計300kmごとに3日間（こども） */
    else if(o.hill&&st===2&&POM_HILL.has(t)){file=t+'_hill';cls='hc-slow';}   /* 坂でへろへろ：坂の多いランの日と次の日（こども） */
    else if(o.sun&&st===2&&POM_SUN.has(t)){file=t+'_sun';cls='hc-jump';}   /* 日焼け：夏に長く走った日と次の日（こども） */
    else if(o.pb&&st===2&&POM_PB.has(t)){file=t+'_pb';cls='hc-jump';}   /* 自己ベストのドヤ顔（こども） */
    else if(o.late&&st===2&&POM_LATE.has(t)){file=t+'_late';cls='hc-slow';}   /* 夜ふかし：前の日に23時以降に走った（こども） */
    else if(o.hun&&st===2&&m==='normal'&&POM_HUN.has(t)){file=t+'_hun';cls='hc-slow';}   /* はらぺこ：おなか40〜54のこども */
    else if(o.lost&&st===2&&POM_LOST.has(t)){file=t+'_lost';cls='hc-wobble';}   /* 迷子：今までと違う道を走った日（こども） */
    else if(o.pita&&st===2&&POM_PITA.has(t)){file=t+'_pita';cls='hc-bob';}   /* ぴったりペース：1kmごとの差が15秒以内（こども） */
    else if(o.dizzy&&st===2&&POM_DIZZY.has(t)){file=t+'_dizzy';cls='hc-slow';}   /* ペースめちゃくちゃ：1kmのペースが2分以上ばらついた日（こども） */
    else if(o.noon&&st===2&&POM_NOON.has(t)){file=t+'_noon';cls='hc-jump';}   /* お昼休みラン：11〜13時台に走った日（こども） */
    else if(o.ovs&&st===2&&POM_OVS.has(t)){file=t+'_oversleep';cls='hc-slow';}   /* ねぼすけ：3日続いた朝ランをすっぽかして昼から走った（こども） */
    else if(o.bed&&st===2&&POM_BED.has(t)){file=t+'_bed';cls='hc-slow';}   /* 寝ぐせ：朝5〜8時台に走った日（こども） */
    else if(o.pol&&st===2&&m==='tired'&&POM_POL.has(t)){file=t+'_pol';cls='hc-slow';}   /* 花粉：2〜4月のつかれのこども */
    else if(o.bd&&st===2&&POM_BD.has(t)){file=t+'_bd';cls='hc-jump';}   // お誕生日（こども）
    else if(o.sore&&st===2&&m!=='fat'&&POM_MOSS.has(t)){file=t+'_sore';cls='hc-slow';}   // 筋肉痛：前の日に15km以上走った（こども）
    else if(o.hana&&st===2&&(m==='normal'||m==='happy')&&POM_HANA.has(t)){file=t+'_hana';cls='hc-bob';}   /* お花見：3/25〜4/7のこども */
    else if(o.val&&st===2&&(m==='normal'||m==='happy')&&POM_VAL.has(t)){file=t+'_val';cls='hc-bob';}   /* バレンタイン：2/10〜2/14のこども */
    else if(o.kot&&st===2&&(m==='normal'||m==='happy')&&POM_KOT.has(t)){file=t+'_kot';cls='hc-slow';}   /* こたつむり：12〜2月に2日以上走っていないこども */
    else if(o.soba&&st===2&&(m==='normal'||m==='happy')&&POM_SOBA.has(t)){file=t+'_soba';cls='hc-bob';}   /* 年越しそば：12/31のこども */
    else if(o.xmas&&st===2&&(m==='normal'||m==='happy')&&POM_XMAS.has(t)){file=t+'_xmas';cls='hc-jump';}   /* クリスマス：12/20〜12/25のこども */
    else if(o.hina&&st===2&&(m==='normal'||m==='happy')&&POM_HINA.has(t)){file=t+'_hina';cls='hc-bob';}   /* ひな祭り：3/1〜3/3のこども */
    else if(o.tsuki&&st===2&&(m==='normal'||m==='happy')&&POM_TSUKI.has(t)){file=t+'_tsuki';cls='hc-bob';}   /* お月見：9/15〜9/21のこども */
    else if(o.kodo&&st===2&&(m==='normal'||m==='happy')&&POM_KODO.has(t)){file=t+'_kodomo';cls='hc-jump';}   /* こどもの日：5/1〜5/5のこども */
    else if(o.tsuyu&&st===2&&(m==='normal'||m==='happy')&&POM_TSUYU.has(t)){file=t+'_tsuyu';cls='hc-slow';}   /* 梅雨：6月のこども */
    else if(o.tana&&st===2&&(m==='normal'||m==='happy')&&POM_TANA.has(t)){file=t+'_tana';cls='hc-bob';}   /* 七夕：7/1〜7/7のこども */
    else if(o.setsu&&st===2&&(m==='normal'||m==='happy')&&POM_SETSU.has(t)){file=t+'_setsu';cls='hc-bob';}   /* 節分：2/1〜2/3のこども */
    else if(o.osoji&&st===2&&(m==='normal'||m==='happy')&&POM_OSOJI.has(t)){file=t+'_osoji';cls='hc-bob';}   /* 年末の大そうじ：12/28〜12/31のこども */
    else if(o.ny&&st===2&&(m==='normal'||m==='happy')&&POM_NY.has(t)){file=t+'_ny';cls='hc-bob';}   /* お正月：1/1〜1/3のこども */
    else if(o.hw&&st===2&&(m==='normal'||m==='happy')&&POM_HW.has(t)){file=t+'_hw';cls='hc-slow';}   /* ハロウィン：10/25〜10/31のこども */
    else if(o.bask&&st===2&&m==='happy'&&POM_BASK.has(t)){file=t+'_bask';cls='hc-slow';}   /* ひなたぼっこ：走らない日のごきげんなこども */
    else if(o.top&&st===2&&POM_TOP.has(t)){file=t+'_top';cls='hc-bob';}   /* ひとりじめ：今週、仲間全員より10km以上多く走った（こども） */   /* やきもち：今週、仲間に10km以上・1.5倍以上走られた（こども） */
    else if(o.ren&&st===2&&(m==='normal'||m==='happy')&&POM_REN.has(t)){file=t+'_ren';cls='hc-jump';}   /* 3日つづけて走った（こども） */
    else if(o.spr&&st===2&&(m==='normal'||m==='happy')&&POM_SPR.has(t)){file=t+'_spr';cls=m==='happy'?'hc-jump':'hc-bob';}   // 春の姿：3〜5月
    else if(o.win&&st===2&&(m==='normal'||m==='happy')&&POM_WIN.has(t)){file=t+'_win';cls=m==='happy'?'hc-jump':'hc-bob';}   // 冬の姿：12〜2月
    else if(o.sum&&st===2&&(m==='normal'||m==='happy')&&POM_SUM.has(t)){file=t+'_sum';cls='hc-slow';}   // 夏の姿：6〜8月
    else if(st===2&&['happy','fat','tired'].includes(m)){file=t+'_'+m;cls=m==='happy'?'hc-jump':m==='tired'?'hc-slow':'hc-bob';}
    else if(m==='fat'){tf='transform:scale(1.22,.96);transform-origin:50% 100%;';}
    else if(m==='tired'){cls='hc-slow';extra='<span class="hc-fx" style="right:4%;top:8%">💦</span>';}
    else if(m==='happy'){cls='hc-jump';extra='<span class="hc-fx" style="left:0;top:4%">✨</span><span class="hc-fx" style="right:0;top:20%">✨</span>';}}
  if(o.shell&&st===4&&!o.shellOnly&&POM_SHELL.has(t))extra+=`<img src="img/${t}_shell.png" alt="ぬけがら" draggable="false" style="position:absolute;left:-34%;bottom:0;width:42%;opacity:.85">`;   // ぬけがら：完全体になった日から3日間、横に転がる
  if(o.late&&st>=3&&m!=='sleep')extra+='<span class="hc-fx" style="right:2%;top:2%">💤</span>';   /* おとな以上の夜ふかし */
  if(o.bd&&st>=3&&m!=='sleep')extra+='<span class="hc-fx" style="left:2%;top:0">🎂</span>';   // おとな以上のお誕生日
  return `<span class="hc-pom" style="width:${size}px;height:${size}px"><span class="${cls}" style="display:block;width:100%;height:100%"><img src="img/${file}.png" alt="${st?POM[t].name:'なぞのたまご'}" draggable="false" style="width:100%;height:100%;object-fit:contain;object-position:50% 100%;${tf}"></span>${extra}</span>`;
}
window.drawChara=function(o){
  if(POM[o.kind]||o.kind==='egg'&&o.ai!==false)return pomImg(o);
  const kind=KINDS[o.kind]?o.kind:'egg',c=KINDS[kind],stage=o.stage||0,mood=o.mood||'normal',size=o.size||120;
  let inner='';
  if(stage===0)inner=egg(c,mood);
  else if(mood==='sleep'){ // 寝込む：ふとんに入って顔だけ出す
    inner=pillow()+`<g transform="translate(0 6)">${bodyGroup(c,kind,stage,mood)}</g>`+futon();
  }else{
    const sc=stage===1?.62:stage===2?.82:1;
    inner=`<g class="${mood==='tired'?'hc-slow':'hc-bob'}">${stage>=2?legs(c,mood==='fat'?sc*1.25:sc):''}${stage>=2?arms(c,mood,mood==='fat'?sc*1.25:sc):''}${bodyGroup(c,kind,stage,mood)}${stage===4?medal():''}</g>${stage===4?crown():''}${extras(mood,stage)}`;
    if(stage===4)inner=`<circle cx="60" cy="66" r="52" fill="url(#hc-aura)"/>`+inner;
  }
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="${c.name}">
    <defs><radialGradient id="hc-aura"><stop offset="0" stop-color="#fff6b0" stop-opacity=".9"/><stop offset="1" stop-color="#fff6b0" stop-opacity="0"/></radialGradient>
    <filter id="hc-pale"><feColorMatrix type="saturate" values=".35"/></filter></defs>
    <ellipse cx="60" cy="106" rx="${mood==='fat'?34:26}" ry="4" fill="#000" opacity=".12"/>${inner}</svg>`;
};
window.CHARA_KINDS=POM;window.OLD_KINDS=KINDS;
window.STAGE_NAMES=['たまご','あかちゃん','こども','おとな','完全体'];
window.MOOD_NAMES={normal:'ふつう',happy:'ごきげん',fat:'ぽっちゃり',sleep:'寝込んでいる',tired:'つかれ顔'};
})();
