"""Export the editable Korean screen script from the shared picture and subtitle inputs."""
from pathlib import Path
import json

ROOT=Path(__file__).resolve().parents[1]
def read(path):
    return json.loads((ROOT/path).read_text())

timeline=read("timeline/film.json")
opening=read("script/opening-30.json")
scenes={scene["shot"]:scene for scene in read("script/film-scenes.json")}
chapters=[
    "스무 살의 선택","서울로 향하는 길","서울은 줄었지만 수도권은 커졌다",
    "누가 고향을 떠나는가","기회는 어디에 있는가","더 높은 월급, 더 나은 삶?",
    "지도 반대편의 도시들","다른 미래는 가능할까?",
]

def timecode(ms):
    minutes, remainder=divmod(ms, 60000)
    seconds, milliseconds=divmod(remainder, 1000)
    return f"{minutes:02}:{seconds:02}.{milliseconds:03}"

lines=["# 대한민국은 왜 ‘서울공화국’이 되었을까?", "", "한국어 화면 대본 · 4분 · 음성 없음", ""]
lines+=["## 01 스무 살의 선택", ""]
for cue in opening:
    lines += [f"**{timecode(cue['startMs'])}–{timecode(cue['endMs'])}** {cue['ko']}", ""]
for shot in timeline["shots"][6:]:
    segment=shot["segment"]
    if shot["startFrame"] % 900 == 0:
        lines += [f"## {segment:02} {chapters[segment-1]}", ""]
    start=timecode(round(shot["startFrame"]*1000/timeline["fps"]))
    stop=timecode(round(shot["endFrameExclusive"]*1000/timeline["fps"]))
    scene=scenes[shot["shot"]]
    title=" / ".join(scene["title"].splitlines())
    lines += [f"### {start}–{stop} {title}", ""]
    for key in ("kicker","ko","note","source"):
        if scene[key]:
            lines += [scene[key], ""]
(ROOT/"script/한국어-화면-대본.md").write_text("\n".join(lines))
