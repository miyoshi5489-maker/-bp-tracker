#!/usr/bin/env python3
"""はしるもんの絵の切り抜き（白背景 → 透明PNG、最大360px）。
使い方:
  1枚:   python3 scripts/harucchi_cut.py one 元.png 出力.png
  格子:  python3 scripts/harucchi_cut.py grid 元.png 列数 行数 出力フォルダ 名前1,名前2,...（左上から右へ、行ごと）
隣のマスのはみ出し（縁に触れる小さなかけら）と、ほかの色のかけらは消す。"""
import sys, os
from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage

def cut(im, dst, tol=40):
    im = im.convert('RGB'); a = np.asarray(im).astype(int)
    d = np.sqrt(((255 - a) ** 2).sum(2)); lab, _ = ndimage.label(d < tol)
    edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    bg = np.isin(lab, list(edge)); fg = ~bg; fl, n = ndimage.label(fg)
    if n:
        sz = ndimage.sum(fg, fl, range(1, n + 1)); big = sz.max()
        for i, s in enumerate(sz, 1):
            c = fl == i
            touch = c[0].any() or c[-1].any() or c[:, 0].any() or c[:, -1].any()
            if (s < big * 0.05 and touch) or s < 8:
                bg |= c
    al = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    out = im.convert('RGBA'); out.putalpha(al); out = out.crop(out.getbbox())
    s = 360 / max(out.size)
    if s < 1:
        out = out.resize((round(out.width * s), round(out.height * s)), Image.LANCZOS)
    out.save(dst, optimize=True); print(dst, out.size)

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'one':
        cut(Image.open(sys.argv[2]), sys.argv[3])
    else:
        g = Image.open(sys.argv[2]).convert('RGB'); cols, rows = int(sys.argv[3]), int(sys.argv[4])
        outdir, names = sys.argv[5], sys.argv[6].split(','); W, H = g.size; k = 0
        for r in range(rows):
            for c in range(cols):
                if k < len(names) and names[k] != '-':
                    box = (int(c * W / cols), int(r * H / rows), int((c + 1) * W / cols), int((r + 1) * H / rows))
                    cut(g.crop(box), os.path.join(outdir, names[k] + '.png'))
                k += 1
