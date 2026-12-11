#!/usr/bin/env python3
"""はしるもんの絵をGeminiのAPIで作る（12/10 洋平さん「GoogleのAPIをつなぐ。夜しか作れないのを減らす」）。
harucchi/art_queue.json の「まだ」の仕事を上から n 件やり、候補の絵を harucchi/candidates/ に置く。
- 鍵は環境変数 GEMINI_API_KEY（GitHub の Secrets）。ログに鍵や中身を出さない。
- モデルは GEMINI_IMAGE_MODEL があればそれ、なければ使える画像モデルから新しいものを選ぶ。
- 1回に作る枚数の上限 MAX_IMAGES（初期 12 枚 ≒ 数十円）でお金を使いすぎない。
- 作るたびに harucchi/PROMPTS.md に記録（売る時の権利の説明用）。
"""
import base64, json, os, sys, urllib.request, urllib.error, datetime
API = 'https://generativelanguage.googleapis.com/v1beta'
KEY = os.environ.get('GEMINI_API_KEY', '')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.environ.get('ART_DIR', 'harucchi')   # 12/11：ゴルフの表紙（golfart）でも同じしくみを使う
Q = os.path.join(ROOT, ART, 'art_queue.json')
D = os.path.join(ROOT, ART, 'art_done.json')   # できた仕事はこちらに記録（仕事の表と分けて、同時に直してもぶつからない）
MAX = int(os.environ.get('MAX_IMAGES', '12'))

def call(path, body=None):
    req = urllib.request.Request(f'{API}/{path}', data=json.dumps(body).encode() if body else None,
                                 headers={'x-goog-api-key': KEY, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)

def pick_model():
    m = os.environ.get('GEMINI_IMAGE_MODEL')
    if m: return m
    names = [x['name'].split('/')[-1] for x in call('models?pageSize=200').get('models', [])
             if 'generateContent' in x.get('supportedGenerationMethods', []) and 'image' in x['name']]
    if not names: raise SystemExit('画像を作れるモデルが見つかりません（鍵の設定か支払いの設定を確認）')
    names.sort(key=lambda n: (('3' in n), ('pro' in n), n), reverse=True)
    return names[0]

def gen(model, prompt, refs, ar=None):
    parts = [{'text': prompt}]
    for p in refs:
        with open(os.path.join(ROOT, p), 'rb') as f:
            parts.append({'inline_data': {'mime_type': 'image/png', 'data': base64.b64encode(f.read()).decode()}})
    out = call(f'models/{model}:generateContent', {'contents': [{'parts': parts}],
               'generationConfig': dict({'responseModalities': ['IMAGE', 'TEXT']}, **({'imageConfig': {'aspectRatio': ar}} if ar else {}))})
    for c in out.get('candidates', []):
        for p in c.get('content', {}).get('parts', []):
            d = p.get('inlineData') or p.get('inline_data')
            if d and d.get('data'): return base64.b64decode(d['data'])
    return None

def main():
    if not KEY: print('GEMINI_API_KEY がないので何もしません'); return
    q = json.load(open(Q, encoding='utf-8'))
    done = json.load(open(D, encoding='utf-8')) if os.path.exists(D) else {}
    model = pick_model(); print('使うモデル:', model)
    made, log = 0, []
    for job in q['jobs']:
        if job['id'] in done or made >= MAX: continue
        n = min(job.get('n', 3), MAX - made); files = []
        k0 = 0
        for k in range(1, n + 1):
            try: img = gen(model, q['style'] + '\n\n' + job['prompt'], job.get('refs', []), job.get('ar'))
            except urllib.error.HTTPError as e: print('失敗', job['id'], e.code); img = None
            if not img: continue
            rel = f"{ART}/candidates/{job['id']}_{k}.png"
            open(os.path.join(ROOT, rel), 'wb').write(img); files.append(rel); made += 1
        if files:
            day = datetime.date.today().isoformat(); done[job['id']] = {'done': day, 'files': files, 'model': model}
            log.append(f"- {day}｜Gemini API（{model}・有料）｜{', '.join(os.path.basename(f) for f in files)}｜{job['prompt'][:60]}…｜{len(files)}枚の候補｜まだ（洋平さんが選ぶ）")
        print('できた', job['id'], len(files), '枚')
    json.dump(done, open(D, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if log:
        with open(os.path.join(ROOT, ART, 'PROMPTS.md'), 'a', encoding='utf-8') as f: f.write('\n'.join(log) + '\n')
    print('合計', made, '枚')

if __name__ == '__main__': main()
