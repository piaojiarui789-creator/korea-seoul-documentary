"""Detect isolated corrupt or flashing frames in a delivered MP4."""
from argparse import ArgumentParser
from pathlib import Path
import json

import cv2
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
parser=ArgumentParser(description=__doc__)
parser.add_argument("video",type=Path,nargs="?",default=ROOT/"renders/final/republic-of-seoul.mp4")
parser.add_argument("--start",type=int,default=0)
parser.add_argument("--end",type=int)
parser.add_argument("--report",type=Path)
options=parser.parse_args()

stream=cv2.VideoCapture(str(options.video))
assert stream.isOpened(), options.video
frames=int(stream.get(cv2.CAP_PROP_FRAME_COUNT))
fps=stream.get(cv2.CAP_PROP_FPS)
stop=options.end if options.end is not None else frames
stream.set(cv2.CAP_PROP_POS_FRAMES, options.start)
before=None
previous=None
entered=0
largest=[]
flashes=[]
tiles=[]

def distance(first,second):
    return float(np.mean(cv2.absdiff(first,second)))

for frame in range(options.start,stop):
    ok,picture=stream.read()
    if not ok:
        raise ValueError(f"{options.video} could not decode frame {frame}")
    small=cv2.resize(picture,(240,135),interpolation=cv2.INTER_AREA)
    gray=cv2.cvtColor(small,cv2.COLOR_BGR2GRAY)
    sample=gray[14:92,8:64]
    if sample.std()>13:
        comparison=cv2.matchTemplate(gray[14:92,49:],sample,cv2.TM_CCOEFF_NORMED)
        _,similarity,_,(offset,_)=cv2.minMaxLoc(comparison)
        if similarity>=.84:
            edges=cv2.Laplacian(gray,cv2.CV_32F)
            detail=cv2.matchTemplate(edges[14:92,49:],edges[14:92,8:64],cv2.TM_CCOEFF_NORMED)[0,offset]
            if detail>=.50:
                tiles.append(dict(frame=frame,timeSeconds=round(frame/fps,3),
                                  repeatedRegionSimilarity=round(similarity,4),edgeSimilarity=round(float(detail),4),
                                  pixelShiftAtAuditWidth=offset+41))
    if previous is not None:
        delta=distance(previous,small)
        largest.append((round(delta,3),frame))
        if before is not None and min(delta,entered)>4.0:
            back=distance(before,small)
            if back<.36*min(delta,entered):
                flashes.append(dict(frame=frame-1,timeSeconds=round((frame-1)/fps,3),
                                    entry=round(entered,3),exit=round(delta,3),surroundingDelta=round(back,3)))
        entered=delta
    before,previous=previous,small
stream.release()

result=dict(file=options.video.name, fps=fps, checkedFrames=stop-options.start,
            startFrame=options.start,endFrameExclusive=stop,isolatedFlashes=flashes,possibleRepeatedTiles=tiles,
            largestFrameChanges=[dict(frame=frame,meanRGBChange=change)
                                 for change,frame in sorted(largest,reverse=True)[:12]])
if options.report:
    options.report.write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps(result,indent=2))
if flashes or tiles:
    raise SystemExit(2)
