# Make a data documentary with code

[简体中文](tutorial.zh-CN.md) · [한국어](tutorial.ko.md)

Learn to source data, animate maps and charts, and validate a finished export using the four-minute *Republic of Seoul* project. The film uses Korean and English subtitles and a licensed instrumental soundtrack.

## 1. Set up the project

You need access to the private repository, a Node.js version supported by `package.json`, npm, and Chrome or Remotion's Chromium. On an Apple Silicon Mac, the included Pixi environment provides FFmpeg, OpenCV, librosa, and GeoPandas.

```bash
git clone https://github.com/piaojiarui789-creator/korea-seoul-documentary.git
cd korea-seoul-documentary
(cd '动画制作工具' && pixi install)
export PATH="$PWD/动画制作工具/.pixi/envs/default/bin:$PATH"
cd Korea-Seoul-Documentary
npm ci
npm run lint
npm run dev
```

Open `FullFilm` to preview the feature or `Opening30` to inspect the introduction. On other platforms, install FFmpeg, FFprobe, and the needed Python libraries locally and put them on PATH. [Pixi installation](https://pixi.sh/latest/installation/) · [Tool configuration](../动画制作工具/pixi.toml)

## 2. Update the sources and captions

Put checked data and source links in `data/verified/film-data.json`. Keep shot order and frame ranges in `timeline/film.json`. After editing `script/opening-30.json` or `script/film-scenes.json`, regenerate the captions and audio master.

```bash
python3 tools/prepare-film.py
python3 tools/export-screenplay.py
```

Keep the year, geographic scope, and definition visible for each statistic. Census population, resident registration, net migration, and projections each have their own definitions. Map outlines and city anchors share the SGIS projection. [Sources and licenses](../Korea-Seoul-Documentary/ATTRIBUTION.md) · [Atlas preparation](../Korea-Seoul-Documentary/tools/prepare-atlas.py)

## 3. Edit the continuous animation

Adjust cameras and three-dimensional scenes in `src/WorldSpace.tsx`. Edit chapter timing and path transitions in `src/StoryTrack.tsx`. Charts and maps live in `src/FilmViews.tsx` and `src/Charts.tsx`. Preview the transition from new-town buildings to population curves around **01:00**. At **01:33**, check that the Busan migration paths meet the city markers. After replacing the instrumental music, run `python3 tools/analyze-music.py` to refresh the beat map. [Visual design](../Korea-Seoul-Documentary/DESIGN.md)

## 4. Render and validate

```bash
npm run render:film
python3 tools/conform-and-check-opening.py 240
python3 tools/check-temporal.py --report quality-check/temporal.json
npm run render:segments
python3 tools/check-picture.py
python3 tools/check-sound.py
```

Check all 7,200 frame timestamps, isolated flashes, repeated tiles, and the final soundtrack. Compare each chapter's first and last frames against the master. The review records the status of technical checks, source verification, and independent native-language review. [Release review](../Korea-Seoul-Documentary/quality-check/RELEASE-REVIEW.md)

## 5. Restore the video deliverables

Download the feature and `video-deliverables.zip` from the release. Save the feature to `Korea-Seoul-Documentary/renders/final/` and extract the ZIP into `Korea-Seoul-Documentary/`. The archive restores the chapters, cover images, preview, and subtitle files. Use `SHA256SUMS.txt` to check integrity. [Download the release](https://github.com/piaojiarui789-creator/korea-seoul-documentary/releases/latest)
