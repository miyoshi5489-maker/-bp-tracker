// 自分が打つ線＝黄色の実線（黒いふち）／OB＝赤い線に白い杭の点。見た目をはっきり分ける
function hmRoute(pts,w){return `<polyline points="${pts}" fill="none" stroke="#111" stroke-opacity=".55" stroke-width="${w*2.2}" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts}" fill="none" stroke="#ffd54a" stroke-width="${w*1.15}" stroke-linejoin="round" stroke-linecap="round"/>`;}
function hmOB(pts,L){return `<polyline points="${pts}" fill="none" stroke="#fff" stroke-width="${1.1*L}"/><polyline points="${pts}" fill="none" stroke="#d32f2f" stroke-width="${.55*L}"/><polyline points="${pts}" fill="none" stroke="#d32f2f" stroke-width="${2.6*L}" stroke-linecap="round" stroke-dasharray="0 ${6*L}"/><polyline points="${pts}" fill="none" stroke="#fff" stroke-width="${1.5*L}" stroke-linecap="round" stroke-dasharray="0 ${6*L}"/>`;}
// ─────────────────────────────────────────────
// ホールマップ（ヤーデージブック風の図）
//   座標はヤード。y＝レギュラーティーからの前方向の距離、x＝左右（右がプラス）。
//   c：フェアウェイの中心線（ティー→グリーン）
//   hz：障害物 w=池 b=バンカー ob=OB(サイド) t=目印の木 v=谷
//   t：狙い [x, y, 'クラブ']（1打目、2打目、3打目…）
//   n：ホールの特徴（ショットナビのホール解説などを要約）
// ─────────────────────────────────────────────
const HOLE_MAPS={
 tojo:{
  1:{c:[[0,0],[0,200],[-5,307]],hz:[{t:'w',x:-40,y:100,rx:14,ry:22},{t:'b',x:18,y:262},{t:'b',x:26,y:250},{t:'b',x:-15,y:270}],t:[[5,190,'5W']],n:'力まずフェアウェイキープ。グリーンはやや高く、2打目のアイアン選びがポイント（公式）。ティー前方の左に池（ショットナビの図）。'},
  2:{c:[[0,0],[8,220],[0,330],[0,485]],hz:[{t:'w',x:-42,y:290,rx:10,ry:40},{t:'w',x:-5,y:300,rx:42,ry:35},{t:'w',x:-38,y:455,rx:10,ry:18},{t:'b',x:-28,y:270},{t:'b',x:-25,y:290}],t:[[8,236,'1W'],[0,412,'4H 池越え']],n:'1打目はやや打ち上げで右寄りが狙い目。2打目は池越えで、距離を残すと木がブラインドになって難しい。3打目のグリーンオーバーは危険（公式）。'},
  3:{c:[[0,0],[5,150],[-5,250],[-25,330]],hz:[{t:'w',x:12,y:95,rx:30,ry:30},{t:'b',x:-32,y:230},{t:'b',x:28,y:255},{t:'b',x:22,y:270}],t:[[10,185,'5W']],n:'池越えの左ドッグレッグ。距離を欲張らず真ん中へ。グリーン奥は危険なので手前から。'},
  4:{c:[[0,0],[0,300],[0,418]],hz:[{t:'w',x:-22,y:25,rx:12,ry:12},{t:'b',x:-32,y:310},{t:'b',x:-25,y:325}],t:[[0,200,'5W'],[0,360,'6I']],n:'1打目はフェアウェイ中央。グリーン手前が狭いので、2打目は無理せず曲げないこと。'},
  5:{c:[[0,0],[0,345]],hz:[{t:'ob',side:'R',from:0,to:345},{t:'b',x:22,y:140}],t:[[-5,177,'4H']],n:'真ん中狙い。欲張って左へ落とすと2打目でグリーンを狙えない。右はOB。'},
  6:{c:[[0,0],[0,189]],hz:[{t:'w',x:28,y:110,rx:22,ry:65},{t:'b',x:16,y:170}],t:[],n:'グリーンは大きく、やや右に傾斜。風とピン位置を見て、左側から攻める（公式）。右の池はショットナビの図より。'},
  7:{c:[[0,0],[0,430]],hz:[{t:'b',x:-18,y:410},{t:'b',x:18,y:415}],t:[[0,220,'4H'],[0,375,'5W']],n:'真ん中狙い。左へ曲げると隣のホールでセーフだが、2打目でグリーンを狙えない。'},
  8:{c:[[0,0],[10,210],[-5,340],[0,487]],hz:[{t:'ob',side:'R',from:220,to:487},{t:'w',x:32,y:440,rx:10,ry:35}],t:[[0,235,'1W'],[-3,440,'5W']],n:'1打目は右側、2打目は左側が狙い目。2打目から右はOBが出やすい（公式）。グリーン右の池はショットナビの図より。'},
  9:{c:[[0,0],[0,137]],hz:[{t:'w',x:10,y:65,rx:38,ry:50}],t:[],n:'池越えのショート。グリーン中央が安全。少し大きめのクラブで。'},
  10:{c:[[0,0],[3,200],[-8,360]],hz:[{t:'b',x:-20,y:185},{t:'w',x:36,y:95,rx:8,ry:12},{t:'v',side:'L',from:300,to:370},{t:'b',x:12,y:330}],t:[[6,205,'1W']],n:'1打目はクロスバンカーの右側が狙い目。グリーン左は深い谷。'},
  11:{c:[[0,0],[-5,200],[0,370]],hz:[{t:'b',x:-25,y:250},{t:'w',x:30,y:335,rx:10,ry:18},{t:'b',x:-15,y:355},{t:'b',x:18,y:350}],t:[[0,230,'1W']],n:'1打目は左のクロスバンカー方向へ。2打目は打ち下ろし。グリーンオーバーは禁物。'},
  12:{c:[[0,0],[15,150],[22,260],[0,380],[-15,487]],hz:[{t:'w',x:32,y:50,rx:14,ry:16},{t:'w',x:-15,y:170,rx:16,ry:10},{t:'b',x:-15,y:455},{t:'b',x:12,y:470}],t:[[15,195,'1W'],[-8,435,'5W']],n:'S字のロング。1打目は中央。2打目はフェアウェイ左側が3打目に有利。'},
  13:{c:[[0,0],[0,350]],hz:[{t:'w',x:-18,y:85,rx:28,ry:30},{t:'ob',side:'R',from:120,to:350}],t:[[-8,177,'4H']],n:'1打目は中央より左。フェアウェイは右に傾いていて、右に曲げるとOB（公式）。ティー前方左の池はショットナビの図より。'},
  14:{c:[[0,0],[0,151]],hz:[{t:'b',x:-14,y:132},{t:'b',x:10,y:140}],t:[],n:'打ち上げでピンは見えない。右側が安全。'},
  15:{c:[[0,0],[10,250],[0,380],[-15,480]],hz:[{t:'w',x:-32,y:95,rx:10,ry:16},{t:'w',x:28,y:100,rx:12,ry:16},{t:'b',x:-18,y:460},{t:'b',x:8,y:470}],t:[[8,205,'1W'],[-8,430,'5W']],n:'1打目はフェアウェイ中央。左右に落とし穴がある。3打目は前下がりでグリーンも速いので手前から（公式）。100y付近の池はショットナビの図より。'},
  16:{c:[[0,0],[5,311]],hz:[{t:'b',x:-14,y:290},{t:'b',x:15,y:295}],t:[[8,185,'5W']],n:'やや打ち上げのブラインドホール。フェアウェイ右側が狙い目。2打目をグリーン左に落とすとトラブル。'},
  17:{c:[[0,0],[0,147]],hz:[{t:'b',x:-15,y:130},{t:'b',x:15,y:132}],t:[],n:'風とピン位置で距離が変わる。2段グリーンで傾斜があり、1パット目が大事。'},
  18:{c:[[0,0],[-5,250],[0,414]],hz:[{t:'t',x:0,y:235},{t:'b',x:15,y:400},{t:'b',x:-12,y:395}],t:[[-5,215,'1W'],[-8,330,'8I']],n:'打ち下ろし。正面の楠の木が狙い目。2打目は左側から。グリーン右は要注意。'},
 },
 taka:{
  1:{c:[[0,0],[0,300],[5,420],[8,500]],hz:[{t:'w',x:-48,y:185,rx:12,ry:22},{t:'b',x:-35,y:250},{t:'b',x:22,y:400},{t:'b',x:18,y:445}],t:[[5,243,'1W'],[-5,388,'8I']],n:'打ち下ろしのロング。1打目はセンター〜右（左に池）。2打目は右のバンカーを避ける。グリーンは右奥から手前に傾いていて、ピンの左手前が狙い目。'},
  2:{c:[[0,0],[0,382]],hz:[{t:'ob',side:'R',from:0,to:382},{t:'t',x:0,y:235},{t:'b',x:-30,y:245},{t:'b',x:30,y:250},{t:'w',x:-45,y:70,rx:8,ry:12},{t:'b',x:-15,y:358},{t:'b',x:18,y:362}],t:[[-5,243,'1W']],n:'フェアウェイ中央に大きな松の木。両サイドのバンカーを避けて松の木狙い。右はグリーンまでずっとOB。左の林はセーフだが出しにくい。'},
  3:{c:[[0,0],[0,375]],hz:[{t:'b',x:25,y:195},{t:'ob',side:'R',from:150,to:375},{t:'w',x:-50,y:285,rx:8,ry:10},{t:'b',x:20,y:340},{t:'b',x:8,y:385}],t:[[-5,193,'4H']],n:'真っすぐだが難しい。右のバンカーの先はすぐOB。左の林はセーフだが脱出が大変。2段グリーンで距離感が難しい。'},
  4:{c:[[0,0],[0,127]],hz:[{t:'w',x:-8,y:70,rx:48,ry:32},{t:'b',x:0,y:108}],t:[],n:'大きな池越えのショート。風の向きと手前のバンカーに注意。'},
  5:{c:[[0,0],[10,230],[0,380],[0,503]],hz:[{t:'w',x:15,y:140,rx:4,ry:30},{t:'w',x:-22,y:440,rx:8,ry:25},{t:'w',x:22,y:445,rx:8,ry:22}],t:[[12,243,'1W'],[0,401,'7I']],n:'フェアウェイは右から左に傾いているので、1打目は右サイド。グリーン手前の両側に池。左の林はセーフだが出しにくい。'},
  6:{c:[[0,0],[0,169]],hz:[{t:'b',x:-12,y:128}],t:[],n:'見た目は攻めやすい。風に注意。受けグリーンなので手前から（ショットナビ）。グリーン手前にバンカー（じゃらん）。'},
  7:{c:[[0,0],[5,180],[0,280],[-15,384]],hz:[{t:'w',x:-25,y:135,rx:14,ry:14},{t:'w',x:48,y:200,rx:10,ry:25},{t:'w',x:35,y:345,rx:10,ry:22},{t:'b',x:-28,y:230},{t:'t',x:0,y:215}],t:[[8,193,'4H'],[5,300,'PW']],n:'フェアウェイ中央に松の木。左ドッグレッグ。グリーン手前の池が効いている。'},
  8:{c:[[0,0],[-5,190],[-10,332]],hz:[{t:'ob',side:'R',from:0,to:332},{t:'w',x:40,y:125,rx:8,ry:30}],t:[[-12,193,'4H']],n:'短いミドル。右に突き抜けるとOB。フェアウェイは左から右に傾いていて、跳ねて右OBもある。3段グリーンは左から右への傾斜がきついので左狙い。'},
  9:{c:[[0,0],[8,220],[0,383]],hz:[{t:'t',x:-25,y:330},{t:'b',x:-20,y:372},{t:'b',x:10,y:378}],t:[[8,243,'1W']],n:'打ち下ろし。右フェアウェイが正解。左半分は傾斜がきつく、グリーン手前左のメタセコイアがじゃまになる。'},
  10:{c:[[0,0],[-25,120],[-30,200],[-15,260],[10,330]],hz:[{t:'ob',side:'R',from:0,to:330},{t:'b',x:-5,y:225},{t:'b',x:-5,y:305}],t:[[-32,243,'1W']],n:'右ドッグレッグ。距離を稼ごうと右を狙うと危険。2打目はつま先下がりで右に行きやすく、右はすぐOB。2段グリーンの右もすぐOB。'},
  11:{c:[[0,0],[0,200],[10,352]],hz:[{t:'ob',side:'R',from:0,to:352},{t:'b',x:0,y:228},{t:'b',x:-10,y:335},{t:'b',x:22,y:340}],t:[[-8,243,'1W']],n:'少し右に曲がった打ち上げ。右はすぐOB。2打目はグリーン面が見えないので奥の目印を狙う。グリーンオーバーはOB。'},
  12:{c:[[0,0],[0,398]],hz:[{t:'ob',side:'L',from:0,to:398},{t:'b',x:-22,y:215},{t:'b',x:-20,y:238},{t:'b',x:20,y:225}],t:[[12,243,'1W']],n:'打ち下ろしで真っすぐ。右に打っても傾斜で戻ってくる。左は狭く、すぐOB（ショットナビ）。2打目は打ち上げ（じゃらん）。'},
  13:{c:[[0,0],[0,530]],hz:[{t:'ob',side:'L',from:0,to:530},{t:'ob',side:'R',from:0,to:530},{t:'b',x:25,y:280},{t:'b',x:-18,y:470}],t:[[0,193,'4H'],[0,386,'4H']],n:'だんだん狭くなるロング。左右OB。信号で前の組を確認。距離より得意クラブでフェアウェイキープ。'},
  14:{c:[[0,0],[0,148]],hz:[{t:'v',side:'C',from:45,to:105},{t:'b',x:-15,y:118}],t:[],n:'深い谷越え。手前のバンカーは深く、ラフの傾斜もきついので少し大きめが安全。ピンが左でも右から。'},
  15:{c:[[0,0],[0,200],[-5,330]],hz:[{t:'w',x:18,y:300,rx:8,ry:12},{t:'b',x:-15,y:305}],t:[[0,243,'1W']],n:'短いミドル。信号で前の組を確認。グリーン手前の池に注意。受けグリーンなので手前から。グリーンオーバーはOB。'},
  16:{c:[[0,0],[-30,150],[-30,230],[0,300],[15,353]],hz:[{t:'ob',side:'L',from:150,to:353},{t:'b',x:-5,y:325}],t:[[0,193,'4H']],n:'右ドッグレッグ。見た目より短い。ドライバーは突き抜けてOBの恐れ。4Hで約193y刻んで2打目勝負。左はすぐOB。'},
  17:{c:[[0,0],[0,159]],hz:[{t:'v',side:'C',from:40,to:110},{t:'b',x:-18,y:148},{t:'b',x:15,y:140}],t:[],n:'谷越えのショート。風に注意。グリーン手前のバンカーは深く、ラフの斜面もきつい。'},
  18:{c:[[0,0],[0,250],[8,386]],hz:[{t:'ob',side:'R',from:0,to:386},{t:'b',x:18,y:250},{t:'b',x:-15,y:375},{t:'b',x:15,y:370}],t:[[-5,243,'1W']],n:'少し右に曲がったミドル。右はすぐOB。ティーショットは左半分（左のラフまでは向かない）。2打目でピンを攻めやすくなる。'},
 },
 arima:{
  1:{"c": [[0, 0], [0, 383]], "hz": [{"t": "ob", "side": "R", "from": 0, "to": 383}, {"t": "b", "x": 12, "y": 368, "nd": 1}, {"t": "b", "x": -12, "y": 392, "nd": 1}], "t": [[-8, 240, "1W"]], "n": "右OB・左セーフ。左サイドを狙う。グリーンは右手前と左奥にバンカー（ゴリゴル動画）。"},
  2:{"c": [[0, 0], [0, 240], [-30, 446]], "hz": [{"t": "ob", "side": "R", "from": 0, "to": 446}, {"t": "w", "x": -26, "y": 89, "rx": 7, "ry": 13, "nd": 1}, {"t": "w", "x": 66, "y": 312, "rx": 8, "ry": 34}, {"t": "b", "x": -18, "y": 404, "ry": 11}, {"t": "b", "x": 16, "y": 431, "nd": 1}, {"t": "b", "x": -20, "y": 445, "nd": 1}], "t": [[-10, 240, "1W"], [-22, 421, "4H"]], "n": "一番長いミドル・ドラコン推奨（楽天GORA）。正面奥の鉄塔を狙う。右に行くと白ティーから250yでOBの池まで突き抜ける。2打目は番手が大きくなるので、狭いグリーン右側のOBに注意（楽天GORA）。左はセーフ（GOLF BACCERS 2026）。グリーンは左・右・左手前にバンカー、ティーの左前と右の中ほど（約278〜346y）に池（GDO・楽天GORAのホール図）。"},
  3:{"c": [[0, 0], [0, 460]], "hz": [{"t": "ob", "side": "L", "from": 0, "to": 460}, {"t": "ob", "side": "R", "from": 0, "to": 460}, {"t": "b", "x": 0, "y": 225, "ry": 11}, {"t": "b", "x": 12, "y": 446, "nd": 1}, {"t": "b", "x": -12, "y": 446, "nd": 1}], "t": [[-8, 240, "1W"], [-4, 396, "7I"]], "n": "左右OB。ずっと上りで距離が長く感じる。前のバンカーは越えるのに220y。グリーンは右手前・左手前にバンカー（ゴリゴル動画）。"},
  4:{"c": [[0, 0], [0, 165]], "hz": [{"t": "b", "x": 12, "y": 152, "nd": 1}, {"t": "b", "x": -12, "y": 152, "nd": 1}, {"t": "b", "x": 20, "y": 165, "nd": 1}], "t": [], "n": "グリーンは右手前・左手前と右に大きなバンカー（ゴリゴル動画）。"},
  5:{"c": [[0, 0], [0, 325]], "hz": [{"t": "ob", "side": "R", "from": 0, "to": 325}, {"t": "w", "x": -28, "y": 320, "rx": 8, "ry": 12, "nd": 1}, {"t": "b", "x": 18, "y": 320, "nd": 1}], "t": [[-6, 193, "4H"]], "n": "ブラインドの打ち下ろし。右OB、左は一部セーフ。グリーン左横に池・右にバンカー（ゴリゴル動画）。"},
  6:{"c": [[0, 0], [0, 158]], "hz": [{"t": "b", "x": -14, "y": 145, "nd": 1}], "t": [], "n": "目の前は谷。左手前に大きなバンカー。右に外すと難しいので少し左を狙う（ゴリゴル動画）。"},
  7:{"c": [[0, 0], [0, 230], [30, 369]], "hz": [{"t": "ob", "side": "R", "from": 0, "to": 369}, {"t": "b", "x": 12, "y": 360, "nd": 1}], "t": [[0, 240, "1W"]], "n": "右OB・左セーフ。広いので思い切ってフェアウェイの真ん中へ（ゴリゴル動画）。2打目の地点は左下がりのライで球が上がりにくいので、低い球で花道から乗せる（楽天GORA）。"},
  8:{"c": [[0, 0], [15, 200], [-10, 350], [0, 479]], "hz": [{"t": "ob", "side": "L", "from": 0, "to": 479}, {"t": "ob", "side": "R", "from": 0, "to": 479}, {"t": "b", "x": 0, "y": 494, "nd": 1}], "t": [[22, 245, "1W"], [-4, 418, "3H"]], "n": "S字のロング（右に曲がって左サイドを上る）。右OB、左は途中からOB、左に突き抜けるOBが約240y。飛ぶ人は右の木の上を狙う。2打目以降は上りで約10y長く見る。グリーン奥にバンカー（ゴリゴル動画）。ティーショットはバンカー越えの2オン狙いか、正面から確実に3オンか。正面は240y飛ぶと突き抜ける（楽天GORA）。"},
  9:{"c": [[0, 0], [0, 400]], "hz": [{"t": "ob", "side": "R", "from": 0, "to": 400}, {"t": "b", "x": 0, "y": 179, "ry": 16}, {"t": "b", "x": 0, "y": 380, "nd": 1}], "t": [[-5, 240, "1W"], [0, 311, "58°"]], "n": "左セーフ・右OB。正面のバンカーは越えるのに約198y（衛星写真の位置。ゴリゴル動画の160yは白ティー）、その少し右を狙う。2打目はきつい上りでグリーンが見えない、約15y長く見る。グリーン手前に大きなバンカー（ゴリゴル動画）。"},
  10:{"c": [[0, 0], [0, 370]], "hz": [{"t": "ob", "side": "L", "from": 0, "to": 370}, {"t": "ob", "side": "R", "from": 0, "to": 370}, {"t": "b", "x": -15, "y": 360, "nd": 1}, {"t": "b", "x": 12, "y": 355, "nd": 1}], "t": [[-8, 240, "1W"]], "n": "左右OBだが右は浅い、左は山までセーフ→左狙い（ゴリゴル動画）。右が狭く見える、安全は左（サンテレビ）。狙い目はフェアウェイ左サイド。グリーンは砲台で止まりにくい（サンテレビ）。"},
  11:{"c": [[0, 0], [0, 481]], "hz": [{"t": "ob", "side": "L", "from": 0, "to": 481}, {"t": "ob", "side": "R", "from": 0, "to": 481}, {"t": "b", "x": -10, "y": 215, "ry": 11}, {"t": "b", "x": 10, "y": 215, "ry": 11}, {"t": "b", "x": 18, "y": 460, "nd": 1}, {"t": "b", "x": -14, "y": 465, "nd": 1}], "t": [[-14, 240, "1W"], [-4, 420, "3H"]], "n": "まっすぐのロング（サンテレビ）。左右OB。真ん中に大きなバンカーが2つ、越えるのに220y。グリーンへは上り。グリーン右に2つ・左手前にバンカー（ゴリゴル動画）。2打目地点からグリーン方向は見えにくく、バンカーがあるのが見えない（サンテレビ）。バンカーに気をつけて、飛ぶ人は越えていく（ゴリゴル動画）。ティーショットのバンカー越えはホワイトティーからキャリー225y。2打目は右前方の池やOBに注意して、まっすぐグリーン方向。グリーンは奥から速い（楽天GORA）。"},
  12:{"c": [[0, 0], [0, 413]], "hz": [{"t": "ob", "side": "L", "from": 0, "to": 413}, {"t": "ob", "side": "R", "from": 0, "to": 413}, {"t": "b", "x": 18, "y": 246, "ry": 8}], "t": [[-10, 240, "1W"], [0, 311, "58°"]], "n": "軽い打ち下ろし（ゴリゴル動画・サンテレビ）。左右OB。右のバンカーは越えるのに約254y（衛星写真の位置。ゴリゴル動画の240yは白ティー）、飛ばない人は左狙い（ゴリゴル動画）。打ち下ろしで、ティーショットで距離を稼ぐのが大事。バンカー越えが最高だが、欲張らず左でもOK（サンテレビ）。"},
  13:{"c": [[0, 0], [0, 250], [-25, 425]], "hz": [{"t": "ob", "side": "L", "from": 0, "to": 425}, {"t": "ob", "side": "R", "from": 0, "to": 425}, {"t": "b", "x": -12, "y": 412, "nd": 1}, {"t": "b", "x": -38, "y": 410, "nd": 1}], "t": [[0, 240, "1W"], [0, 344, "52°"]], "n": "左ドッグレッグ。左右OBだが広め、鉄塔方向を狙う。グリーンは右手前（見えない）と左手前（小さい）にバンカー（ゴリゴル動画）。左に傾斜があり、ティーショットの落とし所が大事（サンテレビ）。両サイドOB、右に少し行くとすぐOB（サンテレビ）。"},
  14:{"c": [[0, 0], [0, 158]], "hz": [{"t": "w", "x": 28, "y": 140, "rx": 10, "ry": 18, "nd": 1}, {"t": "b", "x": -14, "y": 150, "nd": 1}], "t": [], "n": "大きな打ち下ろしで約15y短く見る。グリーン周りにバンカー、右に池（ゴリゴル動画）。打ち下ろしの140ydのショート（サンテレビ）。"},
  15:{"c": [[0, 0], [0, 300]], "hz": [{"t": "ob", "side": "L", "from": 0, "to": 300}, {"t": "ob", "side": "R", "from": 0, "to": 300}, {"t": "b", "x": 14, "y": 288, "nd": 1}, {"t": "b", "x": -14, "y": 288, "nd": 1}], "t": [[3, 245, "1W"]], "n": "左右OBだがかなり広い。ティーから少し見えにくい、フェアウェイ真ん中へ。短い分、グリーン右手前・左手前の大きなバンカーで難しくしている（ゴリゴル動画）。飛ばし屋は1オンも狙える短いミドル。グリーン手前にバンカー。左に曲げると林の中の土（ベアグラウンド）になる（サンテレビ）。左サイドが最短だが、1オン以外は正面のバンカーか左の林に捕まりやすいので、ティーショットはフェアウェイ中央へ（楽天GORA）。"},
  16:{"c": [[0, 0], [0, 425]], "hz": [{"t": "ob", "side": "L", "from": 0, "to": 425}, {"t": "b", "x": -14, "y": 410, "nd": 1}, {"t": "b", "x": 18, "y": 420, "nd": 1}], "t": [[8, 240, "1W"], [0, 344, "52°"]], "n": "長いミドル。右がいい、左がOB。左右とも広め（ゴリゴル動画）。フェアウェイが広く思い切り打てる（サンテレビ）。グリーンは左手前と右にバンカー（ゴリゴル動画）。"},
  17:{"c": [[0, 0], [0, 170]], "hz": [{"t": "b", "x": -14, "y": 158, "nd": 1}], "t": [], "n": "表示より約5y長く見る。左手前に大きなバンカー、グリーン右側が安全（ゴリゴル動画）。170ydのショート（サンテレビ）。"},
  18:{"c": [[0, 0], [0, 280], [-30, 515]], "hz": [{"t": "b", "x": -15, "y": 232, "ry": 9}, {"t": "b", "x": -18, "y": 500, "nd": 1}, {"t": "b", "x": -42, "y": 500, "nd": 1}], "t": [[5, 193, "4H"], [0, 372, "3H"]], "n": "左ドッグレッグ。左のバンカーは越えるのに240y、飛ばない人は右へ。グリーンは右手前・左手前にバンカー（ゴリゴル動画）。飛ばし屋は左の木の上を越えてショートカットを狙う（約300y・サンテレビ）。2打目以降もフェアウェイバンカーとグリーン手前のバンカーに注意。2打目で200y以上残ると手前のバンカーに入りやすい（サンテレビ）。"},
 },
};

