"""友だち（西田くん・大喜多くん・岡洋平くん）が自分のアカウントで入れたGarminのログインで、本人のGarminから記録を取り込む（12/10 洋平さんの指示）。
garmin_sync.py の最後に呼ばれる。GitHub の Secret「SB_SECRET_KEY」（Supabaseの秘密の鍵）があるときだけ動く。
- 友だちのGarminのパスワードは、本人のスマホで「公開鍵」を使って暗号にしたもの（[GCRED]行）。開ける鍵（秘密鍵）は、
  SB_SECRET_KEY から作った鍵でさらに暗号にして洋平さんの行（[CKEY]）に置く。公開鍵は f/pub.json（だれでも読める・暗号にするだけ）。
- 本人の行：ランの記録（GarminのactivityId）、[SLEEP]（睡眠・安静時心拍・HRV）、[FRIENDS]（仲間の走りだけ）、[GSTAT]（つながったか）。
- 公開リポジトリなので、ログには人数と「つながった／つながらない」だけ出す（名前・数字・メールは出さない）。
- 12/14：最初の友だちがログインしてGarminのログインを保存した。つながるかをここで確かめる。
"""
import base64, hashlib, json, os
from datetime import date, datetime, timedelta, timezone

import garmin_sync as G

OWNER = '8065f21a-74a6-45c5-bfad-3007d5c31ef4'
CKEY_ID = 900000000000000009
JST = timezone(timedelta(hours=9))


def _svc():
    return {'apikey': os.environ['SB_SECRET_KEY']}


def base_id(uid):
    n = int(hashlib.sha1(uid.encode()).hexdigest()[:8], 16)
    return 910000000000000000 + (n % 1000000) * 100


def _row(uid, id_, d, note):
    r = G._row(id_, d, note)
    r['user_id'] = uid
    return r


def _sym():
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    return AESGCM(hashlib.sha256(('miyotore-ckey:' + os.environ['SB_SECRET_KEY']).encode()).digest())


