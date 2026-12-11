# スイングの数字（12/11 洋平さん・グリルミーで決定）
スマホ動画（後ろから。正面も同じ形で足す予定）→ 体の17点 → 1回ずつのスイングの数字 → 半分の速さの動画＋パネル → swing.js の SWING_POSE。
動画は保存しない（作業の後に消す）。GolfKit などの外の解析は使わない。身長178cm（analyze.py の HEIGHT_CM）。

1. `pip install ultralytics opencv-python-headless`（重みは GitHub から自動で落ちる。MediaPipe のモデルは storage.googleapis.com が通らないので使えない）
2. `python3 pass1.py 動画 p1.json`（15コマ/秒・小さいモデルでスイングの場所を探す）
3. `python3 pass2.py 動画 p1.json p2.json`（スイングの前後だけ60コマ/秒・yolo11m-pose。1スイング約1.3分）
4. `python3 analyze.py p2.json a.json`（イベント：アドレス＝手が止まっている所、始動＝手が4px以上離れ続けた所、トップ＝手が一番高い所、インパクト＝トップ後0.45秒で手がアドレスに一番近い所）
5. `python3 render.py 動画 p2.json a.json 出力.mp4 "見出し"` → img/swing/pose_日付_番手.mp4
6. a.json の swings・avg・avg_j を swing.js の SWING_POSE の先頭に足す（新しい順）。必ず diag（イベントのコマに骨格を描いた画像）で、トップ・インパクトが合っているかを目で確かめてから出す。
