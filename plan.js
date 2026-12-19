// ─────────────────────────────────────────────
// トレーニング計画（ゴルフ期 → 土台期 → マラソン期）
//   ゴルフ：2026-10-20（火）ラウンド　目標100切り
//   マラソン：2027-03-07（日）篠山ABCマラソン　目標3時間30分切り（4'58/km）
// ─────────────────────────────────────────────
(function(){
const ROUNDS=['2026-10-20','2026-11-29','2026-12-15','2027-01-11'];
const ROUND=ROUNDS[0];
const RACE='2027-03-07';
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d);};
const diffDays=(a,b)=>Math.round((parse(b)-parse(a))/86400000);
const mondayOf=s=>{const d=parse(s);const w=(d.getDay()+6)%7;d.setDate(d.getDate()-w);return ymd(d);};
const today=()=>ymd(new Date());

const PHASES=[
  {id:'golf',name:'ゴルフ期',sub:'10/20 ラウンドに向けて回旋とパワー',from:'2026-09-28',to:'2026-10-21'},
  {id:'base',name:'土台期',sub:'週30km台まで距離を伸ばす。12月は150km、12/23水の夜か24木の朝にハーフをレースペースで',from:'2026-10-22',to:'2026-12-27'},
  {id:'marathon',name:'マラソン期',sub:'1月は200km・30km走2回、2月中旬にレースペースで36km',from:'2026-12-28',to:'2027-03-07'},
];

// ロング走（週の月曜日 → km）。11/16の週からは木曜の朝（水曜でもOK）。土曜は走らない。フルマラソン用に30km級を2回
const LONG={
  '2026-10-19':8,'2026-10-26':10,'2026-11-02':12,'2026-11-09':13,'2026-11-16':14,'2026-11-23':0,
  '2026-11-30':12,'2026-12-07':14,'2026-12-14':0,'2026-12-21':16,
  '2026-12-28':18,'2027-01-04':20,'2027-01-11':24,'2027-01-18':18,'2027-01-25':0,
  '2027-02-01':28,'2027-02-08':32,'2027-02-15':26,'2027-02-22':18,'2027-03-01':0,
};
const LONG_NOTE={
  '2026-11-23':'ラウンド週のためお休み','2026-12-14':'この週は木曜の朝に10kmテスト','2027-01-18':'回復週。距離を落とす','2027-01-25':'この週は木曜の朝にハーフのテスト',
  '2027-01-11':'最後の5kmだけマラソンペース','2027-02-01':'最後の8kmをマラソンペース','2027-02-08':'最長走。給水・補食（ジェル）を本番と同じに',
  '2027-02-15':'最後の12kmをマラソンペース（本番の予行）','2027-02-22':'調整開始。ゆっくり',
};
const longDow=mon=>mon>='2026-11-16'?4:6; // 4＝木曜（水曜に入れ替えOK）、6＝土曜

// ペースは3段階で上げる（3時間30分切り＝4'58/km）。
//   12/15 評価：前は日付だけを見ていたので、テストに落ちても1/4に勝手に速くなり、2月には
//   インターバル4'14"/km（今の5km全力より速い）が出ていた。走れた記録で段階が開く形に直した。
const pm1=x=>Math.floor(x/60)+"'"+pad(Math.round(x%60));
// 測った10kmからペースを作る（ダニエルズのVDOT表の近似：閾値＝10kmのペース+10秒／インターバル−15秒／マラソンペース+25秒／イージー+60〜95秒）
const paceSet=(T,name,why)=>({from:'2000-01-01',name,why,
  easy:`${pm1(T+65)}〜${pm1(T+100)}/km`,long:`${pm1(T+70)}〜${pm1(T+105)}/km`,mp:`${pm1(T+25)}〜${pm1(T+30)}/km`,
  tempo:`${pm1(T+10)}〜${pm1(T+15)}/km`,interval:`${pm1(T-15)}〜${pm1(T-10)}/km`});
const PACE_STAGES=[
  {from:'2000-01-01',name:'今の力（12/17に10kmを測るまで）',why:'12/8の本気走は4\'33"〜4\'42"で入って6kmで中止（心拍178）。今の10kmの見立ては約54分なので、そこから逆算',easy:"6'20〜6'55/km",long:"6'10〜6'40/km",mp:"5'35〜5'40/km",tempo:"5'20〜5'25/km",interval:"4'55〜5'00/km"},
  {from:'2027-01-04',name:'1月',why:'12/14〜1/3に、ハーフ（21km以上）を5\'15"/kmより速く走れたら（または10km以上を4\'55"/kmより速く）',easy:"5'55〜6'30/km",long:"5'50〜6'20/km",mp:"5'10〜5'15/km",tempo:"4'48〜4'53/km",interval:"4'25〜4'30/km"},
  {from:'2027-02-01',name:'2月〜本番（3時間30分切り）',why:'1月に、25km以上を平均5\'40"/kmより速く走れたら（30km走②で最後の10kmを5\'05"/km）',easy:"5'35〜6'10/km",long:"5'30〜6'00/km",mp:"4'55〜5'00/km",tempo:"4'35〜4'40/km",interval:"4'14〜4'18/km"},
];
// 次の段階が開く条件（日付が来ただけでは開かない）
/* 12/15 評価：締切日と break のせいで、窓を1日ずれただけで二度と開かなかった。走れた事実は後からでも数える */
const PACE_GATE=[null,
  {ok:R=>R.some(r=>r.d>='2026-12-14'&&((r.km>=21&&r.sec/r.km<=315)||(r.km>=10&&r.sec/r.km<=295)))},
  {ok:R=>R.some(r=>r.d>='2027-01-04'&&r.km>=25&&r.sec/r.km<=340)}];
const paceRuns=R=>(R||(typeof window!=='undefined'&&window.RUN_RECS)||[]).map(r=>({d:r.date||r.d,km:+(r.runDist||r.km)||0,sec:+(r.runTime||r.sec)||0})).filter(r=>r.km>0&&r.sec>0);
const TEN_LIM=330; /* 5'30"/kmより遅いランは「測った10km」に使わない（ふつうの10kmジョグでペース表が崩れるため） */
/* 12/17は「アップ2km＋本番10km＋ダウン1km＝13km」を1本で記録するのがふつう。12km上限だとその記録を捨てていた（換算は遅い側に出るので安全） */
const tenTest=(R,s)=>R.filter(r=>r.d>='2026-12-16'&&r.d<=s&&r.km>=9.5&&r.km<=14&&r.sec/r.km<=TEN_LIM).map(r=>({d:r.d,t:r.sec*Math.pow(10/r.km,1.06)})).sort((a,b)=>a.t-b.t)[0]||null;
const paceAt=(s,R)=>{const PR=paceRuns(R);let st=PACE_STAGES[0];
  for(let i=1;i<PACE_STAGES.length;i++){if(s>=PACE_STAGES[i].from&&PACE_GATE[i].ok(PR))st=PACE_STAGES[i];}
  if(st!==PACE_STAGES[0])return st;
  const tt=tenTest(PR,s);
  if(tt){const md2=tt.d.slice(5).replace('-','/');return paceSet(tt.t/10,`測った10km（${md2}）から`,`${md2}の10km換算 ${Math.floor(tt.t/60)}分${pad(Math.round(tt.t%60))}秒 から自動で計算（ダニエルズのVDOT表）`);}
  return st;};
const paceGateOpen=(i,R)=>!!(PACE_GATE[i]&&PACE_GATE[i].ok(paceRuns(R)));
const PACE=paceAt(today());

function phaseOf(s){return PHASES.find(p=>s>=p.from&&s<=p.to)||(s<PHASES[0].from?null:{id:'after',name:'レース後',sub:'回復',from:RACE,to:'9999'});}

