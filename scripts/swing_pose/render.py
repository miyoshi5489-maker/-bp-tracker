# 半分の速さの動画＋右に数字のパネル（1本の動画の全スイングを続けて）
import sys, json, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
src, p2, an, out, label = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5]
P = json.load(open(p2)); A = json.load(open(an))
W, H, PW = 540, 960, 420

# スイングカード（swingcard.js の SWC_T）と同じ物差し：点数＝どのレベルの人の数字か（S90〜ツアー・A80〜シングル・B70〜HC10・C60〜HC20・D50〜100前後）
T = {'addr': [[0, 95], [3, 82], [6, 70], [10, 57], [15, 40], [22, 20]], 'ratio': [[0, 100], [.2, 90], [.5, 80], [.8, 70], [1.1, 60], [1.4, 50], [2, 30]],
     'down': [[.27, 100], [.30, 90], [.33, 80], [.36, 70], [.40, 60], [.45, 50], [.55, 30]], 'spine': [[0, 100], [3, 90], [5, 80], [7, 70], [10, 60], [13, 50], [20, 30]],
     'head': [[0, 90], [1, 80], [2, 70], [4, 55], [8, 30]], 'pelvis': [[-1, 100], [0, 92], [1, 85], [2.5, 75], [4, 65], [6, 55], [9, 40], [14, 20]]}
def pw(v, t):
    if v <= t[0][0]: return t[0][1]
    for (a, p), (b, q) in zip(t, t[1:]):
        if v <= b: return p + (q - p) * (v - a) / (b - a)
    return t[-1][1]
def mk(x): return '◎' if x >= 80 else ('△' if x >= 60 else '×')
def swing_score(m):
    """1スイングの点（swing.js の SW_SCORE と同じ：前傾2・頭1・テンポ3・腰3・右ひざ3の重み＝カードの4項目を同じ重さ）"""
    it = [(2, pw(abs(m['spine_chg']), T['spine']))]
    h = m['head']; it.append((1, 90 + 10 * (1 - abs(h - 3) / 5) if -2 <= h <= 8 else pw(-2 - h if h < -2 else h - 8, T['head'])))
    r = pw(abs(m['tempo'] - 3), T['ratio']); d = m.get('down'); it.append((3, r * .6 + pw(d, T['down']) * .4 if d is not None else r))
    it.append((3, pw(m['pelvis_imp'], T['pelvis'])))
    v = m.get('kr_addr')
    if v is not None: it.append((3, pw(160 - v if v < 160 else (v - 165 if v > 165 else 0), T['addr']) + (5 * (1 - abs(v - 162.5) / 2.5) if 160 <= v <= 165 else 0)))
    t = round(sum(w * x for w, x in it) / sum(w for w, _ in it))
    for lim, rk, col in ((90, 'S', (186, 104, 200)), (80, 'A', (102, 187, 106)), (70, 'B', (156, 204, 101)), (60, 'C', (255, 202, 40)), (50, 'D', (255, 152, 0)), (0, 'E', (239, 83, 80))):
        if t >= lim: return t, rk, col
FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
F = {s: ImageFont.truetype(FB, s) for s in (20, 24, 28, 34, 46)}
E = [(5, 6), (5, 11), (6, 12), (11, 12), (11, 13), (13, 15), (12, 14), (14, 16), (5, 7), (7, 9), (6, 8), (8, 10)]
COL = {'◎': (46, 160, 67), '△': (230, 150, 0), '×': (220, 50, 50)}
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W + PW}x{H}', '-r', '30', '-i', '-',
                        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
