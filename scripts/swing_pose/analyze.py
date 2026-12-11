# スイングの数字を出す（後ろから撮った動画）。pass2 の結果を読んで、1回ごとの数字と平均を JSON に
import sys, json, numpy as np
HEIGHT_CM = 178.0
LEG_RATIO = 0.49   # 股関節〜足首の長さ ≒ 身長の49%（太もも0.245＋すね0.245）
# 基準（出どころは swing.js の SW_POSE_REF に書く）
REF = {
    'tempo': (2.7, 3.3),          # バック：ダウン 3:1（Novosel「Tour Tempo」、Garmin TruSwing の説明）
    'spine': 5.0,                 # 前傾の変化（アドレス→インパクト）5°以内
    'pelvis': (2.5, 5.0),         # 骨盤がボール側へ（cm）：2.5以内◎・5以内△・それ以上×（TPI：ボール側への動き＝アーリーエクステンション）
    'head_up': 2.0,               # 頭がアドレスより上がる（cm）：2以上は起き上がり
    'head_down': 8.0,             # 頭が下がりすぎ（cm）
}
src = json.load(open(sys.argv[1]))
out = sys.argv[2]

def mid(a, b):
    return (np.array(a) + np.array(b)) / 2

def ang(a, b, c):
    a, b, c = map(np.array, (a, b, c))
    v1, v2 = a - b, c - b
    return float(np.degrees(np.arccos(np.clip(v1 @ v2 / (np.linalg.norm(v1) * np.linalg.norm(v2) + 1e-9), -1, 1))))