// 左右と奥が OB／セーフ／池 など（ホール解説・口コミから）
const HOLE_SIDES={"arima": {"1": {"L": "セーフ（ゴリゴル動画）", "R": "OB（ゴリゴル動画）"}, "2": {"L": "セーフ（GOLF BACCERS 2026）", "R": "OB・右に行くと白ティーから250yでOBの池（楽天GORA）"}, "3": {"L": "OB（ゴリゴル動画）", "R": "OB（ゴリゴル動画）"}, "4": {"L": "情報なし", "R": "情報なし"}, "5": {"L": "一部セーフ（ゴリゴル動画）／グリーン左に池", "R": "OB（ゴリゴル動画）"}, "6": {"L": "グリーン左手前に大きなバンカー", "R": "外すと難しい（ゴリゴル動画）", "F": "谷（目の前）", "B": "OB（大きく越えると・公式）"}, "7": {"L": "セーフ（ゴリゴル動画）", "R": "OB（ゴリゴル動画）"}, "8": {"L": "OB・約240yで突き抜けOB（ゴリゴル動画）", "R": "OB（ゴリゴル動画）"}, "9": {"L": "セーフ（ゴリゴル動画）", "R": "OB（ゴリゴル動画）"}, "10": {"L": "OB（山まではセーフ・ゴリゴル動画）／狙い目（サンテレビ）", "R": "OB（浅い・ゴリゴル動画）／狭く見える（サンテレビ）"}, "11": {"L": "OB（ゴリゴル動画）", "R": "OB（ゴリゴル動画）"}, "12": {"L": "OB（ゴリゴル動画）", "R": "OB（ゴリゴル動画）"}, "13": {"L": "OB（広め・ゴリゴル動画）／傾斜あり（サンテレビ）", "R": "OB（少し行くとすぐOB・サンテレビ）"}, "14": {"L": "情報なし", "R": "池（ゴリゴル動画）"}, "15": {"L": "OB（広い・ゴリゴル動画）", "R": "OB（広い・ゴリゴル動画）"}, "16": {"L": "OB（ゴリゴル動画）", "R": "狙い目（ゴリゴル動画）"}, "17": {"L": "グリーン左手前に大きなバンカー", "R": "安全（ゴリゴル動画）"}, "18": {"L": "情報なし（左に240y越えのバンカー）", "R": "飛ばない人の狙い目（ゴリゴル動画）"}}, "tojo": {"1": {"L": "情報なし", "R": "情報なし", "F": "ティー前方に池（公式イラスト）"}, "2": {"L": "情報なし", "R": "情報なし", "F": "2打目が池越え（公式）・横切る池まで約265y（レギュラーティー。実際に回った人の動画のコース図ではバックティー500yから約280y）", "B": "危険（公式）"}, "3": {"L": "情報なし", "R": "情報なし", "F": "池越え（公式）", "B": "危険（公式）"}, "4": {"L": "情報なし", "R": "情報なし", "F": "グリーン手前が狭い（公式）"}, "5": {"L": "OBの記載なし（左だと2打目でグリーンを狙えない・公式）", "R": "OB（公式）"}, "6": {"L": "情報なし（公式は「左側から攻略」）", "R": "池（公式イラスト）"}, "7": {"L": "セーフ（2打目はグリーンを狙えない・公式）", "R": "情報なし"}, "8": {"L": "情報なし", "R": "OB（2打目から・公式）／グリーン右に池（公式イラスト）"}, "9": {"L": "情報なし", "R": "情報なし", "F": "池越え（公式イラスト・じゃらん）"}, "10": {"L": "グリーン左に深い谷（公式）", "R": "情報なし"}, "11": {"L": "情報なし", "R": "グリーン右に池（公式イラスト）", "B": "禁物（公式）"}, "12": {"L": "2打目地点の左に池（公式イラスト）", "R": "ティー右前に池（公式イラスト）"}, "13": {"L": "情報なし", "R": "OB（公式）", "F": "ティー前方に池（公式イラスト・じゃらん）"}, "14": {"L": "情報なし", "R": "安全（公式）"}, "15": {"L": "落とし穴あり（公式・中身の記載なし）", "R": "落とし穴あり（公式・中身の記載なし）", "F": "ティー前方に池（公式イラスト）"}, "16": {"L": "グリーン左はトラブル（公式）", "R": "狙い目（公式）"}, "17": {"L": "情報なし", "R": "情報なし"}, "18": {"L": "2打目は左から攻める（公式）", "R": "グリーン右は要注意（公式）"}}, "taka": {"1": {"L": "情報なし", "R": "2打目は右バンカーに注意（ショットナビ）"}, "2": {"L": "セーフ（林・脱出に苦労）（ショットナビ）", "R": "OB（グリーンまで続く）（ショットナビ）"}, "3": {"L": "セーフ（林・脱出困難）（ショットナビ）", "R": "OB（右バンカーの先）（ショットナビ）"}, "4": {"L": "情報なし", "R": "情報なし", "F": "池越え（じゃらん）"}, "5": {"L": "セーフ（林・脱出に苦労）（ショットナビ）", "R": "狙い目（じゃらん・ショットナビ）", "F": "グリーン手前の両側に池（2020年3月の動画のティーからの景色で確認・2004年のプレー記とも一致）"}, "6": {"L": "情報なし", "R": "情報なし", "F": "グリーン手前にバンカー（じゃらん）"}, "7": {"L": "バンカー（ショットナビ）", "R": "情報なし", "F": "グリーン右手前に池（ショットナビ・プレー記）"}, "8": {"L": "情報なし", "R": "OB（突き抜け・跳ね）（ショットナビ）"}, "9": {"L": "隣のホールでセーフ（脱出に苦労）（ショットナビ）", "R": "狙い目（ショットナビ）"}, "10": {"L": "情報なし", "R": "OB（グリーン右も）（ショットナビ）"}, "11": {"L": "情報なし", "R": "OB（ショットナビ）", "B": "OB（ショットナビ）"}, "12": {"L": "OB（ショットナビ）", "R": "傾斜で戻る（ショットナビ）"}, "13": {"L": "OB（じゃらん・ショットナビ）", "R": "OB（じゃらん・ショットナビ）"}, "14": {"L": "情報なし", "R": "情報なし", "F": "谷越え（じゃらん・ショットナビ）"}, "15": {"L": "情報なし", "R": "情報なし", "F": "グリーン手前に池（じゃらん・ショットナビ）", "B": "OB（ショットナビ）"}, "16": {"L": "OB（ショットナビ）", "R": "2打目は右から（ショットナビ）"}, "17": {"L": "情報なし", "R": "情報なし", "F": "谷越え（じゃらん・ショットナビ）"}, "18": {"L": "狙い目（ショットナビ）", "R": "OB（ショットナビ）"}}};
// OBの範囲（ティーからのヤード）…出典に場所が書いてある時だけ
const OB_RANGE={arima:{8:{L:[240,9999]}},tojo:{8:{R:[200,9999]}},taka:{3:{R:[180,9999]}}};
// GDOスコアアプリ：スコア96〜105のユーザーのデータ（集計 2025年9月〜2026年8月・有馬は2025年10月〜2026年9月）rank=難易度順位 avg=平均スコア fw=FWキープ率 ob=OB率
const HOLE_STATS={"arima": {"1": {"rank": 5, "avg": 5.74, "putt": 2.04, "gir": 5, "fw": 41, "ob": 22, "bunker": 38}, "2": {"rank": 1, "avg": 5.89, "putt": 1.96, "gir": 1, "fw": 53, "ob": 32, "bunker": 28}, "3": {"rank": 13, "avg": 6.5, "putt": 1.96, "gir": 17, "fw": 28, "ob": 44, "bunker": 53}, "4": {"rank": 16, "avg": 3.98, "putt": 1.89, "gir": 24, "fw": 0, "ob": 14, "bunker": 47}, "5": {"rank": 10, "avg": 5.38, "putt": 1.96, "gir": 16, "fw": 53, "ob": 45, "bunker": 19}, "6": {"rank": 15, "avg": 4.09, "putt": 2.01, "gir": 26, "fw": 0, "ob": 24, "bunker": 25}, "7": {"rank": 9, "avg": 5.49, "putt": 2.05, "gir": 15, "fw": 41, "ob": 20, "bunker": 33}, "8": {"rank": 8, "avg": 6.75, "putt": 1.95, "gir": 9, "fw": 69, "ob": 46, "bunker": 28}, "9": {"rank": 3, "avg": 5.75, "putt": 1.95, "gir": 2, "fw": 55, "ob": 16, "bunker": 51}, "10": {"rank": 6, "avg": 5.66, "putt": 1.91, "gir": 3, "fw": 46, "ob": 28, "bunker": 39}, "11": {"rank": 12, "avg": 6.49, "putt": 2.02, "gir": 13, "fw": 55, "ob": 35, "bunker": 36}, "12": {"rank": 7, "avg": 5.51, "putt": 1.94, "gir": 5, "fw": 50, "ob": 6, "bunker": 47}, "13": {"rank": 2, "avg": 5.85, "putt": 2.02, "gir": 3, "fw": 51, "ob": 22, "bunker": 16}, "14": {"rank": 17, "avg": 4.01, "putt": 2, "gir": 27, "fw": 0, "ob": 24, "bunker": 30}, "15": {"rank": 18, "avg": 4.78, "putt": 1.98, "gir": 43, "fw": 49, "ob": 13, "bunker": 41}, "16": {"rank": 4, "avg": 5.66, "putt": 1.84, "gir": 3, "fw": 57, "ob": 36, "bunker": 20}, "17": {"rank": 14, "avg": 4.1, "putt": 1.89, "gir": 18, "fw": 0, "ob": 22, "bunker": 39}, "18": {"rank": 11, "avg": 6.32, "putt": 1.93, "gir": 19, "fw": 46, "ob": 23, "bunker": 46}}, "tojo": {"1": {"rank": 14, "avg": 5.43, "putt": 2.26, "gir": 29.0, "fw": 52.0, "ob": 19.0, "bunker": 29.0}, "2": {"rank": 1, "avg": 7.11, "putt": 2.08, "gir": 8.0, "fw": 51.0, "ob": 26.0, "bunker": 1.0}, "3": {"rank": 12, "avg": 5.45, "putt": 2.08, "gir": 24.0, "fw": 49.0, "ob": 50.0, "bunker": 22.0}, "4": {"rank": 5, "avg": 5.81, "putt": 2.06, "gir": 6.0, "fw": 54.0, "ob": 39.0, "bunker": 19.0}, "5": {"rank": 8, "avg": 5.6, "putt": 2.04, "gir": 16.0, "fw": 53.0, "ob": 57.0, "bunker": 13.0}, "6": {"rank": 16, "avg": 4.36, "putt": 2.14, "gir": 19.0, "fw": 0.0, "ob": 36.0, "bunker": 29.0}, "7": {"rank": 4, "avg": 5.8, "putt": 2.01, "gir": 6.0, "fw": 50.0, "ob": 38.0, "bunker": 18.0}, "8": {"rank": 6, "avg": 6.64, "putt": 2.12, "gir": 17.0, "fw": 52.0, "ob": 42.0, "bunker": 13.0}, "9": {"rank": 18, "avg": 4.03, "putt": 2.07, "gir": 39.0, "fw": 0.0, "ob": 12.0, "bunker": 11.0}, "10": {"rank": 3, "avg": 5.9, "putt": 2.18, "gir": 7.0, "fw": 51.0, "ob": 10.0, "bunker": 7.0}, "11": {"rank": 11, "avg": 5.46, "putt": 2.03, "gir": 14.0, "fw": 52.0, "ob": 22.0, "bunker": 31.0}, "12": {"rank": 2, "avg": 6.89, "putt": 2.17, "gir": 12.0, "fw": 55.0, "ob": 46.0, "bunker": 21.0}, "13": {"rank": 7, "avg": 5.64, "putt": 2.17, "gir": 15.0, "fw": 58.0, "ob": 39.0, "bunker": 18.0}, "14": {"rank": 15, "avg": 4.42, "putt": 2.12, "gir": 15.0, "fw": 0.0, "ob": 23.0, "bunker": 34.0}, "15": {"rank": 13, "avg": 6.46, "putt": 2.08, "gir": 23.0, "fw": 51.0, "ob": 45.0, "bunker": 24.0}, "16": {"rank": 10, "avg": 5.49, "putt": 2.01, "gir": 15.0, "fw": 53.0, "ob": 17.0, "bunker": 23.0}, "17": {"rank": 17, "avg": 4.07, "putt": 2.07, "gir": 29.0, "fw": 0.0, "ob": 16.0, "bunker": 37.0}, "18": {"rank": 9, "avg": 5.55, "putt": 2.1, "gir": 11.0, "fw": 51.0, "ob": 13.0, "bunker": 5.0}}, "taka": {"1": {"rank": 2, "avg": 6.86, "putt": 2.1, "gir": 12.0, "fw": 36.0, "ob": 56.0, "bunker": 19.0}, "2": {"rank": 3, "avg": 5.79, "putt": 2.07, "gir": 6.0, "fw": 52.0, "ob": 20.0, "bunker": 37.0}, "3": {"rank": 1, "avg": 5.87, "putt": 2.05, "gir": 4.0, "fw": 37.0, "ob": 35.0, "bunker": 37.0}, "4": {"rank": 18, "avg": 4.0, "putt": 2.07, "gir": 34.0, "fw": 0.0, "ob": 16.0, "bunker": 19.0}, "5": {"rank": 13, "avg": 6.43, "putt": 2.05, "gir": 24.0, "fw": 37.0, "ob": 22.0, "bunker": 0.0}, "6": {"rank": 16, "avg": 4.24, "putt": 2.09, "gir": 20.0, "fw": 0.0, "ob": 3.0, "bunker": 56.0}, "7": {"rank": 6, "avg": 5.78, "putt": 2.04, "gir": 7.0, "fw": 47.0, "ob": 17.0, "bunker": 23.0}, "8": {"rank": 10, "avg": 5.68, "putt": 2.16, "gir": 12.0, "fw": 41.0, "ob": 21.0, "bunker": 20.0}, "9": {"rank": 12, "avg": 5.51, "putt": 2.06, "gir": 15.0, "fw": 42.0, "ob": 26.0, "bunker": 25.0}, "10": {"rank": 8, "avg": 5.71, "putt": 2.09, "gir": 9.0, "fw": 43.0, "ob": 38.0, "bunker": 16.0}, "11": {"rank": 9, "avg": 5.7, "putt": 2.05, "gir": 11.0, "fw": 51.0, "ob": 37.0, "bunker": 33.0}, "12": {"rank": 5, "avg": 5.76, "putt": 2.06, "gir": 9.0, "fw": 42.0, "ob": 39.0, "bunker": 22.0}, "13": {"rank": 4, "avg": 6.73, "putt": 2.06, "gir": 19.0, "fw": 43.0, "ob": 58.0, "bunker": 20.0}, "14": {"rank": 15, "avg": 4.42, "putt": 2.06, "gir": 16.0, "fw": 0.0, "ob": 41.0, "bunker": 23.0}, "15": {"rank": 14, "avg": 5.4, "putt": 2.07, "gir": 22.0, "fw": 48.0, "ob": 35.0, "bunker": 15.0}, "16": {"rank": 11, "avg": 5.56, "putt": 2.09, "gir": 14.0, "fw": 49.0, "ob": 32.0, "bunker": 15.0}, "17": {"rank": 17, "avg": 4.28, "putt": 2.09, "gir": 20.0, "fw": 0.0, "ob": 35.0, "bunker": 27.0}, "18": {"rank": 7, "avg": 5.74, "putt": 2.04, "gir": 6.0, "fw": 52.0, "ob": 38.0, "bunker": 28.0}}};
// OBの線：ルートの曲がり角で線が折り返して出る「ギザギザ」を消す（進む向きと逆に戻る点は捨てる）
function obSmooth(P){const k=[];P.forEach(p=>{if(k.length>=2){const a=k[k.length-2],b=k[k.length-1];if((b[0]-a[0])*(p[0]-b[0])+(b[1]-a[1])*(p[1]-b[1])<0)return;}if(k.length&&Math.hypot(p[0]-k[k.length-1][0],p[1]-k[k.length-1][1])<.5)return;k.push(p);});return k;}
function sideKind(t){if(!t||/^情報なし/.test(t))return 'na';if(/記載なし/.test(t))return 'neutral';if(/セーフ|安全|傾斜で戻る/.test(t))return 'good';if(/OB|池|谷|危険|トラブル|禁物|要注意|落とし穴|バンカー/.test(t))return 'bad';return 'neutral';}
function sideCls(t){return {na:'text-muted',neutral:'text-fg',good:'text-accent',bad:'text-warn'}[sideKind(t)];}
function sideMark(t){return {na:'？',neutral:'△',good:'◯',bad:'✕'}[sideKind(t)];}