function it(kind,label,extra){return Object.assign({kind,label},extra||{});}
// PPL法（プッシュ・プル・レッグ）… [種目, セット, 回数, メモ]
//   筋肥大は1部位あたり週10セット以上・余力1〜2回（RIR）が目安。ランとの両立は脚の量を控えめに。
const PPL={
  golf:{
    legs:[['スクワット',3,6,'余力2〜3回'],['ルーマニアンデッドリフト',3,8],['カーフレイズ',2,15]],
    push:[['ベンチプレス',4,5,'80〜85kg'],['DBインクラインプレス',3,10],['ケーブルサイドレイズ',3,15],['ケーブルトライセプスプッシュダウン',2,12]],
    pull:[['デッドリフト',3,5,'余力2〜3回'],['ラットプルダウン',3,10],['シーテッドロウ（ケーブル）',3,10],['フェイスプル',2,15],['ハンマーカール',2,12]],
  },
  // 11/29 洋平さんの指示：背中・胸・肩・脚をバランス良く（週4回：月 脚／火 胸／水 背中／金 肩）。デッドリフトは脚の日（関門ランの水木から離す）
  base:{
    // 12/10 洋平さん「筋トレをサボりがち。ゴルフの飛距離・大きくかっこいい体・サブ3.5を全部」→ 週3回・1回40分に組み直し（月 脚＋飛ばす力／水 胸・背中／金 肩・腕＋回旋）。
    //   筋肥大は1部位週10セット前後・余力1〜2回（Schoenfeld 2017）。ランナーの脚は重く少ない回数で（Rønnestad&Mujika 2014：ランニングエコノミーが良くなる）。
    //   パワー種目（メディシンボール）は疲れる前の最初。ひざ（お皿の上）に違和感がある間は、深くしゃがむ種目を浅く・等尺で（Rio 2015：等尺で腱の痛みが下がる）。
    legs3:[['メディシンボール回旋投げ（壁）',3,5,'左右・最初に全力で（飛距離）'],['トラップバーデッドリフト',4,4,'なければデッドリフト・余力2回'],['ヒップスラスト',3,8],['ブルガリアンスプリットスクワット',3,8,'浅め。ひざが気になる日は一番きつい角度で止めて45秒×4に替える'],['片脚カーフレイズ',3,12,'ランのふくらはぎ'],['パロフプレス',2,10,'左右・ねじれに耐える体幹']],
    upperA:[['ベンチプレス',4,5,'125kg計画の重さ・余力1〜2回'],['チンニング（懸垂）',4,6,'できなければラットプル8回'],['DBインクラインプレス',3,10,'胸の上＝厚み'],['DBワンハンドロウ',3,10],['DBサイドレイズ',3,15,'肩幅']],
    upperB:[['ランドマインローテーション',3,8,'左右・回旋（飛距離）'],['DBショルダープレス',3,8],['ディップス',3,10,'胸の下・三頭'],['シーテッドロウ（ケーブル）',3,10],['DBサイドレイズ',3,15],['カール＋プッシュダウン（交互）',2,12,'時間があれば']],
    legs:[['スクワット',4,5],['デッドリフト',3,5],['ブルガリアンスプリットスクワット',3,8,'片脚ずつ・中殿筋']],
    chest:[['ベンチプレス',5,4,'125kg計画の重さ'],['DBインクラインプレス',3,10],['ケーブルフライ（下から）',2,12],['ケーブルオーバーヘッドトライセプス',2,12]],
    back:[['チンニング（懸垂）',4,8,'できなければラットプル'],['DBワンハンドロウ',3,10],['シーテッドロウ（ケーブル）',3,10],['インクラインDBカール',2,12]],
    shoulder:[['DBショルダープレス',3,8],['DBサイドレイズ',4,15],['リアレイズ（ケーブル）',3,15],['フェイスプル',2,15]],
    legsOld:[['スクワット',4,5],['ルーマニアンデッドリフト',3,8],['ブルガリアンスプリットスクワット',3,8,'片脚ずつ']],
    push:[['ベンチプレス',5,4,'125kg計画の重さ'],['DBインクラインプレス',3,10],['ケーブルフライ（下から）',2,12],['DBサイドレイズ',4,15],['ケーブルオーバーヘッドトライセプス',3,12]],
    pull:[['デッドリフト',3,5],['チンニング（懸垂）',3,8,'できなければラットプル'],['DBワンハンドロウ',3,10],['フェイスプル',2,15],['インクラインDBカール',3,12]],
  },
  marathon:{
    legs3:[['メディシンボール回旋投げ（壁）',3,5,'左右・最初に全力で'],['トラップバーデッドリフト',3,4,'なければデッドリフト・余力2〜3回'],['ヒップスラスト',2,8],['ブルガリアンスプリットスクワット',2,8,'浅め・ひざが気になる日は等尺45秒×4'],['片脚カーフレイズ',3,12]],
    legs3Light:[['メディシンボール回旋投げ（壁）',2,5],['トラップバーデッドリフト',2,4,'軽め'],['片脚カーフレイズ',2,12]],
    upperA:[['ベンチプレス',4,5],['チンニング（懸垂）',3,6],['DBインクラインプレス',3,10],['DBワンハンドロウ',3,10],['DBサイドレイズ',3,15]],
    upperB:[['ランドマインローテーション',3,8,'左右'],['DBショルダープレス',3,8],['ディップス',2,10],['シーテッドロウ（ケーブル）',3,10],['DBサイドレイズ',3,15]],
    legs:[['スクワット',3,5,'重すぎない'],['デッドリフト',2,5,'重すぎない'],['ブルガリアンスプリットスクワット',2,8,'片脚ずつ・中殿筋']],
    legsLight:[['スクワット',2,5,'軽め'],['ブルガリアンスプリットスクワット',2,8,'軽め']],
    chest:[['ベンチプレス',4,5],['DBインクラインプレス',2,10],['ケーブルオーバーヘッドトライセプス',2,12]],
    back:[['チンニング（懸垂）',3,8],['シーテッドロウ（ケーブル）',3,10],['インクラインDBカール',2,12]],
    shoulder:[['DBショルダープレス',3,8],['DBサイドレイズ',3,15],['フェイスプル',2,15]],
    upper:[['ベンチプレス',3,5],['チンニング（懸垂）',3,8],['DBインクラインプレス',2,10],['DBサイドレイズ',3,15],['シーテッドロウ（ケーブル）',2,10]],
  },
};
const PPL_NAME={legs3:'脚・お尻＋飛ばす力（40分）',legs3Light:'脚（軽め）',upperA:'胸・背中（40分）',upperB:'肩・腕＋回旋（40分）',chest:'胸（＋三頭）',back:'背中（＋二頭）',shoulder:'肩',legsLight:'脚（軽め）',legs:'脚・お尻',push:'PPL プッシュ（胸・肩・三頭）',pull:'PPL プル（背中・二頭）',upper:'上半身（プッシュ＋プル）'};
const CAT_OF={legs3:'legs',legs3Light:'legs',upperA:'full',upperB:'full',chest:'push',back:'pull',shoulder:'push',legsLight:'legs',legs:'legs',push:'push',pull:'pull',upper:'full'};
function pplItem(phase,day,extra){const ex=PPL[phase][day];return it('gym',PPL_NAME[day],Object.assign({cat:CAT_OF[day],ppl:day,ex,detail:ex.map(e=>`${e[0]} ${e[1]}×${e[2]}${e[3]?'（'+e[3]+'）':''}`).join('・')},extra||{}));}