def smooth(x, k=5):
    x = np.array(x, float)
    good = ~np.isnan(x)
    if good.sum() < 3:
        return x
    x = np.interp(np.arange(len(x)), np.where(good)[0], x[good])
    return np.convolve(np.pad(x, k // 2, mode='edge'), np.ones(k) / k, mode='valid')

swings = []
for si, S in enumerate(src):
    F = S['frames']; fps = S['fps']; n = len(F)
    kp = [np.array(f['kp']) if f else None for f in F]
    cf = [np.array(f['c']) if f else None for f in F]
    # 別の人や見間違いのコマを外す（肩の高さが真ん中の値から100px以上ずれたら捨てる）
    shm = np.nanmedian([(k[5][1] + k[6][1]) / 2 for k in kp if k is not None])
    for i, k in enumerate(kp):
        if k is not None and abs((k[5][1] + k[6][1]) / 2 - shm) > 100:
            kp[i] = None
    def wpt(i):   # 両手首を確からしさで重みづけ（奥の手首は隠れやすい）
        k, c = kp[i], cf[i]
        w = np.array([max(c[9], .05), max(c[10], .05)])
        return (k[9] * w[0] + k[10] * w[1]) / w.sum()
    def series(fn):
        return smooth([fn(k) if k is not None else np.nan for k in kp])
    wy = smooth([wpt(i)[1] if kp[i] is not None else np.nan for i in range(n)])
    wx = smooth([wpt(i)[0] if kp[i] is not None else np.nan for i in range(n)])
    sy = series(lambda k: (k[5][1] + k[6][1]) / 2)
    hx = series(lambda k: (k[11][0] + k[12][0]) / 2)
    hy = series(lambda k: (k[11][1] + k[12][1]) / 2)
    ny = series(lambda k: k[0][1])
    spine = series(lambda k: np.degrees(np.arctan2(abs(mid(k[5], k[6])[0] - mid(k[11], k[12])[0]), mid(k[11], k[12])[1] - mid(k[5], k[6])[1])))
    kr = series(lambda k: ang(k[12], k[14], k[16]))   # 右ひざ（右打ちの後ろ足）
    kl = series(lambda k: ang(k[11], k[13], k[15]))   # 左ひざ（前足）
    legpx = series(lambda k: (np.linalg.norm(k[11] - k[13]) + np.linalg.norm(k[13] - k[15]) + np.linalg.norm(k[12] - k[14]) + np.linalg.norm(k[14] - k[16])) / 2)
    # 手がいちばん速い所＝ダウンスイングの終わり近く → その前0.6秒で手が一番高い所＝トップ
    spd = np.hypot(np.gradient(wx), np.gradient(wy))
    low = np.where(wy > sy + 30, spd, 0)          # 手が肩より下にある時だけ（インパクトの近く）
    pk = int(np.argmax(low[:max(2, n - int(0.1 * fps))]))
    lo = max(0, pk - int(0.6 * fps))
    top = int(lo + np.argmin(wy[lo:pk + 1]))
    if wy[top] > sy[top]:
        continue   # 手が肩より上に来ていない＝スイングではない
    # アドレス：トップの前で、手がほとんど止まっている一番後ろのフレーム
    still = int(0.25 * fps)
    addr = None
    for i in range(top - still, still, -1):
        seg_x, seg_y = wx[i - still:i], wy[i - still:i]
        if np.ptp(seg_x) < 6 and np.ptp(seg_y) < 6:
            addr = i; break
    if addr is None:
        addr = max(0, top - int(1.0 * fps))
    ax, ay = wx[addr], wy[addr]
    # 始動：アドレスの手から4px以上離れ、そのまま離れ続けた最初のコマ（クラブが動き出した所）
    take = addr
    dd = np.hypot(wx - ax, wy - ay)
    for i in range(addr, top):
        if dd[i] > 4 and np.all(dd[i:i + 6] > 4) and np.all(np.diff(dd[i:i + 6]) > -1.5):
            take = i; break
    # インパクト：トップの後0.45秒の中で、手がアドレスの位置に一番近づいた所
    rng = np.arange(top, min(n, top + int(0.45 * fps)))
    imp = int(rng[np.argmin(np.hypot(wx[rng] - ax, wy[rng] - ay))])
    px_cm = legpx[addr] / (LEG_RATIO * HEIGHT_CM)
    ball = np.sign(wx[addr] - hx[addr]) or 1     # ボールのある向き（手は体の前＝ボール側）
    back = (top - take) / fps; down = (imp - top) / fps
    pel = float((hx[imp] - hx[addr]) * ball / px_cm)
    pel_top = float((hx[top] - hx[addr]) * ball / px_cm)
    head = float((ny[imp] - ny[addr]) / px_cm)    # ＋は下がる
    m = {
        'n': si + 1, 't0': round(S['start'] + addr / fps, 2),
        'back': round(back, 2), 'down': round(down, 2), 'tempo': round(back / down, 2) if down > 0 else None,
        'spine_addr': round(float(spine[addr]), 1), 'spine_imp': round(float(spine[imp]), 1), 'spine_chg': round(float(spine[imp] - spine[addr]), 1),
        'pelvis_top': round(pel_top, 1), 'pelvis_imp': round(pel, 1), 'head': round(head, 1),
        'kr_addr': round(float(kr[addr]), 0), 'kl_addr': round(float(kl[addr]), 0), 'kl_top': round(float(kl[top]), 0), 'kr_imp': round(float(kr[imp]), 0),
        'f': {'addr': addr, 'take': take, 'top': top, 'imp': imp}, 'px_cm': round(float(px_cm), 3), 'ball': int(ball), 'cut': S.get('cut', False),
    }
    swings.append(m)

def judge(m):
    j = {}
    lo, hi = REF['tempo']; j['tempo'] = '◎' if m['tempo'] and lo <= m['tempo'] <= hi else ('△' if m['tempo'] and lo - 0.4 <= m['tempo'] <= hi + 0.5 else '×')
    j['spine'] = '◎' if abs(m['spine_chg']) <= REF['spine'] else ('△' if abs(m['spine_chg']) <= REF['spine'] * 2 else '×')
    a, b = REF['pelvis']; j['pelvis'] = '◎' if m['pelvis_imp'] <= a else ('△' if m['pelvis_imp'] <= b else '×')
    j['head'] = '×' if m['head'] <= -REF['head_up'] else ('△' if m['head'] >= REF['head_down'] else '◎')
    return j

for m in swings:
    m['j'] = judge(m)
    m['score'] = sum({'◎': 2, '△': 1, '×': 0}[v] for v in m['j'].values())
keys = ['back', 'down', 'tempo', 'spine_chg', 'pelvis_imp', 'head', 'kr_addr', 'kl_addr', 'kl_top']
avg = {k: round(float(np.mean([m[k] for m in swings if m[k] is not None])), 2) for k in keys} if swings else {}
best = max(swings, key=lambda m: m['score'])['n'] if swings else None
worst = min(swings, key=lambda m: m['score'])['n'] if swings else None
json.dump({'swings': swings, 'avg': avg, 'avg_j': judge({**avg, 'spine_chg': avg.get('spine_chg', 0)}) if swings else {}, 'best': best, 'worst': worst, 'ref': REF}, open(out, 'w'), ensure_ascii=False, indent=1)
for m in swings:
    print(m['n'], m['t0'], 'tempo', m['tempo'], m['back'], m['down'], 'spine', m['spine_addr'], '->', m['spine_imp'], 'pelvis', m['pelvis_top'], m['pelvis_imp'], 'head', m['head'], 'knees', m['kr_addr'], m['kl_addr'], m['kl_top'], m['j'], 'cut' if m['cut'] else '')
print('avg', avg, 'best', best, 'worst', worst)
