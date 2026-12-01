"""Build both subtitle exports and the continuous 4-minute instrumental soundtrack."""
from pathlib import Path
from subprocess import run
import json
import os
import shutil

root = Path(__file__).resolve().parents[1]
audio = root / "public/audio"
ffmpeg = os.getenv("FFMPEG") or shutil.which("ffmpeg") or root.parent / "动画制作工具/.pixi/envs/default/bin/ffmpeg"
timeline = json.loads((root / "timeline/film.json").read_text())
scenes = {scene["shot"]: scene for scene in json.loads((root / "script/film-scenes.json").read_text())}
cues = json.loads((root / "script/opening-30.json").read_text())
for shot in timeline["shots"]:
    scene = scenes.get(shot["shot"])
    if scene and scene["ko"]:
        cues.append({
            "startMs": round(shot["startFrame"] * 1000 / timeline["fps"]),
            "endMs": 227800 if shot["shot"] == 44 else round(shot["endFrameExclusive"] * 1000 / timeline["fps"]),
            "ko": scene["ko"], "en": scene["en"],
        })

def timecode(ms):
    h, rest = divmod(ms, 3600000)
    m, rest = divmod(rest, 60000)
    s, ms = divmod(rest, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"

assert all(cue["startMs"] < cue["endMs"] for cue in cues)
assert all(a["endMs"] <= b["startMs"] for a, b in zip(cues, cues[1:]))
(root / "script/film-cues.json").write_text(json.dumps(cues, ensure_ascii=False, indent=2) + "\n")
for language in ("ko", "en"):
    blocks = [
        "\n".join((str(i), f"{timecode(cue['startMs'])} --> {timecode(cue['endMs'])}", cue[language]))
        for i, cue in enumerate(cues, 1)
    ]
    (root / f"script/republic-of-seoul.{language}.srt").write_text("\n\n".join(blocks) + "\n")

# Tracks overlap by two seconds, beginning at film seconds 0, 60, and 149.
tracks = ["ascension.mp3", "tears-in-rain.mp3", "a-kind-of-hope.mp3"]
parts = [
    "[0:a]atrim=end=62,asetpts=PTS-STARTPTS,aresample=48000,volume=0.77[a]",
    "[1:a]atrim=start=10:end=101,asetpts=PTS-STARTPTS,aresample=48000,volume=0.87[b]",
    "[2:a]atrim=end=91,asetpts=PTS-STARTPTS,aresample=48000[c]",
    "[a][b]acrossfade=d=2:c1=qsin:c2=qsin[ab]",
    "[ab][c]acrossfade=d=2:c1=qsin:c2=qsin,afade=t=in:d=0.24,afade=t=out:st=237.5:d=2.5,"
    "loudnorm=I=-14.3:TP=-1.8:LRA=8[mix]",
]
run([
    ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
    *(item for track in tracks for item in ("-i", audio / track)),
    "-filter_complex", ";".join(parts), "-map", "[mix]", "-t", "240", "-ar", "48000", "-ac", "2",
    audio / "film-music.wav",
], check=True)
