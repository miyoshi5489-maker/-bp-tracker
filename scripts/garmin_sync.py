"""Garmin Connect のラン・ウォークを洋平トレーニング（Supabase training_logs）へ自動で入れる。
GitHub Actions から1時間ごとに動く。パスワード類はすべて GitHub の Secrets から読む（ファイルには書かない）。
"""
import json, os, sys, urllib.request, urllib.error
from datetime import date, timedelta

SB_URL = 'https://nuqhddzwjknoxrykfcrb.supabase.co'
SB_KEY = 'sb_publishable_6nSJ-7MfHwr4e2p2Esgp8A_0BTGPODN'
SINCE = os.environ.get('SYNC_SINCE', '2012-01-01')   # この日より前は入れない
DAYS = int(os.environ.get('SYNC_DAYS', '7'))
TOKENS = os.path.expanduser('~/.garminconnect')
RUN = {'running', 'treadmill_running', 'trail_running', 'track_running', 'indoor_running', 'virtual_run'}
WALK = {'walking', 'hiking', 'casual_walking', 'speed_walking', 'indoor_walking'}


def http(method, url, body=None, headers=None):
    req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Content-Type': 'application/json', 'apikey': SB_KEY, **(headers or {})})
    with urllib.request.urlopen(req, timeout=30) as r:
        t = r.read().decode()
        return json.loads(t) if t else None


def garmin():
    from garminconnect import Garmin
    os.makedirs(TOKENS, exist_ok=True)
    # 保存したログイン情報があればそれで入り、だめならメール・パスワードで入り直して保存し直す
    api = Garmin(os.environ['GARMIN_EMAIL'], os.environ['GARMIN_PASSWORD'])
    api.login(TOKENS)
    return api


FRIENDS_ID = 900000000000000001   # 仲間のまとめを入れる行（date 2000-01-01・アプリの記録には出さない）


def _list(x):
    if isinstance(x, list):
        return x
    if isinstance(x, dict):
        for k in ('activityList', 'activities', 'adHocChallenges', 'challenges', 'players', 'items'):
            if isinstance(x.get(k), list):
                return x[k]
    return []


def friends(api, my_name, my_full=''):
    """Garminのランニングチャレンジに入っている仲間の、今の距離と最近のランを集める。
    公開リポジトリのログに他人のデータを出さないよう、print は件数とキーの名前だけ。"""
    from datetime import datetime, timezone
    out = {'at': datetime.now(timezone(timedelta(hours=9))).strftime('%Y-%m-%d %H:%M'), 'challenge': None, 'people': []}
    try:
        chs = _list(api.get_active_adhoc_challenges())
    except Exception as e:
        print('チャレンジを読めませんでした:', str(e)[:120]); return None
    print('チャレンジ', len(chs), '件', sorted(chs[0].keys())[:40] if chs else '')
    ch = next((c for c in chs if 'ラン' in str(c.get('adHocChallengeName') or c.get('name') or '')), chs[0] if chs else None)
    if not ch:
        return None
    uuid = ch.get('uuid') or ch.get('adHocChallengeUuid') or ch.get('challengeUuid')
    det = ch
    if uuid:
        try:
            det = api.connectapi(f'/adhocchallenge-service/adHocChallenge/{uuid}') or ch
        except Exception as e:
            print('チャレンジの中身を読めませんでした:', str(e)[:120])
    players = _list(det.get('players') if isinstance(det, dict) else None) or _list(det)
    print('参加者', len(players), sorted(players[0].keys())[:40] if players else '')
    out['challenge'] = {'name': det.get('adHocChallengeName') or det.get('name'), 'start': str(det.get('startDate') or '')[:10],
                        'end': str(det.get('endDate') or '')[:10]}
    for p in players:
        dn = p.get('displayName') or p.get('userDisplayName')
        nm = p.get('fullName') or p.get('displayName') or ''
        score = p.get('totalNumber')
        me = bool(dn and dn == my_name) or (my_full and nm.replace(' ', '') == my_full.replace(' ', ''))
        person = {'name': nm, 'me': me, 'score': score, 'today': p.get('todayNumber'), 'runs': []}
        if dn and not me:
            try:
                # 1月からの月ごとの距離を出すので、今年の1月1日より前まで100件ずつさかのぼる（最大600件）
                acts = []
                for st in range(0, 600, 100):
                    page = _list(api.connectapi(f'/activitylist-service/activities/{dn}', params={'start': st, 'limit': 100}))
                    acts += page
                    if len(page) < 100 or min((a.get('startTimeLocal') or '9999')[:10] for a in page) < f'{datetime.now().year}-01-01':
                        break
                person['from'] = min((a.get('startTimeLocal') or '9999')[:10] for a in acts) if acts else ''
                person['full'] = bool(acts) and (len(acts) % 100 != 0 or person['from'] < f'{datetime.now().year}-01-01')
                if acts:
                    print('仲間のラン', len(acts), '件', sorted(acts[0].keys())[:12])
                for a in acts:
                    kind = ((a.get('activityType') or {}).get('typeKey') or '').lower()
                    if 'run' not in kind:
                        continue
                    km = round((a.get('distance') or 0) / 1000, 2); sec = int(round(a.get('duration') or 0))
                    if km <= 0 or sec <= 0:
                        continue
                    person['runs'].append({'d': (a.get('startTimeLocal') or '')[:10], 'km': km, 'sec': sec,
                                           'hr': int(round(a.get('averageHR') or 0)), 'vo2': a.get('vO2MaxValue') or 0,
                                           'up': int(round(a.get('elevationGain') or 0)),
                                           't': (a.get('startTimeLocal') or '')[11:16],   # 12/12 はしるもんの朝ラン・夜ラン育ち（走り始めの時刻）
                                           'cad': int(round(a.get('averageRunningCadenceInStepsPerMinute') or 0))})   # 12/11 仲間のカードにも効率を出す
            except Exception as e:
                print('仲間のランを読めませんでした:', str(e)[:120])
        out['people'].append(person)
    return out


