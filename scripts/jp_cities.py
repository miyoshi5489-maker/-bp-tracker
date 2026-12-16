"""都道府県の中の市区町村の形を作る（12/16 洋平さん「兵庫県の中でも三田市とか市ごとに分けて、ぐっと引き込む演出で色を付けて」）。

もと：国土数値情報（行政区域データ・国土交通省）N03-21（2021/01/01）を smartnews-smri/japan-topography が
      TopoJSON にしたもの（s0010＝おおよそ1kmまで簡単にした形）。表示するときに出典を書くこと。
出力：cities/NN.json（NN＝都道府県番号 01〜47）
      {"pc":"28","n":"兵庫県","w":1000,"h":812,"lon":134.25,"lat":35.68,"kx":..,"ky":..,
       "c":[[名前, 市区町村番号, SVGのd], ...]}
      x=(経度-lon)*kx  y=(lat-緯度)*ky  …アプリ側でゴルフ場の緯度経度を同じ場所に置くために使う。

使い方：python3 scripts/jp_cities.py          （47都道府県ぜんぶ）
        python3 scripts/jp_cities.py 28 27    （番号を指定）
"""
import json, math, os, sys, time, urllib.request

BASE = 'https://raw.githubusercontent.com/smartnews-smri/japan-topography/main/data/municipality/topojson/s0010/N03-21_{:02d}_210101.json'
OUT = os.path.join(os.path.dirname(__file__), '..', 'cities')
W = 1000.0          # 横はばをこの大きさにそろえる
MIN_AREA = 0.4      # これより小さい島は出さない（正規化したあとの面積）


def fetch(code):
    req = urllib.request.Request(BASE.format(code), headers={'User-Agent': 'miyotore-golfmap/1.0'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)


def arcs_of(topo):
    """TopoJSON の arcs（差分・量子化されている）を、ふつうの経度緯度の並びに戻す"""
    tr = topo.get('transform')
    out = []
    for arc in topo['arcs']:
        pts, x, y = [], 0, 0
        for p in arc:
            if tr:
                x += p[0]
                y += p[1]
                pts.append((x * tr['scale'][0] + tr['translate'][0], y * tr['scale'][1] + tr['translate'][1]))
            else:
                pts.append((p[0], p[1]))
        out.append(pts)
    return out


def ring_of(idxs, arcs):
    pts = []
    for i in idxs:
        a = arcs[~i][::-1] if i < 0 else arcs[i]
        pts.extend(a[1:] if pts else a)
    return pts


def polys_of(geom, arcs):
    """ジオメトリを「外側の輪」の並びにする（穴は使わない＝塗りつぶしの形だけ）"""
    t = geom['type']
    if t == 'Polygon':
        return [ring_of(geom['arcs'][0], arcs)]
    if t == 'MultiPolygon':
        return [ring_of(p[0], arcs) for p in geom['arcs']]
    return []


def area(ring):
    s = 0.0
    for i in range(len(ring)):
        x1, y1 = ring[i]
        x2, y2 = ring[(i + 1) % len(ring)]
        s += x1 * y2 - x2 * y1
    return abs(s) / 2


def build(code):
    topo = fetch(code)
    key = list(topo['objects'])[0]
    arcs = arcs_of(topo)
    geoms = topo['objects'][key]['geometries']

    units = []
    for g in geoms:
        p = g.get('properties') or {}
        city, ward = p.get('N03_003'), p.get('N03_004')
        name = (city or '') + (ward or '') if city and ward else (ward or city or '')
        if not name:
            continue
        units.append((name, p.get('N03_007') or '', polys_of(g, arcs)))
    if not units:
        return None

    pts = [pt for _, _, ps in units for ring in ps for pt in ring]
    lon0, lon1 = min(p[0] for p in pts), max(p[0] for p in pts)
    lat0, lat1 = min(p[1] for p in pts), max(p[1] for p in pts)
    # 経度は緯度が高いほどせまくなる（メルカトルではなく、まん中の緯度で直すだけ）
    kx = W / ((lon1 - lon0) * math.cos(math.radians((lat0 + lat1) / 2)))
    ky = kx
    h = (lat1 - lat0) * ky

    def d_of(ps):
        out = []
        for ring in ps:
            xy = [((x - lon0) * math.cos(math.radians((lat0 + lat1) / 2)) * kx, (lat1 - y) * ky) for x, y in ring]
            if area(xy) < MIN_AREA:
                continue
            out.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in xy) + 'Z')
        return ''.join(out)

    cs = []
    for name, cd, ps in units:
        d = d_of(ps)
        if d:
            cs.append([name, cd, d])
    cs.sort(key=lambda c: c[1])
    return {'pc': f'{code:02d}', 'n': units[0][0] and (topo['objects'][key]['geometries'][0]['properties'].get('N03_001') or ''),
            'w': round(W, 1), 'h': round(h, 1),
            'lon': round(lon0, 6), 'lat': round(lat1, 6),
            'kx': round(math.cos(math.radians((lat0 + lat1) / 2)) * kx, 4), 'ky': round(ky, 4), 'c': cs}


def main():
    codes = [int(a) for a in sys.argv[1:]] or list(range(1, 48))
    os.makedirs(OUT, exist_ok=True)
    for code in codes:
        for attempt in range(3):
            try:
                data = build(code)
                break
            except Exception as e:
                print(f'{code:02d} やり直し {type(e).__name__}')
                time.sleep(5)
                data = None
        if not data:
            print(f'{code:02d} だめだった')
            continue
        path = os.path.join(OUT, f'{code:02d}.json')
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        print(f"{code:02d} {data['n']} {len(data['c'])}区画 {os.path.getsize(path) // 1024}KB")


if __name__ == '__main__':
    main()
