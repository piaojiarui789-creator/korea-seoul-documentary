"""Conform the export to the picture duration and audit the audio, picture, and timeline."""
from argparse import ArgumentParser
from fractions import Fraction
from pathlib import Path
import json
import os
import shutil
import re
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
ff = root.parent / "动画制作工具/.pixi/envs/default/bin"
def binary(name):
    return os.environ.get(name.upper()) or shutil.which(name) or ff / name

parser = ArgumentParser(description=__doc__)
parser.add_argument("seconds", nargs="?", type=int, choices=(30, 240), default=30)
parser.add_argument("--video", type=Path)
args = parser.parse_args()
duration = args.seconds
video = args.video or root / ("renders/previews/opening-30s.mp4" if duration == 30 else "renders/final/republic-of-seoul.mp4")
mix = root / ("public/audio/opening-30-music.wav" if duration == 30 else "public/audio/film-music.wav")

def probe(file):
    result = subprocess.run([binary("ffprobe"), "-v", "error", "-show_streams",
                             "-show_format", "-of", "json", file],
                            text=True, capture_output=True, check=True)
    return json.loads(result.stdout)

def encode_audio_if_needed():
    original = probe(video)
    if float(original["format"]["duration"]) == duration and all(
        float(stream["duration"]) == duration for stream in original["streams"]
        if stream["codec_type"] in ("audio","video")
    ):
        return
    with tempfile.TemporaryDirectory(dir=video.parent) as place:
        conform = Path(place) / video.name
        subprocess.run([
            binary("ffmpeg"), "-v", "error", "-i", video, "-i", mix,
            "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", str(duration),
            "-movflags", "+faststart", conform,
        ], check=True)
        assert float(probe(conform)["format"]["duration"]) == duration
        conform.replace(video)

encode_audio_if_needed()

container = probe(video)
picture, sound = [stream for stream in container["streams"] if stream["codec_type"] in ("video", "audio")]
assert (picture["codec_name"], picture["width"], picture["height"]) == ("h264", 1920, 1080)
assert picture["r_frame_rate"] == "30/1" and picture["avg_frame_rate"] == "30/1"
assert int(picture["nb_frames"]) == duration * 30 and float(picture["duration"]) == duration
assert (sound["codec_name"], int(sound["sample_rate"]), sound["channels"]) == ("aac", 48000, 2)
assert float(sound["duration"]) == duration
assert picture["color_space"] == "bt709"
packets = json.loads(subprocess.run([
    binary("ffprobe"), "-v", "error", "-select_streams", "v:0",
    "-show_entries", "packet=pts", "-of", "json", video,
], capture_output=True, text=True, check=True).stdout)["packets"]
timestamps = sorted(int(packet["pts"]) for packet in packets)
step = 1 / (Fraction(picture["time_base"]) * 30)
assert len(timestamps) == duration * 30
assert all(abs(pts - index*step) <= 1 for index, pts in enumerate(timestamps))


audit = subprocess.run([
    binary("ffmpeg"), "-hide_banner", "-xerror", "-err_detect", "explode", "-i", video, "-vf", "blackdetect=d=0.020:pic_th=0.98:pix_th=0.08",
    "-af", "ebur128=peak=true", "-f", "null", "-",
], capture_output=True, text=True, check=True).stderr
blacks = re.findall(r"black_start:([0-9.]+) black_end:([0-9.]+)", audit)
assert not blacks
loudness = float(re.findall(r"I:\s*(-?[0-9.]+) LUFS", audit)[-1])
peak = float(re.findall(r"Peak:\s*(-?[0-9.]+) dBFS", audit)[-1])
assert -15 <= loudness <= -13 and peak <= -1.4

data = json.loads((root / "data/geodata/opening-map.json").read_text())
assert len(data["regions"]) == 17
assert len(data["dots"]) == 2591 and sum(dot[2] for dot in data["dots"]) == 1319
assert {place["name"] for place in data["labels"]}.issuperset({"제주도", "울릉도", "독도"})
all_cues = json.loads((root / ("script/opening-30.json" if duration == 30 else "script/film-cues.json")).read_text())
cues = [cue for cue in all_cues if cue["startMs"] < duration * 1000]
assert cues[0]["startMs"] == 0 and cues[-1]["endMs"] <= duration * 1000
assert all(a["endMs"] <= b["startMs"] for a, b in zip(cues, cues[1:]))
timeline = json.loads((root / "timeline/film.json").read_text())["shots"]
assert len(timeline) == 45 and timeline[-1]["endFrameExclusive"] == 7200
assert all(a["endFrameExclusive"] == b["startFrame"] for a, b in zip(timeline, timeline[1:]))

report = dict(width=1920, height=1080, fps=30, frames=duration * 30, durationSeconds=duration,
              videoCodec="h264", colorSpace="bt709", audioCodec="aac", sampleRate=48000,
              audioChannels=2, soundtrack="instrumental music only", blackIntervals=blacks, integratedLUFS=loudness, truePeakDBTP=peak,
              captionPairs=len(cues), continuousFrameTimestamps=True, mapRegions=17, populationDots=2591, capitalDots=1319,
              storyboardShots=len(timeline))
(root / ("quality-check/opening-30.json" if duration == 30 else "quality-check/master.json")).write_text(json.dumps(report, indent=2) + "\n")
print(json.dumps(report, indent=2))