GOLF_ID = 900000000000000002   # Garmin Golf のまとめを入れる行（date 2000-01-02・アプリの記録には出さない）


def _keys(x):
    if isinstance(x, dict):
        return sorted(x.keys())[:30]
    if isinstance(x, list):
        return ['list', len(x)] + (_keys(x[0]) if x else [])
    return type(x).__name__


def golf_id(summary):
    value = summary.get('id') or summary.get('scorecardId')
    return str(value) if value else None


def golf(api, previous):
    """Keep saved rounds across syncs. Page summaries and fill missing details in batches."""
    from datetime import datetime, timezone
    previous = previous or {}
    now = datetime.now(timezone(timedelta(hours=9))).strftime('%Y-%m-%d %H:%M')
    cards = {}
    legacy = []
    for card in previous.get('rounds', []):
        sid = golf_id(card['summary'])
        if sid:
            cards[sid] = card
        else:
            legacy.append(card)

    start = 0
    seen = set()
    while True:
        response = api.get_golf_summary(start, 50)
        if isinstance(response, dict):
            page = response.get('scorecardSummaries')
            if page is None:
                page = next((response[k] for k in ('items', 'activityList', 'activities', 'adHocChallenges', 'challenges', 'players')
                             if isinstance(response.get(k), list)), None)
            if page is None and response.get('totalRows') == 0:
                page = []
        else:
            page = response
        if not isinstance(page, list):
            raise ValueError('Unexpected golf summary format')
        if not page:
            break
        page_ids = {golf_id(sc) for sc in page}
        if None in page_ids:
            raise ValueError('Golf scorecard ID missing')
        if page_ids <= seen:
            break
        seen.update(page_ids)
        for sc in page:
            sid = golf_id(sc)
            card = cards.setdefault(sid, {'detail': None, 'shots': None})
            if card.get('summary') != sc:
                card['refresh'] = ['detail', 'shots']
            card['summary'] = sc
        start += len(page)
        if isinstance(response, dict) and response.get('totalRows') == start:
            break

    readers = {'detail': api.get_golf_scorecard, 'shots': api.get_golf_shot_data}
    pending = sorted(cards.values(), key=lambda card: card.get('attempted', ''))
    count = 0
    for card in pending:
        missing = [key for key in readers if card.get(key) is None or key in card.get('refresh', [])]
        if not missing:
            continue
        sid = card['summary'].get('id') or card['summary']['scorecardId']
        failed = []
        for key in missing:
            try:
                data = readers[key](sid)
                if data is None:
                    raise ValueError('Empty golf response')
                card[key] = data
            except Exception:
                failed.append(key)
        card['refresh'] = failed
        card['attempted'] = now
        count += 1
        if count >= 30:
            break

    out = dict(previous, at=now, rounds=list(cards.values()) + legacy)
    for key, read in [('clubs', api.get_golf_club_stats), ('stats', api.get_golf_user_stats)]:
        try:
            value = read()
            if value is not None:
                out[key] = value
        except Exception:
            pass
    print('Golf rounds:', len(cards), 'detail checks:', count)
    return out


SLEEP_ID = 900000000000000003   # 睡眠（スコア・時間）を入れる行（date 2000-01-03・アプリの記録には出さない）


def _hm(ms):
    """ミリ秒（日本時間に直したもの） → HH:MM"""
    from datetime import datetime, timezone
    try:
        return datetime.fromtimestamp(int(ms) / 1000, timezone.utc).strftime('%H:%M') if ms else ''
    except Exception:
        return ''


