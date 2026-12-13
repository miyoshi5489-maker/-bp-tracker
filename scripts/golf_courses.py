"""全国のゴルフ場の一覧を OpenStreetMap（Overpass・無料・鍵なし）から都道府県ごとに作る（12/13 洋平さん「経県値のように日本地図で行ったゴルフ場を埋める」）。
出力 golfcourses.json：{"28":[[名前, 緯度, 経度, 市区町村, 公式サイト, 運営], ...], ...}（都道府県番号 JIS 01〜47）。
練習場（driving range）は leisure=golf_course ではないので入らない。名前のないもの・同じ名前の重複は外す。"""
import json, time, sys, urllib.request, urllib.parse
sys.stdout.reconfigure(line_buffering=True)

URLS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
SKIP = ('練習場', 'ドライビングレンジ', 'driving range', 'パターゴルフ', 'パークゴルフ', 'グラウンドゴルフ', 'ディスクゴルフ', 'フットゴルフ', 'Driving Range')


def q(code):
    ql = f'[out:json][timeout:180];area["ISO3166-2"="JP-{code:02d}"]->.a;(way["leisure"="golf_course"](area.a);relation["leisure"="golf_course"](area.a););out center tags;'
    for u in URLS:
        try:
            req = urllib.request.Request(u, data=urllib.parse.urlencode({'data': ql}).encode(), headers={'User-Agent': 'miyotore-golfmap/1.0'})
            with urllib.request.urlopen(req, timeout=200) as r:
                return json.load(r).get('elements', [])
        except Exception as e:
            print(code, 'やり直し', type(e).__name__)
            time.sleep(20)
    return None


ALL = ('[out:json][timeout:900];area["ISO3166-1"="JP"][admin_level=2]->.jp;'
       'rel(area.jp)["admin_level"="4"]["ISO3166-2"~"^JP-[0-9]+$"];map_to_area->.prefs;'
       'foreach.prefs->.p(.p out tags;(way["leisure"="golf_course"](area.p);relation["leisure"="golf_course"](area.p););out center tags;);')


def rows_of(els):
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
    return rows


def fetch_all():
    """1回の問い合わせで47都道府県まとめて（都道府県の area のすぐ後ろにそのゴルフ場が並ぶ）"""
    for u in URLS:
        try:
            print('まとめて問い合わせ', u)
            req = urllib.request.Request(u, data=urllib.parse.urlencode({'data': ALL}).encode(), headers={'User-Agent': 'miyotore-golfmap/1.0'})
            with urllib.request.urlopen(req, timeout=960) as r:
                els = json.load(r).get('elements', [])
            groups, cur = {}, None
            for e in els:
                if e.get('type') == 'area':
                    iso = (e.get('tags') or {}).get('ISO3166-2', '')
                    cur = iso[3:].zfill(2) if iso.startswith('JP-') else None
                    if cur:
                        groups.setdefault(cur, [])
                elif cur:
                    groups[cur].append(e)
            if len(groups) >= 40:
                return groups
            print('都道府県が足りない', len(groups))
        except Exception as e:
            print('まとめて失敗', type(e).__name__, str(e)[:80])
    return None


def main():
    try:
        out = json.load(open('golfcourses.json'))
    except Exception:
        out = {}
    g = fetch_all()
    if g:
        for k, els in g.items():
            out[k] = rows_of(els)
            print(k, len(out[k]), '件')
    else:
        for code in range(1, 48):
            els = q(code)
            if els is None:
                print(code, '読めなかった（前の分を残す）')
                continue
            out[f'{code:02d}'] = rows_of(els)
            print(code, len(out[f'{code:02d}']), '件')
            json.dump(out, open('golfcourses.json', 'w'), ensure_ascii=False, separators=(',', ':'))
            time.sleep(5)
    json.dump(out, open('golfcourses.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('全部で', sum(len(v) for v in out.values()), '件')

main()
