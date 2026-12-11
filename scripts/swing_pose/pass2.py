# 2回目：スイングの前後だけを、60コマ/秒・大きいモデルで細かく見る
import sys, subprocess, json, numpy as np
from ultralytics import YOLO
src, p1, out = sys.argv[1], sys.argv[2], sys.argv[3]
W, H = 540, 960
R = json.load(open(p1))
t = np.array([r['t'] for r in R])
wy = np.array([min(r['kp'][9][1], r['kp'][10][1]) if r['kp'] else np.nan for r in R])
sy = np.array([(r['kp'][5][1] + r['kp'][6][1]) / 2 if r['kp'] else np.nan for r in R])
up = wy < sy - 20
# 手が肩より上にある「かたまり」。1.5秒以内のかたまりは同じスイング（トップとフィニッシュ）
runs, i = [], 0
while i < len(up):
    if up[i]:
        j = i
        while j + 1 < len(up) and up[j + 1]:
            j += 1
        runs.append((t[i], t[j])); i = j + 1
    else:
        i += 1
sw = []
for a, b in runs:
    if sw and a - sw[-1][1] < 1.5:
        sw[-1][1] = b
    else:
        sw.append([a, b])
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]))
m = YOLO('/tmp/sw/yolo11m-pose.pt')
res = []
for a, b in sw:
    s0, s1 = max(0, a - 2.2), min(dur, b + 0.6)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{s0:.3f}', '-t', f'{s1 - s0:.3f}', '-i', src, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    fr = []
    while True:
        buf = p.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        f = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
        r = m(f, verbose=False, imgsz=640)[0]
        if r.keypoints is not None and len(r.keypoints.xy):
            bx = r.boxes.xywh.numpy(); k = int(np.argmax(bx[:, 2] * bx[:, 3]))
            fr.append({'kp': r.keypoints.xy.numpy()[k].round(1).tolist(), 'c': r.keypoints.conf.numpy()[k].round(2).tolist()})
        else:
            fr.append(None)
    res.append({'start': s0, 'fps': 60000 / 1001, 'frames': fr, 'cut': bool(s1 >= dur - 0.05)})
    print('swing', round(s0, 1), len(fr), flush=True)
json.dump(res, open(out, 'w'))