// 1打目の位置を、トラックマンのトータル距離に合わせる（向きはそのまま）
function tmAdjust(m){const t=m.t||[];if(!t[0]||typeof MYCLUBS==='undefined'||t[0][4]==='chord')return m;const code=clubCode(t[0][2]);const c=code&&MYCLUBS[code];if(!c||c.src==='仮')return m;
  const D=typeof t[0][3]==='number'?t[0][3]:(c.total||c.carry),L=Math.hypot(t[0][0],t[0][1]);if(!L)return m;const k=D/L;return {...m,t:[[t[0][0]*k,t[0][1]*k,t[0][2]],...t.slice(1)]};}
// 1打目の球の位置を、ティーからまっすぐ測った距離＝自分のトータル飛距離に合わせる（曲がったホールでも表紙・番手表と同じ数字に。12/11 洋平さん「ドライバーは242yにそろえる」）
function teeChord(key,n,m){const t=m.t||[];if(!t[0]||typeof MYCLUBS==='undefined'||typeof t[0][3]==='number')return m;const c=MYCLUBS[clubCode(t[0][2])];if(!c||c.src==='仮')return m;
  const IL=(ILLUS[key]||[]).find(v=>v.holes[n]);if(!IL)return m;const hi=IL.holes[n],r=hi.r,s=hi.s,dt=teeShift(key,n);
  const T0=dt>=0?routeAt(r,dt*s).p:(()=>{const u=routeAt(r,0).u;return [r[0][0]+u[0]*dt*s,r[0][1]+u[1]*dt*s];})();const D=c.total||c.carry;
  const f=k=>{const a=routeAt(r,t[0][1]*k*s),x=t[0][0]*k;return Math.hypot(a.p[0]-a.u[1]*x*s-T0[0],a.p[1]+a.u[0]*x*s-T0[1])/s;};
  let lo=.3,up=2;if(f(up)<D||f(lo)>D)return m;for(let i=0;i<40;i++){const k=(lo+up)/2;if(f(k)<D)lo=k;else up=k;}const k=(lo+up)/2;
  return {...m,t:[[t[0][0]*k,t[0][1]*k,t[0][2],undefined,'chord'],...t.slice(1)]};}
// ── 図を描く ──
function holeLen(c){let s=0;for(let i=1;i<c.length;i++)s+=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);return s;}
function alongPt(c,d){ // 中心線上でティーから d ヤードの点
  for(let i=1;i<c.length;i++){const L=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);if(d<=L){const r=d/L;return[c[i-1][0]+(c[i][0]-c[i-1][0])*r,c[i-1][1]+(c[i][1]-c[i-1][1])*r];}d-=L;}
  return c[c.length-1];}
