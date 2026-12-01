"""Convert the supplied shot table into frame-accurate production planning data."""
import json
import re
import sys
from pathlib import Path

source = Path(sys.argv[1]).read_text()
shots = source[source.index("# 11｜"):source.index("# 12｜")]
rows = re.findall(r"^\| (\d\d:\d\d)[–-](\d\d:\d\d) \| ([^|]+)\| ([^|]+)\|", shots, re.M)

def frame(time):
    minute, second = map(int, time.split(":"))
    return (minute * 60 + second) * 30

records = [
    dict(shot=index, segment=frame(start)//1800 + 1, startFrame=frame(start),
         endFrameExclusive=frame(end), brief=visual.strip(),
         transition=transition.strip())
    for index, (start, end, visual, transition) in enumerate(rows, 1)
]
assert len(records) == 45
assert records[-1]["endFrameExclusive"] == 14400
assert all(first["endFrameExclusive"] == second["startFrame"] for first, second in zip(records, records[1:]))
output = Path("timeline/film.json")
output.write_text(json.dumps({"fps":30,"width":1920,"height":1080,
                              "status":"Storyboard. Opening preview has its own timing.",
                              "shots":records}, indent=2, ensure_ascii=False) + "\n")