function planDay(s){
  const ph=phaseOf(s);
  if(!ph)return{phase:null,items:[]};
  const dow=parse(s).getDay(); // 0日〜6土
  const mon=mondayOf(s);
  const items=[];
  const note=[];

  // ── 特別な日 ──
  if(s==='2026-11-29')return{phase:ph,items:[it('event','ラウンド本番（宝塚クラシックGC IN 7:32）',{detail:'早朝プラン：4:15起床・水 → 4:20〜4:40 軽い筋トレ（可動域の3種＋骨盤分離 片足10回＋ヒップツイスト10回＋ジーニー①、汗をかかない程度）→ 4:40〜5:00 朝ごはん → 5:05ごろ出発 → 5:30〜5:55 アコーディア・ガーデン神戸三田（52°ハーフ10球→4H 5球→ドライバー20球。最後の5球は10番のつもりでフェアウェイの真ん中を向いて1球ずつ。引っ掛けが何球出たか数えて、5球中2球以上なら12番は4H）→ 5:55出発（宝塚クラシックまでの時間は当日カーナビで確認）→ 6:30着・受付・着替え → 6:45〜7:05 アプローチ・バンカー → 7:05〜7:20 パター → 7:20 10番ティーへ。3ホールごとに補食'})]};
  if(s==='2027-01-11')return{phase:ph,items:[it('event','ラウンド本番（ぜんカントリークラブ IN 8:22）',{detail:'朝：6:15起床 → 家でスイング作りの「ほぐす」と壁ドリルを5分（汗をかかない程度） → 6:45ごろ出発（ぜんCCまでの時間は当日カーナビで確認） → 7:30ごろ着・受付・着替え → 練習（52°ハーフ→7I→4H・5H→ドライバー）とパター → 8:10 10番ティーへ。寒いので重ね着・カイロ。昼はすきやき付き。目標100切り。ランと筋トレはお休み'})]};
  if(s==='2027-01-10')return{phase:ph,items:[it('prep','ラウンド前日の調整',{detail:'ほぐし＋壁ドリルだけ。ランと脚の筋トレはお休み（打ちっぱなしを再開していれば60球まで）。お酒は控えめ。夜にヤーデージブックを1〜18番までめくっておく',routine:'genie',part:'short'})]};
  if(s==='2026-12-15')return{phase:ph,items:[it('event','ラウンド本番（有馬カンツリー倶楽部 8:42）',{detail:'朝：可動域の3種＋骨盤分離 片足10回＋ヒップツイスト10回（汗をかかない程度）。スタート前にお尻まわりを温めて動かしておく。ラウンド中はスポーツドリンクと水を少しずつ、3ホールごとに補食。目標95切り（94）'})]};
  if(s==='2026-12-14')return{phase:ph,items:[it('prep','ラウンド前日の調整',{detail:'⓪ほぐし＋骨盤分離＋ヒップツイストだけ。スクワット・デッドリフトなど脚の筋トレとランはお休み。練習場は60球まで。お酒は控えめ',routine:'genie',part:'short'})]};
  if(s==='2026-11-28')return{phase:ph,items:[it('prep','ラウンド前日の調整',{detail:'⓪ほぐし＋骨盤分離＋ヒップツイストだけ。練習場は60球まで',routine:'genie',part:'short'})]};
  if(s==='2026-11-27')return{phase:ph,items:[it('genie','ジーニー ⑤⑥ジャンプ・回旋（15分）',{routine:'genie',part:'power'}),pplItem('base','pull',{extra:'ラウンド2日前。重さは控えめ、各2セットでOK'})]};
  if(s===ROUND)return{phase:ph,items:[it('event','ラウンド本番（東条湖CC OUT 7:08）',{detail:'朝：①可動域の3種＋骨盤分離 片足10回＋ヒップツイスト 10回。3ホールごとに補食。目標100切り！'})]};
  if(s===RACE)return{phase:ph,items:[it('event','篠山マラソン',{detail:"目標3時間30分切り（4'58/km）。最初の5kmは5'05で入り、そこからイーブン。30km以降に余裕があれば上げる。テストの結果しだいで3時間40分（5'12/km）に切り替える",km:42.195})]};
  if(s==='2026-12-17')return{phase:ph,items:[it('run','10kmタイムトライアル（朝）',{km:14,detail:'アップ2km→10kmを全力の一歩手前で→ダウン2km。47分以内（1km 4\'42"）で3時間30分プランの条件①。46分以内（1km 4\'36"）なら2月のペースへ'})]};
  if(s==='2027-01-28')return{phase:ph,items:[it('run','ハーフのタイムトライアル（朝）',{km:24,detail:'アップ1.5km→21.1kmをレースのつもりで（1km 4\'52"より速く＝1時間43分以内）→ダウン1.5km。届けば2月から3時間30分のペース（1km 4\'58"）へ。補給の練習も'})]};
  if(s==='2026-10-19')return{phase:ph,items:[it('prep','ラウンド前日の調整',{detail:'⓪ほぐし＋骨盤分離＋ヒップツイストだけ。練習場は60球まで',routine:'genie',part:'short'})]};
  if(s==='2026-10-18')return{phase:ph,items:[it('off','完全OFF',{detail:'ストレッチと散歩のみ'})]};
  if(s==='2026-10-21')return{phase:ph,items:[it('off','回復日',{detail:'ラウンドの疲れを抜く。散歩とストレッチ'})]};

  if(ph.id==='golf'){
    const w=Math.min(3,Math.max(1,Math.floor(diffDays('2026-09-28',s)/7)+1));
    const day=w;
    if(dow===1){items.push(it('genie','パワールーティン（⓪→⑥）',{routine:'genie',min:60}),pplItem('golf','legs',{extra:'時間がなければ上の2種目だけ'}));}
    if(dow===2){items.push(it('goltore',`ゴルトレ Day${day}`,{routine:'y'+day,extra:w===2?'最後にDay1のケーブル2種目':''}),it('run','イージーラン',{km:5,detail:'会話できるペース '+PACE.easy}));}
    if(dow===3){items.push(it('genie','ジーニー ⓪ほぐし・②肩胸椎',{routine:'genie',part:'upper'}),pplItem('golf','push'),it('pilates','ピラティスチェア 10分'));}
    if(dow===4){items.push(it('goltore',`ゴルトレ Day${day}`,{routine:'y'+day}),it('pilates','ピラティスチェア 10分'),it('run','軽いラン',{km:3}));}
    if(dow===5){items.push(it('genie','パワールーティン（⓪→⑥）',{routine:'genie',min:60,extra:s==='2026-10-16'?'ジャンプ・VBTはこの日が最後':''}),pplItem('golf','pull',{extra:'時間がなければ上の2種目だけ'}));}
    if(dow===6){const km=s==='2026-10-17'?6:9;items.push(it('run','ロングラン',{km,detail:(s==='2026-10-17'?'ラウンド前なので短縮。':'8〜10km。')+PACE.long}),it('goltore','ゴルトレ ストレッチ 約10分',{routine:'y1',part:'stretch'}));}
    if(dow===0){items.push(it('off','完全OFF',{detail:'ストレッチと散歩のみ'}));}
    note.push('練習場は毎日OK（100球まで、脚の日は70球）');
  }

  if(ph.id==='base'){
    const P=paceAt(s);
    const wk=Math.floor(diffDays('2026-10-19',s)/7);
    const day=((wk%3)+3)%3+1;
    const late=s>='2026-11-30',later=s>='2026-12-14';
    const easy=s<'2026-11-09'?6:8;const LD=longDow(mon);const lkm=LONG[mon]!=null?LONG[mon]:8;
    const longItem=()=>it('run',LD===4?'ロング走（朝）':'ロング走',{km:lkm,detail:(LONG_NOTE[mon]?LONG_NOTE[mon]+'。':'')+P.long+(LD===4?'。水曜にずらしてもOK（その時は水木を入れ替え）':'')});
    const g3=s>='2026-12-11';const short20={extra:'時間がない日は上の3種目だけ（20分）'};
    if(dow===1){if(g3)items.push(pplItem('base','legs3',{extra:'時間がない日は上の3種目だけ（20分）。翌日はロング・関門のランを入れない'}),it('genie','ジーニー・ゴルトレ（脚の日・時間があれば）',{routine:'genie',part:'legs'}));else items.push(late?it('genie','ジーニー・ゴルトレ（脚の日）',{routine:'genie',part:'legs'}):it('genie','ジーニー ⓪〜③（30分版）',{routine:'genie',part:'short'}),pplItem('base',late?'legs':'legsOld',late?{extra:'翌日はロング・関門のランを入れない'}:{}));}
    if(dow===2&&late&&!g3)items.push(it('genie','ジーニー・ゴルトレ（胸の日）',{routine:'genie',part:'chest'}),pplItem('base','chest'));
    if(dow===2){items.push(it('run',late?'イージーラン＋流し':'イージーラン',{km:late&&s<'2026-12-07'?6:easy,detail:P.easy+(late?'。最後に100m×4本を気持ちよく速く（流し）':'')}));}
    if(dow===3){if(g3)items.push(pplItem('base','upperA',short20),it('genie','ジーニー・ゴルトレ（胸の日・時間があれば）',{routine:'genie',part:'chest'}));else items.push(late?it('genie','ジーニー・ゴルトレ（背中の日）',{routine:'genie',part:'back'}):it('genie','ジーニー ⓪ほぐし・②肩胸椎',{routine:'genie',part:'upper'}),pplItem('base',late?'back':'push'));if(later)items.push(it('run','ゆっくりジョグ',{km:5,detail:P.easy}));}
    if(dow===4){items.push(it('goltore',`ゴルトレ Day${day}`,{routine:'y'+day}));if(LD===4&&lkm)items.push(longItem());else items.push(it('run','イージーラン',{km:late?6:5,detail:P.easy}));}
    if(dow===5){if(g3)items.push(pplItem('base','upperB',short20),it('genie','ジーニー・ゴルトレ（肩の日・時間があれば）',{routine:'genie',part:'shoulder'}));else items.push(late?it('genie','ジーニー・ゴルトレ（肩の日）',{routine:'genie',part:'shoulder'}):it('genie','ジーニー ⑤⑥ジャンプ・回旋（15分）',{routine:'genie',part:'power'}),pplItem('base',late?'shoulder':'pull'));}
    if(dow===6){if(LD===6&&lkm)items.push(longItem());items.push(it('pilates','ピラティスチェア 10分'));}
    if(dow===0){if(late)items.push(it('run','イージーラン＋流し',{km:later?8:6,detail:P.easy+'。最後に100m×4本の流し'}));else items.push(it('off','完全OFF',{detail:'ストレッチと散歩のみ'}));}
  }

  if(ph.id==='marathon'){
    // フルマラソン用：火＝閾値（テンポ／1km）、木の朝＝ロング（マラソンペース入り）、日＝マラソンペース走、土は走らない
    const P=paceAt(s);
    const wk=Math.floor(diffDays('2026-12-28',s)/7);
    const taper=s>='2027-02-22';
    const race=s>='2027-03-01';
    const lkm=LONG[mon]!=null?LONG[mon]:16;
    if(dow===1){items.push(race?it('genie','ジーニー ⓪〜③（30分版）',{routine:'genie',part:'short'}):it('genie','ジーニー・ゴルトレ（脚の日・時間があれば）',{routine:'genie',part:'legs'}),(race?it('off','筋トレお休み',{detail:'レース週'}):pplItem('marathon',taper?'legs3Light':'legs3',{extra:'時間がない日は上の3種目だけ（20分）。翌日はロング・関門のランを入れない'})));}
    if(dow===2){
      if(race)items.push(it('run','刺激走',{km:6,detail:`うち3kmをマラソンペース ${P.mp}`}));
      else if(wk%2===1)items.push(it('run','1kmインターバル',{km:taper?8:10,detail:`1km×${taper?3:5}本 ${P.interval}（つなぎ400mジョグ）。アップ・ダウン込み`}));
      else items.push(it('run','テンポ走',{km:taper||s<'2027-01-11'?8:10,detail:`${taper?4:6}kmを ${P.tempo}。アップ・ダウン込み`}));
    }
    if(dow===3){if(!race)items.push(pplItem('marathon','upperA',{extra:'時間がない日は上の3種目だけ（20分）'}),it('genie','ジーニー・ゴルトレ（胸の日・時間があれば）',{routine:'genie',part:'chest'}));if(!race)items.push(it('run','イージーラン',{km:taper||s<'2027-01-11'?5:6,detail:P.easy}));}
    if(dow===4){if(race)items.push(it('run','イージーラン',{km:5,detail:P.easy}));
      else if(lkm)items.push(it('run','ロング走（朝）',{km:lkm,detail:(LONG_NOTE[mon]?LONG_NOTE[mon]+'。':'')+P.long+'。水曜にずらしてもOK'}));
      else items.push(it('run','イージーラン＋流し',{km:6,detail:P.easy+'。最後に100m×4本の流し'}));
      items.push(it('goltore','骨盤分離＋ヒップツイスト',{routine:'y2',part:'short'}));}
    if(dow===5){if(race)items.push(it('run','刺激走（朝）',{km:3,detail:'ゆっくり3km＋流し2本。あとはよく寝る'}));else items.push(pplItem('marathon','upperB',{extra:'時間がない日は上の3種目だけ（20分）'}),it('genie','ジーニー・ゴルトレ（肩の日・時間があれば）',{routine:'genie',part:'shoulder'}));}
    if(dow===6){items.push(it('off','OFF（走らない）',{detail:race?'レース前日。散歩と準備だけ':'ストレッチと散歩'}));}
    if(dow===0){
      if(taper)items.push(it('run','マラソンペース走',{km:10,detail:`うち6kmを ${P.mp}。本番の靴・補給で`}));
      else if(lkm>=26||s<'2027-01-09'||mon==='2027-01-18'||mon==='2027-01-25')items.push(it('run','回復ジョグ',{km:6,detail:'ゆっくり。脚が重ければOFF'}));
      else{const mp=s<'2027-01-23'?6:8;items.push(it('run','マラソンペース走',{km:mp+6,detail:`アップ3km→${mp}kmを ${P.mp}→ダウン3km`}));}
    }
  }

  if(ph.id==='after'){items.push(it('off','回復期',{detail:'2週間は軽めに'}));}
  return{phase:ph,items,note};
}

