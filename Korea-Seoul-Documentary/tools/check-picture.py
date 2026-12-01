"""Inspect the master and chapter join frames through a separate OpenCV decoder."""
from pathlib import Path
import json
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
master = cv2.VideoCapture(str(ROOT / "renders/final/republic-of-seoul.mp4"))
chapters = json.loads((ROOT/"quality-check/segments.json").read_text())

def picture(stream, at):
    stream.set(cv2.CAP_PROP_POS_FRAMES, at)
    ok, frame = stream.read()
    if not ok:
        raise ValueError(f"Frame {at} could not be decoded")
    return frame

def difference(first, second):
    return round(float(np.mean(cv2.absdiff(first, second))), 3)

comparisons = []
for chapter in chapters:
    standalone = cv2.VideoCapture(str(ROOT / chapter["file"]))
    start, end = (chapter[key] for key in ("startFrame", "endFrameExclusive"))
    assert int(standalone.get(cv2.CAP_PROP_FRAME_COUNT)) == 900
    first = picture(master, start)
    last = picture(master, end - 1)
    differences = [difference(first, picture(standalone, 0)), difference(last, picture(standalone, 899))]
    assert max(differences) < 3.5, (chapter["file"], differences)
    boundary_change = difference(picture(master, start-1), first) if start else None
    comparisons.append({"file":chapter["file"],"masterVsChapterFirstFrameMAE":differences[0],
                        "masterVsChapterLastFrameMAE":differences[1],"masterJoinMAE":boundary_change})
    standalone.release()
master.release()
(ROOT/"quality-check/picture.json").write_text(json.dumps(comparisons,indent=2)+"\n")
print("All eight chapters agree with their exact master frame ranges.")
