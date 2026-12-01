"""Generate subtitle exports and music-only preview tracks."""
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
FFMPEG = ROOT.parent / "动画制作工具/.pixi/envs/default/bin/ffmpeg"
CUES = json.loads((ROOT / "script/opening-30.json").read_text())
AUDIO = ROOT / "public/audio"

def stamp(milliseconds):
    seconds, remainder = divmod(milliseconds, 1000)
    minutes, second = divmod(seconds, 60)
    hours, minute = divmod(minutes, 60)
    return f"{hours:02}:{minute:02}:{second:02},{remainder:03}"

for duration in (30,):
    end_ms = duration * 1000
    selected = [cue for cue in CUES if cue["startMs"] < end_ms]
    for language in ("ko", "en"):
        rows = [f"{i}\n{stamp(cue['startMs'])} --> {stamp(min(cue['endMs'], end_ms))}\n{cue[language]}"
                for i, cue in enumerate(selected, 1)]
        (ROOT / f"script/opening-{duration}.{language}.srt").write_text("\n\n".join(rows) + "\n")

    filters = (f"atrim=end={duration},afade=t=in:d=0.25,afade=t=out:st={duration-1.25}:d=1.25,"
               "loudnorm=I=-14:TP=-1.8:LRA=8")
    subprocess.run([
        FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
        "-i", AUDIO / "ascension.mp3", "-af", filters,
        "-ar", "48000", "-ac", "2", "-t", str(duration),
        AUDIO / f"opening-{duration}-music.wav",
    ], check=True)