def sleep(api, prev):
    """睡眠スコア・眠った時間・深い睡眠などを日ごとに集める（12/4 洋平さんの指示）。
    前回までの分は残し、まだない日（最大25日分）と直近3日だけ読み直す。ログには件数だけ出す（数字は出さない）。"""
    from datetime import datetime, timezone
    days = dict((prev or {}).get('days') or {})
    today = datetime.now(timezone(timedelta(hours=9))).date()   # 日本の日付（Actionsは世界標準時なので、朝はまだ前の日になる）
    need = []
    for i in range(0, 60):
        d = (today - timedelta(days=i)).isoformat()
        if i <= 2 or d not in days:
            need.append(d)
    got = 0
    errs, empty = {}, 0
    for i, d in enumerate(need[:25]):
        try:
            res = api.get_sleep_data(d) or {}
        except Exception as e:
            k = type(e).__name__ + ':' + str(e)[:60]
            errs[k] = errs.get(k, 0) + 1
            continue
        if i == 0:
            print('睡眠データの形', _keys(res), _keys(res.get('dailySleepDTO') if isinstance(res, dict) else None))
            for nk in [k for k in res.keys() if 'nap' in k.lower()]:
                v = res.get(nk); print('昼寝の形', nk, _keys(v[0] if isinstance(v, list) and v else v))
        dto = (res.get('dailySleepDTO') if isinstance(res, dict) else None) or {}
        t = dto.get('sleepTimeSeconds')
        if not t and not any('nap' in k.lower() and res.get(k) for k in res.keys()):
            empty += 1
            continue
        sc = ((dto.get('sleepScores') or {}).get('overall') or {})
        days[d] = {'s': sc.get('value'), 'q': sc.get('qualifierKey'), 't': t,
                   'dp': dto.get('deepSleepSeconds'), 'li': dto.get('lightSleepSeconds'), 'rem': dto.get('remSleepSeconds'),
                   'aw': dto.get('awakeSleepSeconds'), 'st': _hm((dto.get('sleepStartTimestampGMT') or 0) + 9 * 3600000 if dto.get('sleepStartTimestampGMT') else None), 'en': _hm((dto.get('sleepEndTimestampGMT') or 0) + 9 * 3600000 if dto.get('sleepEndTimestampGMT') else None),
                   'hrv': res.get('avgOvernightHrv'), 'rhr': res.get('restingHeartRate')}
        naps = []   # 昼寝（12/6 洋平さんの指示）：睡眠の答えには入っていないので、昼寝専用の get_naps で読む（直近3日だけ）
        nl = []
        if i <= 2:
            try:
                nr = api.get_naps(d) or []
                nl = nr if isinstance(nr, list) else (nr.get('naps') or nr.get('dailyNapDTOS') or [nr]) if isinstance(nr, dict) else []
                if nl and isinstance(nl[0], dict):
                    print('昼寝の形', _keys(nl[0]))
            except Exception as e:
                print('昼寝を読めませんでした:', type(e).__name__)
        for nk in [k for k in res.keys() if 'nap' in k.lower()]:
            v = res.get(nk)
            nl += v if isinstance(v, list) else [v] if isinstance(v, dict) else []
        if True:
            for z in [z for z in nl if isinstance(z, dict)]:
                nt = z.get('napTimeSec') or z.get('napTimeSeconds') or z.get('sleepTimeSeconds') or z.get('durationInSeconds') or z.get('duration')
                if nt:
                    st_ = z.get('napStartTimestampGMT') or z.get('startTimestampGMT') or z.get('napStartGMT') or z.get('startGMT')
                    en_ = z.get('napEndTimestampGMT') or z.get('endTimestampGMT') or z.get('napEndGMT') or z.get('endGMT')
                    def cv(x):
                        if isinstance(x, (int, float)):
                            return _hm(x + 9 * 3600000)
                        try:
                            from datetime import datetime as _dt
                            return (_dt.fromisoformat(str(x)[:19]) + timedelta(hours=9)).strftime('%H:%M')
                        except Exception:
                            return ''
                    naps.append({'t': nt, 'st': cv(st_), 'en': cv(en_)})
        if i <= 2:
            try:
                g_ = _nap_guess(api, d, dto)
                if not naps:
                    naps = g_
            except Exception as e:
                print('昼寝の推定ができませんでした:', type(e).__name__)
        if naps:
            days[d]['nap'] = naps
        if i <= 2 and getattr(_nap_guess, 'curve', None):
            days[d]['bbc'] = _nap_guess.curve
            _nap_guess.curve = None
        got += 1
    keep = (today - timedelta(days=90)).isoformat()
    days = {k: v for k, v in days.items() if k >= keep}
    print('睡眠：読んだ日', got, '・データなしの日', empty, '・エラー', errs, '・ためている日', len(days))
    return {'at': datetime.now(timezone(timedelta(hours=9))).strftime('%Y-%m-%d %H:%M'), 'days': days}