function holeSVG(m,par,yards,opt){m=tmAdjust(m);
  const c=m.c,G=c[c.length-1];const P=([x,y])=>`${x},${-y}`;
  const xs=[...c.map(p=>p[0]),...m.hz.map(h=>h.x||0)];let minX=Math.min(...xs)-72,maxX=Math.max(...xs)+72;if(maxX-minX<230){const e=(230-(maxX-minX))/2;minX-=e;maxX+=e;}
  const top=G[1]+34;const W=maxX-minX,H=top+30;
  const line=c.map(P).join(' ');
  const off=(dx,from,to)=>{const pts=[];for(let d=from;d<=to;d+=10){const p=alongPt(c,d);pts.push([p[0]+dx,p[1]]);}return pts.map(P).join(' ');};
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${-top} ${W} ${H}" class="block h-auto w-full" font-family="sans-serif">`;
  s+=`<rect x="${minX}" y="${-top}" width="${W}" height="${H}" fill="#2f5d31"/>`;
  s+=`<polyline points="${line}" fill="none" stroke="#4d8a43" stroke-width="86" stroke-linecap="round" stroke-linejoin="round"/>`;
  if(par>3)s+=`<polyline points="${off(0,Math.min(120,yards*0.35),Math.max(0,holeLen(c)-25))}" fill="none" stroke="#7cc160" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>`;
  // 谷
  m.hz.filter(h=>h.t==='v').forEach(h=>{const a=alongPt(c,h.from),b=alongPt(c,h.to);const w=h.side==='C'?W:Math.max(10,a[0]-20-minX);s+=`<rect x="${minX}" y="${-b[1]}" width="${w}" height="${b[1]-a[1]}" fill="#6b5a3a" opacity=".8"/><text x="${h.side==='C'?a[0]+30:minX+6}" y="${-(a[1]+b[1])/2+4}" font-size="11" fill="#f5e9c8">谷</text>`;});
  // 池
  m.hz.filter(h=>h.t==='w').forEach(h=>{s+=`<ellipse cx="${h.x}" cy="${-h.y}" rx="${h.rx}" ry="${h.ry}" fill="#3d8fd6" stroke="#2a6fae" stroke-width="1.5"/>`;});
  // バンカー
  m.hz.filter(h=>h.t==='b').forEach(h=>{s+=`<ellipse cx="${h.x}" cy="${-h.y}" rx="8" ry="6" fill="#efe2b8" stroke="#cdb983" stroke-width="1"/>`;});
  // 障害物までの距離（ティーから）
  m.hz.filter(h=>(h.t==='w'||h.t==='b')&&!h.nd).forEach(h=>{const ry=h.t==='w'?h.ry:6,rx=h.t==='w'?h.rx:8;const f=Math.round(h.y-ry),k=Math.round(h.y+ry);
    const cx0=alongPt(c,h.y)[0];const left=h.x<cx0;const tx=left?h.x-rx-3:h.x+rx+3;
    s+=`<text x="${tx}" y="${-h.y+3}" font-size="8.5" font-weight="bold" fill="#fff" stroke="#123" stroke-width="2.2" paint-order="stroke" text-anchor="${left?'end':'start'}">${h.t==='w'?`${f}〜${k}y`:`${f}y/越え${k}`}</text>`;});
  // 目印の木
  m.hz.filter(h=>h.t==='t').forEach(h=>{s+=`<circle cx="${h.x}" cy="${-h.y}" r="7" fill="#1d3f1e" stroke="#0f2a10"/><text x="${h.x+10}" y="${-h.y+4}" font-size="10" fill="#fff">目印の木</text>`;});
  // OB
  m.hz.filter(h=>h.t==='ob').forEach(h=>{const dx=h.side==='L'?-47:47;s+=`<polyline points="${off(dx,h.from,h.to)}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 5"/>`;const p=alongPt(c,(h.from+h.to)/2);s+=`<text x="${p[0]+dx+(h.side==='L'?-4:4)}" y="${-p[1]}" font-size="11" font-weight="bold" fill="#fff" text-anchor="${h.side==='L'?'end':'start'}">OB</text>`;});
  // 残り距離の目盛り
  const len=holeLen(c);
  if(par>3)[250,200,150,100,50].forEach(r=>{const d=len-r;if(d<30)return;const p=alongPt(c,d);s+=`<line x1="${p[0]-17}" y1="${-p[1]}" x2="${p[0]+17}" y2="${-p[1]}" stroke="#fff" stroke-opacity=".45" stroke-width="1"/><text x="${p[0]-20}" y="${-p[1]+3.5}" font-size="9" fill="#fff" fill-opacity=".8" text-anchor="end">${r}</text>`;});
  // 左右の状態
  if(opt&&opt.sides){const mid=alongPt(c,Math.min(70,holeLen(c)*0.3));const col=t=>sideKind(t)==='bad'?'#ff8a80':sideKind(t)==='good'?'#b9f6ca':'#fff';
    [['L',minX+4,'start'],['R',maxX-4,'end']].forEach(([k,xx,an])=>{const t=opt.sides[k];if(sideKind(t)==='na')return;const short=t.replace(/（.*/,'');s+=`<text x="${xx}" y="${-mid[1]}" font-size="11" font-weight="bold" fill="${col(t)}" text-anchor="${an}" stroke="#123" stroke-width="2.5" paint-order="stroke">${k==='L'?'← 左':'右 →'}</text><text x="${xx}" y="${-mid[1]+13}" font-size="10" font-weight="bold" fill="${col(t)}" text-anchor="${an}" stroke="#123" stroke-width="2.5" paint-order="stroke">${esc(short)}</text>`;});
    if(opt.sides.B){s+=`<text x="${G[0]}" y="${-G[1]-(opt.g?opt.g.d/2:15)-6}" font-size="9.5" font-weight="bold" fill="#ff8a80" text-anchor="middle" stroke="#123" stroke-width="2.5" paint-order="stroke">奥：${esc(opt.sides.B.replace(/（.*/,''))}</text>`;}}
  // グリーン（形・段・傾斜）とピン
  const g=(opt&&opt.g)||{w:26,d:30},pin=(opt&&opt.pin)||{x:0,y:0};const PX=G[0]+pin.x,PY=G[1]+pin.y;
  s+=`<ellipse cx="${G[0]}" cy="${-G[1]}" rx="${g.w/2}" ry="${g.d/2}" fill="#9be07f" stroke="#e8f7df" stroke-width="1.5"/>`;
  if(g.tiers>1)for(let k=1;k<g.tiers;k++){const yy=G[1]-g.d/2+g.d*k/g.tiers;s+=`<line x1="${G[0]-g.w/2+3}" y1="${-yy}" x2="${G[0]+g.w/2-3}" y2="${-yy}" stroke="#5f9e4c" stroke-width="1.5" stroke-dasharray="3 2"/>`;}
  if(g.slope!=null){const a=g.slope*Math.PI/180;const dx=Math.sin(a)*7,dy=Math.cos(a)*7;s+=`<line x1="${G[0]+dx}" y1="${-(G[1]+dy)}" x2="${G[0]-dx}" y2="${-(G[1]-dy)}" stroke="#2e6b2a" stroke-width="2" marker-end="url(#ar)"/>`;}
  s+=`<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2e6b2a"/></marker></defs>`;
  s+=`<line x1="${PX}" y1="${-PY}" x2="${PX}" y2="${-PY-18}" stroke="#fff" stroke-width="1.5"/><path d="M${PX} ${-PY-18} l10 3.5 l-10 3.5z" fill="#e53935"/><circle cx="${PX}" cy="${-PY}" r="1.8" fill="#111"/>`;
  s+=`<rect x="-7" y="-6" width="14" height="10" rx="2" fill="#b7e39c" stroke="#fff"/>`;
  // ボールの集まる範囲（トラックマンのブレ）
  const T=m.t||[];const cl=opt&&opt.club;
  if(cl&&cl.side!=null&&T[0]){const u=[T[0][0],T[0][1]];const L0=Math.hypot(u[0],u[1]);const ux=u[0]/L0,uy=u[1]/L0;const D=cl.total||cl.carry;
    const cx=ux*D+uy*cl.side,cy=uy*D-ux*cl.side;const ang=Math.atan2(ux,uy)*180/Math.PI;
    s+=`<ellipse cx="${cx}" cy="${-cy}" rx="${Math.max(6,1.5*(cl.sdSide||10))}" ry="${Math.max(6,1.5*(cl.sdCarry||8))}" transform="rotate(${ang} ${cx} ${-cy})" fill="#ffd54a" fill-opacity=".18" stroke="#ffd54a" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    s+=`<text x="${cx}" y="${-cy+Math.max(6,1.5*(cl.sdCarry||8))+11}" font-size="8.5" fill="#ffd54a" text-anchor="middle" font-weight="bold">あなたの${cl.c}（平均）</text>`;}
  // 狙い
  let prev=[0,0];
  s+=hmRoute([prev,...T,[PX,PY]].map(t=>t[0]+','+(-t[1])).join(' '),2);
  prev=[0,0];
  T.forEach((t,i)=>{const d=Math.round(Math.hypot(t[0]-prev[0],t[1]-prev[1]));const rest=Math.round(Math.hypot(PX-t[0],PY-t[1]));prev=t;
    const right=(maxX-t[0])>=(t[0]-minX);const tx=right?t[0]+14:t[0]-14;
    s+=`<circle cx="${t[0]}" cy="${-t[1]}" r="12" fill="#ffd54a" fill-opacity=".25" stroke="#ffd54a" stroke-width="2.5"/><text x="${t[0]}" y="${-t[1]+4}" font-size="11" font-weight="bold" fill="#fff" text-anchor="middle">${i+1}</text>`;
    s+=`<g font-size="10" font-weight="bold"><rect x="${right?tx:tx-86}" y="${-t[1]-13}" width="86" height="26" rx="4" fill="#111" fill-opacity=".72"/><text x="${right?tx+5:tx-81}" y="${-t[1]-2}" fill="#ffd54a">${i+1}打目 ${esc(t[2]||'')}</text><text x="${right?tx+5:tx-81}" y="${-t[1]+10}" fill="#fff">${d}y・ピンまで${rest}y</text></g>`;});
  s+='</svg>';return s;
}

// ティーからの距離の一覧
function hazList(m,yards,dt){dt=dt||0;const c=m.c,G=c[c.length-1];const len=Math.round(holeLen(c));const side=h=>{const x0=alongPt(c,h.y||0)[0];const d=(h.x||0)-x0;return d<-6?'左':d>6?'右':'正面';};
  const L=[];
  m.hz.slice().sort((a,b)=>(a.y||a.from||0)-(b.y||b.from||0)).forEach(h=>{
    if(h.nd&&(h.t==='b'||h.t==='w'))L.push(`${h.t==='b'?'⛱':'💧'} グリーン周りの${side(h)}${h.t==='b'?'バンカー':'池'}（距離は情報なし）`);
    else if(h.t==='b')L.push(`⛱ ${side(h)}バンカー <b>${Math.round(h.y-(h.ry||6)-dt)}y</b>（越え${Math.round(h.y+(h.ry||6)-dt)}）`);
    else if(h.t==='w')L.push(`💧 ${side(h)}の池 <b>${Math.round(h.y-h.ry-dt)}y</b>（越え${Math.round(h.y+h.ry-dt)}）`);
    else if(h.t==='v')L.push(`⛰ 谷 <b>${h.from-dt}y</b>（越え${h.to-dt}）`);
    else if(h.t==='ob')L.push(`⚠ ${h.side==='L'?'左':'右'}OB ${h.from?h.from+'y〜':''}`);
    else if(h.t==='t')L.push(`🌲 目印の木 <b>${h.y-dt}y</b>`);});
  L.push(`⛳ グリーン中央 <b>${yards||len}y</b>`);return L;}

// ── グリーン（大きさ・段・傾斜）…わかっている所だけ。slope＝ボールが転がる向き（0=手前へ、90=右へ、-90=左へ、180=奥へ）
const GREEN_BASE={arima:{w:24,d:28},tojo:{w:26,d:30},taka:{w:22,d:27}};
const GREEN_INFO={arima:{4:{note:'四方にバンカー。手前より奥からの方が寄せやすい（公式）'},6:{note:'手前は谷、大きく越えると奥はOB（公式）。ピン位置で距離が変わる'},7:{slope:-90,note:'左下がり（公式）。右から攻めると止まりにくい。ピンの左は下り'},9:{note:'周りが狭くOBになりやすい。手前の花道から（公式）'},10:{raised:1,note:'砲台で止まりにくい（サンテレビ・公式）。オーバーからは寄せやすい（公式）'},11:{slope:0,note:'奥から速い。手前から（公式）'},12:{slope:-90,raised:1,note:'砲台。右からの傾斜が強く、左にこぼれやすい（公式）'},13:{slope:0,note:'奥から手前へ強い傾斜。ピンの手前へ（公式）'},14:{slope:0,note:'奥からの傾斜がきつい。ピンの手前に乗せる（公式）'},15:{note:'右の花道を使って転がし上げる（公式）'},16:{note:'手前の右側がとくに狭い（公式）。右に外さない'},17:{tiers:2,note:'奥行きのある2段。ピン位置で1クラブ違う。奥ピンは右横から（公式）'},18:{slope:-90,note:'左傾斜（公式）。奥からの方が寄せやすい。手前のバンカーはあごが高い'}},
 tojo:{1:{slope:0,note:'少し高い受けグリーン。2打目は大きめのクラブで'},2:{note:'奥は危険。手前から'},3:{slope:0,note:'奥は危険。手前から攻める'},6:{w:32,d:34,slope:90,note:'大きく、やや右に傾斜。左側から攻める（公式）'},9:{note:'真ん中が安全。少し大きめのクラブで'},11:{note:'2打目は打ち下ろし。奥は禁物'},14:{note:'打ち上げでピンが見えない。右側が安全'},15:{slope:0,note:'前下がりで速い。手前から'},17:{tiers:2,note:'2段グリーン。起伏があり、1パット目が大事'},18:{note:'起伏が大きい。左側から攻める。右は要注意'}},
 taka:{1:{slope:-30,note:'右奥から手前に傾斜。ピンの左手前が狙い目'},2:{slope:40,note:'右手前に速い'},3:{tiers:2,note:'2段グリーン。距離感が難しい'},6:{slope:0,note:'受けグリーン。手前から'},8:{tiers:3,slope:90,note:'3段。左から右への傾斜がきついので左狙い'},10:{tiers:2,note:'2段。上の段を狙いたいが、右はすぐOB'},11:{note:'打ち上げで面が見えない。奥はOB'},14:{note:'手前のバンカーが深い。少し大きめ'},15:{slope:0,note:'受けグリーン。奥はOB。手前から'},17:{note:'手前のバンカーが深い'}},
};
function greenOf(key,no){return {...GREEN_BASE[key],...((GREEN_INFO[key]||{})[no]||{})};}
// ── 「当日」に出すグリーンの一言（傾斜の向き・段・寄せる側）。slope＝ボールが転がる向き（0=手前へ・90=右へ・-90=左へ・180=奥へ）
const GREEN_SLOPE_JP={0:'受け（奥→手前）',90:'右へ流れる','-90':'左へ流れる',180:'奥へ流れる'};
function greenTilt(g){if(g.slope==null)return '';const j=GREEN_SLOPE_JP[g.slope];if(j)return j;
  return g.slope>0?`右へ流れる（${g.slope}°）`:`左へ流れる（${-g.slope}°）`;}
// tip＝その日の「ひとこと」。同じことを言っている札は出さない（ybDedupe の決まり：同じページで2回書かない）
const GREEN_SAID={'受け':/奥から|受け/,'左へ':/左にこぼれ|左下がり|左へ流れ/,'右へ':/右にこぼれ|右下がり|右へ流れ/,'段':/\d段|段グリーン/,'砲台':/砲台/};
function greenDay(key,no,tip){const g=greenOf(key,no);const t=String(tip||'');
  const keep=(label,k)=>label&&!(GREEN_SAID[k]&&GREEN_SAID[k].test(t))?label:'';
  const tilt=greenTilt(g),k=tilt.startsWith('受け')?'受け':tilt.startsWith('左')?'左へ':tilt.startsWith('右')?'右へ':'';
  const p=[keep(tilt,k),keep(g.tiers>1?`${g.tiers}段`:'','段'),keep(g.raised?'砲台（止まりにくい）':'','砲台')].filter(Boolean);
  if(!p.length)return '';return `<div class="yb-dgrn"><span class="yb-dk">グリーン</span>${p.join('・')}<span class="yb-dgu">ピンより下から（上りを残す）</span></div>`;}
const pinKey=(d,n)=>`pin:${d}:${n}`;
// ── その日のピン位置（ピンシート）。f＝グリーン手前からのヤード、x＝中心から左右（－左／＋右）。
//    ラウンド当日にピンシートの写真をもらって、ここに入れる（またはアプリの「ピンシート入力」で入れる）。日付で自動に切り替わる。
const PIN_SHEETS={
};
// その日のグリーンの速さ（フィート）。当日、受付・スタート室の掲示やピンシートの写真をもらって Claude がここに入れる
//   例：'2026-11-29':{ft:9.5,src:'スタート室の掲示'}。いつもの速さは GREEN_USUAL（コース情報）
const GREEN_SPEED_DAY={
  '2026-12-15':{ft:8.6,mm:4,src:'スタート室の掲示（洋平さん）'}
};
const GREEN_USUAL={arima:{ft:9,src:'GDO：9〜11月の晴天時の平均'},tojo:{ft:8.5,src:'GDO・楽天GORA：秋の平均'},taka:{ft:9,src:'GDO：9〜11月の晴天時の平均'}};
function greenSpeedNote(d,key){const g=GREEN_SPEED_DAY[d];if(!g)return '';const u=(GREEN_USUAL[key]||{}).ft;const df=u?g.ft-u:0;
  return `今日のグリーン ${g.ft}フィート`+(g.mm?`・芝の長さ${g.mm}mm`:'')+(u?`（いつもは約${u}）`:'')+'。'+(df>=0.5?'いつもより速い：下りは触るだけ、強く打たない':df<=-0.5?'いつもより遅い：カップを30cm過ぎる強さで':df<=-0.25?'ほんの少しだけ遅い：カップを20cm過ぎる強さで':'いつもどおりの強さで');}
// ピンシートが入っているか（写真から入れた PIN_SHEETS か、アプリで入れた値）
function hasPinSheet(d,n){try{if(localStorage.getItem(pinKey(d,n)))return true;}catch{}return !!pinSheetOf(d,n);}
function pinSheetOf(d,n){const k=pinKey(d,n);try{const v=JSON.parse(localStorage.getItem('pinsheet:'+d)||'null');if(v&&v[n])return v[n];}catch{}return (PIN_SHEETS[d]||{})[n]||null;}
function pinOf(d,n){try{const v=JSON.parse(localStorage.getItem(pinKey(d,n))||'null');if(v)return v;}catch{}
  const ps=pinSheetOf(d,n);if(ps&&typeof ROUND_BASE==='function'){try{const x=ROUND_BASE(d);const g=greenOf(x.mapKey,n);return {x:ps.x||0,y:Math.max(-g.d/2,Math.min(g.d/2,(ps.f||0)-g.d/2)),sheet:1};}catch{}}
  return{x:0,y:0};}
function pinSheetSet(d,n,f,xx){let v={};try{v=JSON.parse(localStorage.getItem('pinsheet:'+d)||'{}')||{};}catch{}
  if(f==null||f==='')delete v[n];else v[n]={f:+f,x:+xx||0};try{localStorage.setItem('pinsheet:'+d,JSON.stringify(v));localStorage.removeItem(pinKey(d,n));}catch{}}
// グリーンまでの距離（キャディと同じ計算）：今いる場所（ティー or 作戦の最後の落とし所）から、手前・ピン・奥
function greenYards(x,h,m){const G=m.c[m.c.length-1],g=greenOf(x.mapKey,h[0]),pin=pinOf(x.date,h[0]);const P=[G[0]+pin.x,G[1]+pin.y];const T=m.t||[];
  const last=T.length?T[T.length-1]:[0,teeShift(x.mapKey,h[0])];let toC=Math.hypot(G[0]-last[0],G[1]-last[1]),pd=Math.round(Math.hypot(P[0]-last[0],P[1]-last[1]));{const ps=T.length&&typeof planShots==='function'?planShots(x,h,m,null,pin):[];const L=ps[ps.length-1];if(L&&L.center!=null){toC=L.center;pd=L.rest;}}
  return {from:T.length?`${T.length+1}打目の地点（作戦の落とし所）`:'ティー',fr:Math.round(toC-g.d/2),pin:pd,c:Math.round(toC),bk:Math.round(toC+g.d/2),pf:Math.round(g.d/2+pin.y)};}
function setPin(d,n,p){try{localStorage.setItem(pinKey(d,n),JSON.stringify(p));}catch{}}

// ── 打ち上げ・打ち下ろし（出典のある所だけ。高低差の数字はどの出典にも無い＝情報なし）
const HOLE_ELEV={arima:{"3": ["ずっと上り", "「上りがずっと続いてるんで距離は長い」（ゴリゴル動画）", "2打目は約10y長く見る"], "6": ["打ち上げ", "公式（ホール紹介）。ピン位置で距離が変わる", "約5y長く見る"], "5": ["打ち下ろし（ブラインド）", "「ブラインドで打ち下ろし」（ゴリゴル動画）"], "8": ["2打目以降は上り", "「上りが結構ある…150が160ぐらい」（ゴリゴル動画）。3打目は約15yの打ち上げ（公式）", "2打目は約10y長く見る。3打目は約15y長く見る"], "9": ["2打目はきつい上り", "「160だけど＋15で175」（ゴリゴル動画）", "2打目は約15y長く見る"], "11": ["グリーンへは上り", "「登りなんで」（ゴリゴル動画）", "2打目は約5y長く見る"], "12": ["軽い打ち下ろし", "ゴリゴル動画・サンテレビ"], "14": ["大きな打ち下ろし", "ゴリゴル動画（白ティー148yを130y程度と判断）", "約15y短く見る"], "17": ["少し長く見る", "「170を175で」（ゴリゴル動画）", "約5y長く見る"]},taka:{
  1:['打ち下ろし','「打ち下ろしの景観の良いホール」（じゃらんゴルフ）'],
  11:['打ち上げ','「少し右に曲がった打ち上げのミドルホール」（じゃらんゴルフ）'],
  12:['ティーは打ち下ろし・2打目は打ち上げ','「打ち下ろしで左が狭いので注意 第２打は打ち上げ」（じゃらんゴルフ）'],
  14:['谷越え','「谷越えのショートホール」（じゃらんゴルフ）'],
  17:['谷越え','「谷越えのショートホール」（じゃらんゴルフ）']}};
function elevLine(key,n){const E=HOLE_ELEV[key];if(!E)return '';const e=E[n];
  return e?`<b>高低差</b>：${e[0]}${e[2]?`　<b>${e[2]}</b>`:''}　<span class="text-muted">${e[1]}${e[2]?'':'・何ヤード分かは情報なし（目安：高低差1mでおよそ1y）'}</span>`:`<b>高低差</b>：<span class="text-muted">情報なし</span>`;}

// キャディのアドバイス
// ドライバーを使う・使わない理由（ホールごと。データが変わったら見直す）
const DW_WHY={"arima": {"1": ["使う", "右OB・左セーフ（ゴリゴル動画）。ドライバーなら残り約145yを7Iで打てる（4Hだと残り約202yで、苦手な170〜200yとほぼ同じ）。ティーグラウンドの右側から、フェアウェイ左サイドの目印に足と肩をまっすぐ向ける（体を開いて左を向かない）。"], "2": ["使う", "ドラコン推奨のホール（楽天GORA）で、GOLF BACCERS（2026年）は全員ドライバー。正面奥の鉄塔を狙い、左はセーフ。右に行くと白ティーから250yでOBの池まで突き抜ける（楽天GORA）ので、ティーの右側から鉄塔の少し左へ（12/9 洋平さんと決定）。"], "3": ["使う", "ドライバーのホール（洋平さん）。左右OBで、真ん中のバンカーは越えるのに約236y（衛星写真の位置。ゴリゴル動画の220yは白ティー）。キャリー約211yでは越えないので、バンカーの左のフェアウェイ左寄りへ。打ち上げで右にふけやすく、正面右のバンカーに注意（楽天GORA）。当日カートナビでバンカーまでの距離を確認。"], "5": ["使わない", "325yの短いミドルでブラインドの打ち下ろし、右OB（ゴリゴル動画）。4H（トータル約181y）で左寄りへ、残り約144yを7I。"], "7": ["使う", "右OB・左セーフで広い（ゴリゴル動画）。右はOBなのでフェアウェイの真ん中へ。ドライバーなら2打目は8I・9Iの距離で、苦手な170〜200yが残らない。"], "8": ["使う", "ドライバーのホール（12/3 洋平さんと決定：4Hだと2打目が長く不安）。正面は約240yで左に突き抜けてOB（ゴリゴル動画・楽天GORA）なので真っすぐは打たない。狙いは当日決める：右の木の角までキャリー200y以内なら角の上、遠いか分からなければ角の左の端。朝の練習場で右に曲がる球が多い日は4H。"], "9": ["使う", "難易度3位（GDO）。左セーフ・右OB、正面のバンカーは越えるのに約198y（衛星写真の位置。ゴリゴル動画の160yは白ティー）。キャリー約211yなので越えるが、薄い当たりは入る。ティーグラウンドの右側から、目印に足と肩をまっすぐ向ける（体を開いて左を向かない。開くとスライスが増える）。目印はバンカーの少し右〜真ん中。"], "10": ["使う", "右は浅くOB、左は山までセーフ（ゴリゴル動画・サンテレビ）。ティーグラウンドの右側から、目印に足と肩をまっすぐ向ける（体を開いて左を向かない。開くとスライスが増える）。目印はフェアウェイ左サイド。"], "11": ["使う", "ドライバーのホール（洋平さん）。左右OB、真ん中のバンカー2つは越えるのにキャリー220〜225y（ゴリゴル動画・楽天GORA）。キャリー約211yでは越えないので、バンカーの左、フェアウェイ左寄りへ。距離は当日カートナビで確認。"], "12": ["使う", "軽い打ち下ろし。右のバンカーは越えるのに約254y（衛星写真の位置。ゴリゴル動画の240yは白ティー）、飛ばない人は左（ゴリゴル動画）。キャリー約211yでは越えないので、左サイドの目印に足と肩をまっすぐ向ける。"], "13": ["使う", "難易度2位（GDO）。左右OBだが広め（ゴリゴル動画）。右は少し行くとすぐOB（サンテレビ）。ティーグラウンドの右側から、目印に足と肩をまっすぐ向ける（体を開いて左を向かない。開くとスライスが増える）。目印は鉄塔。"], "15": ["使う", "ドライバーのホール（洋平さん）。300yと短く左右OBだが広い（ゴリゴル動画）。左は林なので、フェアウェイ中央へ（楽天GORA）。"], "16": ["使う", "左OB・右がいい（ゴリゴル動画）、フェアウェイが広い（サンテレビ）。右寄りの目印に足と肩をまっすぐ向ける。"], "18": ["使わない", "左ドッグレッグ。左のバンカーはティーから228〜240yで、ドライバー（トータル約240y）だと届く（12/11 洋平さん）。4H（トータル約181y）ならバンカーの手前に止まるので、右寄りの目印に足と肩をまっすぐ向ける（飛ばない人は右・ゴリゴル動画）。"]}, "tojo": {"1": ["使う", "OB率19%（GDO）・左右にOBの記載なし。307yの短いミドルなので、残り約70yを58°で打てる。朝一番なので4分の3のトップで。朝の練習で当たらなければ5W。"], "2": ["使う", "横切る池まで約265y（実際に回った人の動画）。新ドライバーのフルスイングは平均トータル251y・最大269y（10/10・15球中3球が265y超え）で、当たりが良いと池に届く。ハーフスイング（キャリー192y・トータル218y）なら届かず、5Wより前に運べる。"], "3": ["使わない", "OB率50%（GDO）で18ホール中いちばん高い。ティー前方に池（公式）の左ドッグレッグ。330yと短く、5Wでも残り約130yで十分。"], "4": ["条件つき", "基本は5W。418yの長いミドルでも2打では乗せない計画なので、5Wでもドライバーでも打数は同じ（3オン）。公式にOBの記載はないが、GDOのOB率は39%と低くない。ティーから見て広く、1・2番のドライバーが良ければ1W。"], "5": ["使わない", "右はOB（公式）・OB率57%（GDO）。右OBのホールはドライバーを持たず、一番曲がらない4H（5Wも可）。"], "7": ["条件つき", "狭いホール（OB率38%・GDO）。基本は4H（一番曲がらない）で刻む。5Wが当たっていれば5Wも可。1・2番のドライバーが2回ともOB・大きなミスなしなら1W（左に曲げてもセーフ・公式。430yと長いので距離は得）。"], "8": ["使う", "2打目地点（約200y〜）から右がOB（公式）で、ドライバーはその場所まで届く。今は右に約30yずれるので、フェアウェイ左側を向いて構える（左は情報なし）。OB率42%（GDO）。届けば3打目が約35yになる。朝から当たっていなければ5W。"], "10": ["使う", "OB率10%（GDO）で18ホール中いちばん低い。"], "11": ["使う", "OB率22%（GDO）・左右にOBの記載なし。左のクロスバンカー（公式）は図の目安で約250yでドライバーがちょうど届くので、フェアウェイ中央〜やや右を向く。1Wなら2打目が約120yの打ち下ろし。"], "12": ["使う", "2打目地点の左の池（約160〜180y・公式イラスト）に5W（トータル199y）がちょうど届く。1Wのキャリー217yなら越える。池は左なので、右に出やすい今の球すじなら池から遠ざかる。大きなミス（キャリー170y未満）だと池に届くので、朝から当たっていなければ5Wで右側を向く。OB率46%（GDO）・OBの位置は情報なし。"], "13": ["使わない", "右はOB（公式）で、フェアウェイが右に傾いている。OB率39%（GDO）。一番曲がらない4H（5Wも可）。"], "15": ["使う", "1Wなら3打目が約45yになり、5W（3打目約135y）より短いクラブで乗せられる。左右に落とし穴（公式・中身の記載なし）・OB率45%（GDO）なので、右に出やすい分フェアウェイ左寄りを向く。ティー前方の池（越え約115y・公式イラスト）はキャリーで越える。朝から当たっていなければ5W。"], "16": ["使わない", "311yの短いミドルでパーを取るホール。5Wでフェアウェイ右側（公式の狙い目）に置けば残り約110yで、ドライバーで飛ばす必要がない。打ち上げのブラインドで、OB率17%（GDO）。"], "18": ["使う", "打ち下ろし・OB率13%（GDO）。正面の楠の木（公式）を狙う。"]}, "taka": {"1": ["使う", "OB率55%（GDO）だが、OBの位置はどの出典にも記載なし。INスタートで10ホール目なので体は温まっている。打ち下ろしのロングで、ドライバーなら2打目を8Iで右のバンカーの手前に刻んで、3打目をPWにできる。"], "2": ["使う", "右はグリーンまでずっとOB、左の林はセーフ（ショットナビ）。OBが右だけ。ティーグラウンドの右側から、松の木に足と肩をまっすぐ向ける（体を開いて左を向かない。開くとスライスが増える）。"], "3": ["条件つき", "難易度1位（GDO）。右のバンカーの先はOB、左の林は脱出困難（ショットナビ）。林で崩れないよう基本は4H、2番のドライバーが良ければ1W。"], "5": ["使う", "OBの記載なし・OB率23%（GDO）。フェアウェイが左に傾いているので右サイドを狙う（じゃらん）。2打目はグリーン周りの池（古いプレー記）を避けて刻む。"], "7": ["使わない", "左ドッグレッグでグリーン右手前に池（ショットナビ・プレー記）。3打で乗せる計画なので4Hで十分。"], "8": ["使わない", "332yの短いミドル。右は突き抜けても跳ねてもOB（ショットナビ）。4Hで左を向いて構える。"], "9": ["使う", "OBの記載なし・OB率25%（GDO）。右のフェアウェイから攻める（じゃらん）。"], "10": ["使う", "右ドッグレッグで右はすぐOB（ショットナビ）。ティーグラウンドの右側から、フェアウェイ中央〜左寄りの目印に足と肩をまっすぐ向ける（体を開いて左を向かない。開くとスライスが増える）。当たりの良い球のトータル約243yなら残り約95y。1ホール目なのでスタート前にしっかり体を温める。"], "11": ["使う", "右はOB、グリーンオーバーもOB（ショットナビ）。フェアウェイ中央のバンカー（約220〜235y・図からの目安）に転がり込みやすいので、バンカーの左のふちを目印に、足と肩をまっすぐ向ける（体を開いて左を向かない。開くとスライスが増える）。"], "12": ["使う", "左は崖でOB（ショットナビ・GDOの記事）、右は傾斜で戻る（ショットナビ）。右なら助かる。フェアウェイの右端を向く（右に出る球が多くても、このホールは右のミスなら助かる）。引っ掛けが続く日は4Hで右端へ。"], "13": ["使わない", "左右ともOB（ショットナビ）・OB率58%（GDO）で一番高い。4Hでフェアウェイに置く。"], "15": ["使う", "330yと短く、ドライバーなら残り約87y。グリーン手前の池はティーから約290y（ショットナビの図からの目安）で、当たりの良い球のトータル約243y・最高276y（11/5）のドライバーでは届かない。奥はOB（ショットナビ）。真ん中を向く。"], "16": ["使わない", "右ドッグレッグでドライバーは突き抜けてOBの恐れ、左もすぐOB（ショットナビ）。4H（約193y）で刻む。"], "18": ["使う", "右は松林でOB（ショットナビ）、左が狙い目（ショットナビ）。ティーグラウンドの右側から、フェアウェイの左半分の目印に足と肩をまっすぐ向ける（体を開いて左を向かない。開くとスライスが増える）。"]}};
function caddie(x,h,m){
  const G=m.c[m.c.length-1],g=greenOf(x.mapKey,h[0]),pin=pinOf(x.date,h[0]);const P=[G[0]+pin.x,G[1]+pin.y];
  const T=m.t||[];const out=[];
  const gsn=greenSpeedNote(x.date,x.mapKey);if(gsn)out.push(`<b>${esc(gsn)}</b>`);
  const sd0=(HOLE_SIDES[x.mapKey]||{})[h[0]];if(sd0){out.push(`<span class="${sideCls(sd0.L)}">左 ${sideMark(sd0.L)} ${esc(sd0.L)}</span>`);out.push(`<span class="${sideCls(sd0.R)}">右 ${sideMark(sd0.R)} ${esc(sd0.R)}</span>`);if(sd0.F)out.push(`<span class="text-warn">前 ✕ ${esc(sd0.F)}</span>`);if(sd0.B)out.push(`<span class="text-warn">奥 ✕ ${esc(sd0.B)}</span>`);}
  {const el=elevLine(x.mapKey,h[0]);if(el)out.push(el);}
  const st=(HOLE_STATS[x.mapKey]||{})[h[0]];if(st)out.push(`<span class="text-muted">同じレベル（96〜105）の平均 <b class="text-fg">${st.avg.toFixed(2)}</b>・難易度${st.rank}位・OB率${Math.round(st.ob)}%${h[1]>3?`・FWキープ${Math.round(st.fw)}%`:''}（GDO）</span>`);
  if(h[1]===3){const c3=typeof MYCLUBS!=='undefined'&&MYCLUBS[clubCode(h[5])];const yd3=TEES[x.mapKey]?TEES[x.mapKey][teeIdx(x.mapKey)][1][h[0]-1]:h[2];out.push(c3&&(c3.total||c3.carry)<yd3-10?`<b>ショートホール</b>：${clubCode(h[5])}（トータル${Math.round(c3.total||c3.carry)}y）では届かないので、グリーン手前の安全な所に置いて寄せる。ドライバーは使わない。`:`<b>ショートホール</b>：ティーショットで直接グリーンを狙う。ドライバーは使わない。`);}
  const dw=h[1]>3&&(DW_WHY[x.mapKey]||{})[h[0]];if(dw){const use=teeCodeOf(x,h)==='1W';const col=use?'text-accent':dw[0]==='条件つき'?'text-sand':'text-warn';out.push(`<span class="${col}"><b>ドライバー：${use?'使う':dw[0]}</b></span>　${esc(dw[1])}`);}
  const hasClubs=typeof MYCLUBS!=='undefined'&&Object.keys(MYCLUBS).length;
  if(T[0]&&hasClubs){const code=clubCode(T[0][2])||clubCode(h[5]);const c=code&&MYCLUBS[code];
    if(c){const car=c.carry,tot=c.total||c.carry;out.push(`<b>1打目 ${code}</b>：あなたの平均 キャリー${Math.round(car)}y・トータル${Math.round(tot)}y${c.src==='仮'?'（仮）':''}`);
      const warn=[];m.hz.forEach(z=>{let f,b,nm;if(z.nd)return;if(z.t==='b'){f=z.y-(z.ry||6);b=z.y+(z.ry||6);nm='バンカー';}else if(z.t==='w'){f=z.y-z.ry;b=z.y+z.ry;nm='池';}else if(z.t==='v'){f=z.from;b=z.to;nm='谷';}else return;const dt0=teeShift(x.mapKey,h[0]);f-=dt0;b-=dt0;
        const sd=(c.sdCarry||8)*1.5;if(f<=tot+sd&&b>=car-sd-10){const x0=alongPt(m.c,(f+b)/2+dt0)[0];const sdd=(z.x||0)-x0;warn.push(`${sdd<-6?'左':sdd>6?'右':'正面'}の${nm}（${Math.round(f)}〜${Math.round(b)}y）`);}
        else if(z.t!=='b'&&b<car-sd)out.push(`${nm}（越え${Math.round(b)}y）はキャリーで越える`);});
      if(warn.length)out.push(`<span class="text-warn">⚠ 届く範囲：${warn.join('・')}</span> → 1番手落とすか、反対側を狙う`);
      if(c.side!=null&&Math.abs(c.side)>=6)out.push(`打ち出しが平均で<b>${c.side>0?'右':'左'}に約${Math.abs(Math.round(c.side))}y</b>ずれる${(c.sideDate||c.date)?`（${+(c.sideDate||c.date).slice(5,7)}/${+(c.sideDate||c.date).slice(8)}のトラックマン）`:''} → その分${c.side>0?'左':'右'}を向いて構える`);}}
  const last=T.length?T[T.length-1]:[0,teeShift(x.mapKey,h[0])];let dist=Math.round(Math.hypot(P[0]-last[0],P[1]-last[1]));
  let toC=Math.hypot(G[0]-last[0],G[1]-last[1]);{const ps=T.length?planShots(x,h,m,null,pin):[];const L=ps[ps.length-1];if(L&&L.center!=null){toC=L.center;dist=L.rest;}}const fr=Math.round(toC-g.d/2),bk=Math.round(toC+g.d/2);
  const pc=!T.length&&hasClubs&&teeCodeOf(x,h);const cf=pc&&MYCLUBS[pc]?MYCLUBS[pc]:hasClubs&&clubFor(dist,['1W']);
  out.push(`<b>${T.length?(T.length+1)+'打目':'ティーショット'}</b>：ピンまで<b>${dist}y</b>（手前${fr}y・奥${bk}y）${cf?` → <b class="text-accent">${cf.c}</b>${cf.course&&!pc?`（コースで${cf.course[0]}〜${cf.course[1]>=999?'':cf.course[1]}y・${+COURSE_YARDS.date.slice(5,7)}/${+COURSE_YARDS.date.slice(8)}の番手表）`:`（キャリー${Math.round(cf.carry)}y${cf.carry<dist-3&&(cf.total||0)>=dist-5?`・トータル${Math.round(cf.total)}y＝転がして届く`:''}）`}`:''}`);
  if(g.note)out.push(`グリーン：${esc(g.note)}`);
  return out;
}

// ── 公式のホールイラスト（東条湖CC公式サイト）… r=ティー→公式の攻略ルートの点→グリーン（画像の座標）、s=1ヤードあたりの画像の長さ
const ILLUS={arima:[Object.assign({"base": "https://i.gimg.jp/resource/reserve/courseimage/28018_", "w": 200, "credit": "ホール図：GDOゴルフ場予約", "holes": {"1": {"r": [[120.0, 620.0], [97.0, 330.0], [122.0, 52.0]], "s": 1.4883, "h": 718}, "2": {"r": [[55.0, 500.0], [120.0, 320.0], [105.0, 170.0], [51.0, 48.0]], "s": 1.0662, "h": 516}, "3": {"r": [[120.0, 680.0], [80.0, 480.0], [90.0, 250.0], [115.0, 55.0]], "s": 1.3712, "h": 791}, "4": {"r": [[100.0, 470.0], [100.0, 120.0]], "s": 2.1212, "h": 529}, "5": {"r": [[112.0, 490.0], [95.0, 300.0], [115.0, 85.0]], "s": 1.2513, "h": 538}, "6": {"r": [[100.0, 300.0], [100.0, 75.0]], "s": 1.4241, "h": 348}, "7": {"r": [[115.0, 530.0], [100.0, 330.0], [115.0, 65.0]], "s": 1.2628, "h": 585}, "8": {"r": [[125.0, 580.0], [90.0, 400.0], [150.0, 230.0], [120.0, 60.0]], "s": 1.1196, "h": 617}, "9": {"r": [[65.0, 590.0], [110.0, 380.0], [135.0, 220.0], [75.0, 80.0]], "s": 1.3226, "h": 627}, "10": {"r": [[115.0, 640.0], [85.0, 380.0], [110.0, 85.0]], "s": 1.5075, "h": 715}, "11": {"r": [[115.0, 750.0], [100.0, 430.0], [115.0, 60.0]], "s": 1.4359, "h": 829}, "12": {"r": [[125.0, 610.0], [95.0, 330.0], [125.0, 70.0]], "s": 1.3156, "h": 636}, "13": {"r": [[55.0, 575.0], [120.0, 330.0], [100.0, 170.0], [55.0, 75.0]], "s": 1.2232, "h": 615}, "14": {"r": [[65.0, 330.0], [100.0, 105.0]], "s": 1.4412, "h": 384}, "15": {"r": [[105.0, 460.0], [120.0, 260.0], [105.0, 70.0]], "s": 1.3038, "h": 504}, "16": {"r": [[128.0, 745.0], [125.0, 420.0], [110.0, 200.0], [80.0, 60.0]], "s": 1.6205, "h": 804}, "17": {"r": [[125.0, 450.0], [115.0, 105.0]], "s": 2.0303, "h": 530}, "18": {"r": [[60.0, 495.0], [125.0, 330.0], [115.0, 180.0], [45.0, 60.0]], "s": 0.906, "h": 527}}},{name:'GDO図',ext:n=>n+'.jpg',note:'図は縮図のため、距離は目安'})],tojo:[Object.assign({"base": "https://i.gimg.jp/resource/reserve/courseimage/28107_", "w": 200, "credit": "ホール図：GDOゴルフ場予約", "holes": {"1": {"r": [[87.8, 646.7], [89.6, 83.1]], "s": 1.8358, "h": 721}, "2": {"r": [[130.7, 706.8], [98.4, 434.2], [98.4, 184.8], [140.0, 62.8]], "s": 1.346, "h": 769}, "3": {"r": [[62.8, 471.2], [122.9, 240.2], [53.6, 55.4]], "s": 1.3214, "h": 525}, "4": {"r": [[124.3, 614.4], [82.7, 397.3], [138.1, 60.1]], "s": 1.3463, "h": 671}, "5": {"r": [[79.5, 637.5], [88.7, 351.1], [134.9, 60.1]], "s": 1.6846, "h": 727}, "6": {"r": [[90.1, 512.7], [90.1, 134.0]], "s": 2.0037, "h": 624}, "7": {"r": [[106.2, 948.8], [101.6, 277.2], [98.9, 97.0]], "s": 1.981, "h": 1056}, "8": {"r": [[84.5, 739.1], [112.3, 443.5], [66.1, 166.3], [70.7, 83.1]], "s": 1.3578, "h": 830}, "9": {"r": [[99.8, 531.2], [99.8, 97.0]], "s": 3.1693, "h": 611}, "10": {"r": [[68.8, 702.1], [115.0, 351.1], [59.6, 60.1]], "s": 1.8063, "h": 766}, "11": {"r": [[102.5, 489.7], [70.2, 258.7], [121.0, 50.8]], "s": 1.2088, "h": 547}, "12": {"r": [[62.4, 494.3], [131.7, 304.9], [76.2, 147.8], [67.0, 55.4]], "s": 0.9469, "h": 525}, "13": {"r": [[143.2, 526.6], [73.9, 277.2], [134.0, 64.7]], "s": 1.3705, "h": 598}, "14": {"r": [[89.2, 545.1], [79.9, 120.1]], "s": 2.8152, "h": 650}, "15": {"r": [[53.6, 545.1], [141.4, 388.0], [95.2, 184.8], [53.6, 50.8]], "s": 1.1014, "h": 579}, "16": {"r": [[82.7, 628.2], [115.0, 351.1], [78.1, 64.7]], "s": 1.8255, "h": 703}, "17": {"r": [[97.9, 434.2], [97.9, 110.9]], "s": 2.1993, "h": 544}, "18": {"r": [[76.2, 877.7], [108.6, 415.7], [71.6, 78.5]], "s": 1.9381, "h": 899}}},{name:'GDO図',ext:n=>n+'.jpg',note:'図は縮図のため、距離は目安'}),{name:'公式図',base:'https://www.tojoko-cc.com/course/images/',w:161,h:350,credit:'イラスト：東条湖カントリー倶楽部 公式サイト',ext:n=>String(n).padStart(2,'0')+'.gif',note:'公式の200y・220y線に合わせています',holes:{"1": {"r": [[79.5, 322.6], [79.5, 113.4], [68.1, 59.1]], "s": 0.906}, "2": {"r": [[97.4, 322.6], [54.5, 65.5], [62.3, 31.0]], "s": 0.5962}, "3": {"r": [[60.8, 317.8], [100.3, 134.5], [65.3, 50.5]], "s": 0.8653}, "4": {"r": [[111.9, 314.8], [63.3, 158.7], [83.7, 29.3]], "s": 0.7344}, "5": {"r": [[84.4, 320.0], [73.0, 141.4], [83.7, 41.0]], "s": 0.8212}, "6": {"r": [[88.0, 301.9], [74.4, 78.5]], "s": 1.1842}, "7": {"r": [[86.0, 320.0], [74.6, 174.6], [75.3, 40.1]], "s": 0.6688}, "8": {"r": [[96.4, 323.4], [101.3, 183.3], [71.1, 64.7], [49.7, 31.0]], "s": 0.6474}, "9": {"r": [[69.5, 274.7], [78.6, 67.7]], "s": 1.5124}, "10": {"r": [[86.9, 307.5], [91.5, 126.3], [49.6, 38.8]], "s": 0.7723}, "11": {"r": [[101.3, 319.1], [64.9, 165.2], [93.8, 61.2]], "s": 0.7135}, "12": {"r": [[58.2, 322.6], [118.8, 181.1], [51.0, 68.1], [53.9, 38.8]], "s": 0.664}, "13": {"r": [[109.7, 318.2], [59.4, 142.3], [92.5, 50.9]], "s": 0.7995}, "14": {"r": [[94.1, 297.5], [65.6, 98.3]], "s": 1.3326}, "15": {"r": [[54.3, 316.9], [108.4, 178.1], [60.8, 58.2], [48.8, 39.7]], "s": 0.6363}, "16": {"r": [[51.3, 300.6], [74.9, 115.6], [72.0, 44.4]], "s": 0.8374}, "17": {"r": [[84.7, 291.5], [80.2, 56.1]], "s": 1.6017}, "18": {"r": [[80.2, 326.9], [87.7, 244.9], [94.5, 169.0], [64.0, 33.2]], "s": 0.7171}}}],
 taka:[Object.assign({"base": "https://i.gimg.jp/resource/reserve/courseimage/28077_", "w": 200, "credit": "ホール図：GDOゴルフ場予約", "holes": {"1": {"r": [[124.7, 688.3], [101.6, 369.5], [129.3, 83.1]], "s": 1.2147, "h": 746}, "2": {"r": [[84.5, 660.6], [98.4, 369.5], [84.5, 73.9]], "s": 1.5376, "h": 791}, "3": {"r": [[118.3, 683.7], [90.5, 369.5], [113.6, 87.8]], "s": 1.5949, "h": 773}, "4": {"r": [[101.2, 351.1], [105.8, 83.1]], "s": 2.1105, "h": 423}, "5": {"r": [[93.3, 739.1], [102.5, 369.5], [93.3, 64.7]], "s": 1.3413, "h": 818}, "6": {"r": [[103.9, 480.4], [103.9, 110.9]], "s": 2.1864, "h": 566}, "7": {"r": [[73.9, 480.4], [115.5, 258.7], [73.9, 60.1]], "s": 1.1158, "h": 547}, "8": {"r": [[75.3, 554.3], [112.3, 258.7], [70.7, 73.9]], "s": 1.4679, "h": 626}, "9": {"r": [[81.3, 591.3], [113.6, 231.0], [76.7, 60.1]], "s": 1.401, "h": 662}, "10": {"r": [[142.7, 378.8], [68.8, 212.5], [142.7, 55.4]], "s": 1.0776, "h": 426}, "11": {"r": [[125.6, 452.7], [70.2, 249.4], [134.9, 60.1]], "s": 1.1669, "h": 564}, "12": {"r": [[122.4, 628.2], [113.2, 277.2], [122.4, 60.1]], "s": 1.4282, "h": 733}, "13": {"r": [[101.6, 923.9], [97.0, 461.9], [110.9, 83.1]], "s": 1.5869, "h": 965}, "14": {"r": [[79.9, 426.8], [103.0, 110.9]], "s": 2.1402, "h": 599}, "15": {"r": [[81.3, 748.3], [90.5, 415.7], [90.5, 115.5]], "s": 1.918, "h": 851}, "16": {"r": [[142.7, 498.9], [73.4, 277.2], [142.7, 55.4]], "s": 1.3163, "h": 560}, "17": {"r": [[102.5, 415.7], [102.5, 110.9]], "s": 1.917, "h": 510}, "18": {"r": [[127.0, 582.0], [71.6, 304.9], [127.0, 78.5]], "s": 1.3359, "h": 640}}},{name:'GDO図',ext:n=>n+'.jpg',note:'図は縮図のため、距離は目安'})]};
// 宝塚クラシックGC 公式サイトのホール写真（1・3・5・7・8番）
const PHOTOS={taka:{1:'https://www.takarazuka-cgc.com/_src/96801238/photo01.jpg',3:'https://www.takarazuka-cgc.com/_src/96801240/photo02.jpg',5:'https://www.takarazuka-cgc.com/_src/96801242/photo03.jpg',7:'https://www.takarazuka-cgc.com/_src/96801244/photo04.jpg',8:'https://www.takarazuka-cgc.com/_src/96801246/photo05.jpg'}};
function routeAt(r,d){for(let i=1;i<r.length;i++){const L=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);if(d<=L||i===r.length-1){const k=Math.min(1,d/L);const ux=(r[i][0]-r[i-1][0])/L,uy=(r[i][1]-r[i-1][1])/L;return{p:[r[i-1][0]+(r[i][0]-r[i-1][0])*k,r[i-1][1]+(r[i][1]-r[i-1][1])*k],u:[ux,uy]};}d-=L;}}
// 公式イラストの上に狙いを重ねる
function illusView(I,hi,m,opt){m=tmAdjust(m);const L=(opt&&opt.L)||1;const DT=(opt&&opt.dt)||0;const SC=(x,y)=>`translate(${x} ${y}) scale(${L}) translate(${-x} ${-y})`;
  const r=hi.r,s=hi.s,G=r[r.length-1];const T=m.t||[];const T0=(()=>{if(DT>=0)return routeAt(r,DT*s).p;const u=routeAt(r,0).u;return [r[0][0]-u[0]*(-DT)*s,r[0][1]-u[1]*(-DT)*s];})();
  const toPx=(x,y)=>{const a=routeAt(r,y*s);return [a.p[0]-a.u[1]*x*s,a.p[1]+a.u[0]*x*s];}; // 右＝進行方向の右
  const last=routeAt(r,1e9).u;const pin=(opt&&opt.pin)||{x:0,y:0};const P=[G[0]-last[1]*pin.x*s+last[0]*pin.y*s,G[1]+last[0]*pin.x*s+last[1]*pin.y*s];
  const IH=hi.h||I.h;let v=`<svg viewBox="0 0 ${I.w} ${IH}" class="absolute inset-0 h-full w-full" style="overflow:visible" font-family="sans-serif">`;
  const cl=opt&&opt.club;
  if(cl&&cl.side!=null&&T[0]){const a=routeAt(r,(cl.total||cl.carry)*s);const c=[a.p[0]-a.u[1]*cl.side*s,a.p[1]+a.u[0]*cl.side*s];const ang=Math.atan2(a.u[0],-a.u[1])*180/Math.PI;
    v+=`<ellipse cx="${c[0]}" cy="${c[1]}" rx="${Math.max(3,1.5*(cl.sdSide||10)*s)}" ry="${Math.max(3,1.5*(cl.sdCarry||8)*s)}" transform="rotate(${ang} ${c[0]} ${c[1]})" fill="#ffb300" fill-opacity=".22" stroke="#e65100" stroke-width=".7" stroke-dasharray="2 1.5"/>`;}
  let prev=T0;const pts=T.map(t=>toPx(t[0],t[1]));v+=`<circle cx="${T0[0]}" cy="${T0[1]}" r="${3*L}" fill="#fff" stroke="#111" stroke-width=".8"/>`;
  {const rp=[prev,...pts,P].map(q=>q.join(',')).join(' ');v+=hmRoute(rp,1.5);}
  v+=`<line x1="${P[0]}" y1="${P[1]}" x2="${P[0]}" y2="${P[1]-9}" stroke="#111" stroke-width=".6"/><path d="M${P[0]} ${P[1]-9} l5 1.8 l-5 1.8z" fill="#e53935"/>`;
  let pv=[0,0];
  T.forEach((t,i)=>{const q=pts[i];const d=i===0?Math.round(Math.hypot(q[0]-T0[0],q[1]-T0[1])/s):Math.round(Math.hypot(t[0]-pv[0],t[1]-pv[1]));pv=t;const rest=Math.round(Math.hypot(P[0]-q[0],P[1]-q[1])/s);
    const right=q[0]<I.w/2;const bx=right?Math.min(q[0]+7,I.w-55):Math.max(1,q[0]-7-54);
    v+=`<g transform="${SC(q[0],q[1])}"><circle cx="${q[0]}" cy="${q[1]}" r="5.5" fill="#ffb300" fill-opacity=".35" stroke="#e65100" stroke-width="1.2"/><text x="${q[0]}" y="${q[1]+2.2}" font-size="6" font-weight="bold" fill="#111" text-anchor="middle">${i+1}</text>`;
    v+=`<rect x="${bx}" y="${q[1]-7}" width="54" height="14" rx="2" fill="#111" fill-opacity=".78"/><text x="${bx+2.5}" y="${q[1]-1.2}" font-size="5.2" font-weight="bold" fill="#ffd54a">${i+1}打目 ${esc(t[2]||'')}</text><text x="${bx+2.5}" y="${q[1]+5}" font-size="5.2" font-weight="bold" fill="#fff">${d}y・ピン${rest}y</text></g>`;});
  // OBライン（出典に「OB」とある側だけ。範囲の指定がない時はホール全体）
  if(opt&&opt.sides){const sd=opt.sides;const Lr=r.reduce((t,q,i)=>i?t+Math.hypot(q[0]-r[i-1][0],q[1]-r[i-1][1]):0,0);const rg=(opt.obr||{});
    ['L','R'].forEach(k=>{const t=sd[k]||'';if(!/^OB(?!の記載)/.test(t))return;const sg=k==='R'?1:-1;const [f,e]=rg[k]||[0,9999];const pts=[];
      for(let d=Math.max(0,f*s);d<=Math.min(Lr,e*s)+0.1;d+=4){const a=routeAt(r,Math.min(d,Lr));let px=a.p[0]-a.u[1]*sg*36*s,py=a.p[1]+a.u[0]*sg*36*s;px=Math.max(2,Math.min(I.w-2,px));pts.push([px,py]);}
      {const sm=obSmooth(pts);pts.length=0;pts.push(...sm);}if(pts.length<2)return;v+=hmOB(pts.map(p=>p.join(',')).join(' '),L);
      [0.3,0.75].forEach(fr=>{const q=pts[Math.floor((pts.length-1)*fr)];v+=`<g transform="${SC(q[0],q[1])}"><rect x="${q[0]-8}" y="${q[1]-5}" width="16" height="10" rx="2" fill="#d32f2f" stroke="#fff" stroke-width=".6"/><text x="${q[0]}" y="${q[1]+2.6}" font-size="6.5" font-weight="bold" fill="#fff" text-anchor="middle">OB</text></g>`;});});
    if(/^OB(?!の記載)/.test(sd.B||'')){const a=routeAt(r,1e9);const bx=G[0]+a.u[0]*22*s,by=G[1]+a.u[1]*22*s;const px=-a.u[1],py=a.u[0];const w=30*s;
      v+=hmOB(`${bx-px*w},${by-py*w} ${bx+px*w},${by+py*w}`,L);}}
  // 左右・奥の文字の札は図に重ねない（OBは線と「OB」の印で分かる。中身はキャディ欄に出す）
  if(HM&&HM.tap){const q=HM.tap;const ft=Math.round(Math.hypot(q[0]-T0[0],q[1]-T0[1])/s),tp=Math.round(Math.hypot(P[0]-q[0],P[1]-q[1])/s);const bx=q[0]<I.w/2?q[0]+5:q[0]-5-50;
    v+=`<line x1="${T0[0]}" y1="${T0[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#1565c0" stroke-width=".7"/><line x1="${q[0]}" y1="${q[1]}" x2="${P[0]}" y2="${P[1]}" stroke="#1565c0" stroke-width=".7" stroke-dasharray="1.5 1"/><circle cx="${q[0]}" cy="${q[1]}" r="3" fill="#1565c0" stroke="#fff" stroke-width=".8"/>`;
    v+=`<g transform="${SC(q[0],q[1])}"><rect x="${bx}" y="${q[1]-7}" width="50" height="14" rx="2" fill="#1565c0"/><text x="${bx+2.5}" y="${q[1]-1.2}" font-size="5.2" font-weight="bold" fill="#fff">ティーから ${ft}y</text><text x="${bx+2.5}" y="${q[1]+5}" font-size="5.2" font-weight="bold" fill="#fff">ピンまで ${tp}y</text></g>`;}
  if(opt&&opt.hz&&typeof hzSvg==='function')v+=hzSvg(opt.hz.key,opt.hz.n,DT,L*1.25,null,I.w,'out',IH);
  return v+'</svg>';
}

// ティー別のヤード（東条湖：公式／GDO、宝塚：公式スコアカード）
const TEES={
 tojo:[['バック',[317,500,355,430,365,200,445,510,153,375,395,497,370,163,491,330,158,428]],['レギュラー',[307,485,330,418,345,189,430,487,137,360,370,487,350,151,480,311,147,414]],['レディース',[277,440,298,324,320,157,310,385,103,318,324,380,337,119,428,247,123,328]]],
 arima:[['バック（Blue）',[400,457,478,174,339,166,386,519,413,387,496,428,446,164,321,439,190,535]],['レギュラー',[383,446,460,165,325,158,369,479,400,370,481,413,425,158,300,425,170,515]],['フロント（White）',[377,426,438,155,320,154,360,470,390,365,470,405,401,148,295,414,165,484]]], // GDO コース情報（レギュラー＝Greenティー）
 taka:[['バック',[519,421,390,147,519,200,401,347,397,341,387,440,551,176,350,363,169,396]],['レギュラー',[500,382,375,127,503,169,384,332,383,330,352,398,530,148,330,353,159,386]],['フロント',[481,368,362,118,487,158,368,315,327,309,328,345,509,142,313,343,145,376]],['レディース',[478,360,352,112,473,147,353,310,321,289,301,343,491,136,295,340,135,374]],['レディース（前）',[418,298,264,112,407,100,311,250,278,289,260,248,449,60,295,310,77,301]]]};
const teeIdx=k=>{try{const v=parseInt(localStorage.getItem('tee:'+k));const T=TEES[k]||[];return v>=0&&v<T.length?v:T.findIndex(t=>t[0]==='レギュラー');}catch{return 1;}};
function setTee(k,i){try{localStorage.setItem('tee:'+k,String(i));}catch{}HM.L=0;HM.tap=null;drawHoleMap();}
// レギュラーとの差（前に出る分がプラス）
function teeShift(k,n){const T=TEES[k];if(!T)return 0;const reg=T.find(t=>t[0]==='レギュラー')[1][n-1];return reg-T[teeIdx(k)][1][n-1];}

// ── 全画面で開く ──
let HM=null;
function openHoleMap(date,no){
  const x=ROUND_BASE(date);if(!x||!x.mapKey)return;
  const order=(x.order||['out','in']).flatMap(k=>x.holes.filter(h=>k==='out'?h[0]<=9:h[0]>=10)).map(h=>h[0]);
  HM={date,no,order,z:1,view:'hole',tap:null,src:0,L:0};
  if(typeof buildClubs==='function')getRecs().then(r=>{buildClubs(r);if(HM)drawHoleMap();});
  drawHoleMap();
}
function greenSVG(g,pin){ // グリーンを上から大きく
  const W=g.w+24,H=g.d+16;let s=`<svg id="gsvg" xmlns="http://www.w3.org/2000/svg" viewBox="${-W/2} ${-H/2} ${W} ${H}" class="block h-auto w-full touch-none" font-family="sans-serif">`;
  s+=`<rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" fill="#4d8a43"/><ellipse cx="0" cy="0" rx="${g.w/2}" ry="${g.d/2}" fill="#9be07f" stroke="#e8f7df" stroke-width=".5"/>`;
  for(let v=-Math.floor(g.d/2/5)*5;v<=g.d/2;v+=5)s+=`<line x1="${-g.w/2}" y1="${-v}" x2="${g.w/2}" y2="${-v}" stroke="#fff" stroke-opacity=".25" stroke-width=".2"/>`;
  if(g.tiers>1)for(let k=1;k<g.tiers;k++){const yy=-g.d/2+g.d*k/g.tiers;s+=`<line x1="${-g.w/2+1}" y1="${-yy}" x2="${g.w/2-1}" y2="${-yy}" stroke="#3f7f35" stroke-width=".6" stroke-dasharray="1.5 1"/><text x="${g.w/2-1}" y="${-yy-1}" font-size="2.2" fill="#2e6b2a" text-anchor="end">段</text>`;}
  if(g.slope!=null){const a=g.slope*Math.PI/180;for(const [ox,oy] of [[-g.w/4,0],[g.w/4,0],[0,g.d/4],[0,-g.d/4]]){const dx=Math.sin(a)*2.5,dy=Math.cos(a)*2.5;s+=`<line x1="${ox+dx}" y1="${-(oy+dy)}" x2="${ox-dx}" y2="${-(oy-dy)}" stroke="#2e6b2a" stroke-width=".5" marker-end="url(#ar2)"/>`;}
    s+=`<defs><marker id="ar2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2e6b2a"/></marker></defs>`;}
  s+=`<text x="0" y="${H/2-1.5}" font-size="2.6" fill="#fff" text-anchor="middle">▼ 手前（ティー側）</text><text x="0" y="${-H/2+3.2}" font-size="2.2" fill="#fff" fill-opacity=".8" text-anchor="middle">奥</text>`;
  {const pf=Math.round(g.d/2+pin.y);s+=`<line x1="${-g.w/2-5}" y1="${g.d/2}" x2="${-g.w/2-5}" y2="${-pin.y}" stroke="#fff" stroke-width=".3"/><line x1="${-g.w/2-6}" y1="${g.d/2}" x2="${-g.w/2-4}" y2="${g.d/2}" stroke="#fff" stroke-width=".3"/><line x1="${-g.w/2-6}" y1="${-pin.y}" x2="${pin.x}" y2="${-pin.y}" stroke="#fff" stroke-width=".2" stroke-dasharray=".8 .6"/><text x="${-g.w/2-5.6}" y="${(g.d/2-pin.y)/2+0.8}" font-size="2.2" fill="#fff" text-anchor="end" transform="">${pf}y</text>`;}
  s+=`<line x1="${pin.x}" y1="${-pin.y}" x2="${pin.x}" y2="${-pin.y-5}" stroke="#fff" stroke-width=".4"/><path d="M${pin.x} ${-pin.y-5} l3 1 l-3 1z" fill="#e53935"/><circle cx="${pin.x}" cy="${-pin.y}" r=".7" fill="#111"/>`;
  return s+'</svg>';}
// 作戦で決めた1打目のクラブ（プランのteeBy → ホールのクラブ欄の先頭）
function teeCodeOf(x,h){const v=(x.teeBy&&x.teeBy[h[0]])||(x.teeClub&&h[1]>3?x.teeClub:null)||String(h[5]||'').split(/[ \/／]/)[0];return v==='ドライバー'?'1W':(typeof clubCode==='function'&&clubCode(v))||null;}
// 1打ごとの距離と残り：作戦の文と同じ計算（ホールの距離−各クラブのトータル）。ヤーデージブック・ホールマップ・キャディで同じ数字を出す（12/11 洋平さん：同じページで2通りの数字にしない）
function planShots(x,h,m,geo,pin){const T=m.t||[];const yd=TEES[x.mapKey]?TEES[x.mapKey][teeIdx(x.mapKey)][1][h[0]-1]:h[2];let sum=0,ok=typeof MYCLUBS!=='undefined';
  return T.map((t,i)=>{const g=(geo&&geo[i])||{n:i+1,club:t[2]||'',d:null,rest:null};const c=ok&&MYCLUBS[clubCode(t[2])];if(!c){ok=false;return g;}const d=Math.round(c.total||c.carry);sum+=d;const r=yd-sum;
    return {...g,n:i+1,club:t[2]||'',d,center:r,rest:pin&&(pin.x||pin.y)?Math.round(Math.hypot(r+pin.y,pin.x)):r};});}
function drawHoleMap(){
  const x=ROUND_BASE(HM.date);const h=x.holes.find(r=>r[0]===HM.no);let m=HOLE_MAPS[x.mapKey][HM.no];{const tc=teeCodeOf(x,h);if(tc&&h[1]>3&&m.t&&m.t[0])m={...m,t:[[m.t[0][0],m.t[0][1],tc,m.t[0][3]],...m.t.slice(1)]};}
  const g=greenOf(x.mapKey,h[0]),pin=pinOf(HM.date,h[0]);
  m=tmAdjust(m);m=teeChord(x.mapKey,h[0],m);if(typeof ybShotsAdj==='function')m=ybShotsAdj(x.mapKey,h[0],m); // 2打目の位置もヤーデージブックと同じ
  const code=m.t&&m.t[0]?(clubCode(m.t[0][2])||clubCode(h[5])):null;const club=typeof MYCLUBS!=='undefined'&&code&&MYCLUBS[code]&&MYCLUBS[code].src!=='仮'?MYCLUBS[code]:null;
  const VW=(ILLUS[x.mapKey]||[]).filter(v=>v.holes[h[0]]);if(HM.src>=VW.length)HM.src=0;const IL=VW[HM.src||0]||null;const IH=IL?(IL.holes[h[0]].h||IL.h):0;const PH=(PHOTOS[x.mapKey]||{})[h[0]];
  const i=HM.order.indexOf(HM.no);const pv=HM.order[i-1],nx=HM.order[i+1];
  let el=$('holemap');if(!el){el=document.createElement('div');el.id='holemap';el.className='fixed inset-0 z-40 flex flex-col bg-bg';document.body.appendChild(el);document.body.style.overflow='hidden';}
  const col=h[7]==='hard'?'bg-warn':h[7]==='mid'?'bg-sand':'bg-accent';const hasView=!!(PHOTOS[x.mapKey]||HOLE_VIDEOS[x.mapKey]);const pv0=false;const nar=!hmWide();const vid=nar&&hasView&&!!HM.pv;const side0=nar?vid:hasView&&hmSideOn();const flt=false;const side=side0&&!flt;const gv=HM.view==='green'||pv0;
  el.innerHTML=`
   <div class="flex items-center gap-2 border-b border-line bg-surface px-3 py-2" style="padding-top:calc(env(safe-area-inset-top,0px) + 8px)">
    <span class="grid h-10 w-10 place-items-center rounded-lg font-mono text-lg font-bold" style="background:${PAR_COL(h[1])};color:#fff">${h[0]}</span>
    <div class="min-w-0 flex-1"><div class="font-bold leading-tight">${PAR_BADGE(h[1])} Par${h[1]}・${TEES[x.mapKey]?TEES[x.mapKey][teeIdx(x.mapKey)][1][h[0]-1]:h[2]}y <span class="text-[11px] font-normal text-muted">${TEES[x.mapKey]?TEES[x.mapKey][teeIdx(x.mapKey)][0]:''}</span></div><div class="text-[12px] text-muted">${RANKOF(x.mapKey,h[0])?`<b style="color:${RANKCOL(RANKOF(x.mapKey,h[0]))}">難易度${RANKOF(x.mapKey,h[0])}位</b>（GDO）　`:''}目標 <b class="text-accent">${h[4]}</b>　ティー ${esc(h[5])}</div></div>
    <div class="seg !p-0.5 text-[12px]"><button class="${gv||vid?'':'on'} !min-h-[36px] !px-2" onclick="HM.view='hole';HM.pv=0;drawHoleMap()">ホール</button><button class="${gv&&!pv0&&!vid?'on':''} !min-h-[36px] !px-2" onclick="HM.view='green';HM.pv=0;drawHoleMap()">グリーン</button>${hasView?(nar?`<button class="${vid?'on':''} !min-h-[36px] !px-2" onclick="HM.view='hole';HM.pv=1;HM.tap=null;HM.L=0;drawHoleMap()" aria-pressed="${vid}">動画</button>`:`<button class="${side0?'on':''} !min-h-[36px] !px-2" onclick="hmSideToggle()" aria-pressed="${side0}">景色${side0?' ✓':''}</button>`):''}</div>
    <button class="btn-sm !px-2" onclick="closeHoleMap()">✕</button>
   </div>
   <div class="flex min-h-0 flex-1 flex-col lg:flex-row-reverse">
   <div id="hm-split" class="flex min-h-0 flex-1 flex-row"><div class="relative min-h-0 min-w-0 flex-1${vid?' hidden':''}">
    <div id="hm-scroll" class="absolute inset-0 overflow-auto bg-[#2f5d31]" style="touch-action:pan-x pan-y;overscroll-behavior:contain">
     ${pv0?hmPhotoView(x,h,PH):gv?`<div class="mx-auto grid max-w-md gap-2 p-3"><div class="text-center text-[12px] font-bold text-white">グリーンをタップすると、今日のピンの位置になります（ピンシートを見て）</div>
       ${(()=>{const gy=greenYards(x,h,m);const ps=pinSheetOf(x.date,h[0]);const src=ps&&!localStorage.getItem(pinKey(x.date,h[0]))?'📋 ピンシート':pin.y||pin.x?'✋ 自分で置いた位置':'⚠ ピン情報なし（真ん中で計算）';
         return `<div class="grid grid-cols-3 gap-1 text-center">${[['手前',gy.fr],['ピン',gy.pin],['奥',gy.bk]].map(([l,v],k)=>`<div class="rounded-lg ${k===1?'bg-white text-[#1b5e20]':'bg-black/25 text-white'} py-1.5"><div class="text-[11px] font-bold">${l}</div><div class="num text-2xl font-semibold leading-none">${v}<span class="text-[11px]">y</span></div></div>`).join('')}</div>
         ${greenSVG(g,pin)}
         <div class="text-center text-[12px] text-white">${gy.from}から　ピンは手前から<b>${gy.pf}y</b>${pin.x?`・${pin.x>0?'右':'左'}${Math.abs(Math.round(pin.x))}y`:'・左右は真ん中'}　<span class="opacity-80">${src}</span></div>
         <div class="rounded-lg bg-black/25 p-2 text-white"><div class="mb-1 text-[12px] font-bold">📋 ピンシートを入れる（${+x.date.slice(5,7)}/${+x.date.slice(8)}・${h[0]}番）</div>
          <div class="flex flex-wrap items-center gap-1 text-[13px]">手前から<input id="ps-f" type="number" inputmode="numeric" class="w-16 rounded px-1 py-1 text-center text-[#111]" value="${ps?ps.f:''}" placeholder="y">y
           ${[['左',-1],['中',0],['右',1]].map(([l,sg])=>`<button class="rounded px-2 py-1 text-[12px] font-bold" style="${(ps?Math.sign(ps.x||0):0)===sg&&ps?'background:#fff;color:#1b5e20':'border:1px solid #fff'}" onclick="pinSheetSet(HM.date,HM.no,document.getElementById('ps-f').value||${Math.round(g.d/2)},${sg}*${Math.round(g.w/4)});drawHoleMap()">${l}</button>`).join('')}
           <button class="rounded bg-white px-2 py-1 text-[12px] font-bold text-[#1b5e20]" onclick="pinSheetSet(HM.date,HM.no,document.getElementById('ps-f').value,${ps?ps.x||0:0});drawHoleMap()">決定</button>
           <button class="rounded px-2 py-1 text-[12px]" style="border:1px solid #fff" onclick="pinSheetSet(HM.date,HM.no,null);setPin(HM.date,HM.no,null);localStorage.removeItem(pinKey(HM.date,HM.no));drawHoleMap()">消す</button></div>
          <div class="mt-1 text-[11px] opacity-80">当日もらうピンシートの写真をClaudeに送れば、18ホール分まとめて入れます。グリーンをタップして置いてもOK。</div></div>`;})()}
       <div class="text-center text-[11px] text-white/80">グリーンの大きさの目安 ${g.w}×${g.d}y（形は楕円で表示。実際の形とは違います）</div></div>`
      :(IL?`<div id="hm-in" class="relative mx-auto my-1 bg-white" style="aspect-ratio:${IL.w}/${IH}"><img src="${IL.base}${IL.ext(h[0])}" alt="${h[0]}番ホールの公式イラスト" class="absolute inset-0 h-full w-full" referrerpolicy="no-referrer">${illusView(IL,IL.holes[h[0]],m,{hz:{key:x.mapKey,n:h[0]},pin,club,sides:(HOLE_SIDES[x.mapKey]||{})[h[0]]})}</div>`
       :`<div id="hm-in" class="mx-auto py-1">${holeSVG(m,h[1],h[2],{g,pin,club,sides:(HOLE_SIDES[x.mapKey]||{})[h[0]]})}</div>`)}
    </div>
    ${gv||!IL?'':`${VW.length>1?`<div class="absolute left-3 top-3 z-10 flex gap-1">${VW.map((v,k)=>`<button class="rounded-full px-3 py-1 text-[12px] font-bold " style="${k===(HM.src||0)?'background:#fff;color:#111':'background:rgba(0,0,0,.45);color:#fff'}" onclick="HM.src=${k};HM.tap=null;HM.L=0;drawHoleMap()">${v.name}</button>`).join('')}</div>`:''}`}
    ${gv?'':`<div class="absolute bottom-3 right-3 z-10 grid gap-2 opacity-90">
     <button class="grid h-10 w-10 place-items-center rounded-full bg-surface text-xl font-bold shadow-lg" onclick="zoomHoleMap(1)" aria-label="拡大">＋</button>
     <button class="grid h-10 w-10 place-items-center rounded-full bg-surface text-xl font-bold shadow-lg" onclick="zoomHoleMap(-1)" aria-label="縮小">－</button>
    </div>`}
   </div>${side?`<div id="hm-div" role="separator"${vid?' style="display:none"':''} aria-label="マップと景色の幅を変える" title="ドラッグで幅を変える" class="flex w-3 shrink-0 cursor-col-resize touch-none items-center justify-center bg-[#1b3a20] hover:bg-[#2e6b2a]"><span class="block h-12 w-1 rounded bg-white/70"></span></div><div id="hm-side" class="w-[36%] shrink-0 overflow-y-auto border-l border-white/20 bg-[#24492a] md:w-[44%] relative">${hmVid(x.mapKey,h[0])?hmBoxHTML(x,h):''}${hmPhotoView(x,h,PH,!!hmVid(x.mapKey,h[0]))}</div>`:''}</div>
   <div class="grid max-h-[34vh] content-start gap-2 overflow-y-auto border-t border-line bg-surface p-3 lg:max-h-none lg:w-[420px] lg:border-r lg:border-t-0" style="padding-bottom:calc(env(safe-area-inset-bottom,0px) + 12px)">
    ${x.plans?`<div class="grid grid-cols-2 gap-1 rounded-xl bg-line p-1">${[['','100切り',ROUND_DEFS.find(r=>r.date===x.date).target],...Object.entries(x.plans).map(([k,P])=>[k,P.name,P.target])].map(([k,n,t])=>`<button class="min-h-[40px] rounded-lg text-[13px] font-bold" style="${(x.planKey||'')===k?'background:var(--surface);color:var(--fg);box-shadow:0 1px 2px rgba(0,0,0,.1)':'color:var(--muted)'}" onclick="setPlan('${x.date}','${k}')">${n}プラン（目標${t}）</button>`).join('')}</div>`:''}
    ${TEES[x.mapKey]?`<div class="flex flex-wrap items-center gap-1"><span class="text-[11px] font-bold text-muted">ティー</span>${TEES[x.mapKey].map((t,k)=>`<button class="rounded-full px-2.5 py-1 text-[12px] font-bold" style="${k===teeIdx(x.mapKey)?'background:var(--fg);color:var(--bg)':'border:1px solid var(--line);color:var(--muted)'}" onclick="setTee('${x.mapKey}',${k})">${t[0]} ${t[1][h[0]-1]}y</button>`).join('')}</div>`:''}
    <div class="grid grid-cols-9 gap-1">${HM.order.map(n=>{const hh=x.holes.find(r=>r[0]===n);const c=PAR_COL(hh[1]);const on=n===HM.no;const rk=RANKOF(x.mapKey,n);return `<button class="relative grid h-11 place-items-center content-center rounded-lg font-mono text-[14px] font-bold leading-none" style="${on?`background:${c};color:var(--surface)`:`border:1.5px solid ${c};color:${c}`}" onclick="HM.no=${n};HM.z=1;HM.tap=null;HM.L=0;drawHoleMap()" aria-label="${n}番ホール・${PAR_NAME(hh[1])}${rk?`・難易度${rk}位`:''}">${rk?`<span class="absolute -right-1 -top-1 grid h-[15px] min-w-[15px] place-items-center rounded-full px-0.5 font-sans text-[9px] font-bold leading-none text-white" style="background:${RANKCOL(rk)};box-shadow:0 0 0 1.5px var(--surface)">${rk}</span>`:''}${n}<span class="mt-0.5 block font-sans text-[8px] font-bold">${PAR_NAME(hh[1])}</span></button>`;}).join('')}</div>
    ${hmYbText(x,h)||`<div class="rounded-lg bg-accent-soft px-2.5 py-2 text-[13px] leading-snug"><div class="mb-0.5 font-bold text-accent">🧢 キャディ</div><ul class="grid gap-1">${caddie(x,h,m).map(t=>`<li>${t}</li>`).join('')}</ul></div><div class="text-[13px] leading-snug"><b class="text-accent">狙い</b>　${esc(h[6])}</div>`}
    ${PH?`<figure class="grid gap-1"><img src="${PH}" alt="${h[0]}番ホールの写真" class="w-full rounded-lg" loading="lazy" referrerpolicy="no-referrer"><figcaption class="text-[10px] text-muted">写真：宝塚クラシックゴルフ倶楽部 公式サイト</figcaption></figure>`:''}
    <div class="flex gap-2"><button class="btn-sub flex-1 !py-2" ${pv?`onclick="HM.no=${pv};HM.z=1;HM.tap=null;HM.L=0;drawHoleMap()"`:'disabled style="opacity:.4"'}>‹ ${pv?pv+'番':''}</button><button class="btn-sub flex-1 !py-2" ${nx?`onclick="HM.no=${nx};HM.z=1;HM.tap=null;HM.L=0;drawHoleMap()"`:'disabled style="opacity:.4"'}>${nx?nx+'番':''} ›</button></div>
   </div>
   </div>`;
  if(flt){el.insertAdjacentHTML('beforeend',hmFloatHTML(x,h));hmFloatSetup();}
  if(pv0)return;
  if(gv){const sv=$('gsvg');sv.addEventListener('click',e=>{const pt=sv.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(sv.getScreenCTM().inverse());
      let px=q.x,py=-q.y;const k=(px/(g.w/2))**2+(py/(g.d/2))**2;if(k>1){px/=Math.sqrt(k);py/=Math.sqrt(k);}setPin(HM.date,HM.no,{x:Math.round(px*2)/2,y:Math.round(py*2)/2});drawHoleMap();});return;}
  if(typeof hzLoad==='function'&&IL&&typeof HZ_CACHE!=='undefined'&&!HZ_CACHE[hzKey(x.mapKey,h[0])]){const k0=HM.date+':'+h[0];hzLoad(x.mapKey,h[0]).then(()=>{if(HM&&HM.date+':'+HM.no===k0&&$('holemap'))drawHoleMap();}).catch(()=>{});}
  if(side)hmSideSetup();const sc=$('hm-scroll');const vb=IL?{width:IL.w,height:IH}:sc.querySelector('svg').viewBox.baseVal;HM.vb={width:vb.width,height:vb.height};HM.base=Math.min((IL?sc.clientWidth-2*hzGut():sc.clientWidth),(sc.clientHeight-10)*vb.width/vb.height);
  const inn0=$('hm-in');inn0.classList.remove('mx-auto','my-1');const pad=document.createElement('div');pad.id='hm-pad';pad.style.cssText=`display:inline-block;vertical-align:top;padding:${Math.max(0,sc.clientHeight-60)}px ${Math.max(0,sc.clientWidth-60)}px`;inn0.replaceWith(pad);pad.appendChild(inn0);
  inn0.style.width=HM.base*HM.z+'px';hmGestures(sc);hmDrag(sc);if(IL){HM.L=0;HM.IL=IL;HM.ctx={IL,hi:IL.holes[h[0]],m,opt:{hz:{key:x.mapKey,n:h[0]},pin,club,sides:(HOLE_SIDES[x.mapKey]||{})[h[0]],obr:(OB_RANGE[x.mapKey]||{})[h[0]],dt:teeShift(x.mapKey,h[0])}};hmOverlay();}
  if(HM.pos){const p=HM.pos;HM.pos=null;requestAnimationFrame(()=>{sc.scrollLeft=p[0];sc.scrollTop=p[1];});}
  else if(!HM.tap)requestAnimationFrame(()=>{const i=$('hm-in'),pd=$('hm-pad');if(!i||!pd)return;sc.scrollTop=i.offsetHeight<sc.clientHeight?pd.offsetTop+i.offsetTop-(sc.clientHeight-i.offsetHeight)/2:pd.offsetTop+i.offsetTop+i.offsetHeight-sc.clientHeight+8;sc.scrollLeft=pd.offsetLeft+i.offsetLeft+i.offsetWidth/2-sc.clientWidth/2;});
}
// 拡大縮小：（px,py）＝画面上の基準点（その点が動かないように拡大する）
function hmZoomTo(z,px,py){const sc=$('hm-scroll');const inn=$('hm-in');if(!sc||!inn)return;const r=sc.getBoundingClientRect();
  if(px==null){px=r.left+sc.clientWidth/2;py=r.top+sc.clientHeight/2;}
  const ir=inn.getBoundingClientRect();const fx=(px-ir.left)/ir.width,fy=(py-ir.top)/ir.height;
  HM.z=Math.max(1,Math.min(6,z));inn.style.width=HM.base*HM.z+'px';
  const nr=inn.getBoundingClientRect();sc.scrollLeft+=(nr.left+fx*nr.width)-px;sc.scrollTop+=(nr.top+fy*nr.height)-py;
  cancelAnimationFrame(HM_RAF);HM_RAF=requestAnimationFrame(hmOverlay);}
function hmOverlay(){const c=HM&&HM.ctx;const inn=$('hm-in');if(!c||!inn)return;const k=hmWide()?2.3:1.75;const L=Math.max(0.8*k/2.3,Math.min(3.2*k/2.3,k/(inn.offsetWidth/c.IL.w))); /* スマホは文字を少し小さく（マップを大きく） */ if(HM.L&&Math.abs(HM.L-L)<0.05&&inn.querySelector('svg'))return;HM.L=L;
  const old=inn.querySelector('svg');const tmp=document.createElement('div');tmp.innerHTML=illusView(c.IL,c.hi,c.m,{...c.opt,L});const nv=tmp.firstElementChild;old.replaceWith(nv);
  nv.addEventListener('click',e=>{if(HM.pinchAt&&Date.now()-HM.pinchAt<400)return;if(HM.dragAt&&Date.now()-HM.dragAt<300)return;const pt=nv.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(nv.getScreenCTM().inverse());HM.tap=[q.x,q.y];HM.L=0;hmOverlay();});}
let HM_RAF=0;
function zoomHoleMap(d){hmZoomTo(HM.z*(d>0?1.5:1/1.5));}
function hmGestures(sc){let d0=0,z0=1;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);const mid=t=>[(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2];
  sc.addEventListener('touchstart',e=>{if(e.touches.length===2){d0=dist(e.touches);z0=HM.z;e.preventDefault();}},{passive:false});
  sc.addEventListener('touchmove',e=>{if(e.touches.length===2&&d0){e.preventDefault();const m=mid(e.touches);hmZoomTo(z0*dist(e.touches)/d0,m[0],m[1]);HM.pinchAt=Date.now();}},{passive:false});
  sc.addEventListener('touchend',e=>{if(e.touches.length<2)d0=0;});
  sc.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();hmZoomTo(HM.z*Math.exp(-e.deltaY*0.01),e.clientX,e.clientY);}},{passive:false});
  sc.addEventListener('dblclick',e=>{e.preventDefault();hmZoomTo(HM.z>=2.5?1:HM.z*2,e.clientX,e.clientY);});}
