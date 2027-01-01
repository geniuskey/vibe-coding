#!/usr/bin/env python3
"""만든 영상을 유튜브에 올리고, 하루에 하나씩 공개되도록 예약한다.

    PY=../../book-series/bookcast/.venv/bin/python
    $PY -W ignore video/make/upload.py check                  무엇을 올릴지 본다 (네트워크를 쓰지 않는다)
    $PY -W ignore video/make/upload.py upload film intro      고른 것만 비공개로 올린다
    $PY -W ignore video/make/upload.py schedule 2027-01-02    그날부터 ORDER 차례로 하루에 하나, 저녁 7시에 공개되게 올린다
                                                              (--dry 를 붙이면 날짜만 본다. 날짜 뒤에 이름을 적으면 그것만)

    $PY -W ignore video/make/upload.py retitle [이름 …]       이미 올린 것의 제목·설명·태그·섬네일을 지금 것으로 바꾼다. 공개 시각은 그대로

로그인과 전송은 bookcast 저장소의 코드를 빌려 쓴다. 채널마다 로그인이 따로 있고, 올리기 전에 정말 그 채널인지 확인한다.
@euiyunlab 에 처음 올릴 때 한 번: (bookcast 에서) .venv/bin/python -m bookcast.youtube_longform auth euiyunlab
예약한 영상은 비공개로 올라가 있다가 유튜브가 그 시각에 스스로 공개한다. 하루 전송 한도에 걸리면 같은 명령을 다음 날 다시 돌린다.
영상마다 쇼츠가 하나씩 있다(shorts/<이름>). 본편과 같은 날 10분 뒤에 공개되고, 설명에 본편 주소가 들어간다.
올린 기록은 video/youtube.json. 이미 올린 것은 건너뛰고, 빠진 섬네일이나 자막만 채운다.
"""
import datetime as dt
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BOOKCAST = ROOT.parent.parent / 'book-series' / 'bookcast'
CHANNEL = 'euiyunlab'
LOG = ROOT / 'video' / 'youtube.json'
ORDER = ['film', 'use-cases', 'setup', 'intro', 'workshop', 'prompt', 'ui-ux', 'making-slides', 'github', 'context', 'agent-skills', 'trust', 'herdr']
ALL = [n for d in ORDER for n in (d, f'shorts/{d}')]
PLAYLIST = '바이브 코딩 세미나'


def package(deck):
    if deck == 'film':
        out = ROOT / '.cache' / 'film' / 'out'
        part = dict(re.findall(r'^## (.+?)\n\n(.*?)(?=\n\n## |\Z)', (out / 'upload.md').read_text(), re.S | re.M))
        d = dict(title=part['제목'].strip(), description=part['설명'].strip(), tags=[t.strip() for t in part['태그'].split(',')])
        video, thumb = out / 'friday-five-4k.mp4', out / 'thumbnail.png'
    else:
        out = ROOT / '.cache' / 'video' / deck / 'out'
        if not (out / 'upload.json').exists():
            return None
        d = json.loads((out / 'upload.json').read_text())
        video, thumb = out / 'video.mp4', out / 'thumbnail.jpg'
    short = deck.startswith('shorts/')
    if short:   # 본편 주소를 단다. 자막은 화면에 박혀 있고, 쇼츠의 섬네일은 API 로 고를 수 없다
        full = log().get(deck[7:], {}).get('url')
        d['description'] = (f'본편 보기: {full}\n\n' if full else '') + d['description']
    p = dict(short=short, deck=deck, video=video, thumb=thumb, srt=out / 'captions.ko.srt', **{k: d[k] for k in ('title', 'description', 'tags')})
    bad = [why for no, why in [
        (not video.exists(), '영상이 없음'), (len(p['title']) > 100, '제목이 100자를 넘음'), (len(p['description'].encode()) > 5000, '설명이 5000바이트를 넘음'),
        (re.search('[<>]', p['title'] + p['description']), '< > 는 쓸 수 없음'), (sum(len(t) + 2 for t in p['tags']) > 500, '태그가 500자를 넘음'),
        (not short and (not thumb.exists() or thumb.stat().st_size > 2_000_000), '섬네일이 없거나 2MB 를 넘음'), (not short and not p['srt'].exists(), '자막이 없음')] if no]
    if bad:
        raise SystemExit(f'{deck}: ' + ', '.join(bad))
    return p


def log():
    return json.loads(LOG.read_text()) if LOG.exists() else {}


def remember(deck, **new):
    d = log()
    d.setdefault(deck, {}).update(new)
    LOG.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
    return d[deck]


def playlist(yt, api):
    page = ''
    while True:
        r = yt.api('GET', f'{api}/playlists?part=snippet&mine=true&maxResults=50{page}')
        for p in r.get('items', []):
            if p['snippet']['title'] == PLAYLIST:
                return p['id']
        if not r.get('nextPageToken'):
            break
        page = '&pageToken=' + r['nextPageToken']
    return yt.api('POST', f'{api}/playlists?part=snippet,status', {'snippet': {'title': PLAYLIST, 'defaultLanguage': 'ko'}, 'status': {'privacyStatus': 'public'}})['id']