// ── ランは週ごとのプラン（11/30〜本番）。日ごとに決めず、その週のうちに好きな日で走る（洋平さんの指示）
//   月の目標：12月150km・1月200km。12月にハーフをレースペースで1回、1月に30km走2回、2月中旬にレースペースで36km（11/27 洋平さんの指示で32→36kmに。井上咲楽さんのベルリンの練習を参考）
const RP="4'58\"/km";
// LSD（Long Slow Distance）：距離でなく時間で決めて、話せるくらいゆっくり（アシックスのLSDガイド）。11/27 洋平さんの指示で週のロング（ペース指定なしの週）をLSDに
const LSD="7'00〜7'30/km・話しながら走れる速さ。ゆっくりでもピッチは172以上の小さい歩幅で、下りは特に小股（12/8：左ひざはLSDの時だけ。12/3はピッチ168・下り計142m）";
const RUN_WEEKS=[
  {mon:'2026-11-30',km:30,title:'12月の入り',key:[['LSD','90分（約13km）',()=>LSD],['テンポ走','8km（うち5kmを速め）',P=>P.tempo]],easy:'イージー2〜3回（5〜6km）'},
  {mon:'2026-12-07',km:33,title:'距離を伸ばす（10km本気走は12/8に6kmで中止→12/17にリベンジ）',key:[['LSD','100分（約14km）',()=>LSD]],easy:'イージー2回（5km）'}, // 12/8：10km本気走は坂と入りの速さで6kmで中止。洋平さんの希望で翌週12/17にリベンジ
  {mon:'2026-12-14',km:44,title:'10kmリベンジ（12/17）とLSD',key:[['LSD','120分（約17km）',()=>LSD],['10km本気走リベンジ（12/17木の朝）','10km（アップ2km・ダウン1kmで計13km）。目標は50分台前半（5\'00"〜5\'10"/km）\n①アップ：2kmジョグ 6\'30"〜6\'50"/km（心拍130くらいまで）\n②流し：100m×2本（1本20〜25秒＝4\'00"/kmくらいの気持ちよい速さ。全力ではない）。間は歩いて1分\n③2〜3分歩いて息を整えてからスタート\n④1〜2km：5\'10"/km（2kmで10分20秒）。心拍165まで。ここで速く入らない。12/8はここを4\'33"〜4\'42"で入って6kmで潰れた\n⑤3〜7km：5\'00"/km（5kmで25分20秒・7kmで35分20秒）。心拍172まで。上りはペースを落として心拍を守り、下りで取り返そうとしない\n⑥8〜10km：ここから上げて出し切る。残り3kmで初めてきつくなるのが正しい配分\n⑦ダウン：1kmジョグ 7\'00"/kmより遅く\n・やめる・落とす決まり：5kmまでに心拍が175を超えたら、その場でペースを10秒/km落とす。ひざの違和感が3/10を超えたら中止\n・いつものコース（12/8の記録）：2km・5kmは下り、3km（+22m）・4km（+14m）・6km（+18m）は上り。下りで速くなりすぎないこと\n・47分は「3時間30分プランに切り替える条件」で、今日の目標ではない。今の練習から出る予想は10kmで約54分なので、50分台前半なら大きな前進。きれいに配分して走り切れば、その数字から1〜2月の練習ペースが自動で決まる（今はまだ12/8の中止しかデータがない）\n・12/15にラウンド（6〜8時間立って約10km歩く）の2日後。脚が重い日は④を5\'20"/kmにして、心拍を優先する\n・ピッチは172以上（左ひざ・お皿の上の対策）\n・記録のしかた：アップ・本番10km・ダウンを**別々に**（Garminで3本に分けて）保存すると、10kmのタイムがそのまま使われる。1本にまとめると、アプリは13km全体から10kmに換算するので2分ほど遅く出る（安全側）\n・30〜60分前にバナナかゼリー＋水\n・ズームフライ6で',()=>'5\'10"→5\'00"→上げる'],],easy:'イージー3回（5km）。12/16はラウンドの翌日だが走る日（洋平さん 12/14）：30分ジョグ＋流し100m×3本で、脚を目覚めさせてから12/17の本気走へ'}, // 12/8の中止を受けて、マラソンペース走の代わりに10km本気走（洋平さんの希望 12/8）
  {mon:'2026-12-21',km:50,title:'★ハーフをレースペースで（週50km：洋平さん 12/17）',key:[['ハーフ走（12/23水の夜か24木の朝）','21.1kmを マラソンペースで（最後まで同じ速さで保てることが目的。4\'58"/kmは3時間30分プランに切り替える条件で、今日の目標ではない）',P=>P.mp]],easy:'イージー4回（6〜8km）＋流し。ハーフの2日前からは軽く',star:'half'},
  {mon:'2026-12-28',km:50,title:'年末も週50km（洋平さん 12/17）',key:[['LSD','130分（約18km）',()=>LSD]],easy:'イージー4回（7〜8km）。ひざの違和感が4以上なら量を落とす'},
  {mon:'2027-01-04',km:54,title:'★30km走①',key:[['30km走（1/6水の夜か7木の朝）','30km。ゆっくり入り、最後の5kmだけマラソンペース。本番のズームフライ6で、ジェルも本番と同じに',P=>`前半 ${P.long}／最後の5km ${P.mp}`],['テンポ走','8km（うち6km）',P=>P.tempo]],easy:'イージー3回（6km）。3日前から軽く',star:'30a'},
  {mon:'2027-01-11',km:52,title:'スピードとロング',key:[['ロング','24km（最後の10kmをマラソンペース）',P=>`前半 ${P.long}／最後の10km ${P.mp}`],['1kmインターバル','12km（1km×7本）',P=>P.interval]],easy:'イージー3回（6〜7km）'},
  {mon:'2027-01-18',km:56,title:'★30km走②',key:[['30km走（1/20水の夜か21木の朝）','30km。最後の10kmをマラソンペース。ズームフライ6で',P=>`前半 ${P.long}／最後の10km ${P.mp}`],['テンポ走','8km（うち5km）',P=>P.tempo]],easy:'イージー3回（6〜7km）。3日前から軽く',star:'30b'},
  {mon:'2027-01-25',km:56,title:'1月の仕上げ',key:[['ロング','24km（うち12kmを マラソンペース）',P=>P.mp],['マラソンペース走','14km（うち8kmを マラソンペース）',P=>P.mp]],easy:'イージー3回（6〜7km）'},
  {mon:'2027-02-01',km:46,title:'疲れを抜きつつ（回復週）',key:[['LSD','120分（約17km）',()=>LSD],['テンポ走','12km（うち8km）',P=>P.tempo]],easy:'イージー3回（6〜7km）'},
  {mon:'2027-02-08',km:58,title:'★30kmの壁の練習',key:[['30kmの壁の練習（2/10水の夜か2/11木・祝の朝）','32km。はじめの20kmはLSDより少し速いくらいで入り、残り12kmを マラソンペース。脚が減った状態からレースペースに上げるのが目的で、30km過ぎのきつさをここで一度ぜんぶ味わっておく。靴（ズームフライ6）・給水・ジェル（30分ごと）は本番と同じに。途中でレースペースを保てなくなったら、そこでやめて歩かずジョグで帰る',P=>P.mp]],easy:'イージー4回（6〜7km）。2日前からは軽く',star:'wall30'},
  {mon:'2027-02-15',km:42,title:'回復してから最後のロング',key:[['ロング','18km（最後の5kmをマラソンペース）',P=>`前半 ${P.long}／最後の5km ${P.mp}`],['1kmインターバル','8km（1km×4本）',P=>P.interval]],easy:'イージー3回（6km）'},
  {mon:'2027-02-22',km:32,title:'調整（テーパー）',key:[['マラソンペース走','12km（うち6kmを マラソンペース）',P=>P.mp],['LSD','90分（約13km）',()=>LSD]],easy:'イージー2回（4〜5km）'},
  {mon:'2027-03-01',km:14,title:'レース週',key:[['刺激走','6km（うち3kmを マラソンペース）',P=>P.mp]],easy:'あとは3〜5kmのジョグだけ。前日は散歩',star:'race'},
];
// ── 3時間30分切りプラン（12/3 洋平さんの指示「3時間半切りたい。うまくいってきたら3時間半のプランに差し替え」）
//   切り替えの条件（どちらも走った記録から自動で判定）：①12/7〜20の10km本気走が47分以内（12/8は6kmで中止→12/17リベンジ） ②12/14〜31にハーフ（21km以上）を平均4'58"/km以内
//   2つそろったら、次の月曜からの週（1/4〜）をこの表に差し替える。中身：週の距離を約15%増やし（ピーク62km）、レースペースで走る距離を増やす
//   （ファッツィンガー：フルの目標が上がるほど週の距離とマラソンペースの距離を増やす。ハンソンズ：マラソンペース走を少しずつ16kmまで）。
//   急に増やしすぎない決まり（直近4週の平均×1.3）・疲れの判定はそのまま効くので、体が追いつかない週は自動で減る。
// 3時間30分プラン：12/14に本体を「週5日・50〜58km」に上げた（洋平さんの決定(A)）ので、ここは距離をさらに増やすのではなく
// レースペースで走る距離を増やす形にした（コーチの指摘：3:30に届く道は「量を増やす」か「練習のペースを上げる」の二択で、量は本体で取った）
const SUB330_WEEKS={
  '2027-01-04':{km:56,key:[['30km走（1/6水の夜か7木の朝）','30km。ゆっくり入り、最後の10kmを '+RP+'。本番のズームフライ6で、ジェルも本番と同じに',()=>RP],['テンポ走','10km（うち7km）',P=>P.tempo]],easy:'イージー3回（6km）。3日前から軽く'},
  '2027-01-11':{km:54,key:[['ロング','24km（最後の14kmをマラソンペース）',()=>RP],['1kmインターバル','12km（1km×8本）',P=>P.interval]],easy:'イージー3回（6〜7km）'},
  '2027-01-18':{km:58,key:[['30km走（1/20水の夜か21木の朝）','30km。最後の14kmを '+RP+'。ズームフライ6で',()=>RP],['テンポ走','10km（うち7km）',P=>P.tempo]],easy:'イージー3回（6〜7km）。3日前から軽く'},
  '2027-01-25':{km:58,key:[['ロング','26km（うち16kmを '+RP+'）',()=>RP],['マラソンペース走','16km（うち12kmを '+RP+'）',()=>RP]],easy:'イージー3回（6〜7km）'},
  '2027-02-01':{km:48,key:[['LSD','120分（約17km）',()=>LSD],['テンポ走','12km（うち9km）',P=>P.tempo]],easy:'イージー3回（6〜7km）'},
  '2027-02-08':{km:60,key:[['30kmの壁の練習（2/10水の夜か2/11木・祝の朝）','32km。はじめの16kmはLSDより少し速いくらいで入り、残り16kmを '+RP+'。脚が減った状態からレースペースに上げるのが目的。靴（ズームフライ6）・給水・ジェル（30分ごと）は本番と同じに',()=>RP]],easy:'イージー4回（6〜7km）。2日前からは軽く'},
  '2027-02-15':{km:44,key:[['ロング','20km（最後の8kmを '+RP+'）',()=>RP],['1kmインターバル','9km（1km×5本）',P=>P.interval]],easy:'イージー3回（6km）'},
  '2027-02-22':{km:32,key:[['マラソンペース走','14km（うち8kmを '+RP+'）',()=>RP],['LSD','90分（約13km）',()=>LSD]],easy:'イージー2回（4〜5km）'},
};
const SUB330_TEN=2820,SUB330_RP=298;
const S330C={};function sub330Status(R){R=R||window.RUN_RECS||[];const ck=R.filter(r=>r.runDist>0&&r.date>='2026-12-07'&&r.date<='2026-12-31').map(r=>r.date+':'+r.runDist+':'+r.runTime).sort().join(','); /* 12/14 評価：件数と日付だけだと、タイムを直しても古い判定が返っていた */ if(S330C[ck])return S330C[ck];return S330C[ck]=sub330Calc(R);}
function sub330Calc(R){R=R.filter(r=>r.runDist>0&&r.runTime>0);
  const ten=R.filter(r=>r.date>='2026-12-07'&&r.date<='2026-12-20'&&r.runDist>=9.5).map(r=>({r,t:r.runTime*Math.pow(10/r.runDist,1.06)})).sort((a,b)=>a.t-b.t)[0]||null;
  const half=R.filter(r=>r.date>='2026-12-14'&&r.date<='2026-12-31'&&r.runDist>=21).sort((a,b)=>a.runTime/a.runDist-b.runTime/b.runDist)[0]||null;
  const okTen=!!ten&&ten.t<=SUB330_TEN,okHalf=!!half&&half.runTime/half.runDist<=SUB330_RP;
  const on=okTen&&okHalf;const from=on?mondayOf(addDays([ten.r.date,half.date].sort().pop(),7)):null;
  return {on,from,ten,half,okTen,okHalf};}