// PC：マウスでつかんで好きな位置へ動かす（動かした時は距離タップにしない）
function hmDrag(sc){let st=null;sc.style.cursor='grab';
  sc.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button'))return;st={x:e.clientX,y:e.clientY,l:sc.scrollLeft,t:sc.scrollTop,mv:false};});
  sc.addEventListener('pointermove',e=>{if(!st)return;const dx=e.clientX-st.x,dy=e.clientY-st.y;if(!st.mv&&Math.hypot(dx,dy)<5)return;if(!st.mv){st.mv=true;try{sc.setPointerCapture(e.pointerId);}catch(_){}sc.style.cursor='grabbing';document.body.style.userSelect='none';}sc.scrollLeft=st.l-dx;sc.scrollTop=st.t-dy;e.preventDefault();});
  const up=()=>{if(!st)return;if(st.mv){HM.dragAt=Date.now();sc.style.cursor='grab';document.body.style.userSelect='';}st=null;};sc.addEventListener('pointerup',up);sc.addEventListener('pointercancel',up);
  sc.addEventListener('dragstart',e=>e.preventDefault());}
function closeHoleMap(){const el=$('holemap');if(el)el.remove();document.body.style.overflow='';HM=null;}
// ドライバーの使い分け（全ホール）：決まり／調子次第／使わない／ショートホール
function dwGroups(x){const g={use:[],cond:[],no:[],short:[]};(x.holes||[]).forEach(h=>{const n=h[0];
  if(h[1]===3){g.short.push(n);return;}const dw=(DW_WHY[x.mapKey]||{})[n];
  if(teeCodeOf(x,h)==='1W')g.use.push(n);else if((dw&&dw[0]==='条件つき')||/1W|ドライバー/.test(h[5]))g.cond.push(n);else g.no.push(n);});return g;}