def main(argv):
    dry = '--dry' in argv
    argv = [a for a in argv if a != '--dry']
    if not argv or argv[0] not in ('check', 'upload', 'schedule', 'retitle'):
        raise SystemExit(__doc__)
    when = {}
    if argv[0] == 'schedule':
        first = dt.datetime.fromisoformat(argv[1] + 'T19:00:00+09:00')
        when = {n: first + dt.timedelta(days=i) for i, n in enumerate(ORDER)}
        when = {**when, **{f'shorts/{n}': t + dt.timedelta(minutes=10) for n, t in when.items()}}
        argv = ['upload', *(argv[2:] or ['all'])]
    names = argv[1:] if argv[1:] and argv[1:] != ['all'] else ALL
    if set(names) - set(ALL):
        raise SystemExit('모르는 이름: ' + ', '.join(set(names) - set(ALL)))
    if argv[0] == 'upload' and not argv[1:]:
        raise SystemExit('무엇을 올릴지 적어 주세요 (모두면 all)')
    packs = [p for p in (package(n) for n in ALL if n in names) if p]
    for p in packs:
        day = when[p['deck']].strftime('   %m-%d %H:%M 공개') if when else ''
        print(f'{p["deck"]:20} {p["video"].stat().st_size / 1e6:6.0f} MB  {p["title"]}{"   ← 이미 올림" if p["deck"] in log() else ""}{day}')
    if when and names == ALL and len(packs) < len(ALL):
        print('아직 안 만든 것:', ', '.join(n for n in ALL if n not in [p['deck'] for p in packs]))
    if argv[0] == 'check' or dry:
        return
    sys.path.insert(0, str(BOOKCAST))
    from bookcast import youtube as yt, youtube_longform as yl
    yl.use(CHANNEL)
    if argv[0] == 'retitle':
        for p in packs:
            old = log().get(p['deck'], {})
            if not old.get('video'):
                continue
            yt.api('PUT', f'{yl.API}/videos?part=snippet', {'id': old['video'], 'snippet': dict(title=p['title'], description=p['description'], tags=p['tags'], categoryId=yt.CATEGORY, defaultLanguage='ko', defaultAudioLanguage='ko')})
            print(f'{p["deck"]} 제목 바꿈', flush=True)
            if not p['short']:
                try:
                    yt.api('POST', f'{yl.UPLOAD}/thumbnails/set?videoId={old["video"]}', p['thumb'].read_bytes(), {'Content-Type': 'image/png' if p['thumb'].suffix == '.png' else 'image/jpeg'})
                    remember(p['deck'], thumbnail=True)
                except RuntimeError as e:
                    print('  섬네일 못 바꿈:', str(e)[:160].replace('\n', ' '), flush=True)
        return
    for p in packs:
        old = log().get(p['deck'], {})
        at = when.get(p['deck'])
        soon = dt.datetime.now(yt.KST) + dt.timedelta(minutes=40)
        if at and p['short'] and not old.get('video') and at < soon and at.date() == soon.date():
            at = soon.replace(second=0, microsecond=0)   # 한도에 걸려 늦어진 쇼츠는 그날 안에 내보낸다
        if at and not old.get('video') and at < dt.datetime.now(yt.KST) + dt.timedelta(minutes=30):
            raise SystemExit(f'{p["deck"]}: 공개 시각 {at:%m-%d %H:%M} 이 이미 지났거나 너무 가깝습니다')
        slot = {'publishAt': at.astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.000Z')} if at else {}
        if not old.get('video'):
            print(f'{p["deck"]} 올리는 중', flush=True)
            vid = yl.send_video(p['video'], {
                'snippet': dict(title=p['title'], description=p['description'], tags=p['tags'], categoryId=yt.CATEGORY, defaultLanguage='ko', defaultAudioLanguage='ko'),
                'status': dict(privacyStatus='private', selfDeclaredMadeForKids=False, embeddable=True, **slot)})['id']
            old = remember(p['deck'], channel=CHANNEL, video=vid, url=f'https://youtu.be/{vid}', privacy='private', **({'publish_at': at.isoformat()} if at else {}), uploaded=dt.datetime.now(yt.KST).isoformat(timespec='seconds'))
        elif at and not old.get('publish_at'):  # 먼저 비공개로 올려 둔 것에 날짜를 붙인다
            yt.api('PUT', f'{yl.API}/videos?part=status', {'id': old['video'], 'status': dict(privacyStatus='private', selfDeclaredMadeForKids=False, embeddable=True, **slot)})
            old = remember(p['deck'], publish_at=at.isoformat())
        vid, kind = old['video'], 'image/png' if p['thumb'].suffix == '.png' else 'image/jpeg'
        print(old['url'], flush=True)
        if p['short']:
            continue
        for what, act in [
                ('thumbnail', lambda: bool(yt.api('POST', f'{yl.UPLOAD}/thumbnails/set?videoId={vid}', p['thumb'].read_bytes(), {'Content-Type': kind}))),
                ('captions', lambda: yl.add_subtitles(vid, p['srt'])),
                ('playlist', lambda: yt.api('POST', f'{yl.API}/playlistItems?part=snippet', {'snippet': {'playlistId': playlist(yt, yl.API), 'resourceId': {'kind': 'youtube#video', 'videoId': vid}}})['id'])]:
            if old.get(what):
                continue
            try:
                old = remember(p['deck'], **{what: act()})
            except RuntimeError as e:  # 전화 인증이 안 된 채널이면 섬네일만 거절된다. 영상은 그대로 있다
                print(f'  {what} 못 함: {e}', flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])