const weekAt=(w,R)=>{const st=sub330Status(R);const o=st.on&&w.mon>=st.from&&SUB330_WEEKS[w.mon];return o?{...w,...o,title:w.title+'（3時間30分プラン）',sub330:true,base:w}:w;};
const runWeeks=R=>RUN_WEEKS.map(w=>weekAt(w,R));
const runWeek=(s,R)=>{const w=RUN_WEEKS.find(w=>w.mon===mondayOf(s));return w?weekAt(w,R):null;}; /* 12/15 評価：差し替えだけ window.RUN_RECS を見ていた */
const weekText=w=>{const P=paceAt(w.mon);return w.key.map(k=>`${k[0]} ${k[1]}（${k[2](P)}）`).join('／')+'／'+w.easy+`（${P.easy}）`;};
/* 12/17 洋平さん：親知らずの抜歯（下の歯・切開あり）で「2〜3日は激しい運動をしない」と言われた。
   この日はランも筋トレも置かない（週のメニューの組み直し・達成率の判定でも外す）。12/20はEXTRA_RUNの様子見ジョグだけ */
const REST_PIN={'2026-12-18':'抜歯のあと（2〜3日は激しい運動なし）','2026-12-19':'抜歯のあと（2〜3日は激しい運動なし）','2026-12-20':'抜歯のあと3日目（様子見のジョグだけ）'};
function planFor0(s){const p=planDay(s);const w=runWeek(s);if(!w||s===RACE||!p.phase)return p;
  const items=p.items.filter(i=>i.kind!=='run'&&!(i.kind==='off'&&/走らない|OFF/.test(i.label))&&!(REST_PIN[s]&&/gym|genie|goltore|pilates/.test(i.kind)));
  // 靴（12/1 洋平さん：ペースが速い練習はズームフライ6）。最初の2週は慣らし（Tenforde医師：短いテンポ走から長い距離へ少しずつ）
  const shoe=shoeNote(w);
  const sc=weekSchedule(w.mon,window.RUN_RECS||[],today());const dd=sc&&sc.days.find(x=>x.d===s);
  if(dd&&dd.plan.length)dd.plan.forEach(r=>items.push(it('run',r.name,{km:r.km,detail:r.detail,extra:'👟 '+r.shoe+(r.cut?'（今週は量を調整）':'')})));
  else if(dd&&!dd.done.length)items.push(it('off','ランはお休み',{detail:REST_PIN[s]?REST_PIN[s]+'。筋トレ・ジムもお休み。歩く・ほぐし・パターはOK':dd.blocked?'ゴルフの日・前日':'今週のメニューはほかの日'}));
  return {...p,items};}


// 12/13 洋平さん：しゃがむ検査（腕を上げて深くしゃがむ）が引っかかった→前傾が起きる・骨盤が前に出る対策として毎日6分（TPI・FMS）。特別な日も含めて毎日出す
function planFor(s){const r=planFor0(s);if(s<'2026-12-13'||s===RACE)return r;const H=[(s>='2026-12-15'?it('mob','家でスイング作り（17分）',{detail:'【はじめに 30秒】棒を頭上に持って立ち、腕が耳の横まで来るかを鏡で見る（最後にもう一度見て比べる）\n【① ほぐす 3分】\n①フォームローラーを背中の上（肩甲骨の間〜下）に横に置き、ゆっくり転がす 60秒\n②横向きで脇の下（広背筋）にローラーを当てて転がす 左右45秒\n【② 動かす 5分】\n③胸の背骨を反らす：ローラーを肩甲骨の下に置いて仰向けになり、両手を頭の後ろか上にのばす。肋骨を締めたまま胸を広げて戻す 5回×3か所（少しずつ上へ）\n④広背筋：四つ這いから手を前にすべらせ、お尻をかかとへ引く 30秒×2（ひじを椅子に乗せてもよい）\n⑤オープンブック：横向きで両ひざを曲げ、上の腕を大きく後ろへ開く 左右8回\n【③ 目覚めさせる 3分】\n⑥うつ伏せで腕をY字・T字に。親指を天井へ向け、肩甲骨を下げて寄せて持ち上げる 各10回\n⑦壁に背中・頭・お尻をつけ、ひじと手の甲を壁につけたまま腕を上げ下げ 10回（腰を反らさない）\n【④ つなげる 3分】\n⑧柱につかまって深くしゃがむ 30秒×2（かかとをつけて・胸を張る）\n⑨棒を頭上に持ち、ゆっくりしゃがむ 5回（下で2秒止まる。前に倒れる時は壁の前で）\n【⑤ スイング 1分】\n⑩壁ドリル：お尻を壁につけて構え、腕は胸の前で組む。右のお尻→左のお尻を壁につけて回す 10回\n【⑥ テンポ 2分】\n⑪逆さ素振り：ドライバーを逆さに持ち（ヘッドの近くを握る）、ヒュンと鳴る位置を聞く 10回。ボールより左（先）で鳴ればOK、右（手前）で鳴るのはヘッドを早く放している。握りはやわらかく、息を吐きながら上げる（佐伯三貴プロ）。振り上げはゆっくりにしない。下ろしてから振り抜くまでを「1」で\n※外か天井の高い所で。家の中ではやわらかい素振り棒でもよい',extra:'ほぐす→動かす→目覚めさせる→つなげる→スイングの順（NASM・TPIのやり方）。週3〜4回以上・4〜7週が目安。2週ごとに体のチェックの写真を撮り直す',vids:[['① 背中の上を転がす','wHGciG8uUL4',11],['② 脇の下（広背筋）を転がす','abUi5p02-7I',40],['③ 胸の背骨を反らす（伊勢崎スポーツ整形外科）','kTUZ1sTFH8o',0],['④ 広背筋を伸ばす','CKgXWE-5GXM',9],['⑤ オープンブック','YCIjmJkHOmo',8],['⑥ うつ伏せY・T','3OU6nUVI-P4',5],['⑦ 壁で腕の上げ下げ','y5MKGwAk32o',10],['⑧ しゃがめるようになる','FkqIvm3u9iA',210],['⑨ 棒を頭上にしゃがむ','dCJ2wsEYF8Q',9],['⑩ 壁ドリル（諸見里しのぶ）','_dxeWHfElas',47],['⑪ 逆さ素振りで音の位置（佐伯三貴プロ）','1dLGJkBAZ90',317]]}):it('mob','しゃがみの可動域（6分）',{detail:'①足首：壁から足先10cm、かかとをつけたまま、ひざを壁に当てる 左右30秒×2（届かなければ足を近づける。10cmで届くのが目安）\n②90/90：座って両ひざを90°に曲げ、ひざを左右にパタンと倒す 10往復（背すじは立てたまま）\n③深くしゃがんで止まる：柱かドアの枠につかまり、かかとを床につけたまま30秒×3（胸を張る・ひざはつま先の向き）',extra:'2週ごとに腕を上げてしゃがむ検査をやり直す。打つ前のウォームアップにも'}))];if(s>='2026-12-15'&&s<='2027-02-22')H.push(homeGolf(s));if(EXTRA_RUN[s])H.unshift(it('run',EXTRA_RUN[s][0],{km:EXTRA_RUN[s][1],detail:EXTRA_RUN[s][2]}));return {...r,items:[...(r.items||[]).filter(i=>!(EXTRA_RUN[s]&&i.kind==='off'&&i.label==='ランはお休み')),...H]};}
/* 12/16 洋平さん「夜また1.5kmだけスロージョギング入れる」：洋平さんが足した日の追加ラン */
const EXTRA_RUN={'2026-12-20':['様子見のゆっくりジョグ（できれば）',4,"出血・腫れ・ズキズキが落ち着いていたら、30分以内（4kmまで）・会話できるゆっくり（7'00\"/km より遅くてOK）・心拍140以下。血の味がする・ズキズキしたら歩いて中止。不安なら休みでOK（LSDは今週はなし）"],'2026-12-16':['夜のスロージョグ（追加）',1.5,"1.5kmだけ、話せるくらいのゆっくり（7'00\"/km より遅くてOK）。明日の10km本気走の前なので、速くしない・流しも入れない。ピッチ172以上で"]};
function homeGolf(s){const w=new Date(s+'T00:00:00').getDay();const ph=s<='2026-12-28'?'第1期（〜12/28）：体を開く':s<='2027-01-25'?'第2期（〜1/25）：新しい動きを覚える':'第3期（〜2/22）：スイングに落とし込む';
if(w===2||w===4||w===6)return it('chip','家でアプローチ（10分）',{detail:'用意：スポンジボールかやわらかい練習ボール、じゅうたんかマット、タオル1枚（家具・窓に向けて打たない）\n【① 構え 1分】足幅をせまく、左足に体重を6〜7割。ボールは真ん中、手元は左ももの前。最後まで左足に乗ったまま\n【② タオルドリル 4分】ボールの8〜10cm後ろにタオルを置き、タオルに触れずにボールだけ打つ 10球×2。何球触れずに打てたか数える（触れる＝体重が右に残る・すくい打ち）\n【③ 前傾のまま背中で回す 3分】左ひざを動かさず、構えた前傾の角度のまま胸と背中で回して打つ。手首で上げようとしない（ボールはクラブのロフトが上げる）\n【④ 1y・3y・5y 打ち分け 2分】いちばん小さい振り（1y）から。ゆるまずに振り幅だけで距離を変える',extra:ph+'。目安：タオル 10球中7（12/28）→8（1/25）',vids:[['①② 左足体重でトップを防ぐ（宮下芳雄プロ）','E1437wg-d0k',60],['③ ザックリ・トップしないアプローチ（河本結プロ）','2dCbQdufkHI',52],['④ スポンジボールで1ヤードから（マーク金井）','ac36QOfF_0U',172]]});
return it('putt','家でパター（10分）',{detail:'用意：パター、ボール3〜5個、ティー2本（ペンでもよい）、じゅうたんかパターマット\n【① 芯で打つ 3分】ボールの5cm後ろにティー（ペン）を置き、触れないように打つ 10球。ヘッドが少し上がりながら当たり、上下の芯に当たる\n【② 1mをティーに当てる 4分】1m先にティーを立てて当てる。強さは当たって10〜15cm先で止まるくらい（ジャストタッチ）。10球×2、何球当たったか数える\n【③ 毎回ちがう距離 3分】50cm→2m→1m…と、同じ距離を2回続けて打たない。止まった所から次を打つ 10球。目標の30cm以内に何球止まったか数える',extra:ph+'。目安：② 10球中7（12/28）→8（1/25）',vids:[['① 芯で打つ（ティーを後ろに・MIURA CLUB）','JpSybluXawI',85],['② 1mをティーに当てる（南秀樹プロ）','NfbfSHR8p_Q',67],['③ 毎回ちがう距離で打つ（マーク金井）','B8RklFU3NuI',165]]});}