const DW_LABEL=[['use','決まり','ドライバー','#1b5e20'],['cond','調子次第','当日決める','#a8740f'],['no','使わない','4Hなど','#c62828'],['short','ショートH','ドライバーなし','#555']];
// キーボード：矢印キーでマップを動かす（Shift＋矢印で大きく）、＋／−で拡大縮小、Escで閉じる
document.addEventListener('keydown',e=>{
  if(typeof HM==='undefined'||!HM||!document.getElementById('holemap'))return;
  const t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
  const sc=document.getElementById('hm-scroll');if(!sc)return;
  const st=e.shiftKey?240:80;const mv={ArrowUp:[0,-st],ArrowDown:[0,st],ArrowLeft:[-st,0],ArrowRight:[st,0]}[e.key];
  if(mv){e.preventDefault();sc.scrollBy({left:mv[0],top:mv[1],behavior:'smooth'});return;}
  if(e.key==='+'||e.key===';'||e.key==='='){e.preventDefault();zoomHoleMap(1);return;}
  if(e.key==='-'){e.preventDefault();zoomHoleMap(-1);return;}
  if(e.key==='Escape'){e.preventDefault();closeHoleMap();}
});
// コースの様子：航空写真（Googleマップの衛星写真）・空撮の全景写真・公式のホール写真
// 実際に回った人の動画（YouTube・コタちゃんねるゴルフ日記・2021年12月）。各ホールのティーの景色から再生（10秒単位の目安）。
const HOLE_VIDEOS={arima:{src:'GOLF BACCERS（YouTube・2026年7月・今と同じホール番号）',out:'zIC0QEGPJpE',in:'zIC0QEGPJpE',t:{1:[3930,4280],2:[4320,4770],3:[4775,5130],4:[5210,5490],5:[5520,5930],6:[5990,6370],7:[6400,6790],8:[6810,7330],9:[7350,7800],10:[20,380],11:[420,890],12:[930,1330],13:[1370,1720],14:[1740,2150],15:[2210,2580],16:[2600,2990],17:[3000,3230],18:[3260,3870]},// 12/1 全ホール確認：画面左上のホール番号（PAR表示）が変わる所を10秒ごとに確認（洋平さんの指示：動画は決まったホールに）
alt:[{id:'ZKDZsCEVdtQ',src:'ゴリゴルチャンネル（プロの解説・YouTube・2021年6月・3〜6番は昔のホール番号）',t:{"1": [17, 111], "6": [236, 309], "5": [309, 414], "3": [414, 515], "4": [515, 577], "7": [577, 697], "8": [697, 829], "9": [829, 943], "10": [943, 1053], "11": [1053, 1156], "12": [1156, 1251], "13": [1251, 1374], "14": [1374, 1447], "15": [1447, 1547], "16": [1547, 1637], "17": [1637, 1703], "18": [1703, 1845]},old:{3:5,4:6,5:4,6:3}},{id:'kSmqorFrT94',src:'サンテレビ「必死のパッチ」前篇（YouTube・2024年7月）',t:{10:[233,630],11:[630,979],12:[979,1208],13:[1208,1547]}},{id:'n3ccfA8TxSM',src:'サンテレビ「必死のパッチ」後篇（YouTube・2024年7月）',t:{14:[114,318],15:[318,633],16:[633,912],17:[912,1157],18:[1157,1500]}}]},taka:{src:'コタちゃんねるゴルフ日記（YouTube・2021年12月）',
  // 2本目：よこちゃんゴルフ⛳️日々精進（2020年3月）。収録は1〜7・9・10・17番（8番と11〜16・18番は動画に無い。8:35以降はスイング解説）
  // 1・2・4・5・9・10・17番は画面のホール番号、7番は字幕「7番ホールのティーグランドからは」で確認。3・6番は順番からの目安
  alt:[{id:'95m_AFGUiSc',src:'よこちゃんゴルフ⛳️日々精進（YouTube・2020年3月）',t:{1:[8,53],2:[53,110],3:[110,218],4:[218,283],5:[283,338],6:[338,366],7:[366,408],9:[408,453],10:[453,498],17:[498,514]}}],
  out:'icEQXW6fXWY',in:'Yk9uQerggPE',
  t:{1:[10,170],2:[170,260],3:[260,350],4:[350,420],5:[420,520],6:[520,590],7:[590,720],8:[720,810],9:[810,945],
     10:[20,150],11:[150,240],12:[240,350],13:[350,490],14:[490,570],15:[570,680],16:[680,760],17:[760,860],18:[860,950]}}};
