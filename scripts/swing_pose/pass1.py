# 1回目：15コマ/秒で全体を見て、スイングのある場所（手がいちばん高くなる所＝トップ）を探す
import sys, subprocess, json, numpy as np
from ultralytics import YOLO
src, out = sys.argv[1], sys.argv[2]
W, H, FPS = 540, 960, 15
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-vf', f'fps={FPS},scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
m = YOLO('/tmp/sw/yolo11n-pose.pt')
rows = []
i = 0
while True:
    buf = p.stdout.read(W * H * 3)
    if len(buf) < W * H * 3:
        break
    f = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    r = m(f, verbose=False, imgsz=640)[0]
    if r.keypoints is not None and len(r.keypoints.xy):
        # いちばん大きく写っている人
        bx = r.boxes.xywh.numpy(); k = int(np.argmax(bx[:, 2] * bx[:, 3]))
        kp = r.keypoints.xy.numpy()[k]; cf = r.keypoints.conf.numpy()[k]
        rows.append({'t': i / FPS, 'kp': kp.round(1).tolist(), 'c': cf.round(2).tolist()})
    else:
        rows.append({'t': i / FPS, 'kp': None})
    i += 1
json.dump(rows, open(out, 'w'))
print('frames', i)