def _nap_guess(api, d, dto):
    """昼寝の推定（12/13 洋平さん「ボディバッテリーからなんとなく察して」）。
    Garminが昼寝を見つけなかった日だけ、日中にボディバッテリーが上がり続け、ストレスが「休んでいる」（0〜25）だった時間を昼寝とみなす。
    条件：起きてから1時間後〜20時、15分〜3時間、+4以上、1時間あたり+6以上の上がり方（起きて静かにしているだけではほとんど上がらない）。
    ログには件数だけ出す（数字は出さない）。"""
    from datetime import datetime as _dt
    res = api.get_stress_data(d) or {}
    bb = res.get('bodyBatteryValuesArray') or []
    sv = res.get('stressValuesArray') or []
    if not bb:
        try:
            r2 = api.get_body_battery(d, d) or []
            bb = (r2[0] if isinstance(r2, list) and r2 else r2 or {}).get('bodyBatteryValuesArray') or []
        except Exception:
            bb = []
    pts = []
    for e in bb:
        if not isinstance(e, (list, tuple)) or len(e) < 2 or not isinstance(e[0], (int, float)):
            continue
        lv = e[2] if len(e) >= 3 and isinstance(e[2], (int, float)) else e[1] if isinstance(e[1], (int, float)) else None
        if lv is not None:
            pts.append((int(e[0]), lv))
    pts.sort()
    stress = sorted((int(e[0]), e[1]) for e in sv if isinstance(e, (list, tuple)) and len(e) >= 2 and isinstance(e[0], (int, float)) and isinstance(e[1], (int, float)))
    wake = dto.get('sleepEndTimestampGMT')
    lo = (wake + 3600000) if wake else None
    def loc_h(ts):
        return ((ts // 1000 + 9 * 3600) % 86400) / 3600
    def _avg_st(a, b):
        xs = [v for t, v in stress if a <= t <= b and v >= 0]
        return sum(xs) / len(xs) if xs else 99
    def rest_ok(a, b):
        xs = [v for t, v in stress if a <= t <= b and v >= 0]
        return (not xs) or sum(1 for v in xs if v <= 25) >= 0.7 * len(xs)
    out, i = [], 0
    while i < len(pts) - 1:
        if pts[i + 1][1] <= pts[i][1]:
            i += 1
            continue
        j = i
        top = pts[i][1]
        while j + 1 < len(pts) and pts[j + 1][1] >= top - 1:   # 途中の1だけの下がりは続きとみなす
            j += 1
            top = max(top, pts[j][1])
        while j > i and pts[j][1] < top:   # 最後の下がった所は入れない
            j -= 1
        nxt = j + 1
        while j > i and pts[j][1] == pts[j - 1][1]:   # 上がり終わったあとの平らな所は入れない
            j -= 1
        s0 = i
        while lo is not None and s0 < j and pts[s0][0] < lo:   # 起きて1時間以内の分は外し、その後ろだけ見る
            s0 += 1
        a, b = pts[s0][0], pts[j][0]
        gain, dur = pts[j][1] - pts[s0][1], (b - a) / 1000
        ok = (lo is None or a >= lo) and 4 <= loc_h(a) and loc_h(b) <= 20 and 900 <= dur <= 3 * 3600 and gain >= 4 and (gain / (dur / 3600) >= 6 or (gain / (dur / 3600) >= 3 and _avg_st(a, b) <= 12)) and rest_ok(a, b)
        if ok:
            out.append({'t': int(dur), 'st': _hm(a + 9 * 3600000), 'en': _hm(b + 9 * 3600000), 'est': 1, 'g': gain, 'k': 'nidone' if wake and a - wake <= 3 * 3600000 else 'nap'})
        i = nxt
    # 2つ目：ボディバッテリーが下がらず45分以上止まり、ストレスが休んでいる（平均25以下）＝横になって休んだ・うとうと（12/13 洋平さんの昼寝はこの形）
    # 3分ごとの値はゆれるので、前後2点ずつ（約15分）の真ん中の値でならしてから見る（12/13：11〜12時の昼寝が細かいゆれで切れていた）
    sm = []
    for k in range(len(pts)):
        w = sorted(v for _, v in pts[max(0, k - 2):k + 3])
        sm.append((pts[k][0], w[len(w) // 2]))
    i = 0
    while i < len(sm):
        a = sm[i][0]
        if (lo is not None and a < lo) or not (9 <= loc_h(a) <= 20):
            i += 1
            continue
        j, mn, mx = i, sm[i][1], sm[i][1]
        while j + 1 < len(sm) and max(mx, sm[j + 1][1]) - min(mn, sm[j + 1][1]) <= 1 and loc_h(sm[j + 1][0]) <= 20:
            j += 1
            mn, mx = min(mn, sm[j][1]), max(mx, sm[j][1])
        b = sm[j][0]
        k0 = i
        while k0 < j and sm[k0][1] > sm[j][1]:   # まだ下がっている途中は外し、止まった所から数える
            k0 += 1
        a = sm[k0][0]
        xs = [v for t, v in stress if a <= t <= b and v >= 0]
        av = sum(xs) / len(xs) if xs else 99
        if (b - a) >= 45 * 60000 and av <= 25:
            out.append({'t': int((b - a) / 1000), 'st': _hm(a + 9 * 3600000), 'en': _hm(b + 9 * 3600000), 'est': 1, 'k': 'rest', 's': round(av)})
            i = j + 1
        else:
            i += 1
    out.sort(key=lambda n: n['st'])
    mg = []   # 15分以内のすき間でつながる「休んだ」はまとめる
    for n in out:
        if mg and n.get('k') == 'rest' and mg[-1].get('k') == 'rest':
            def mins(s):
                return int(s[:2]) * 60 + int(s[3:]) if s else 0
            if mins(n['st']) - mins(mg[-1]['en']) <= 15:
                mg[-1]['en'] = n['en']
                mg[-1]['t'] = (mins(n['en']) - mins(mg[-1]['st'])) * 60
                continue
        mg.append(n)
    out = mg
    print('昼寝の推定：', len(out), '回（ボディバッテリーの点', len(pts), '）')
    # 日中のボディバッテリーとストレスを15分ごとに残す（本人だけが読める行・アプリで昼寝の見立てを確かめる）
    curve, last = [], None
    for t, lv in pts:
        h = loc_h(t)
        if 5 <= h <= 23 and (last is None or t - last >= 15 * 60000):
            xs = [v for tt, v in stress if t - 7.5 * 60000 <= tt <= t + 7.5 * 60000 and v >= 0]
            curve.append([_hm(t + 9 * 3600000), lv, round(sum(xs) / len(xs)) if xs else None])
            last = t
    _nap_guess.curve = curve
    return out


BODY_ID = 900000000000000004    # からだ（Garminのフィットネス年齢・VO2max）を入れる行（date 2000-01-04）
# 12/11 本人用リンクのページ（friend_pages・[FKEYS]・f/<ファイル名>.json）はやめた。友だちは自分のアカウントで入る（friend_sync.py）


KEY_ID = 900000000000000005     # 人間ドック・InBodyの暗号を解く鍵（date 2000-01-05・洋平さんのログインでしか読めない）


def _row(id_, d, note):
    return {'id': id_, 'date': d, 'cat': 'run', 'exercises': [], 'run_dist': 0, 'run_time': 0,
            'run_pace_min': 0, 'run_pace_sec': 0, 'run_hr': 0, 'run_cal': 0, 'walk_dist': 0, 'walk_time': 0, 'note': note}


def _get_note(auth, id_, tag):
    old = http('GET', f"{SB_URL}/rest/v1/training_logs?id=eq.{id_}&select=note", headers=auth) or []
    if old and (old[0].get('note') or '').startswith(tag):
        try:
            return json.loads(old[0]['note'][len(tag):])
        except Exception:
            return None
    return None


def body(api, prev):
    """Garminのフィットネス年齢（実年齢・フィットネス年齢・目指せる年齢・中身）とVO2maxを日ごとに残す（12/5 洋平さんの指示）。
    ログには形（キーの名前）だけ出し、数字は出さない。"""
    from datetime import datetime, timezone
    days = dict((prev or {}).get('days') or {})
    today = datetime.now(timezone(timedelta(hours=9))).date().isoformat()
    x = {}
    try:
        fa = api.get_fitnessage_data(today) or {}
        print('フィットネス年齢の形', _keys(fa))
        for k, v in fa.items():
            if isinstance(v, (int, float, str)) or (isinstance(v, dict) and len(json.dumps(v)) < 3000):
                x[k] = v
    except Exception as e:
        print('フィットネス年齢を読めませんでした:', type(e).__name__)
    try:
        mm = api.get_max_metrics(today)
        g = ((mm[0] if isinstance(mm, list) and mm else mm or {}).get('generic') or {})
        if g.get('vo2MaxPreciseValue') or g.get('vo2MaxValue'):
            x['vo2'] = g.get('vo2MaxPreciseValue') or g.get('vo2MaxValue')
    except Exception as e:
        print('VO2maxを読めませんでした:', type(e).__name__)
    if x:
        days[today] = x
    keep = (date.fromisoformat(today) - timedelta(days=800)).isoformat()
    days = {k: v for k, v in days.items() if k >= keep}
    print('からだ：今日の分', 'あり' if x else 'なし', '・ためている日', len(days))
    return {'at': datetime.now(timezone(timedelta(hours=9))).strftime('%Y-%m-%d %H:%M'), 'days': days}


def ensure_key(auth):
    """人間ドック・InBodyの数字は公開リポジトリに暗号で置く。解く鍵（RSA）は最初の1回だけここで作り、
    洋平さんのログインでしか読めない行に入れる。公開してよい「かける側の鍵」だけをログに出す。"""
    k = _get_note(auth, KEY_ID, '[KEY]')
    if k and k.get('pub'):
        print('からだの公開鍵:', k['pub'])
        return None
    try:
        import base64
        from cryptography.hazmat.primitives.asymmetric import rsa
        from cryptography.hazmat.primitives import serialization
    except Exception:
        print('暗号のライブラリがありません'); return None
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    pk = base64.b64encode(key.private_bytes(serialization.Encoding.DER, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())).decode()
    pub = base64.b64encode(key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
    print('からだの公開鍵:', pub)
    return _row(KEY_ID, '2000-01-05', '[KEY]' + json.dumps({'pkcs8': pk, 'pub': pub}, separators=(',', ':')))


DETAIL_ID = 900000000000000006  # ランの中身（100mごとのタイム・心拍・ピッチ・高さ）を入れる行（date 2000-01-06）


def run_detail(api, aid):
    """1本のランを100mごとに分ける（12/6 洋平さん「1kmの中の上がり下がりも細かく評価」）。
    返す形：[[その100mにかかった秒, 平均心拍, 平均ピッチ, 終わりの高さm], ...]"""
    d = api.get_activity_details(aid, maxchart=4000, maxpoly=0) or {}
    desc = {m.get('key'): m.get('metricsIndex') for m in (d.get('metricDescriptors') or [])}
    pts = [x.get('metrics') or [] for x in (d.get('activityDetailMetrics') or [])]
    iD, iT = desc.get('sumDistance'), desc.get('sumDuration') or desc.get('sumElapsedDuration')
    if iD is None or iT is None or not pts:
        return None
    iH, iC, iE = desc.get('directHeartRate'), desc.get('directRunCadence') or desc.get('directDoubleCadence'), desc.get('directElevation')
    iLa, iLo = desc.get('directLatitude'), desc.get('directLongitude')  # 12/17 洋平さん：走った道も残す（コースと向きを地図で見る）
    g = lambda r, i: (r[i] if i is not None and i < len(r) else None)
    segs, cur, t0, hs, cs, el, la, lo = [], 100.0, None, [], [], None, None, None
    for r in pts:
        dist, t = g(r, iD), g(r, iT)
        if dist is None or t is None:
            continue
        if t0 is None:
            t0 = t
        h, c, e = g(r, iH), g(r, iC), g(r, iE)
        if h: hs.append(h)
        if c: cs.append(c)
        if e is not None: el = e
        a1, o1 = g(r, iLa), g(r, iLo)
        if a1 is not None and o1 is not None: la, lo = a1, o1
        while dist >= cur:
            segs.append([round(t - t0, 1), round(sum(hs) / len(hs)) if hs else None, round(sum(cs) / len(cs)) if cs else None,
                         round(el, 1) if el is not None else None,
                         round(la, 5) if la is not None else None, round(lo, 5) if lo is not None else None])
            t0, hs, cs, cur = t, [], [], cur + 100
    return segs or None


def details(api, runs, prev):
    """新しいランだけ読む（1回に最大5本・直近60日・40本まで残す）。ログには本数だけ。"""
    from datetime import datetime, timezone
    have = dict((prev or {}).get('runs') or {})
    got = 0
    for r in sorted(runs, key=lambda r: r['date'], reverse=True):
        k = str(r['id'])
        old = have.get(k)
        has_route = bool(old and old.get('s') and len(old['s'][0]) >= 6 and old['s'][0][4] is not None)
        # 12/17：前に読んだランも、道（緯度経度）がなければ読み直す（1回5本まで）
        if (old and (has_route or (old.get('s') and len(old['s'][0]) >= 6))) or got >= 5 or r['run_dist'] < 1:
            continue
        try:
            sg = run_detail(api, r['id'])
        except Exception as e:
            print('ランの中身を読めませんでした:', type(e).__name__); continue
        if sg:
            have[k] = {'d': r['date'], 'km': r['run_dist'], 's': sg}
            got += 1
    keep = sorted(have.items(), key=lambda kv: kv[1]['d'], reverse=True)[:40]
    print('ランの中身：読んだ本数', got, '・ためている本数', len(keep))
    return {'at': datetime.now(timezone(timedelta(hours=9))).strftime('%Y-%m-%d %H:%M'), 'runs': dict(keep)}


WELL_ID = 900000000000000007    # Garminのコンディション（トレーニングレディネス・HRV・ボディバッテリー・ストレス・トレーニング状態など）date 2000-01-07


def _flat(o, pre='', depth=0, out=None, cap=80):
    """入れ子の答えを「キー:値」の1段にする（数字と短い文字だけ）。中身の形が分からないGarminの答えをそのまま残すため。"""
    out = {} if out is None else out
    if len(out) >= cap or depth > 3:
        return out
    if isinstance(o, dict):
        for k, v in o.items():
            _flat(v, f'{pre}.{k}' if pre else str(k), depth + 1, out, cap)
    elif isinstance(o, list):
        for i, v in enumerate(o[:3]):
            _flat(v, f'{pre}[{i}]', depth + 1, out, cap)
    elif isinstance(o, bool) or o is None:
        pass
    elif isinstance(o, (int, float)):
        out[pre] = round(o, 2) if isinstance(o, float) else o
    elif isinstance(o, str) and len(o) <= 60:
        out[pre] = o
    return out


def wellness(api, prev):
    """Garmin Connectにある「その日の体の状態」をまとめて取る（12/6 洋平さん「Garmin Connectを隅々まで」）。
    今日と昨日を毎回読み直す。ログには取れた項目の数だけ出す（数字は出さない）。"""
    from datetime import datetime, timezone
    days = dict((prev or {}).get('days') or {})
    jst = datetime.now(timezone(timedelta(hours=9))).date()
    calls = {
        'ready': lambda d: api.get_training_readiness(d),
        'status': lambda d: api.get_training_status(d),
        'hrv': lambda d: (api.get_hrv_data(d) or {}).get('hrvSummary'),
        'stats': lambda d: api.get_stats(d),
        'bb': lambda d: api.get_body_battery(d, d),
        'im': lambda d: api.get_intensity_minutes_data(d),
        'naps': lambda d: api.get_naps(d),
    }
    for back in (0, 1):
        d = (jst - timedelta(days=back)).isoformat()
        x = {}
        for k, f in calls.items():
            try:
                fl = _flat(f(d), cap=200 if k == 'stats' else 80)
                fl = {kk: vv for kk, vv in fl.items() if not any(w in kk for w in ('uuid', 'rule.', 'userProfile', 'userDailySummaryId', 'privacy', 'Pk', 'PK', 'deviceId'))}
                if fl:
                    x[k] = fl
            except Exception as e:
                print('コンディション', k, 'を読めませんでした:', type(e).__name__)
        if x:
            days[d] = x
            print('コンディション', 'today' if back == 0 else 'yesterday', {k: len(v) for k, v in x.items()})
    latest = {}
    start = (jst - timedelta(days=28)).isoformat()
    later = {
        'endurance': lambda: api.get_endurance_score(start, jst.isoformat()),
        'hill': lambda: api.get_hill_score(start, jst.isoformat()),
        'lt': lambda: api.get_lactate_threshold(),
        'race': lambda: api.get_race_predictions(),
        'tol': lambda: api.get_running_tolerance(start, jst.isoformat()),
        'econ': lambda: api.get_running_economy(jst.isoformat()),
        'maxm': lambda: api.get_max_metrics(jst.isoformat()),
        'dev': lambda: [{k: d.get(k) for k in ('productDisplayName', 'displayName', 'partNumber', 'deviceTypeName') if d.get(k)} for d in (api.get_devices() or [])],
    }
    for k, f in later.items():
        try:
            fl = _flat(f())
            if fl:
                latest[k] = fl
        except Exception as e:
            print('コンディション', k, 'を読めませんでした:', type(e).__name__)
    print('コンディション（最新）', {k: len(v) for k, v in latest.items()})
    # 毎日の分析用に、日ごとの大事な数字だけを長く残す（hist：400日）。全部の中身（days）は14日だけ。
    hist = dict((prev or {}).get('hist') or {})
    def compact(x):
        s_, h_ = x.get('stats') or {}, x.get('hrv') or {}
        m = {'rhr': 'restingHeartRate', 'rhr7': 'lastSevenDaysAvgRestingHeartRate', 'st': 'averageStressLevel', 'stMax': 'maxStressLevel',
             'bbHi': 'bodyBatteryHighestValue', 'bbLo': 'bodyBatteryLowestValue', 'bbC': 'bodyBatteryChargedValue', 'bbD': 'bodyBatteryDrainedValue',
             'bbWake': 'bodyBatteryAtWakeTime', 'steps': 'totalSteps', 'stepGoal': 'dailyStepGoal', 'vig': 'vigorousIntensityMinutes', 'mod': 'moderateIntensityMinutes',
             'kcal': 'totalKilocalories', 'akcal': 'activeKilocalories', 'floors': 'floorsAscended', 'hrMax': 'maxHeartRate', 'hrMin': 'minHeartRate',
             'spo2': 'averageSpo2', 'resp': 'avgWakingRespirationValue', 'sleepSec': 'sleepingSeconds'}
        c = {k: s_[v] for k, v in m.items() if isinstance(s_.get(v), (int, float)) and s_.get(v) >= 0}
        for k, v in (('hrv', 'lastNightAvg'), ('hrvW', 'weeklyAvg'), ('hrvHi', 'lastNight5MinHigh')):
            if isinstance(h_.get(v), (int, float)):
                c[k] = h_[v]
        if isinstance(h_.get('status'), str):
            c['hrvSt'] = h_['status']
        return c
    for d, x in days.items():
        c = compact(x)
        if c:
            hist[d] = c
    # 過去の分をさかのぼって入れる（1回に10日・90日前まで）
    n = 0
    for back in range(2, 91):
        d = (jst - timedelta(days=back)).isoformat()
        if d in hist or n >= 10:
            continue
        try:
            x = {'stats': _flat(api.get_stats(d), cap=200), 'hrv': _flat((api.get_hrv_data(d) or {}).get('hrvSummary'))}
            c = compact(x)
            hist[d] = c or {'none': 1}
            n += 1
        except Exception as e:
            print('さかのぼりを読めませんでした:', type(e).__name__); break
    print('コンディションの記録：さかのぼった日', n, '・ためている日', len(hist))
    keepH = (jst - timedelta(days=400)).isoformat()
    hist = {k: v for k, v in hist.items() if k >= keepH}
    keep = (jst - timedelta(days=14)).isoformat()
    days = {k: v for k, v in days.items() if k >= keep}
    return {'at': datetime.now(timezone(timedelta(hours=9))).strftime('%Y-%m-%d %H:%M'), 'days': days, 'latest': latest, 'hist': hist}



def _daily_due(auth, id_, tag):
    """仲間とゴルフは1日1回、日本時間20時すぎの最初の回だけ読む（12/7 洋平さんの指示）。
    前回の取り込みが「今日の20時」より前なら読む。20時前の回は読まない。"""
    from datetime import datetime, timezone
    if os.environ.get('FORCE_DAILY') == '1':
        return True
    now = datetime.now(timezone(timedelta(hours=9)))
    at20 = now.replace(hour=20, minute=0, second=0, microsecond=0)
    if now < at20:
        return False
    prev = _get_note(auth, id_, tag) or {}
    last = str(prev.get('at') or '')
    return last < at20.strftime('%Y-%m-%d %H:%M')

def main():
    tok = http('POST', SB_URL + '/auth/v1/token?grant_type=password',
               {'email': os.environ['SB_EMAIL'], 'password': os.environ['SB_PASSWORD']})
    auth = {'Authorization': 'Bearer ' + tok['access_token']}
    end = date.today() + timedelta(days=1)
    start = max(date.fromisoformat(SINCE), end - timedelta(days=DAYS))
    api = garmin()
    acts = api.get_activities_by_date(start.isoformat(), end.isoformat())
    # Garminのフルマラソン予想（今の値）。取れなければ何もしない
    pred = None
    try:
        rp = api.get_race_predictions()
        if isinstance(rp, list):
            rp = rp[0] if rp else None
        if isinstance(rp, dict) and rp.get('timeMarathon'):
            h, m = divmod(int(rp['timeMarathon']), 3600)
            pred = f'{h}:{m // 60:02d}:{m % 60:02d}'
    except Exception as e:
        print('レース予想を読めませんでした:', str(e)[:120])
    have = http('GET', f"{SB_URL}/rest/v1/training_logs?date=gte.{start.isoformat()}&select=id,date,run_dist,walk_dist", headers=auth) or []
    rows = []
    skipped = {}
    for a in acts:
        kind = ((a.get('activityType') or {}).get('typeKey') or '').lower()
        if kind not in RUN and kind not in WALK:
            if 'run' in kind:
                RUN.add(kind)            # street_running・road_running など、名前に run が付くものは全部ラン
            elif 'walk' in kind or 'hik' in kind:
                WALK.add(kind)
            else:
                skipped[kind] = skipped.get(kind, 0) + 1
                continue
        d = (a.get('startTimeLocal') or '')[:10]
        if not d or d < SINCE:
            continue
        km = round((a.get('distance') or 0) / 1000, 2)
        sec = int(round(a.get('duration') or 0))
        if km <= 0 or sec <= 0:
            continue
        aid = int(a['activityId'])
        fld = 'run_dist' if kind in RUN else 'walk_dist'
        # 手で入れた同じ日・同じ距離の記録があれば入れない（二重にしない）
        if any(h['date'][:10] == d and int(h['id']) != aid and abs(float(h.get(fld) or 0) - km) < 0.15 for h in have):
            continue
        pm, ps = divmod(int(round(sec / km)), 60)   # 1kmあたりの秒 → 分・秒
        row = {'id': aid, 'date': d, 'cat': 'run', 'exercises': [], 'run_dist': 0, 'run_time': 0, 'run_pace_min': 0,
               'run_pace_sec': 0, 'run_hr': 0, 'run_cal': 0, 'walk_dist': 0, 'walk_time': 0,
               'note': 'Garmin自動：' + (a.get('activityName') or kind)}
        if kind in RUN and a.get('vO2MaxValue'):
            row['note'] += f"｜VO2max {round(float(a['vO2MaxValue']), 1):g}"   # その日のランで出たVO2max
        if kind in RUN and a.get('elevationGain'):
            row['note'] += f"｜上り {int(round(float(a['elevationGain'])))}m"   # はしるもんの「山のぼり」判定に使う
        if kind in RUN and len(a.get('startTimeLocal') or '') >= 16:
            row['note'] += f"｜開始 {a['startTimeLocal'][11:16]}"   # 12/12 はしるもんの朝ラン・夜ラン育ち
        if kind in RUN:
            row.update(run_dist=km, run_time=sec, run_pace_min=pm, run_pace_sec=ps,
                       run_hr=int(round(a.get('averageHR') or 0)), run_cal=int(round(a.get('calories') or 0)))
        else:
            row.update(walk_dist=km, walk_time=sec)
        rows.append(row)
    runs = [r for r in rows if r['run_dist'] > 0]
    if pred and runs:
        last = max(runs, key=lambda r: (r['date'], r['id']))   # 一番新しいランに今の予想を付ける
        last['note'] += f'｜Garmin予想フル {pred}'
    try:
        my_dn = getattr(api, 'display_name', None) or getattr(getattr(api, 'garth', None), 'profile', {}).get('displayName')
        try:
            my_full = api.get_full_name() or ''
        except Exception:
            my_full = ''
        fr = friends(api, my_dn, my_full) if _daily_due(auth, FRIENDS_ID, '[FRIENDS]') else None
        if fr:
            rows.append({'id': FRIENDS_ID, 'date': '2000-01-01', 'cat': 'run', 'exercises': [], 'run_dist': 0, 'run_time': 0,
                         'run_pace_min': 0, 'run_pace_sec': 0, 'run_hr': 0, 'run_cal': 0, 'walk_dist': 0, 'walk_time': 0,
                         'note': '[FRIENDS]' + json.dumps(fr, ensure_ascii=False)})
    except Exception as e:
        print('仲間の記録でエラー:', str(e)[:160])
    try:
        gf = None
        if os.environ.get('FORCE_GOLF') == '1' or _daily_due(auth, GOLF_ID, '[GOLF]'):
            saved = http('GET', f"{SB_URL}/rest/v1/training_logs?id=eq.{GOLF_ID}&select=note", headers=auth)
            previous = None
            if saved:
                note = saved[0]['note']
                if not note.startswith('[GOLF]'):
                    raise ValueError('Unexpected saved golf record')
                previous = json.loads(note[6:])
            gf = golf(api, previous)
        if gf:
            rows.append({'id': GOLF_ID, 'date': '2000-01-02', 'cat': 'run', 'exercises': [], 'run_dist': 0, 'run_time': 0,
                         'run_pace_min': 0, 'run_pace_sec': 0, 'run_hr': 0, 'run_cal': 0, 'walk_dist': 0, 'walk_time': 0,
                         'note': '[GOLF]' + json.dumps(gf, ensure_ascii=False, separators=(',', ':'))})
    except Exception as e:
        print('ゴルフの記録でエラー:', type(e).__name__)
        if os.environ.get('FORCE_GOLF') == '1':
            raise RuntimeError('Golf import failed') from None
    try:
        old = http('GET', f"{SB_URL}/rest/v1/training_logs?id=eq.{SLEEP_ID}&select=note", headers=auth) or []
        prev = None
        if old and (old[0].get('note') or '').startswith('[SLEEP]'):
            try:
                prev = json.loads(old[0]['note'][7:])
            except Exception:
                prev = None
        sl = sleep(api, prev)
        if sl and sl['days']:
            rows.append({'id': SLEEP_ID, 'date': '2000-01-03', 'cat': 'run', 'exercises': [], 'run_dist': 0, 'run_time': 0,
                         'run_pace_min': 0, 'run_pace_sec': 0, 'run_hr': 0, 'run_cal': 0, 'walk_dist': 0, 'walk_time': 0,
                         'note': '[SLEEP]' + json.dumps(sl, ensure_ascii=False, separators=(',', ':'))})
    except Exception as e:
        print('睡眠でエラー:', str(e)[:160])
    try:
        wl = wellness(api, _get_note(auth, WELL_ID, '[WELL]'))
        if wl['days'] or wl['latest']:
            rows.append(_row(WELL_ID, '2000-01-07', '[WELL]' + json.dumps(wl, ensure_ascii=False, separators=(',', ':'))))
    except Exception as e:
        print('コンディションでエラー:', str(e)[:160])
    try:
        dt = details(api, runs, _get_note(auth, DETAIL_ID, '[DETAIL]'))
        if dt['runs']:
            rows.append(_row(DETAIL_ID, '2000-01-06', '[DETAIL]' + json.dumps(dt, separators=(',', ':'))))
    except Exception as e:
        print('ランの中身でエラー:', str(e)[:160])
    try:
        b = body(api, _get_note(auth, BODY_ID, '[BODY]'))
        if b['days']:
            rows.append(_row(BODY_ID, '2000-01-04', '[BODY]' + json.dumps(b, ensure_ascii=False, separators=(',', ':'))))
        kr = ensure_key(auth)
        if kr:
            rows.append(kr)
    except Exception as e:
        print('からだでエラー:', str(e)[:160])
    if rows:
        try:
            http('POST', SB_URL + '/rest/v1/training_logs', rows, {**auth, 'Prefer': 'resolution=merge-duplicates'})
        except Exception as e:
            # まとめて送るのが失敗したら1行ずつ送り、はねられた行だけ飛ばす（12/7 評価で指摘：1行の失敗で全部失わない）
            print('まとめて送れなかったので1行ずつ送ります:', str(e)[:120])
            bad = 0
            for r in rows:
                try:
                    http('POST', SB_URL + '/rest/v1/training_logs', [r], {**auth, 'Prefer': 'resolution=merge-duplicates'})
                except Exception:
                    bad += 1
            print('送れなかった行:', bad)
    if gf:
        stored = _get_note(auth, GOLF_ID, '[GOLF]')
        if stored != gf:
            raise RuntimeError('Golf import verification failed')
        missing = sum(1 for card in gf['rounds'] if card.get('detail') is None or card.get('shots') is None or card.get('refresh'))
        print('Golf verified:', len(gf['rounds']), 'pending:', missing)
    print(f'Garmin: {len(acts)}件を確認、{len(rows)}件を記録（{start}〜）')
    print('ラン・ウォーク以外で入れなかった種類:', skipped)
    # 12/10：友だちが自分のアカウントで入れたGarminからも取り込む（SB_SECRET_KEY があるときだけ）
    try:
        import friend_sync
        friend_sync.main()
    except Exception as e:
        print('友だちの取り込みでエラー:', type(e).__name__, str(e)[:120])


if __name__ == '__main__':
    if not all(os.environ.get(k) for k in ('GARMIN_EMAIL', 'GARMIN_PASSWORD', 'SB_EMAIL', 'SB_PASSWORD')):
        print('Secrets がまだ設定されていないので何もしません'); sys.exit(0)
    try:
        main()
    except urllib.error.HTTPError as e:
        print('Supabase エラー', e.code, e.read().decode()[:300]); sys.exit(1)