function holeVideo(key,n,big){const V=(HOLE_VIDEOS[key]||{});const t=V.t&&V.t[n];if(!t)return '';const id=n<=9?V.out:V.in;
  const mm=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  return `<div class="grid gap-1"><div class="text-[13px] font-bold ${big?'text-white':''}">${n}番ホールの動画（ティーの景色から）${n<=9&&V.old&&V.old[n]?`<span class="ml-1 text-[11px] font-normal">・画面の「${V.old[n]}H」は2021年の番号＝今の${n}番</span>`:''}</div><div class="overflow-hidden rounded-lg bg-black" style="aspect-ratio:16/9"><iframe src="https://www.youtube-nocookie.com/embed/${id}?start=${t[0]}&end=${t[1]}&rel=0&playsinline=1&modestbranding=1" title="${n}番ホールの動画" class="h-full w-full" style="border:0" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div><div class="text-[11px] ${big?'text-white/80':'text-muted'}">動画：${esc(V.src)}・${mm(t[0])}から（時間は目安）。季節・ティーの位置は当日と違います。</div></div>`;}
const COURSE_VIEW={
  taka:{q:'宝塚クラシックゴルフ倶楽部',pano:['https://image.gora.golf.rakuten.co.jp/img/golf/drone/panorama/280079.jpg','ゴルフ場全景写真（楽天GORA）'],drone:['https://booking.gora.golf.rakuten.co.jp/guide/course_info/drone/disp/c_id/280079','楽天GORAのドローン空撮動画を見る']},
  tojo:{q:'東条湖カントリー倶楽部'},
  arima:{q:'有馬カンツリー倶楽部',pano:['https://image.gora.golf.rakuten.co.jp/img/golf/drone/panorama/280016.jpg','ゴルフ場全景写真（楽天GORA）'],drone:['https://booking.gora.golf.rakuten.co.jp/guide/course_info/drone/disp/c_id/280016','楽天GORAのドローン空撮動画を見る']}};
