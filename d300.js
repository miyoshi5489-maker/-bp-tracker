// ── 300ヤードへの道（ドライバーの飛距離アップ・プログラム）
// 数字の目安：キャリー ≒ ボールスピード(mph)×1.6（打ち出し・スピンが良い時の一般的な目安）。トータルはキャリー＋約35y（10/9の実測の差）。
const D300_LOG=[ // ドライバーのトラックマン（フルスイング・当たった球の平均）
  {d:'2026-10-03',bestC:221.1,bs:59.6,bsMax:63.0,carry:194,total:231,best:247,note:''},
  {d:'2026-10-05',bestC:227.2,bs:59.1,bsMax:62.5,carry:199,total:234,best:256,note:'Qi35試打'},
  {d:'2026-10-06',bestC:216.4,bs:60.2,bsMax:62.4,carry:205,total:236,best:245,note:''},
  {d:'2026-10-09',bestC:230.1,bs:62.1,bsMax:65.6,carry:213,total:249,best:265,note:'Qi35新品・初日（純正 Diamana SILVER TM55 S・55g）'},
  {d:'2026-10-10',bestC:240.2,bs:62.8,bsMax:67.0,carry:217,total:251,best:269,note:'Qi35・2日目（純正55g）'},
  {d:'2026-10-16',bestC:229.8,bs:63.3,bsMax:66.5,carry:220,total:249,best:256.5,note:'純正55g・当たった8球（画面に写った分）'},
  {d:'2026-10-21',bestC:245.9,bs:64.7,bsMax:67.9,carry:213,total:249,best:268.1,note:'シャフトをZERO SOLID 40 Sに交換・コック意識（しっかり振った26球）'},
  {d:'2026-10-24',bestC:236.1,bs:62.2,bsMax:65.8,carry:221,total:252,best:267.7,note:'ZERO SOLID 40 S・右脚の前で止める（当たった13球）・打ち出し平均13.3°',la:13.3},
  {d:'2026-11-02',bestC:241.1,bs:63.8,bsMax:67.5,carry:222,total:250,best:267.2,note:'ZERO SOLID 40 S（当たった15球）・打ち出し平均11.9°',la:11.9},
  {d:'2026-11-05',bestC:247.2,bs:64.1,bsMax:67.2,carry:222,total:255,best:276.4,note:'40g（ZERO SOLID）と55g（純正）を打ち比べ。276.4yは40g、272.0yは55g（55gの方が方向のブレが少ない）→この日から55g'},
  {d:'2026-11-16',bestC:242.9,bs:63.8,bsMax:65.5,carry:227,total:261,best:274.0,note:'55g（純正）・しっかり振った14球・キャリー平均は過去最高',la:12.9,apex:23.1,hang:6.98,side:18.3,in20:'9/14'},
  {d:'2026-11-23',bestC:211.0,bs:61.8,bsMax:64.3,carry:195,total:238,best:250.3,note:'55g（純正）・当たった11球（13球中）・引っ掛けが多く、スライスは0球（洋平さん）・打ち出しが低い球が多かった',side:13.0,in20:'8/11'},
  {d:'2026-11-27',bestC:235.0,bs:61.4,bsMax:64.4,carry:207,total:243,best:265.2,note:'当たった24球（32球中）・右に出る球が多い（32球中25球）・洋平さんは「ドライバーは良かった」',la:10.8,side:26.0,in20:'10/24'},
];
// ドライバーのシャフトの履歴（洋平さんの話から）
const SHAFT_LOG=[
  ['2026-10-09','Qi35（10.5°）を新品で購入。純正 Diamana SILVER TM55 S（55g）'],
  ['2026-10-21','中古の Design Tuning ZERO SOLID 40 S（40g）に交換'],
  ['2026-11-05','40gと55g（純正）を打ち比べ。40gの方が飛ぶ（276.4y）、55gの方が方向のブレが少ない（272.0y）→この日から55g（純正）に戻す'],
];
const D300_GOAL=74; // 平均ボールスピード（m/s）
const D300_STAGES=[
  {lv:1,name:'スタート',bs:62,when:'2026年10月',carry:213,total:249,focus:'当たり方を安定させる（大きなミス0を続ける）'},
  {lv:2,name:'フェーズ1',bs:65,when:'〜2026年12月',carry:233,total:268,focus:'ミート率と打ち出し条件を整える（スピードを上げなくても伸びる部分）'},
  {lv:3,name:'フェーズ2',bs:68,when:'〜2027年3月',carry:243,total:278,focus:'冬に体のパワーを上げる（筋力＋素早く動く練習）'},
  {lv:4,name:'フェーズ3',bs:71,when:'〜2027年9月',carry:254,total:289,focus:'上がったパワーをスイングのスピードにつなげる'},
  {lv:5,name:'300y',bs:74,when:'2027年10月〜',carry:265,total:300,focus:'平均で300y'},
];
const D300_MENU=[
  {k:'speed',t:'① スピード（週3回・15分）',d:'練習の最初、体が元気なうちに。全力で振ることが目的なので、当たらなくてOK。',ex:[
    ['速く振る素振り','軽い棒（またはドライバーを逆さに持つ）→ドライバーの順に、全力で5回ずつ×3セット。左打ちでも同じ回数。'],
    ['重いものを振る素振り','重めの練習器具（なければ2本持ち）で5回×2セット。振り切る感覚をつくる。'],
    ['メディシンボールの横投げ','3kgのボールを壁へ、ゴルフの構えから横に投げる。左右5回×3セット。'],
    ['ジャンプ','その場で高く跳ぶ（反動つき）5回×3セット。ジーニーの⑤⑥ジャンプでもOK。']]},
  {k:'power',t:'② 体のパワー（週2回）',d:'スピードの土台。重さはいつものトレーニングで。',ex:[
    ['下半身の筋トレ','デッドリフトかスクワット。重め3〜5回×3〜4セット。'],
    ['ひねる筋トレ','ケーブルやバーの片側を持って、体をひねる動き。左右6回×3セット。'],
    ['片足の筋トレ','ブルガリアンスクワットなど。左右6〜8回×3セット。']]},
  {k:'impact',t:'③ 当たり方（毎回の練習）',d:'同じスピードでも、芯に当たる・打ち出し条件が良いと飛ぶ。今は目安より約8y損している（10/10：62.8 m/sなら目安キャリー約225y、実際は217y）。',ex:[
    ['ミート率を見る','ボールスピード÷ヘッドスピード。ドライバーは1.45以上、目標1.48。'],
    ['打ち出し角','13〜15°が目安（10/10は平均約12°）。ティーを少し高く、ボールを左寄りに。'],
    ['芯で打つ','フェースに足の裏用のスプレーなどを付けて、当たった場所を確認。']]},
  {k:'dir',t:'④ 方向（毎回の練習）',d:'右に出る癖を直すと、芯に当たる率も上がる。',ex:[
    ['秋野コーチのドリル','テイクバックでクラブを内側に入れない。スイングタブのチェックリストを使う。'],
    ['打ち出し右3°以内','10球中5球以上が合格。']]},
];
function d300Week(){const t=new Date();const d=new Date(t);d.setDate(t.getDate()-((t.getDay()+6)%7));return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;} // 日本時間の月曜（toISOStringは世界標準時で、月曜の朝に前の週になっていた）
function d300Chk(k){try{return localStorage.getItem('d300:'+d300Week()+':'+k)==='1';}catch{return false;}}
function d300Set(k,v){try{localStorage.setItem('d300:'+d300Week()+':'+k,v?'1':'0');}catch{}renderD300();}
function renderD300(){
  const el=$('golf-body');const L=D300_LOG[D300_LOG.length-1];const first=D300_LOG[0];
  const pct=Math.max(0,Math.min(100,(L.bs-55)/(D300_GOAL-55)*100));
  const cur=D300_STAGES.filter(s=>L.bs>=s.bs-0.5).pop()||D300_STAGES[0];
  const days=['月','火','水','木','金','土','日'];
  const plan=[['月','①スピード＋②パワー'],['火','練習場（③④）'],['水','①スピード'],['木','休み'],['金','①スピード＋②パワー'],['土','練習場・ラウンド（③④）'],['日','休み']];
  el.innerHTML=`
  <div class="grid gap-1"><div class="font-display text-2xl">300ヤードへの道</div><div class="text-[12px] text-muted">ドライバーの平均トータル300yまでのプログラム。数字はトラックマン、目標の距離は一般的な目安からの計算です。</div></div>
  <div class="card grid gap-3 p-4">
   <div class="flex items-end justify-between gap-2"><div><div class="lbl">いまの平均トータル（${+L.d.slice(5,7)}/${+L.d.slice(8)}）</div><div class="flex items-baseline gap-1"><span class="num text-4xl font-semibold text-accent">${L.total}</span><span class="text-sm text-muted">y</span></div></div>
    <div class="text-right"><div class="lbl">目標</div><div class="num text-2xl font-semibold">300<span class="text-sm text-muted">y</span></div></div></div>
   <div><div class="mb-1 flex justify-between text-[12px]"><span>平均ボールスピード <b>${L.bs}</b> m/s</span><span class="text-muted">目標 ${D300_GOAL} m/s（あと${(D300_GOAL-L.bs).toFixed(1)}）</span></div>
    <div class="h-3 overflow-hidden rounded-full bg-line"><div class="h-full rounded-full bg-accent" style="width:${pct}%"></div></div></div>
   ${(()=>{const mx=k=>D300_LOG.reduce((b,r)=>r[k]>b[k]?r:b);const md=r=>`${+r.d.slice(5,7)}/${+r.d.slice(8)}`;const bt=mx('best'),bc=mx('bestC'),bs=mx('bsMax');
     return `<div class="grid grid-cols-3 gap-2 text-center">${[['ベスト トータル',bt.best,'y',bt],['ベスト キャリー',Math.round(bc.bestC),'y',bc],['最速 打球速度',bs.bsMax.toFixed(1),'m/s',bs]].map(([l,v,u,r])=>`<div class="rounded-xl bg-accent-soft px-1 py-2"><div class="text-[11px] font-bold text-muted">${l}</div><div class="num text-2xl font-semibold text-accent leading-tight">${v}<span class="text-[11px] text-muted">${u}</span></div><div class="text-[10px] text-muted">${md(r)}</div></div>`).join('')}</div>`;})()}
   <div class="text-[13px]">10月の伸び：平均トータル <b>${first.total}→${L.total}y</b>（＋${L.total-first.total}y）。ほとんどが「当たり方」の改善で、ボールスピードは${first.bs}→${L.bs} m/s。</div>
  </div>
  <div class="grid gap-2"><h3 class="h2 border-b-2 border-fg pb-1">ステップ</h3>
   ${D300_STAGES.map(s=>{const done=L.bs>=s.bs-0.5;const now=s===cur;return `<div class="flex gap-3 rounded-xl border ${now?'border-accent bg-accent-soft':'border-line'} p-3">
     <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full ${done?'bg-accent text-surface':'border border-line text-muted'} font-mono font-bold">${done?'✓':s.lv}</span>
     <div class="min-w-0 flex-1"><div class="flex flex-wrap items-baseline gap-x-2"><b>${s.name}</b><span class="text-[12px] text-muted">${s.when}</span><span class="ml-auto font-mono text-[13px]">${s.bs} m/s → 約${s.total}y</span></div><div class="text-[13px] text-muted">${esc(s.focus)}</div></div></div>`;}).join('')}
   <div class="text-[11px] text-muted">距離はボールスピードからの目安（キャリー≒mph×1.6＋転がり約35y）。時期は、スピードトレーニングで年に数m/s上がる一般的なペースからの目安で、約束ではありません。</div>
  </div>
  <div class="grid gap-2"><h3 class="h2 border-b-2 border-fg pb-1">1週間の流れ（例）</h3>
   <div class="grid grid-cols-7 gap-1 text-center">${plan.map(([d,t])=>`<div class="rounded-lg border border-line p-1"><div class="text-[11px] font-bold">${d}</div><div class="text-[10px] leading-tight text-muted">${t}</div></div>`).join('')}</div>
   <div class="text-[11px] text-muted">仕事と家族の予定に合わせて入れ替えてOK。①は週3回、②は週2回が目安。</div>
  </div>
  ${D300_MENU.map(m=>`<div class="grid gap-2"><div class="flex items-center gap-2 border-b-2 border-fg pb-1"><h3 class="h2">${m.t}</h3><label class="ml-auto flex items-center gap-1 text-[12px]"><input type="checkbox" class="h-5 w-5 accent-[var(--accent)]" ${d300Chk(m.k)?'checked':''} onchange="d300Set('${m.k}',this.checked)">今週やった</label></div>
    <p class="text-[13px] text-muted">${esc(m.d)}</p>
    <div class="grid gap-2 sm:grid-cols-2">${m.ex.map(([a,b])=>`<div class="rounded-lg bg-field px-3 py-2 ring-1 ring-line"><div class="text-[14px] font-bold">${esc(a)}</div><div class="text-[13px] leading-snug text-muted">${esc(b)}</div></div>`).join('')}</div></div>`).join('')}
  <div class="grid gap-2"><h3 class="h2 border-b-2 border-fg pb-1">シャフトの履歴</h3>
   <div class="grid gap-1 text-[13px]">${SHAFT_LOG.map(([d,t])=>`<div class="flex gap-2"><span class="w-12 shrink-0 font-mono font-bold">${+d.slice(5,7)}/${+d.slice(8)}</span><span>${esc(t)}</span></div>`).join('')}</div></div>
  <div class="grid gap-2"><h3 class="h2 border-b-2 border-fg pb-1">記録（ドライバー・フルスイング）</h3>
   <div class="overflow-x-auto"><table class="w-full text-center text-[13px]"><tr class="text-[11px] text-muted"><th class="py-1">日付</th><th>ボールスピード</th><th>最速</th><th>キャリー</th><th>トータル</th><th>ベスト</th><th>ベスト<br>キャリー</th></tr>
   ${D300_LOG.map(r=>`<tr class="border-t border-line"><td class="py-1.5">${+r.d.slice(5,7)}/${+r.d.slice(8)}${r.note?`<div class="text-[10px] text-muted">${esc(r.note)}</div>`:''}</td><td>${r.bs}</td><td>${r.bsMax}</td><td>${r.carry}</td><td><b>${r.total}</b></td><td>${r.best}</td><td>${Math.round(r.bestC)}</td></tr>`).join('')}</table></div>
   <h3 class="h2 mt-2 border-b-2 border-fg pb-1">弾道（トラックマンの新しい項目・11/16から）</h3>
   <div class="overflow-x-auto"><table class="w-full text-center text-[13px]"><tr class="text-[11px] text-muted"><th class="py-1">日付</th><th>打ち出し角</th><th>最高到達点</th><th>滞空時間</th><th>左右のずれ<br>平均</th><th>ずれ20y<br>以内</th></tr>
   ${D300_LOG.filter(r=>r.la||r.apex).map(r=>`<tr class="border-t border-line"><td class="py-1.5">${+r.d.slice(5,7)}/${+r.d.slice(8)}</td><td>${r.la?r.la+'°':'—'}</td><td>${r.apex?r.apex+'y':'—'}</td><td>${r.hang?r.hang+'秒':'—'}</td><td>${r.side?r.side+'y':'—'}</td><td>${r.in20||'—'}</td></tr>`).join('')}</table></div>
   <div class="text-[11px] text-muted">打ち出し角の目安は10〜15°。最高到達点＝球が一番高く上がった高さ（ヤード）、滞空時間＝打ってから落ちるまでの秒数。左右のずれ＝キャリー地点が目標から左右に何ヤードずれたか（曲がりも含む）。着地角はトラックマンの画面に数字が出ていない（「-」）。10/24・11/2は打ち出し角だけ記録あり。</div>
   <div class="rounded-lg bg-accent-soft px-3 py-2 text-[13px]"><b class="text-accent">測るもの：</b>2週間に1回、トラックマンで <b>キャリー・トータル・ボールスピード・打ち出し角・最高到達点・滞空時間・キャリーサイド</b> の画面を撮って送る → ここに追加して、ステップを更新します。</div>
  </div>`;
}
