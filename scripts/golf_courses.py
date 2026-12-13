"""全国のゴルフ場の一覧を OpenStreetMap（Overpass・無料・鍵なし）から都道府県ごとに作る（12/13 洋平さん「経県値のように日本地図で行ったゴルフ場を埋める」）。
出力 golfcourses.json：{"28":[[名前, 緯度, 経度, 市区町村, 公式サイト, 運営], ...], ...}（都道府県番号 JIS 01〜47）。
練習場（driving range）は leisure=golf_course ではないので入らない。名前のないもの・同じ名前の重複は外す。"""
import json, time, urllib.request, urllib.parse

URLS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
SKIP = ('練習場', 'ドライビングレンジ', 'driving range', 'パターゴルフ', 'パークゴルフ', 'グラウンドゴルフ', 'ディスクゴルフ', 'フットゴルフ', 'Driving Range')


def q(code):
    ql = f'[out:json][timeout:180];area["ISO3166-2"="JP-{code:02d}"]->.a;(way["leisure"="golf_course"](area.a);relation["leisure"="golf_course"](area.a););out center tags;'
    for u in URLS * 2:
        try:
            req = urllib.request.Request(u, data=urllib.parse.urlencode({'data': ql}).encode(), headers={'User-Agent': 'miyotore-golfmap/1.0'})
            with urllib.request.urlopen(req, timeout=240) as r:
                return json.load(r).get('elements', [])
        except Exception as e:
            print(code, 'やり直し', type(e).__name__)
            time.sleep(20)
    return None


def main():
    try:
        out = json.load(open('golfcourses.json'))
    except Exception:
        out = {}
    for code in range(1, 48):
        els = q(code)
        if els is None:
            print(code, '読めなかった（前の分を残す）')
            continue
        seen, rows = set(), []
        for e in els:
            t = e.get('tags') or {}
            n = (t.get('name:ja') or t.get('name') or '').strip()
            if not n or any(s in n for s in SKIP) or n in seen:
                continue
            c = e.get('center') or {}
            if 'lat' not in c:
                continue
            seen.add(n)
            city = t.get('addr:city') or t.get('addr:county') or ''
            rows.append([n, round(c['lat'], 5), round(c['lon'], 5), city, t.get('website') or t.get('contact:website') or t.get('url') or '', t.get('operator') or ''])
        rows.sort(key=lambda r: r[0])
        out[f'{code:02d}'] = rows
        print(code, len(rows), '件')
        time.sleep(8)
    json.dump(out, open('golfcourses.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('全部で', sum(len(v) for v in out.values()), '件')


main()