// マップの説明はヤーデージブックと同じ文（同じ並び・同じまとめ方）を出す（洋平さんの指示：説明を統一）
function hmYbText(x,h){if(typeof ybCard!=='function'||!(ILLUS[x.mapKey]||[]).length)return '';
  try{const doc=new DOMParser().parseFromString(ybCard(x,h,null),'text/html');const t=doc.querySelector('.yb-txt');if(!t)return '';const tm=doc.querySelector('.yb-tm');
    if(typeof jpWalk==='function')jpWalk(t);
    return `<div class="yb-txt yb-embed">${t.innerHTML}${tm?tm.outerHTML:''}</div>`;}catch(e){return '';}}
function courseView(x){const v=COURSE_VIEW[x.mapKey];if(!v)return '';const ph=(typeof PHOTOS!=='undefined'&&PHOTOS[x.mapKey])||{};if(!Object.keys(ph).length&&!v.drone)return '';
  return `<details class="rounded-xl border border-line" open><summary class="cursor-pointer list-none px-3 py-2 font-bold">📷 コースの様子（公式のホール写真）<span class="ml-1 text-[11px] font-normal text-muted">タップで閉じる</span></summary><div class="grid gap-2 px-3 pb-3">
   ${Object.keys(ph).length?`<div class="no-scrollbar -mx-1 flex snap-x gap-2 overflow-x-auto px-1">${Object.entries(ph).map(([n,u])=>`<figure class="w-[78%] shrink-0 snap-center"><img src="${u}" alt="${n}番ホールの写真" class="w-full rounded-lg" loading="lazy" referrerpolicy="no-referrer"><figcaption class="text-[11px] font-bold">${n}番ホール<span class="font-normal text-muted">（公式サイトの写真）</span></figcaption></figure>`).join('')}</div>`:''}
   ${v.drone?`<a class="btn-sm justify-self-start" href="${v.drone[0]}" target="_blank" rel="noopener">🎥 ${esc(v.drone[1])}</a>`:''}
  </div></details>`;}

// ホールマップの「景色」：そのホールの公式写真と、実際に回った人の動画（ティーの景色から）
function hmPhotoView(x,h,PH,boxed){const v=COURSE_VIEW[x.mapKey]||{};const W='class="text-[11px] text-white/80"';
  const bv=boxed?hmVid(x.mapKey,h[0]):null;const mm=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  return `<div class="mx-auto grid max-w-3xl gap-3 p-3">${bv?`<div id="hm-vspace"></div>`:''}
   ${PH?`<figure class="grid gap-1"><div class="text-[13px] font-bold text-white">${h[0]}番ホール（ティーからの景色）</div><img src="${PH}" alt="${h[0]}番ホールの写真" class="w-full rounded-lg" referrerpolicy="no-referrer"><figcaption ${W}>写真：宝塚クラシックゴルフ倶楽部 公式サイト</figcaption></figure>`
     :''}
   ${boxed?'':holeVideo(x.mapKey,h[0],1)||(PH?'':`<div class="rounded-lg bg-black/30 px-3 py-2 text-[12px] text-white">${h[0]}番ホールの写真・動画：情報なし</div>`)}
   ${(()=>{const lk=`<div class="flex flex-wrap gap-2">${v.drone?`<a class="btn-sm !border-white !bg-transparent !text-white" href="${v.drone[0]}" target="_blank" rel="noopener">🎥 ${esc(v.drone[1])}</a>`:''}${typeof openYardageBook==='function'&&(ILLUS[x.mapKey]||[]).length?`<button class="btn-sm !border-white !bg-white !text-[#1b5e20]" onclick="openYardageBook('${x.date}',${h[0]})">📒 ${hmWide()?'ヤーデージブック全体を開く（印刷もここから）':h[0]+'番のヤーデージブックを開く'}</button>`:''}</div>`;
     return typeof ybCard==='function'&&hmWide()&&(ILLUS[x.mapKey]||[]).length?hmYbPage(x,h,lk):lk;})()}
  </div>`;}
// PCでは動画の下に、そのホールのヤーデージブックのページをそのまま出す（洋平さんの指示）。幅に合わせて拡大・縮小
// 景色の欄を上下2つに分ける：上＝動画（今の大きさのまま）、下＝ヤーデージブックのページ（残りの高さにちょうど収まる大きさ）
// 動画の下：バンカー・池の距離だけ（文章は左と同じなので出さない。洋平さんの指示）。図のラベルと同じ中身を文字で
function hmYbPage(x,h,lk){try{const t=typeof hzLabelText==='function'?hzLabelText(x.mapKey,h[0],typeof teeShift==='function'?teeShift(x.mapKey,h[0]):0):'';if(!t)return lk||'';
  return `<div id="hm-ybw" class="grid w-full content-start gap-2" style="scrollbar-width:thin"><div id="hm-yb" class="rounded-lg bg-white px-3 py-2 text-[#111]" style="font-size:${hmYbFs()}px">
    <div class="mb-1 flex items-center gap-1.5"><span class="rounded bg-[#1b5e20] px-1.5 text-[1.1em] font-bold leading-snug text-white">${h[0]}</span><span class="font-bold text-[#0d47a1]">バンカー・池の距離</span>
     <span class="ml-auto flex gap-1">${[['−',-1,'小さく'],['＋',1,'大きく']].map(([c,a,tt])=>`<button class="rounded-full border border-[#1b5e20] px-2 text-[12px] font-bold leading-5 text-[#1b5e20]" aria-label="文字を${tt}" onclick="hmYbZoom(${a})">${c}</button>`).join('')}</span></div>
    ${t}</div>${lk||''}</div>`;}catch(e){return lk||'';}}
// 文字の大きさ（px）。−／＋で変えて覚えておく
function hmYbFs(){try{return Math.max(9,Math.min(16,+localStorage.getItem('hm:ybfs')||12));}catch{return 12;}}
function hmYbZoom(a){const f=Math.max(9,Math.min(16,hmYbFs()+a));try{localStorage.setItem('hm:ybfs',String(f));}catch{}const o=$('hm-yb');if(o)o.style.fontSize=f+'px';}
// 下の区画は自分だけスクロール（動画は上に残る）
function hmYbFit(){const wr=$('hm-ybw'),sd=$('hm-side');if(!wr||!sd)return;
  const top=wr.getBoundingClientRect().top-sd.getBoundingClientRect().top+sd.scrollTop;const avail=sd.clientHeight-top-12;
  wr.style.height=avail>200?avail+'px':'';wr.style.overflowY=avail>200?'auto':'';wr.style.borderRadius='8px';}

// 景色（写真・動画）をマップの右に並べて表示：オン／オフを覚えておく
function hmSideOn(){try{return localStorage.getItem('hm:side')==='1';}catch{return false;}}
function hmSideToggle(){try{localStorage.setItem('hm:side',hmSideOn()?'0':'1');}catch{}if(HM){HM.view='hole';HM.tap=null;HM.L=0;drawHoleMap();}}

// マップと景色の境目をドラッグして幅（スマホ縦は高さ）を変える。割合を覚えておく
const hmWide=()=>window.matchMedia('(min-width:768px)').matches;
function hmSideApply(){const sd=$('hm-side');if(!sd)return;let v={};try{v=JSON.parse(localStorage.getItem('hm:sidesz')||'{}')||{};}catch{}
  sd.style.height='';sd.style.maxHeight='';if(!hmWide()&&HM&&HM.pv){sd.style.width='100%';sd.style.borderLeft='0';return;}sd.style.width=(hmWide()?(v.w||44):(v.wn||36))+'%';} // スマホも左右並び（右の動画は36%、境目をドラッグで変えられる）
function hmRefit(){const sc=$('hm-scroll'),inn=$('hm-in'),pad=$('hm-pad');if(!sc||!inn||!HM||!HM.vb)return;
  const cx=sc.scrollLeft+sc.clientWidth/2-(pad?pad.offsetLeft:0)-inn.offsetLeft,cy=sc.scrollTop+sc.clientHeight/2-(pad?pad.offsetTop:0)-inn.offsetTop;const fx=cx/inn.offsetWidth,fy=cy/inn.offsetHeight;
  HM.base=Math.min((HM.IL?sc.clientWidth-2*hzGut():sc.clientWidth),(sc.clientHeight-10)*HM.vb.width/HM.vb.height);inn.style.width=HM.base*HM.z+'px';
  if(pad)pad.style.padding=`${Math.max(0,sc.clientHeight-60)}px ${Math.max(0,sc.clientWidth-60)}px`;if(HM.IL&&typeof hmOverlay==='function')hmOverlay();
  requestAnimationFrame(()=>{sc.scrollLeft=(pad?pad.offsetLeft:0)+inn.offsetLeft+fx*inn.offsetWidth-sc.clientWidth/2;sc.scrollTop=(pad?pad.offsetTop:0)+inn.offsetTop+fy*inn.offsetHeight-sc.clientHeight/2;});}
function hmSideSetup(){hmSideApply();hmBoxSetup();hmYbFit();if(!window._hmYbR){window._hmYbR=1;addEventListener('resize',()=>hmYbFit());}if(window.ResizeObserver&&$('hm-yb')){new ResizeObserver(()=>hmYbFit()).observe($('hm-yb'));}const dv=$('hm-div'),sd=$('hm-side'),sp=$('hm-split');if(!dv||!sd||!sp)return;
  const save=()=>{let v={};try{v=JSON.parse(localStorage.getItem('hm:sidesz')||'{}')||{};}catch{}const r=sp.getBoundingClientRect(),q=sd.getBoundingClientRect();
    v[hmWide()?'w':'wn']=Math.round(q.width/r.width*100);try{localStorage.setItem('hm:sidesz',JSON.stringify(v));}catch{}};
  let drag=false;
  dv.addEventListener('pointerdown',e=>{drag=true;dv.setPointerCapture(e.pointerId);sd.style.pointerEvents='none';e.preventDefault();});
  dv.addEventListener('pointermove',e=>{if(!drag)return;const r=sp.getBoundingClientRect();
    const p=Math.max(20,Math.min(80,(r.right-e.clientX)/r.width*100));sd.style.width=p+'%';});
  const end=()=>{if(!drag)return;drag=false;sd.style.pointerEvents='';save();hmRefit();hmBoxClamp();};
  dv.addEventListener('pointerup',end);dv.addEventListener('pointercancel',end);
  dv.addEventListener('dblclick',()=>{try{localStorage.removeItem('hm:sidesz');}catch{}hmSideApply();hmRefit();});}

// 動画を浮かせる：ドラッグで位置（上のバー）・大きさ（右下の角）を変える。位置と大きさを覚えておく
// 難易度（洋平さんの指示 12/1：色は種類、難易度は「難易度N位（GDO）」で毎回出す。ハンデ（HC）は出さない）
const RANKOF=(key,n)=>{const st=(HOLE_STATS[key]||{})[n];return st&&st.rank?st.rank:null;};
const RANKCOL=r=>r<=6?'var(--warn)':r<=12?'var(--sand)':'var(--accent)';
function hmVids(key,n){const V=HOLE_VIDEOS[key];if(!V)return [];const L=[];if(V.t&&V.t[n])L.push({id:n<=9?V.out:V.in,t:V.t[n],src:V.src});(V.alt||[]).forEach(a=>{if(a.t[n])L.push({id:a.id,t:a.t[n],src:a.src,note:a.note&&a.note[n],old:a.old&&a.old[n]});});return L;}
function hmVid(key,n){const L=hmVids(key,n);if(!L.length)return null;const k=(typeof HM!=='undefined'&&HM&&HM.vs)||0;return L[Math.min(k,L.length-1)];}
function hmFloatOn(){try{return localStorage.getItem('hm:float')==='1';}catch{return false;}}
function hmFloatToggle(){try{localStorage.setItem('hm:float',hmFloatOn()?'0':'1');}catch{}if(HM){HM.tap=null;HM.L=0;drawHoleMap();}}
function hmFloatPos(){let v=null;try{v=JSON.parse(localStorage.getItem('hm:floatpos')||'null');}catch{}const W=innerWidth,H=innerHeight;
  let w=v&&v.w||Math.min(480,W-24);w=Math.max(220,Math.min(w,W-16));const hh=w*9/16+30;let l=v&&v.l!=null?v.l:W-w-16,t=v&&v.t!=null?v.t:Math.max(70,H-hh-16);
  l=Math.max(8,Math.min(l,W-w-8));t=Math.max(8,Math.min(t,H-hh-8));return {l,t,w};}
function hmFloatHTML(x,h){const v=hmVid(x.mapKey,h[0]);const p=hmFloatPos();
  return `<div id="hm-float" class="fixed z-50 overflow-hidden rounded-lg bg-black shadow-2xl ring-1 ring-white/30" style="left:${p.l}px;top:${p.t}px;width:${p.w}px">
   <div id="hm-fbar" class="flex cursor-move touch-none select-none items-center gap-2 bg-[#1b3a20] px-2 text-[12px] text-white" style="height:30px"><span class="opacity-70">⠿</span><b class="flex-1 truncate">${h[0]}番ホールの動画（ドラッグで移動）</b>${v.old?`<span class="shrink-0 rounded bg-white/90 px-1 text-[10px] font-bold text-[#1b3a20]">画面の「${v.old}H」は2021年の番号＝今の${h[0]}番</span>`:''}
    <button class="rounded px-1.5 py-0.5 text-[11px] font-bold" style="border:1px solid #fff" onclick="hmFloatToggle()">右に戻す</button></div>
   <div style="aspect-ratio:16/9"><iframe src="https://www.youtube-nocookie.com/embed/${v.id}?start=${v.t[0]}&end=${v.t[1]}&rel=0&playsinline=1&modestbranding=1" title="${h[0]}番ホールの動画" class="h-full w-full" style="border:0" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
   <div id="hm-fres" title="ドラッグで大きさを変える" class="absolute bottom-0 right-0 h-6 w-6 cursor-nwse-resize touch-none" style="background:linear-gradient(135deg,transparent 55%,rgba(255,255,255,.85) 55%)"></div></div>`;}
function hmFloatSetup(){const f=$('hm-float'),bar=$('hm-fbar'),rs=$('hm-fres');if(!f)return;const ifr=f.querySelector('iframe');
  const save=()=>{try{localStorage.setItem('hm:floatpos',JSON.stringify({l:f.offsetLeft,t:f.offsetTop,w:f.offsetWidth}));}catch{}};
  const drag=(el,mv)=>{let st=null;el.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;st={x:e.clientX,y:e.clientY,l:f.offsetLeft,t:f.offsetTop,w:f.offsetWidth};el.setPointerCapture(e.pointerId);ifr.style.pointerEvents='none';e.preventDefault();});
    el.addEventListener('pointermove',e=>{if(st)mv(st,e.clientX-st.x,e.clientY-st.y);});
    const end=()=>{if(!st)return;st=null;ifr.style.pointerEvents='';save();};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);};
  drag(bar,(s,dx,dy)=>{const W=innerWidth,H=innerHeight;f.style.left=Math.max(8,Math.min(s.l+dx,W-f.offsetWidth-8))+'px';f.style.top=Math.max(8,Math.min(s.t+dy,H-f.offsetHeight-8))+'px';});
  drag(rs,(s,dx)=>{const w=Math.max(220,Math.min(s.w+dx,innerWidth-s.l-8));f.style.width=w+'px';});
  bar.addEventListener('dblclick',()=>{try{localStorage.removeItem('hm:floatpos');}catch{}const p=hmFloatPos();f.style.left=p.l+'px';f.style.top=p.t+'px';f.style.width=p.w+'px';});}

// 景色の動画：右の画面の中だけで、上のバーをドラッグで移動・右下の角で大きさを変える（位置と大きさを覚えておく）
function hmBoxHTML(x,h){const v=hmVid(x.mapKey,h[0]);
  return `<div id="hm-box" class="absolute z-10 overflow-hidden rounded-lg bg-black shadow-xl ring-1 ring-white/30" style="left:12px;top:12px;width:calc(100% - 24px)">
   <div id="hm-bbar" class="flex cursor-move touch-none select-none items-center gap-2 bg-[#1b3a20] px-2 text-[12px] text-white" style="height:28px"><span class="opacity-70">⠿</span><b class="min-w-0 flex-1 truncate">${h[0]}番ホールの動画</b>${v.old?`<span class="shrink-0 rounded bg-white/90 px-1 text-[10px] font-bold text-[#1b3a20]">画面の「${v.old}H」は2021年の番号＝今の${h[0]}番</span>`:''}${(()=>{const L=hmVids(x.mapKey,h[0]);if(L.length<2)return '';const k=Math.min(HM.vs||0,L.length-1);return L.map((_,i)=>`<button class="shrink-0 rounded px-1.5 text-[11px] font-bold" style="${i===k?'background:#fff;color:#1b3a20':'border:1px solid #fff'}" onpointerdown="event.stopPropagation()" onclick="HM.vs=${i};drawHoleMap()">動画${i+1}</button>`).join('');})()}</div>
   <div style="aspect-ratio:16/9"><iframe src="https://www.youtube-nocookie.com/embed/${v.id}?start=${v.t[0]}&end=${v.t[1]}&rel=0&playsinline=1&modestbranding=1" title="${h[0]}番ホールの動画" class="h-full w-full" style="border:0" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
   <div id="hm-bres" title="ドラッグで大きさを変える" class="absolute bottom-0 right-0 h-6 w-6 cursor-nwse-resize touch-none" style="background:linear-gradient(135deg,transparent 55%,rgba(255,255,255,.85) 55%)"></div></div>`;}
function hmBoxClamp(save){const b=$('hm-box'),sd=$('hm-side');if(!b||!sd)return;const W=sd.clientWidth,H=sd.clientHeight;
  let w=Math.max(Math.min(200,W-8),Math.min(b.offsetWidth,W-8));b.style.width=w+'px';const bh=b.offsetHeight;
  b.style.left=Math.max(4,Math.min(b.offsetLeft,W-w-4))+'px';b.style.top=Math.max(4,Math.min(b.offsetTop,Math.max(4,H-bh-4)))+'px';
  if(typeof hmYbFit==='function')requestAnimationFrame(hmYbFit);if(save)try{localStorage.setItem('hm:boxpos',JSON.stringify({l:b.offsetLeft/W,t:b.offsetTop,w:w/W}));}catch{}}
function hmBoxSetup(){const b=$('hm-box'),sd=$('hm-side'),bar=$('hm-bbar'),rs=$('hm-bres');if(!b||!sd)return;const ifr=b.querySelector('iframe');const sp=$('hm-vspace');
  let v=null;try{v=JSON.parse(localStorage.getItem('hm:boxpos')||'null');}catch{}
  const W=sd.clientWidth;const m=W<300?4:12;if(v&&hmWide()){b.style.width=(v.w*W)+'px';b.style.left=(v.l*W)+'px';b.style.top=v.t+'px';}else{b.style.width=(W-2*m)+'px';b.style.left=m+'px';b.style.top=m+'px';}
  hmBoxClamp();if(sp)sp.style.height=Math.max(0,b.offsetTop+b.offsetHeight-12)+'px';
  const drag=(el,mv)=>{let st=null;el.addEventListener('pointerdown',e=>{st={x:e.clientX,y:e.clientY,l:b.offsetLeft,t:b.offsetTop,w:b.offsetWidth};el.setPointerCapture(e.pointerId);ifr.style.pointerEvents='none';e.preventDefault();});
    el.addEventListener('pointermove',e=>{if(st)mv(st,e.clientX-st.x,e.clientY-st.y);});
    const end=()=>{if(!st)return;st=null;ifr.style.pointerEvents='';hmBoxClamp(true);};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);};
  drag(bar,(s,dx,dy)=>{b.style.left=(s.l+dx)+'px';b.style.top=(s.t+dy)+'px';hmBoxClamp();});
  drag(rs,(s,dx)=>{b.style.width=Math.max(Math.min(200,sd.clientWidth-8),Math.min(s.w+dx,sd.clientWidth-s.l-4))+'px';hmBoxClamp();});
  bar.addEventListener('dblclick',()=>{try{localStorage.removeItem('hm:boxpos');}catch{}b.style.left='12px';b.style.top='12px';b.style.width=(sd.clientWidth-24)+'px';});}