// ── 週プランを毎日のメニューにする（12/3 洋平さんの指示）。走った記録（距離・ペース・心拍）を見て、残りの日を毎回組み直し、
//   前の週の達成率・心拍・急な増え方から、その週の量を自動で調整する。
//   決まりごと：月＝脚の日でランなし／脚の翌日（火）はロング・関門を入れない／関門は木の朝（水の夜でもOK）／ポイント練習の翌日はポイントを入れない／ゴルフの日と前日は走らない
const DOW_JA='月火水木金土日';
const secPace=s=>{const m=String(s).match(/(\d+)'(\d+)/);return m?+m[1]*60+ +m[2]:0;};
const EASY_SLOW=360; // 6'00"/kmより遅いランをイージーとして見る
function keyInfo(k){const name=k[0],desc=k[1];let km=+((desc.match(/約?(\d+(?:\.\d+)?)km/)||[])[1]||0);const ud=desc.match(/アップ(\d+)km・ダウン(\d+)km/);if(ud)km+= +ud[1]+ +ud[2];
  const min=+((desc.match(/(\d+)分/)||[])[1]||0);
  const gate=/水の夜|木の朝|木・祝|本気走|30km走|ハーフ|レースペース走/.test(name);const lsd=!gate&&/LSD|ロング/.test(name);
  return {name:name.replace(/（.*?）/g,''),desc,km,min,type:gate?'gate':lsd?'long':'q',pace:k[2]};}
function easyInfo(w){const c=w.easy.match(/(\d)(?:〜(\d))?回/);const k=w.easy.match(/（(\d+)(?:〜(\d+))?km）/);return {n:c?+(c[2]||c[1]):2,km:k?(+k[1]+ +(k[2]||k[1]))/2:5};}
const runsIn=(R,a,b)=>R.filter(r=>r.date>=a&&r.date<=b);
const sumKm=R=>R.reduce((s,r)=>s+(+r.runDist||0),0);
const avgHr=R=>{const H=R.filter(r=>r.runHr>0);return H.length?H.reduce((s,r)=>s+ +r.runHr,0)/H.length:0;};
const rPace=r=>r.runDist>0?r.runTime/r.runDist:0;
function weekTarget(mon,R){const w=runWeek(mon,R);return w?w.km:plannedKm(mon,addDays(mon,6));}
// 前の週の結果から、この週の量を決める
// 量の決め方（プロの決まり）：
//  ・達成率（ファッツィンガー）：予定の90%以上できていれば順調→予定どおり。75〜90%→先週と同じ量で足固め。75%未満→先週の実績の1.1倍まで戻す
//  ・急な増え方（ギャベット）：今週の量は直近4週の平均×1.3まで（1.5倍を超えるとケガが増える）
//  ・疲れ：ゆっくりランの「心拍1拍あたりに進む距離」が直近4週より5%以上落ちた、または心拍が+5以上→量を1割減らし、テンポ走などはお休み
const ef=r=>r.runHr>0&&r.runTime>0?(r.runDist*1000/(r.runTime/60))/r.runHr:0;
const avgOf=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
/* 12/17 洋平さん「来週も50走る」：急な増え方の上限（4週平均×1.3）を、洋平さんが決めた週だけ外す。ひざ・疲れのブレーキは残す */
const KM_FORCE={'2026-12-14':1,'2026-12-21':1,'2026-12-28':1};
function weekAdjust(mon,R,t){
  t=t||today();const w=runWeek(mon,R);const base=w?w.km:weekTarget(mon,R);const pm=addDays(mon,-7),pe=addDays(mon,-1);const notes=[];
  if(pm>t||!R.length)return {target:base,base,factor:1,notes:['先週の結果が出たら調整します'],comp:null,tired:false,longCap:150};
  const live=pe>t;const prevSc=live?weekSchedule(pm,R,t):null;
  const prevTarget=prevSc?prevSc.target:weekTarget(pm,R);const pR=runsIn(R,pm,pe);let done=sumKm(pR);
  if(live)done+=prevSc.days.filter(d=>d.d>=t&&!(d.d===t&&d.done.length)).reduce((a,d)=>a+d.plan.reduce((b,p)=>b+p.km,0),0);
  let target=base;const comp=prevTarget?done/prevTarget:1;const lab=live?'今週の見込み（残りを予定どおり走った場合）':'先週の達成率';
  const excused=Object.keys(REST_PIN).some(d=>d>=pm&&d<=pe);
  if(excused&&comp<0.9)notes.push(`${lab} ${Math.round(comp*100)}%（抜歯でお休みした週なので、達成率では減らさない）`);
  else if(runWeek(pm,R)&&prevTarget){
    if(comp>=0.9)notes.push(`${lab} ${Math.round(comp*100)}%（${km1(done)} / ${Math.round(prevTarget)}km）→ 90%以上で順調。予定どおり`);
    else if(comp>=0.75){target=Math.min(base,prevTarget);notes.push(`${lab} ${Math.round(comp*100)}% → 75〜90%なので、先週と同じ量（${Math.round(target)}km）で足固め`);}
    else{target=Math.min(base,Math.round(Math.max(done*1.1,prevTarget*0.85)));notes.push(`${lab} ${Math.round(comp*100)}% → 75%未満なので、実績の1.1倍（${Math.round(target)}km）まで戻す`);}}
  // 急な増え方（直近4週の平均×1.3まで）
  const wk=[0,1,2,3].map(i=>{const m=addDays(pm,-7*i);return i===0?done:sumKm(runsIn(R,m,addDays(m,6)));});const chronic=avgOf(wk);
  if(chronic>0){const cap=Math.round(chronic*1.3);if(target>cap&&KM_FORCE[mon]){notes.push(`直近4週の平均${km1(chronic)}km×1.3＝${cap}kmを超えるが、洋平さんの決定で${Math.round(target)}km（ひざ・疲れのブレーキはそのまま効く）`);}else if(target>cap){notes.push(`直近4週の平均${km1(chronic)}km×1.3＝${cap}kmまで（急に増やすとケガが増えるため。予定は${Math.round(target)}km）`);target=cap;}
    else notes.push(`直近4週の平均${km1(chronic)}km → 今週${Math.round(target)}kmは増やしすぎではない（平均の${(target/chronic).toFixed(2)}倍。1.3倍まで）`);}
  // 疲れ（ゆっくりランの効率と心拍）
  /* 12/15 評価：線が6'00"/km 固定だと、1月からイージーの指定が5'55〜6'30になった時に材料が足りなくなり、
     いちばん危ない増量期に疲れのブレーキが黙って外れていた。指定イージーの遅い側−20秒を線にする */
  let tired=false;const slowLine=(()=>{const m=String(paceAt(mon,R).easy).match(/\d+'\d+/g);return m?secPace(m[0])-20:EASY_SLOW;})();
  const eNow=pR.filter(r=>rPace(r)>=slowLine&&r.runHr>0),eBase=runsIn(R,addDays(mon,-48),addDays(mon,-8)).filter(r=>rPace(r)>=slowLine&&r.runHr>0);
  if(eNow.length&&eBase.length>=2){const e1=avgOf(eNow.map(ef)),e0=avgOf(eBase.map(ef)),h1=avgHr(eNow),h0=avgHr(eBase);const de=(e1/e0-1)*100,dh=h1-h0;
    if(de<=-5||dh>=5){tired=true;target=Math.round(target*0.9);notes.push(`ゆっくりランの効率が${de.toFixed(0)}%・心拍${dh>=0?'+':''}${Math.round(dh)} → 疲れが残っているので量を1割減らし、テンポ走などはお休み`);}
    else notes.push(`ゆっくりランの効率${de>=0?'+':''}${de.toFixed(0)}%・心拍${dh>=0?'+':''}${Math.round(dh)}（直近6週と比べて）→ 疲れなし`);}
  /* ひざの違和感（「今日」のページで入れた0〜10）。洋平さんの決定「距離は下げない。代わりに違和感3/10以下・
     翌朝に悪化なしを守る（超えたら量を減らす）」の、減らす側。Rio 2015：腱の痛みは4/10を超えたら負荷を下げる */
  const knee=(()=>{try{if(typeof localStorage==='undefined')return [];
    return [...Array(14)].map((_,i)=>{const d=addDays(t,-i);const v=localStorage.getItem('knee:'+d);return v==null?null:{d,v:+v};}).filter(Boolean);}catch(e){return [];}})();
  const k7=knee.filter(x=>x.d>addDays(t,-7)),hi=k7.filter(x=>x.v>=4);
  /* 12/15 評価：入力のない日が詰められていたので、飛び飛びの3日でも「続けて」になっていた。日付を1日ずつたどる */
  const kmap={};knee.forEach(x=>kmap[x.d]=x.v);
  const run3=(()=>{let n=0;for(let i=0;i<14;i++){const v=kmap[addDays(t,-i)];
    if(v==null){if(i===0&&n===0)continue;break;}
    if(v>=4)n++;else break;}return n;})();
  let kneeStop=false;
  if(run3>=3){target=Math.round(target*0.7);tired=true;kneeStop=true;notes.push(`ひざの違和感が ${run3}日続けて4以上 → 長い1本を短く切り上げ、量を3割減らします（洋平さんの決まり「違和感が3/10を超えたら量を減らす」）`);}
  else if(hi.length>=2){target=Math.round(target*0.8);notes.push(`ひざの違和感が7日で ${hi.length}回 4以上 → 量を2割減らし、下りのあるLSDは平らなイージーに`);}
  else if(k7.length)notes.push(`ひざの違和感は7日で最大 ${Math.max(...k7.map(x=>x.v))}/10 → 3以下なので予定どおり`);
  // ロング走の上限：直近3週で一番長かったラン＋20分、最大180分（ダニエルズ）
  /* 12/15 評価：関門（30km走・ハーフ）が上限をすり抜けていたので、30km級も通す。上限は180分まで広げ、
     「直近3週の一番長いラン＋20分」は残す（1回の長さが腱の痛みを決めるため） */
  const lastLong=Math.max(0,...runsIn(R,addDays(mon,-21),pe).map(r=>r.runTime/60));const longCap=Math.min(180,lastLong?Math.round(lastLong/5)*5+20:150);
  return {target:Math.round(target),base,factor:target/base,notes,comp,tired,kneeStop,longCap,lastKm:Math.max(0,...runsIn(R,addDays(mon,-21),pe).map(r=>r.runDist))};}
const km1=x=>Math.round(x*10)/10;
// ポイント練習の量（ダニエルズの上限）：テンポ走の速い部分は週の10%まで（最低20分＝4km）、インターバルは8%・10kmまで、ロングは上の上限まで
function sizeKey(k,adj,P){
  /* 12/15 評価：関門は longCap も疲れ判定もすり抜けていた。距離は洋平さんの決定なので変えないが、
     直近3週の最長から離れすぎている時は、画面で先に知らせる（ギャベットは週の量、腱は1回の長さ） */
  /* 12/15 評価：ひざで量を減らすと、消えるのは短いジョグばかりで30km走が残っていた。腱を痛めるのは長い1本なので、まずそこを短くする */
  if(k.type==='gate'){
    if(adj.kneeStop&&k.km>=20){const km=Math.min(k.km,12);return {...k,km,desc:`${km}kmまでで切り上げ（ひざの違和感が3日続いたため）。痛みが3/10を超えたらそこでやめて、歩かずジョグで帰る`,cut:true,warn:'ひざが落ち着いたら、同じ練習を来週にずらします'};}
    if(k.km>=20){const lastKm=adj.lastKm||adj.longCap/7.25;if(k.km>lastKm*1.25)return {...k,warn:`いちばん長いランから ${Math.round(k.km/Math.max(1,lastKm)*100-100)}% 増えます。前半をいつものLSDより遅く入って、歩かず終えることを最優先に`};}
    return k;}
  const T=adj.target;let o={...k};
  if(k.type==='long'){if(k.min){const min=Math.min(k.min,adj.longCap,adj.tired?Math.round(k.min*0.9/5)*5:k.min);if(min!==k.min){o.min=min;o.km=Math.round(min/7.25);o.desc=`${min}分（約${o.km}km）`;o.cut=true;o.why=min===adj.longCap&&min<k.min?`直近3週の一番長いラン＋20分まで`:'疲れがあるので1割短く';}}
    else{const km=adj.tired?Math.round(k.km*0.9):k.km;if(km!==k.km){o.km=km;o.desc=k.desc.replace(/^\d+km/,km+'km');o.cut=true;}}return o;}
  if(adj.tired&&/テンポ|インターバル|マラソンペース/.test(k.name)){return {...k,name:'イージーラン（疲れているので'+k.name+'はお休み）',type:'easy',km:Math.min(8,Math.max(5,Math.round(T*0.15))),desc:'ゆっくり',pace:()=>P.easy,cut:true};}
  let m=k.desc.match(/^(\d+)km（うち(\d+)km/);
  if(m&&/テンポ/.test(k.name)){const fast=Math.min(+m[2],Math.max(4,Math.round(T*0.1)));if(fast!==+m[2]){o.km=fast+3;o.desc=`${fast+3}km（うち${fast}kmを速め）`;o.cut=true;o.why='速い部分は週の10%まで';}return o;}
  m=k.desc.match(/^(\d+)km（1km×(\d+)本）/);
  if(m){const reps=Math.min(+m[2],Math.max(3,Math.floor(T*0.08)));if(reps!==+m[2]){o.km=reps+4;o.desc=`${reps+4}km（1km×${reps}本）`;o.cut=true;o.why='速い部分は週の8%まで';}return o;}
  return o;}
const r5=x=>Math.round(x*2)/2;
const SCHED_CACHE={};
// 洋平さんが決めた日（12/7「明日10キロ本気走、木曜LSD」）：その週はこの日にそのポイント練習を置く（火曜の制限・間隔より優先）
const KEY_PIN={'2026-12-08':'gate','2026-12-10':'long','2026-12-17':'gate','2027-03-04':'q'}; /* 12/14 評価：刺激走はレースの3日前（3/4木）に固定。前は本番5日前に押し出されていた */
function weekSchedule(mon,R,t){
  R=(R||[]).filter(r=>r.runDist>0);t=t||today();
  /* 12/15 評価：件数と合計kmだけだと、タイムを直しても古いメニューが返っていた（sub330Status と同じ穴） */
  /* 12/15 評価：ひざの点数がキーに入らず、入れても今週のメニューが変わらなかった */
  const kk=(()=>{try{if(typeof localStorage==='undefined')return '';return [...Array(14)].map((_,i)=>localStorage.getItem('knee:'+addDays(t,-i))||'').join('.');}catch(e){return '';}})();
  const key=mon+'|'+t+'|'+kk+'|'+R.map(r=>r.date+':'+r.runDist+':'+r.runTime+':'+(r.runHr||0)).join(',');if(SCHED_CACHE[key])return SCHED_CACHE[key];
  const w=runWeek(mon,R);if(!w)return null;
  const adj=weekAdjust(mon,R,t);
  const P=paceAt(mon,R);const days=[...Array(7)].map((_,i)=>addDays(mon,i)); /* 12/15 評価：ペースだけグローバルを見ていた */
  const keys=w.key.map(keyInfo).map(k=>sizeKey(k,adj,P));
  const target=adj.target;
  const blocked=d=>{const p=planDay(d);return !!REST_PIN[d]||d===RACE||d===addDays(RACE,-1)||p.items.some(i=>i.kind==='event'||i.kind==='prep');}; // 12/14 評価：本番の前日にもランを置かない
  const di=d=>days.indexOf(d);
  // 理想の日：関門→木、ロング→関門がある週は日・ない週は木、そのほかのポイント→空いている日（日→土）
  const hasGate=keys.some(k=>k.type==='gate');
  keys.forEach(k=>{k.ideal=k.type==='gate'?3:k.type==='long'?(hasGate?6:3):-1;});
  keys.filter(k=>k.ideal<0).forEach(k=>{k.ideal=[6,5,1].find(i=>!keys.some(o=>o.ideal===i))??6;});
  // 走った記録をポイント練習に当てる（どの日に走ってもOK）
  const wR=runsIn(R,mon,t).slice().sort((a,b)=>a.date<b.date?-1:1);const used=new Set();
  const byType=x=>x.type==='gate'?0:x.type==='long'?1:2; // 12/14 評価：本気走（関門）から先に当てる。LSDが先だと13kmの本気走をLSDに数えていた
  [...keys].sort((a,b)=>byType(a)-byType(b)).forEach(k=>{const pm=String(k.pace(P)).match(/\d+'\d+/g);const lim=pm?secPace(pm[pm.length-1])+20:EASY_SLOW;const r=wR.find(r=>!used.has(r)&&(k.type==='gate'?(r.runDist>=k.km*(k.km>=20?0.9:0.8)&&r.runTime>0&&rPace(r)<=lim+20):k.type==='long'?r.runDist>=k.km*0.7:(r.runDist>=k.km*0.6&&rPace(r)<=lim)));if(r){used.add(r);k.done=r;/* 12/17：同じ日のアップ・ダウン（4km未満）は、そのポイント練習の一部（イージー1回に数えない） */wR.filter(x=>x!==r&&x.date===r.date&&x.runDist<4).forEach(x=>used.add(x));return;}
    /* 12/10 洋平さん：LSDを朝夕のジョグに分けた日は、同じ日の合計で「やった」にする（週の量を増やしすぎないため） */
    if(k.type==='long'){const byDay={};wR.filter(x=>!used.has(x)).forEach(x=>{(byDay[x.date]=byDay[x.date]||[]).push(x);});
      const d=Object.keys(byDay).find(d=>byDay[d].length>1&&byDay[d].reduce((a,x)=>a+x.runDist,0)>=k.km*0.7);
      if(d){byDay[d].forEach(x=>used.add(x));k.done=byDay[d][0];k.split=byDay[d].length;}}
    /* 12/17 洋平さん：アップ・本番・ダウンを3本に分けて記録した関門（10.03km＋1.6＋1.4）を「やった」と数えず、本気走を日曜に動かしていた。
       同じ日の合計が関門の8割（20km以上は9割）以上で、いちばん長い1本が関門の6割以上・ペースが範囲内なら、その日にやったとする */
    if(k.type==='gate'){const byDay={};wR.filter(x=>!used.has(x)).forEach(x=>{(byDay[x.date]=byDay[x.date]||[]).push(x);});
      const d=Object.keys(byDay).find(d=>{const L=byDay[d];const top=L.slice().sort((a,b)=>b.runDist-a.runDist)[0];return L.length>1&&L.reduce((a,x)=>a+x.runDist,0)>=k.km*(k.km>=20?0.9:0.8)&&top.runDist>=k.km*0.6&&top.runTime>0&&rPace(top)<=lim+20;});
      if(d){const L=byDay[d].slice().sort((a,b)=>b.runDist-a.runDist);L.forEach(x=>used.add(x));k.done=L[0];k.split=L.length;}}});
  const doneDay=d=>runsIn(R,d,d);const todayDone=doneDay(t).length>0;
  const future=days.filter(d=>d>t||(d===t&&!todayDone));
  const plan={};days.forEach(d=>plan[d]=[]);
  const hard=new Set(wR.filter(r=>used.has(r)).map(r=>r.date));
  // ポイント練習の間は2日あける（だめなら1日）。脚の翌日（火）はロング・関門なし
  const okHard=(d,type,g)=>{g=g||1;if(blocked(d)||di(d)===0||(di(d)===1&&type!=='q')||hard.has(d))return false;for(let i=1;i<=g;i++)if(hard.has(addDays(d,-i))||hard.has(addDays(d,i)))return false;return true;};
  const moved=[];const dropped=[];
  keys.filter(k=>!k.done&&k.type!=='easy').sort((a,b)=>(a.type==='gate'?0:a.type==='long'?1:2)-(b.type==='gate'?0:b.type==='long'?1:2)).forEach(k=>{
    const id=days[k.ideal];let d=days.find(x=>KEY_PIN[x]===k.type&&future.includes(x)&&!blocked(x)&&!plan[x].length)||null;
    for(const g of [2,1]){if(d)break;if(future.includes(id)&&okHard(id,k.type,g))d=id;else if(k.type==='gate'&&future.includes(days[2])&&okHard(days[2],k.type,g))d=days[2];else d=future.find(x=>okHard(x,k.type,g))||null;}
    if(!d){dropped.push(k);return;}
    if(d!==id)moved.push(`${k.name}を${DOW_JA[di(d)]}曜に`);
    hard.add(d);plan[d].push({name:k.name,km:k.km,detail:`${k.desc}（${k.pace(P)}）`+(k.why?`。${k.why}`:'')+(k.warn?`\n⚠ ${k.warn}`:''),shoe:shoeOf(k.name),type:k.type,cut:k.cut,warn:k.warn});});
  // イージー：残りの距離を空いている日に分ける
  const E=easyInfo(w);const easyDone=new Set(wR.filter(r=>!used.has(r)).map(r=>r.date)).size;/* 12/17：イージーの回数は「走った日」で数える（朝夕の2本や、分けて記録したジョグを2回にしない） */
  const keyLeft=keys.filter(k=>!k.done&&!dropped.includes(k)).reduce((s,k)=>s+k.km,0);
  let left=target-sumKm(runsIn(R,mon,addDays(mon,6)))-keyLeft;
  const pref=[1,5,2,4,6,3,0].map(i=>days[i]);
  // 12/14 評価：イージーが1本しか入らない週は、ポイント練習の「翌日」（リカバリー）を先に埋める。
  //            決まりは「ポイントの翌日はリカバリージョグ／前日は30分ジョグか休み」で、休んでいいのは前日の方
  /* 12/17 洋平さん「明日リカバリーラン入れて」：もう走り終えたポイント練習の日も「きつい日」に数える（前は予定の中だけ見ていて、本気走の翌日がただの空き日になっていた） */
  const keyDoneDays=new Set(keys.filter(k=>k.done&&k.type!=='easy').map(k=>k.done.date));
  const hardAt=x=>plan[x]&&plan[x].some(q=>q.type==='gate'||q.type==='long'||q.type==='q')||hard.has(x)||keyDoneDays.has(x);
  const rank=d=>hardAt(addDays(d,-1))?0:hardAt(addDays(d,1))?2:1;
  /* 洋平さんが「この日は走る」と決めた日は先に埋める（12/16はラウンドの翌日だが走る日・12/14の指示）。
     前は pref の曜日順で土曜が先に埋まり、12/17の本気走の前日ジョグが消えていた */
  const EASY_PIN={'2026-12-16':1};
  const free=pref.filter(d=>future.includes(d)&&!plan[d].length&&!blocked(d)&&di(d)!==0)
    .map((d,i)=>[d,i]).sort((x,y)=>(EASY_PIN[y[0]]||0)-(EASY_PIN[x[0]]||0)||rank(x[0])-rank(y[0])||x[1]-y[1]).map(x=>x[0]);
  let n=Math.min(Math.max(0,E.n-easyDone),free.length);
  // イージーは1回30分以上（約4.5km・ダニエルズ）。それより少なくなるなら回数を減らす
  /* 12/15 評価：疲れでテンポ→イージーに差し替えた分は type が 'easy' になるため、置く処理から外れてどの日にも出ていなかった（7kmが行方不明） */
  const tiredEasy=keys.filter(k=>k.type==='easy'&&!k.done);
  tiredEasy.forEach(k=>{const d=free.shift();if(!d)return;
    plan[d].push({name:k.name,km:k.km,detail:`${k.desc}（${k.pace(P)}）`,shoe:shoeOf('イージー'),type:'easy',cut:true});hard.add(d);});
  // 走る回数も大事（週3回以上）：残りが2km以上あれば30分のイージーを1回は入れる
  if(left<2)n=0;else n=Math.min(n,Math.max(1,Math.floor(left/4.5)));
  /* ポイント練習の翌日（リカバリー）は、イージーの回数を使い切っていても残りの距離があれば入れる */
  if(left>=2&&n===0&&free.length&&rank(free[0])===0)n=1;
  const isHard=x=>plan[x]&&plan[x].some(p=>p.type==='gate'||p.type==='long'||p.type==='q')||hard.has(x)||keyDoneDays.has(x);
  /* 12/14 評価：ポイント練習の前後で5kmに切った分を、どこにも戻していなかった（週の合計が目標に届かず、翌週の調整が自分でブレーキをかけていた） */
  const picked=free.slice(0,n).sort();let rest=left;
  const putEasy=(d,km)=>{const before=isHard(addDays(d,1)),after=isHard(addDays(d,-1));
    const nagashi=!before&&!after&&(di(d)===1||di(d)===6);
    plan[d].push({name:before?'軽いジョグ（ポイント練習の前日）':after?'リカバリージョグ（ポイント練習の翌日）':nagashi?'イージーラン＋流し':'イージーラン',km,detail:P.easy+(before?'。30分だけ＋最後に流し100m×3本（翌日のポイント練習に向けて脚を目覚めさせる）。疲れていれば休み':after?'。脚の回復が目的。ゆっくり30〜35分':nagashi?'。最後に100m×4本の流し（フォームづくり）':''),shoe:shoeOf(before?'軽いジョグ':after?'リカバリージョグ':'イージー'),type:'easy'});};
  picked.forEach((d,i)=>{const before=isHard(addDays(d,1)),after=isHard(addDays(d,-1));
    let km=r5(Math.min(10,Math.max(4.5,rest/(picked.length-i))));if(before||after)km=Math.min(km,5);rest-=km;putEasy(d,km);});
  /* 12/17 精度（洋平さん「今週のランは正確に。その通り動くから」）：ポイント練習が週の割合の決まりで短くなった分や、
     前後の日を5kmに切った分が行き場をなくし、予定どおり走っても週の目標に3〜4km届かなかった（1/11週 48.5/52km）。
     残りを①ほかのイージーに10kmまで足し、②それでも4km以上残れば空いている日にもう1回イージーを置く */
  if(rest>=1){for(const d of picked){const a=isHard(addDays(d,1))||isHard(addDays(d,-1));const it=plan[d].find(p=>p.type==='easy');if(a||!it)continue;
      const add=r5(Math.min(rest,10-it.km));if(add>=0.5){it.km+=add;rest-=add;}}
    const extra=free.filter(d=>!picked.includes(d)&&!plan[d].length).sort((x,y)=>rank(x)-rank(y));
    while(rest>=4&&extra.length){const d=extra.shift();const a=isHard(addDays(d,1))||isHard(addDays(d,-1));const km=r5(Math.min(rest,a?5:8));rest-=km;putEasy(d,km);}}
  const doneKm=sumKm(runsIn(R,mon,addDays(mon,6)));
  const out={mon,w,target,doneKm,adj,moved,dropped,days:days.map(d=>({d,dow:DOW_JA[di(d)],plan:plan[d],done:doneDay(d),blocked:blocked(d),
    status:doneDay(d).length?'done':d<t?'past':d===t?'today':'plan'}))};
  out.keys=keys;
  SCHED_CACHE[key]=out;return out;}
// 来週の見通し（今週の今の達成率から。日曜に確定）
function nextWeekPreview(mon,R,t){const nm=addDays(mon,7);const w=runWeek(nm,(R||[]).filter(r=>r.date<=t));if(!w)return null;const a=weekAdjust(nm,(R||[]).filter(r=>r.date<=t),t);return {w,target:a.target,adj:a};}

function nextRound(t){return ROUNDS.find(r=>r>=t&&!(typeof ROUND_DEFS!=='undefined'&&((ROUND_DEFS.find(x=>x.date===r)||{}).result||{}).score))||null;}
function plannedKm(from,to){let s=from,t=0;while(s<=to){const w=runWeek(s);if(w&&s!==RACE)t+=w.km/7;else planFor(s).items.forEach(i=>{if(i.km&&i.kind!=='event')t+=i.km;});s=addDays(s,1);}return Math.round(t*10)/10;}

function longRuns(){
  return Object.keys(LONG).filter(m=>LONG[m]>0).map(m=>({date:addDays(m,longDow(m)-1),km:LONG[m],note:LONG_NOTE[m]||''}));
}

// 靴（12/1 洋平さん：ペースが速い練習はズームフライ6）。LSD・イージーはいつもの靴。最初の2週は慣らし（Tenforde医師：短いテンポ走から長い距離へ少しずつ）
const shoeOf=name=>/LSD|イージー|ジョグ/.test(name)?'ペガサス41（青）':'ズームフライ6';/* 12/10 洋平さん：ひざ対策でベージュ（レボリューション6・DC3728）を考えたが、入門用でクッションが少なく、かかとの内側も傷んでいるので、ジョグ・LSDはペガサス41のまま。ひざはピッチ172以上で対策。カーボンのズームフライ6は速い練習用 */
const shoeNote=w=>w.star==='race'?'👟 本番もズームフライ6。刺激走もズームフライ6、ジョグはいつもの靴':w.mon<'2026-12-14'?'👟 速い練習（テンポ・本気走）はズームフライ6、LSD・イージーはいつもの靴。最初の2週は慣らし：短いテンポ走から始め、ふくらはぎ・アキレス腱・足の甲に痛みが出たらその週はいつもの靴に戻す':'👟 速い練習（テンポ・インターバル・マラソンペース・30km走）はズームフライ6、LSD・イージーはいつもの靴';
window.PLAN={sub330Status,paceGateOpen,runWeeks,SUB330_WEEKS,weekSchedule,nextWeekPreview,weekAdjust,shoeOf,shoeNote,RUN_WEEKS,runWeek,weekText,PPL,PPL_NAME,ROUND,ROUNDS,nextRound,RACE,PHASES,PACE,PACE_STAGES,paceAt,planFor,plannedKm,longRuns,phaseOf,util:{pad,ymd,parse,addDays,diffDays,mondayOf,today}};
})();
