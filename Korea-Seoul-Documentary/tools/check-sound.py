"""Compare the soundtrack delivered in each MP4 with the continuous instrumental mix."""
from pathlib import Path
from subprocess import check_output
import json
import os
import shutil
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
FFMPEG = os.environ.get("FFMPEG") or shutil.which("ffmpeg") or ROOT.parent/"动画制作工具/.pixi/envs/default/bin/ffmpeg"
RATE = 8000

def pcm(path):
    data = check_output([FFMPEG,"-v","error","-i",path,"-map","0:a:0","-f","f32le","-ac","1","-ar",str(RATE),"-"])
    return np.frombuffer(data,np.float32)

def audit(path, expected):
    actual = pcm(path)[:len(expected)]
    assert len(actual) == len(expected), path
    correlation = float(np.corrcoef(expected, actual)[0,1])
    assert correlation > .995, (path, correlation)
    return {"file":path.relative_to(ROOT).as_posix(),"seconds":len(expected)/RATE,
            "pearsonCorrelationToInstrumentalMix":round(correlation,7)}

reference = pcm(ROOT / "public/audio/film-music.wav")
assert len(reference) == 240*RATE
chapters = json.loads((ROOT/"quality-check/segments.json").read_text())
results = [audit(ROOT/"renders/final/republic-of-seoul.mp4", reference)]
for index, chapter in enumerate(chapters):
    results.append(audit(ROOT/chapter["file"], reference[index*30*RATE:(index+1)*30*RATE]))
(ROOT/"quality-check/sound.json").write_text(json.dumps(results,indent=2)+"\n")
print("The master and all eight chapters match the instrumental music mix.")
