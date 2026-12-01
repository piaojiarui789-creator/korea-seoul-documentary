"""Analyze the mixed soundtrack and save its transient accents on the global video clock."""
from pathlib import Path
import json
import os
import tempfile

os.environ.setdefault("NUMBA_CACHE_DIR", str(Path(tempfile.gettempdir()) / "seoul-numba"))
import librosa
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
FPS = 30
HOP = 512

samples, rate = librosa.load(ROOT / "public/audio/film-music.wav", sr=22050, mono=True)
envelope = librosa.onset.onset_strength(y=samples, sr=rate, hop_length=HOP)
times = librosa.onset.onset_detect(onset_envelope=envelope, sr=rate, hop_length=HOP)
segments = [(0, 60), (62, 149), (151, 240)]
analysis = []
pulse_frames = set()
for start, end in segments:
    first = round(start*rate/HOP)
    part = envelope[first:round(end*rate/HOP)]
    tempo, beat = librosa.beat.beat_track(onset_envelope=part, sr=rate, hop_length=HOP)
    pulse_frames.update(round((index+first)*HOP/rate*FPS) for index in beat)
    analysis.append({
        "startSeconds": start, "endSeconds": end, "estimatedPulseBPM": round(float(np.ravel(tempo)[0]), 1),
        "estimatedBeatCount": len(beat),
    })

strong = set()
for start in range(0, 240, 30):
    part = [i for i in times if start <= i*HOP/rate < start+30]
    if part:
        limit = np.quantile(envelope[part], .80)
        strong.update(round(i*HOP/rate*FPS) for i in part if envelope[i] >= limit)
accents = sorted(strong)
sync_candidates = sorted(strong | pulse_frames)
timeline = json.loads((ROOT/"timeline/film.json").read_text())
nodes = [timeline["shots"][i-1]["startFrame"] for i in (3,4,5,7,13,15,18,24,25,31,35,40,44,45)]
targets = []
for target in nodes:
    near = min(sync_candidates, key=lambda frame:abs(frame-target))
    targets.append({"cueFrame":target,"nearbyAudioAccentFrame":near,"offsetFrames":near-target,
                    "visualPulseFrame":near if abs(near-target)<=6 else target})

(ROOT/"timeline/music-beats.json").write_text(
    json.dumps({"fps":FPS,"segments":analysis,"accentFrames":accents,"estimatedBeatFrames":sorted(pulse_frames),"cueAnchors":targets}, indent=2)+"\n")
print(f"{len(accents)} tonal/transient accents · {len(targets)} editorial cue anchors")