def ensure_ckey():
    """友だちのGarminのパスワードを暗号にするための鍵（RSA）。最初の1回だけ作る。"""
    from cryptography.hazmat.primitives.asymmetric import rsa
    from cryptography.hazmat.primitives import serialization
    old = G.http('GET', f"{G.SB_URL}/rest/v1/training_logs?id=eq.{CKEY_ID}&select=note", headers=_svc()) or []
    if old and (old[0].get('note') or '').startswith('[CKEY]'):
        k = json.loads(old[0]['note'][6:])
        pk = _sym().decrypt(base64.b64decode(k['iv']), base64.b64decode(k['ct']), None)
        key = serialization.load_der_private_key(pk, password=None)
        pub = k['pub']
    else:
        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        pub = base64.b64encode(key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
        der = key.private_bytes(serialization.Encoding.DER, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())
        iv = os.urandom(12)
        ct = _sym().encrypt(iv, der, None)
        row = _row(OWNER, CKEY_ID, '2000-01-09', '[CKEY]' + json.dumps({'pub': pub, 'iv': base64.b64encode(iv).decode(), 'ct': base64.b64encode(ct).decode()}))
        G.http('POST', G.SB_URL + '/rest/v1/training_logs', [row], {**_svc(), 'Prefer': 'resolution=merge-duplicates'})
        print('友だち用の鍵を作りました')
    os.makedirs('f', exist_ok=True)
    cur = None
    try:
        cur = json.load(open('f/pub.json')).get('pub')
    except Exception:
        pass
    if cur != pub:
        json.dump({'pub': pub}, open('f/pub.json', 'w'))
    return key


def decrypt_cred(key, blob):
    from cryptography.hazmat.primitives.asymmetric import padding
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    b = base64.b64decode
    k = key.decrypt(b(blob['k']), padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
    return json.loads(AESGCM(k).decrypt(b(blob['iv']), b(blob['ct']), None))


def _notes(uid):
    rows = G.http('GET', f"{G.SB_URL}/rest/v1/training_logs?user_id=eq.{uid}&id=gte.900000000000000000&select=id,note", headers=_svc()) or []
    out = {}
    for r in rows:
        n = r.get('note') or ''
        for t in ('[GCRED]', '[GOAL]', '[SLEEP]', '[GSTAT]'):
            if n.startswith(t):
                try:
                    out[t] = json.loads(n[len(t):])
                except Exception:
                    pass
    return out


def _runs(uid, since):
    rows = G.http('GET', f"{G.SB_URL}/rest/v1/training_logs?user_id=eq.{uid}&run_dist=gt.0&date=gte.{since}&select=date,run_dist,run_time,run_hr,note&order=date.desc&limit=1000", headers=_svc()) or []
    out = []
    for r in rows:
        import re
        m = re.search(r'VO2max\s*(\d+(?:\.\d+)?)', r.get('note') or '')
        u = re.search(r'上り\s*(\d+)m', r.get('note') or '')
        c = re.search(r'ピッチ\s*(\d+)', r.get('note') or '')
        x = {'d': r['date'][:10], 'km': float(r['run_dist']), 'sec': int(r['run_time'] or 0), 'hr': int(r['run_hr'] or 0), 'vo2': float(m.group(1)) if m else 0}
        if u:
            x['up'] = int(u.group(1))   # 12/11 心肺の坂の補正
        if c:
            x['cad'] = int(c.group(1))
        out.append(x)
    return out


def _acts(api, uid, first):
    end = date.today() + timedelta(days=1)
    start = end - timedelta(days=400 if first else 45)  # 12/10 ピッチを足したので、直近45日は毎回入れ直す
    acts = api.get_activities_by_date(start.isoformat(), end.isoformat())
    rows = []
    for a in acts:
        kind = ((a.get('activityType') or {}).get('typeKey') or '').lower()
        if 'run' not in kind:
            continue
        d = (a.get('startTimeLocal') or '')[:10]
        km = round((a.get('distance') or 0) / 1000, 2)
        sec = int(round(a.get('duration') or 0))
        if not d or km <= 0 or sec <= 0:
            continue
        pm, ps = divmod(int(round(sec / km)), 60)
        r = _row(uid, int(a['activityId']), d, 'Garmin自動：' + (a.get('activityName') or kind))
        if a.get('vO2MaxValue'):
            r['note'] += f"｜VO2max {round(float(a['vO2MaxValue']), 1):g}"
        cad = a.get('averageRunningCadenceInStepsPerMinute')
        if cad:
            r['note'] += f"｜ピッチ {int(round(float(cad)))}"
        if a.get('elevationGain'):
            r['note'] += f"｜上り {int(round(float(a['elevationGain'])))}m"
        r.update(run_dist=km, run_time=sec, run_pace_min=pm, run_pace_sec=ps,
                 run_hr=int(round(a.get('averageHR') or 0)), run_cal=int(round(a.get('calories') or 0)))
        rows.append(r)
    return rows


FREC_ID = 900000000000000010   # 12/11 仲間の回復力（本人が見せると選んだ人だけ）を洋平さんの行に置く（date 2000-01-10）


def _rec7(days):
    """直近7日の安静時心拍・睡眠スコア・睡眠時間の平均（回復力の元）。数字はログに出さない"""
    ks = sorted(days.keys())[-7:]
    def av(f):
        v = [f(days[k]) for k in ks]
        v = [x for x in v if x]
        return round(sum(v) / len(v), 1) if v else None
    r = {'rhr': av(lambda d: d.get('rhr') if d.get('rhr') and 35 <= d['rhr'] <= 70 else None), 's': av(lambda d: d.get('s')), 'h': av(lambda d: (d.get('t') or 0) / 3600 or None)}
    return r if any(r.values()) else None


def main():
    if not os.environ.get('SB_SECRET_KEY'):
        print('友だちの取り込み：SB_SECRET_KEY がまだないので飛ばします')
        return
    from garminconnect import Garmin
    key = ensure_ckey()
    users = (G.http('GET', G.SB_URL + '/auth/v1/admin/users?per_page=100', headers=_svc()) or {}).get('users') or []
    friends = [u for u in users if u.get('id') and u['id'] != OWNER]
    print('友だちのアカウント', len(friends), '人')
    now = datetime.now(JST).strftime('%Y-%m-%d %H:%M')
    since = (date.today() - timedelta(days=400)).isoformat()
    people = [{'uid': OWNER, 'name': '洋平さん', 'goal': '3:30', 'runs': _runs(OWNER, since)}]
    shared_runs = []
    frec = []   # 12/11 回復力を仲間に見せると本人が選んだ人だけ（[GOAL] の shareRec）
    ok = ng = 0
    for u in friends:
        uid = u['id']
        B = base_id(uid)
        N = _notes(uid)
        goal = N.get('[GOAL]') or {}
        rows = []
        sl = None
        gname = ''
        if N.get('[GCRED]'):
            cred = {}
            try:
                cred = decrypt_cred(key, N['[GCRED]'])
                tok = os.path.join(G.TOKENS, 'f_' + uid[:8])
                os.makedirs(tok, exist_ok=True)
                api = Garmin(cred['email'], cred['password'])
                api.login(tok)
                first = not _runs(uid, since)
                rows += _acts(api, uid, first)
                sl = G.sleep(api, N.get('[SLEEP]'))
                if sl and sl.get('days'):
                    rows.append(_row(uid, B + 3, '2000-01-03', '[SLEEP]' + json.dumps(sl, ensure_ascii=False, separators=(',', ':'))))
                if not goal.get('name'):
                    try:
                        goal['name'] = api.get_full_name() or ''
                    except Exception:
                        pass
                try:
                    gname = api.get_full_name() or ''
                except Exception:
                    gname = ''
                rows.append(_row(uid, B + 5, '2000-01-15', '[GSTAT]' + json.dumps({'ok': True, 'at': now}, ensure_ascii=False)))
                ok += 1
            except Exception as e:
                msg = 'メールかパスワードが違うか、2段階認証が入っています' if 'auth' in str(e).lower() or '401' in str(e) or 'login' in str(e).lower() else 'Garminにつながりませんでした'
                rows.append(_row(uid, B + 5, '2000-01-15', '[GSTAT]' + json.dumps({'ok': False, 'at': now, 'msg': msg}, ensure_ascii=False)))
                ng += 1
                why = str(e)
                for w in (cred.get("email") or "", cred.get("password") or ""):
                    if w:
                        why = why.replace(w, '***')
                print('友だちの取り込み：1人つながりませんでした（', type(e).__name__, '）', why[:160])
        if rows:
            try:
                G.http('POST', G.SB_URL + '/rest/v1/training_logs', rows, {**_svc(), 'Prefer': 'resolution=merge-duplicates'})
            except Exception as e:
                print('友だちの記録を送れませんでした:', type(e).__name__)
        person = {'uid': uid, 'name': goal.get('name') or (u.get('email') or '').split('@')[0], 'goal': goal.get('goal') or '', 'runs': _runs(uid, since)}
        if goal.get('shareRuns') is True and person['runs']:
            shared_runs.append({'name': goal.get('name') or '仲間',
                                'runs': person['runs']})
        if goal.get('shareRec'):
            rec = _rec7((sl or {}).get('days') or (N.get('[SLEEP]') or {}).get('days') or {})
            if rec:
                person['rec'] = rec
                frec.append({'name': person['name'], 'gname': gname, 'rec': rec})
        people.append(person)
    # 仲間の欄（走りだけ）を、友だち一人ひとりの行に入れる
    share = []
    for u in friends:
        B = base_id(u['id'])
        body = {'at': now, 'people': [{**{'uid': p['uid'], 'name': p['name'], 'goal': p['goal'], 'runs': p['runs']}, **({'rec': p['rec']} if p.get('rec') else {})} for p in people if p['uid'] != u['id']]}
        share.append(_row(u['id'], B + 4, '2000-01-01', '[FRIENDS]' + json.dumps(body, ensure_ascii=False, separators=(',', ':'))))
    # 洋平さんのアプリの仲間のカード用（回復力を見せると選んだ人だけ）
    share.append(_row(OWNER, FREC_ID, '2000-01-10', '[FREC]' + json.dumps({'at': now, 'people': frec, 'sharedRuns': shared_runs}, ensure_ascii=False, separators=(',', ':'))))
    if share:
        try:
            G.http('POST', G.SB_URL + '/rest/v1/training_logs', share, {**_svc(), 'Prefer': 'resolution=merge-duplicates'})
        except Exception as e:
            print('仲間の欄を送れませんでした:', type(e).__name__)
    print('友だちの取り込み：つながった', ok, '人・つながらない', ng, '人')
    if os.environ.get('FRIEND_DIAG') == '1':
        # 12/10：GitHubのサーバーからパスワードで新しくログインできるかを、洋平さんのアカウントで確かめる（保存しない）
        import tempfile
        try:
            Garmin(os.environ['GARMIN_EMAIL'], os.environ['GARMIN_PASSWORD']).login(tempfile.mkdtemp())
            print('確認：このサーバーからパスワードでの新しいログインはできる')
        except Exception as e:
            print('確認：このサーバーからパスワードでの新しいログインもできない（', type(e).__name__, '）', str(e).replace(os.environ['GARMIN_EMAIL'], '***')[:160])
