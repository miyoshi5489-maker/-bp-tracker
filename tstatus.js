// ─────────────────────────────────────────────
// トレーニングステータス（12/10 洋平さんの指示：前のGarmin ForeAthlete 245で見られた機能を、今の時計でも）
// Garminと同じ考え方：直近7日の負荷（急性）と28日の負荷（慢性）の比＋VO2maxの上がり下がりで7つに分ける。
//   負荷はバニスターのTRIMP（時間×心拍の余裕の割合×0.64×e^(1.92×割合)）。比はギャベットの急性:慢性（0.8〜1.3が適正、1.5超で危険）。
//   色はGarmin Connectと同じ（ピーキング＝紫・プロダクティブ＝緑・メンテナンス＝黄（キープ）・リカバリー＝青・疲れています＝赤紫・アンプロダクティブ＝オレンジ・ディトレーニング＝灰・オーバーリーチ＝赤。12/10 洋平さんのGarmin Connectの画面どおり）
//   今のGarminはHRVも見る：洋平さんは安静時心拍・HRVが悪い日（cond.js の condVerdict で×）を「疲れています」にする。。
//   本物のGarminとは計算の中身（Firstbeat）が違うので、目安として出す。
// ─────────────────────────────────────────────
(function(){
const TS={
  peak:{jp:'ピーキング',c:'#8B5CF6',why:'負荷を落として、これまでの練習の効果が出きっている「大会に一番いい状態」。長くは続かない。',
    run:'走る量はふだんの5〜6割。距離を減らしても、レースペースを短く（2〜3km）入れて脚に速さを残す。',life:['食事：大会3日前から炭水化物を体重1kgあたり7〜10g（ご飯・うどん・もち）。脂っこい物と生物は控える','睡眠：大会2日前の夜が一番大事。いつもより30分早く寝る','お風呂：38〜40℃で10〜15分。熱すぎる湯・長風呂・サウナはやめる','日常：新しい靴・食べ物・マッサージは試さない。立ちっぱなし・長歩きを減らす']},
  prod:{jp:'プロダクティブ',c:'#16A34A',why:'今の負荷で、体力（VO2max）が上がっている。いい流れ。',
    run:'このままの量で。3〜4週に1回は量を2〜3割落とす週を入れて、疲れをためない。',life:['食事：練習後30分以内に、炭水化物とたんぱく質（おにぎり＋牛乳など）','睡眠：7時間以上。体力が伸びるのは寝ている間','お風呂：40℃前後で15分。寝る90分前に出ると眠りが深くなる','日常：調子がいい時ほど、急に量を増やさない（ケガが一番多い時期）']},
  main:{jp:'キープ',c:'#F5C02B',why:'今の体力を保つのにちょうどいい負荷。伸ばすにはもう一押し。',
    run:'週の距離を1割だけ増やすか、テンポ走・インターバルを週1回入れて刺激を変える。',life:['食事：毎食、手のひら1枚分のたんぱく質（肉・魚・卵・大豆）','睡眠：寝る時間をそろえる（平日と休日の差を1時間以内）','お風呂：40℃前後で15分。シャワーだけの日を減らす','日常：一日中座りっぱなしにしない（1時間に1回立つ）']},
  rec:{jp:'リカバリー',c:'#1E7BDA',why:'負荷が軽く、体が回復している。きつい練習を続けた後には必要な時期。',
    run:'回復できたら、次の週から元の量に戻す。脚が軽ければポイント練習を1回入れてOK。',life:['食事：量は減らしすぎない（回復には材料がいる）。野菜・果物で体を整える','睡眠：いつもより30分長く。昼寝20分もOK','お風呂：40℃で15分。ふくらはぎ・太ももを軽くほぐす','日常：散歩などの軽い動きは続ける（完全に止めない）']},
  unprod:{jp:'アンプロダクティブ',c:'#EA6A12',why:'負荷はちょうどいいのに、体力が下がっている。疲れ・睡眠不足・栄養不足・ストレスのどれかが足りていない。',
    run:'2〜3日は量を落としてゆっくりだけ。強い練習は、安静時心拍とHRVがふだんに戻ってから。',life:['食事：炭水化物を減らしすぎていないか確認（走る日はご飯を1杯多く）','睡眠：まず7時間。夜のスマホ・遅いカフェインをやめる','お風呂：ぬるめ38〜40℃でゆっくり。熱い湯は疲れを増やす','日常：仕事・家のストレスが多い週は、練習もそれに合わせて軽く']},
  detr:{jp:'ディトレーニング',c:'#6E6E6E',why:'いつもよりかなり少ない練習が1週間以上続き、体力が落ち始めている。',
    run:'30分のゆっくりランを週3回から再開。急に元の量に戻さず、週1割ずつ増やす。',life:['食事：動かない分、間食とお酒を控えめに','睡眠：寝る時間を決めて、朝のランの時間を作る','お風呂：シャワーより湯船で体を温める','日常：階段・早歩きなど、日常の動きを増やす']},
  strained:{jp:'疲れています',c:'#D63AC9',why:'安静時心拍やHRVがふだんより悪く、回復がうまくいっていない。体力を伸ばす練習の効果が出にくい。',
    run:'今日はお休みか20〜30分のゆっくりだけ。ポイント練習は、安静時心拍・HRVがふだんに戻った日に。',life:['食事：温かい物・炭水化物をしっかり。お酒はやめる','睡眠：いつもより1時間早く布団に入る','お風呂：38〜40℃のぬるめで10〜15分（熱い湯は心拍を上げる）','日常：予定を詰めすぎない。深呼吸を1日数回']},
  over:{jp:'オーバーリーチ',c:'#E53935',why:'負荷が高すぎて、かえって逆効果。体に休みが必要。',
    run:'2〜3日はお休みか30分以内のゆっくりだけ。ポイント練習は1回飛ばす。ケガが一番出やすい状態。',life:['食事：量をしっかり（特に炭水化物）。体重が減っていたら食べ足りていない','睡眠：8時間を目標に。昼寝もOK','お風呂：38〜40℃でゆっくり。お酒の後の入浴はやめる','日常：痛み・違和感がある所は無理をしない。ストレッチより休養']},
  none:{jp:'ステータスなし',c:'#6E6E6E',why:'判定に必要な記録（直近4週間の心拍つきのラン）がまだ足りない。',run:'まずは週3回以上、心拍を測りながら走る。',life:[]}
};
// 12/10 洋平さん「どの色がどういう時か、小さくでいいので見やすく」：カードの帯の下に全部の説明（この4週間に出た色は太字）
const LEGEND=[['over','負荷が28日の週平均の1.5倍を超えたとき'],['peak','負荷を落としていて、大会まで3週間以内、VO2maxが下がっていないとき'],['prod','負荷がちょうどよく、VO2maxが上がっているとき'],['main','負荷がちょうどよく、VO2maxが横ばいのとき'],['rec','負荷が軽めのとき'],['strained','安静時心拍かHRVがふだんより悪いとき'],['unprod','負荷はちょうどいいのに、VO2maxが下がっているとき'],['detr','練習がかなり少ない状態が続き、VO2maxが下がっているとき']];
const ad=(s,n)=>window.PLAN.util.addDays(s,n);
function trimp(r,rest,max){const min=r.sec/60;if(!r.hr||r.hr<=rest)return min*0.6;const x=Math.min(1,(r.hr-rest)/(max-rest));return min*x*0.64*Math.exp(1.92*x);}
function sumLoad(R,a,b,rest,max){return R.filter(r=>r.d>=a&&r.d<=b).reduce((s,r)=>s+trimp(r,rest,max),0);}
function avgVo2(R,a,b){const v=R.filter(r=>r.d>=a&&r.d<=b&&r.vo2>0).map(r=>r.vo2);return v.length?v.reduce((x,y)=>x+y,0)/v.length:null;}
// R：[{d,km,sec,hr,vo2}]、o：{rest,max,race}
function statusAt(R,t,o){o=o||{};const rest=o.rest||60,max=o.max||190;
  const R28=R.filter(r=>r.d>ad(t,-28)&&r.d<=t);if(R28.length<3)return {key:'none'};
  const a7=sumLoad(R,ad(t,-6),t,rest,max),c28=sumLoad(R,ad(t,-27),t,rest,max)/4;if(!c28)return {key:'none'};
  const ratio=a7/c28;const vNow=avgVo2(R,ad(t,-9),t),vPrev=avgVo2(R,ad(t,-30),ad(t,-10));const dv=vNow!=null&&vPrev!=null?vNow-vPrev:null;
  const tr=dv==null?'flat':dv>=0.5?'up':dv<=-0.5?'down':'flat';const daysTo=o.race?Math.round((Date.parse(o.race)-Date.parse(t))/864e5):999;
  let key;
  if(ratio>1.5)key='over';
  else if(ratio<0.5)key=tr==='down'||sumLoad(R,ad(t,-13),t,rest,max)/2<c28*0.5?'detr':'rec';
  else if(ratio<0.8)key=daysTo>=0&&daysTo<=21&&tr!=='down'?'peak':'rec';
  else key=tr==='up'?'prod':tr==='down'?'unprod':'main';
  return {key,ratio,a7,c28,vNow,dv,tr,daysTo};}
function history(R,t,o,n){n=n||28;const out=[];for(let i=n-1;i>=0;i--){const d=ad(t,-i);out.push(Object.assign({d},statusAt(R,d,o)));}return out;} // 12/10 洋平さん「日ごとに」：28日分を1日ずつ
// 洋平さんの記録から：ランのメモの「｜VO2max N」、安静時心拍は睡眠・体調、最大心拍は100mごとの記録の最高
function myRuns(){return (window.RUN_RECS||[]).filter(r=>+r.runDist>0&&+r.runTime>0).map(r=>{const m=String(r.note||'').match(/VO2max\s*(\d+(?:\.\d+)?)/);return {d:r.date,km:+r.runDist,sec:+r.runTime,hr:+r.runHr||0,vo2:m?+m[1]:0};});}
function myOpts(){let rest=null;try{const H=(window.GARMIN_WELL||{}).hist||{};const v=Object.keys(H).sort().slice(-14).map(k=>H[k].rhr).filter(x=>x>=35&&x<=75);if(v.length)rest=v.reduce((a,b)=>a+b,0)/v.length;}catch{}
  let max=0;try{Object.values((window.RUN_DETAIL||{}).runs||{}).forEach(r=>(r.s||[]).forEach(p=>{if(p[1]>max)max=p[1];}));}catch{}
  return {rest:rest||55,max:Math.max(max,185),race:window.PLAN&&window.PLAN.RACE};}
function card(R,t,o,who){const S=statusAt(R,t,o);const V0=who==='me'&&window.condVerdict?window.condVerdict():null;if(V0&&V0.out&&V0.out.some(x=>x[0]==='×')&&S.key!=='over'&&S.key!=='none'&&S.tr!=='up')S.key='strained';const T=TS[S.key];const H=history(R,t,o);H[H.length-1].key=S.key;const V=V0;
  const md=window.md||(d=>d.slice(5).replace('-','/'));const id='ts'+Math.random().toString(36).slice(2,7);
  /* 12/15 評価：1列28マスだと1マス10×16pxで指では押せず、結果の文字が左右に19px跳ねていた。
     4週×7日の表（1マス約46×30px）にして、結果は下の固定の行に出す */
  const bar=H.map(h=>`<button type="button" aria-label="${h.d} ${TS[h.key].jp}" onclick="var e=document.getElementById('${id}');if(e)e.innerHTML='${md(h.d)}：<b style=&quot;color:${TS[h.key].c}&quot;>${TS[h.key].jp}</b>'" style="min-height:44px;border-radius:4px;background:${TS[h.key].c};${h===H[H.length-1]?'outline:2px solid var(--fg);outline-offset:1px;':''}"></button>`).join('');
  const used=[...new Set(H.map(h=>h.key))];
  const cond=V&&V.out&&V.out.length?`<div class="mt-2 rounded-lg p-2 text-[12px]" style="background:var(--line)"><b>今日の調子（安静時心拍・HRV・睡眠）</b>：${V.out.map(x=>x[0]+' '+x[1]).join('<br>')}</div>`:'';
  return `<div class="card p-4"><div class="flex items-center gap-2"><span class="text-[13px] text-muted">📊 トレーニングステータス</span></div>
   ${/* 12/15 評価：Garminの色をそのまま文字に使うと、黄色（キープ）が白地で1.69:1になり読めなかった。
        色は丸で示し、文字はふつうの濃さにする（Garminの色分けはそのまま残る） */''}
   <div class="mt-1 flex items-center gap-2"><span style="width:14px;height:14px;border-radius:50%;background:${T.c};flex:none"></span><span class="text-[24px] font-bold">${T.jp}</span></div>
   <div class="text-[12.5px] leading-relaxed">${T.why}</div>
   ${S.key!=='none'?`<div class="mt-1 text-[11px] text-muted">負荷の比（7日÷28日の週平均）${S.ratio.toFixed(2)}・VO2max ${S.vNow?S.vNow.toFixed(0):'—'}${S.dv!=null?`（${S.dv>=0?'+':''}${S.dv.toFixed(1)}）`:''}${S.daysTo>=0&&S.daysTo<200?`・篠山まで${S.daysTo}日`:''}</div>`:''}
   <div class="mt-2 grid gap-0.5" style="grid-template-columns:repeat(7,1fr)">${bar}</div>
   <div class="mt-1 flex justify-between text-[10.5px] text-muted"><span>${md(H[0].d)}</span><span>〜</span><span>今日</span></div>
   <div id="${id}" class="mt-0.5 text-center text-[11.5px] text-muted" style="min-height:18px">過去4週間（1日ずつ・押すとその日が出ます）</div><div class="mt-2 grid gap-0.5 rounded-lg p-2 text-[10.5px] leading-snug" style="background:var(--line)">${LEGEND.map(([k,t])=>`<div${used.includes(k)?' style="font-weight:700"':''}><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${TS[k].c}"></span> ${TS[k].jp}：${t}</div>`).join('')}</div>
   <div class="mt-2 text-[12.5px] leading-relaxed"><b>🏃 メニュー</b>：${T.run}</div>
   ${T.life.length?`<div class="mt-1 grid gap-0.5 text-[12px] leading-relaxed">${T.life.map(x=>`<div>・${x}</div>`).join('')}</div>`:''}${cond}
   <div class="mt-2 text-[10.5px] leading-relaxed text-muted">Garminの「トレーニングステータス」と同じ考え方（直近7日と28日の負荷の比＋VO2maxの上がり下がり）で、ランの心拍と時間から計算した目安です。色はGarmin Connectと同じ。</div></div>`;}
window.TSTATUS={TS,statusAt,history,card,myRuns,myOpts};
window.tstatusMe=t=>card(myRuns(),t,myOpts(),'me');
window.tstatusFriend=(runs,t)=>card((runs||[]).map(r=>({d:r.d,km:+r.km,sec:+r.sec,hr:+r.hr||0,vo2:+r.vo2||0})),t,{rest:60,max:190,race:window.PLAN&&window.PLAN.RACE},'friend');
})();