for m in A['swings']:
    S = P[m['n'] - 1]; fps = S['fps']; f = m['f']
    a0 = max(0, f['addr'] - int(0.3 * fps)); a1 = min(len(S['frames']) - 1, f['imp'] + int(0.8 * fps))
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f"{S['start'] + a0 / fps:.3f}", '-i', src, '-vf', f'scale={W}:{H}', '-frames:v', str(a1 - a0 + 1),
                          '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    kp0 = np.array(S['frames'][f['addr']]['kp'])
    hip0 = (kp0[11] + kp0[12]) / 2; nose0 = kp0[0]
    pc = m['px_cm']; ball = m['ball']
    pel_hist = []
    def val(i):
        fr = S['frames'][i]
        if not fr:
            return (np.nan, np.nan, np.nan)
        k = np.array(fr['kp']); hm, sm = (k[11] + k[12]) / 2, (k[5] + k[6]) / 2
        return ((hm[0] - hip0[0]) * ball / pc, (k[0][1] - nose0[1]) / pc, np.degrees(np.arctan2(abs(sm[0] - hm[0]), hm[1] - sm[1])))
    V = np.array([val(i) for i in range(a0, a1 + 1)], float)
    for c in range(3):
        col = V[:, c]; g = ~np.isnan(col)
        col = np.interp(np.arange(len(col)), np.where(g)[0], col[g]) if g.any() else np.zeros(len(col))
        V[:, c] = [np.median(col[max(0, j - 3):j + 4]) for j in range(len(col))]
    for i in range(a0, a1 + 1):
        buf = p.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        im = np.frombuffer(buf, np.uint8).reshape(H, W, 3).copy()
        fr = S['frames'][i]
        if fr:
            k = np.array(fr['kp'])
            for a, b in E:
                cv2.line(im, tuple(map(int, k[a])), tuple(map(int, k[b])), (80, 230, 255), 3, cv2.LINE_AA)
            hm, sm = (k[11] + k[12]) / 2, (k[5] + k[6]) / 2
            cv2.line(im, tuple(map(int, hm)), tuple(map(int, sm)), (255, 120, 0), 4, cv2.LINE_AA)   # 背骨（前傾の線）
        cv2.line(im, (int(hip0[0]), int(hip0[1]) - 140), (int(hip0[0]), int(hip0[1]) + 60), (60, 60, 255), 2, cv2.LINE_AA)  # アドレスの骨盤の線
        pel, head, sp = V[i - a0]
        if i >= f['imp']:   # インパクトの後は、インパクトの値で止める
            pel, head, sp = m['pelvis_imp'], m['head'], m['spine_imp']
        pel_hist.append(V[i - a0][0])
        ph = 'アドレス' if i < f['take'] else 'バックスイング' if i < f['top'] else 'ダウンスイング' if i < f['imp'] else 'フォロー'
        pan = Image.new('RGB', (PW, H), (22, 27, 34)); d = ImageDraw.Draw(pan)
        d.text((20, 18), label, font=F[24], fill=(200, 210, 220))
        d.text((20, 56), f"{m['n']}回目　{ph}", font=F[28], fill=(255, 255, 255))
        if i >= f['imp']:   # 12/11 洋平さん「フォローの後、スイングのたびにそのスイングの点数」（swing.js の SW_SCORE と同じ計算）
            sc, rk, rc = swing_score(m)
            d.text((PW - 20, 44), f"{rk} {sc}点", font=F[46], fill=rc, anchor='ra')
        y = 124
        def row(name, val, mark=None, ref=''):   # ref＝基準（12/11 洋平さん「右側の数字の基準値を小さくで良いから」）
            global y
            d.text((20, y), name, font=F[24], fill=(170, 180, 190))
            d.text((250, y - 4), val, font=F[34], fill=COL.get(mark, (255, 255, 255)) if mark else (255, 255, 255))
            if ref:
                d.text((20, y + 32), '基準 ' + ref, font=F[20], fill=(120, 200, 140))
            y += 100 if ref else 62
        row('前傾（背骨）', f"{sp:.0f}°（{sp - m['spine_addr']:+.0f}）", mk(pw(abs(m['spine_chg']), T['spine'])) if i >= f['imp'] else None, 'ツアー0〜3°・5°でA・10°でC')
        row('骨盤→ボール側', f"{pel:+.1f}cm", mk(pw(m['pelvis_imp'], T['pelvis'])) if i >= f['imp'] else None, 'ツアー0cm以下・2.5cmでB・4cmでC')
        row('頭（＋下がる）', f"{head:+.1f}cm", mk(90 + 10 * (1 - abs(m['head'] - 3) / 5) if -2 <= m['head'] <= 8 else pw(-2 - m['head'] if m['head'] < -2 else m['head'] - 8, T['head'])) if i >= f['imp'] else None, '−2〜＋8cm（上がらない）')
        if i >= f['imp']:
            row('テンポ', f"{m['tempo']:.1f}：1", mk(pw(abs(m['tempo'] - 3), T['ratio']) * .6 + pw(m['down'], T['down']) * .4), 'ツアー3：1・ダウン0.25〜0.30秒')
            d.text((20, y - 20), f"バック{m['back']:.2f}秒・ダウン{m['down']:.2f}秒", font=F[20], fill=(170, 180, 190)); y += 30
        else:
            y += 130
        row('右ひざ（構え）', f"{m['kr_addr']:.0f}°", None, '160〜165°（両ひざ15〜20°曲げる）')
        # 骨盤のグラフ
        gy0, gh = 700, 130
        d.text((20, gy0 - 34), '骨盤の前後（＋がボール側）', font=F[20], fill=(170, 180, 190))
        d.rectangle([20, gy0, PW - 20, gy0 + gh], outline=(70, 80, 90))
        zero = gy0 + gh // 2; d.line([20, zero, PW - 20, zero], fill=(90, 100, 110))
        tot = a1 - a0 + 1
        pts = [(20 + (PW - 40) * j / tot, zero - max(-10, min(10, v)) * gh / 20) for j, v in enumerate(pel_hist)]
        if len(pts) > 1:
            d.line(pts, fill=(255, 170, 60), width=3)
        for ev, nm in (('take', '始動'), ('top', 'トップ'), ('imp', 'インパクト')):
            if a0 <= f[ev] <= i:
                x = 20 + (PW - 40) * (f[ev] - a0) / tot
                d.line([x, gy0, x, gy0 + gh], fill=(120, 130, 140)); d.text((x + 3, gy0 + gh + 4), nm, font=F[20], fill=(170, 180, 190))
        d.text((20, H - 92), '◎ A以上（シングル並み）　△ B・C　× D以下', font=F[20], fill=(170, 180, 190))
        d.text((20, H - 64), '赤い縦線＝構えた時の骨盤', font=F[20], fill=(170, 180, 190))
        d.text((20, H - 36), '半分の速さ', font=F[20], fill=(170, 180, 190))
        frame = np.hstack([im, cv2.cvtColor(np.array(pan), cv2.COLOR_RGB2BGR)])
        enc.stdin.write(frame.tobytes())
    p.stdout.close(); p.wait()
    # インパクトのところで1秒止める
    for _ in range(30):
        enc.stdin.write(frame.tobytes())
enc.stdin.close(); enc.wait()
print('ok', out)
