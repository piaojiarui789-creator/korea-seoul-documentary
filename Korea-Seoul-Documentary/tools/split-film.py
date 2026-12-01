"""Export frame-accurate standalone chapters from the rendered master."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import os
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
TOOL_BIN = ROOT.parent / "动画制作工具/.pixi/envs/default/bin"

def binary(name):
    return os.environ.get(name.upper()) or shutil.which(name) or str(TOOL_BIN / name)

NAMES = [
    "01-opening", "02-the-road-to-seoul", "03-seoul-and-the-capital-region", "04-migration",
    "05-opportunities", "06-wages-and-daily-life", "07-regional-cities", "08-alternative-futures",
]
MASTER = ROOT / "renders/final/republic-of-seoul.mp4"
OUTPUT = ROOT / "renders/segments"
OUTPUT.mkdir(parents=True, exist_ok=True)

def export_chapter(chapter):
    video = OUTPUT / (NAMES[chapter] + ".mp4")
    with tempfile.TemporaryDirectory(dir=OUTPUT) as temp:
        work = Path(temp) / video.name
        subprocess.run([
            binary("ffmpeg"), "-hide_banner", "-loglevel", "error", "-y",
            "-ss", str(chapter*30), "-i", MASTER, "-t", "30", "-map", "0:v:0", "-map", "0:a:0",
            "-c:v", "libx264", "-threads", "4", "-crf", "16", "-preset", "fast", "-pix_fmt", "yuv420p",
            "-colorspace", "bt709", "-color_trc", "bt709", "-color_primaries", "bt709",
            "-c:a", "aac", "-ar", "48000", "-b:a", "192k", "-movflags", "+faststart", work,
        ], check=True)
        probe = json.loads(subprocess.run([
            binary("ffprobe"), "-v", "error", "-show_streams", "-show_format", "-of", "json", work,
        ], capture_output=True, text=True, check=True).stdout)
        v, a = probe["streams"]
        assert float(probe["format"]["duration"]) == 30
        assert v["nb_frames"] == "900" and v["duration"] == "30.000000" and a["duration"] == "30.000000"
        assert (v["codec_name"], v["width"], v["height"], v["r_frame_rate"], v["color_space"]) == (
            "h264", 1920, 1080, "30/1", "bt709")
        assert (a["codec_name"], a["sample_rate"], a["channels"]) == ("aac", "48000", 2)
        work.replace(video)
    return dict(file=video.relative_to(ROOT).as_posix(), startFrame=chapter*900,
                endFrameExclusive=(chapter+1)*900, frames=900, durationSeconds=30)

with ThreadPoolExecutor(max_workers=2) as workers:
    index = list(workers.map(export_chapter, range(8)))
(ROOT / "quality-check/segments.json").write_text(json.dumps(index, indent=2) + "\n")
for item in index:
    print(item["file"], flush=True)
