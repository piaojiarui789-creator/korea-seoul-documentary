# 《대한민국은 왜 ‘서울공화국’이 되었을까?》工程说明

本版采用 4:00、1920×1080、30 FPS、7,200 帧，分成八段各 30 秒，保留 45 个主要镜头。韩语画面文稿和英语字幕共同承担叙事。声音是三首授权纯器乐混接成的一条全局轨。制作规则见 [AGENTS.md](AGENTS.md)。

## 从工程继续

1. 在本目录运行 `npm ci`，用 `npm run dev` 打开 Remotion Studio。选择 `FullFilm` 查看成片，`Opening30` 单独查看开场，`Segment01` 至 `Segment08` 按章定位，`Cover01` 至 `Cover03` 查看封面。
2. 编辑 [45 镜头时间轴](timeline/film.json)、[开场韩英语句](script/opening-30.json) 和 [后七段台本](script/film-scenes.json)。数据在 [film-data.json](data/verified/film-data.json) 和 [opening.json](data/verified/opening.json)，地理数据在 [data/geodata](data/geodata)。改字幕后运行 `python3 tools/prepare-film.py` 和 `python3 tools/export-screenplay.py`。前者也会重建音轨。
3. 运行 `npm run lint`。用 `npm run render:film` 导出正片。可在命令后加 `-- --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --chrome-mode=chrome-for-testing` 使用本机 Chrome。
4. 运行 `python3 tools/conform-and-check-opening.py 240` 检查正片规格及响度，再运行 `npm run render:segments` 从连续编码的母版导出八段，每段继承完整音轨的对应区间。用本地动画环境的 Python 运行 `tools/check-picture.py` 与 `tools/check-sound.py`，检验分段首尾帧与器乐母轨。用 `tools/check-temporal.py --report quality-check/temporal.json` 扫描完整母版的孤立闪帧。
5. 可用 `npx remotion still src/index.ts Cover01 renders/covers/capital-share.png --scale=0.666666667` 导出 1280×720 封面。相同方法使用 `Cover02` 和 `Cover03` 导出另两版。

FFmpeg 和 FFprobe 优先从 `FFMPEG`、`FFPROBE` 或 PATH 获取，本机工作区也有 `../动画制作工具/.pixi/envs/default/bin`。librosa 与 OpenCV 使用该目录的 Python。更换音乐后用该环境运行 `tools/analyze-music.py` 生成 `timeline/music-beats.json`，并在重渲染前核对动画与节拍。视频渲染读取本地字体、地图、高程和音轨。

## 工程和发布文件

- `src/Opening.tsx` 与 `src/CityOpening.tsx` 实现开场。 `src/WorldSpace.tsx` 管理连续摄像机和物件变形，`src/StoryTrack.tsx` 管理贯穿八段的时间轴、日期节点和路径匹配。
- `src/Documentary.tsx`、`src/FilmViews.tsx`、`src/Charts.tsx` 管理全局分镜、地理画面和可编辑图表。
- `tools/prepare-atlas.py` 使用 GeoPandas、Shapely 与高程瓦片重建素材。市道 Shapefile 也可用本机 QGIS 检视。
- `public/audio` 保留音乐原件及输出母轨。字体与 OFL 文本在 `public/fonts`。
- [署名及授权](ATTRIBUTION.md)、[韩语发布文案](YOUTUBE-ko.md)、[制作进度](PROGRESS.md)、[发布前审查](quality-check/RELEASE-REVIEW.md) 随工程交付。

## 导出位置

GitHub 版本的正片和分段视频在 [Release](https://github.com/piaojiarui789-creator/korea-seoul-documentary/releases/latest)。将分段 ZIP 解压到本工程目录后，可以使用下表中的相对路径。

| 文件 | 内容 |
| --- | --- |
| [正片 MP4](https://github.com/piaojiarui789-creator/korea-seoul-documentary/releases/latest) | 4:00 正片 |
| [01 开场](renders/segments/01-opening.mp4) | 00:00–00:30 |
| [02 通向首尔](renders/segments/02-the-road-to-seoul.mp4) | 00:30–01:00 |
| [03 首尔与首都圈](renders/segments/03-seoul-and-the-capital-region.mp4) | 01:00–01:30 |
| [04 人口迁移](renders/segments/04-migration.mp4) | 01:30–02:00 |
| [05 机会分布](renders/segments/05-opportunities.mp4) | 02:00–02:30 |
| [06 工资与生活](renders/segments/06-wages-and-daily-life.mp4) | 02:30–03:00 |
| [07 地方城市](renders/segments/07-regional-cities.mp4) | 03:00–03:30 |
| [08 未来与署名](renders/segments/08-alternative-futures.mp4) | 03:30–04:00 |
| [韩语 SRT](script/republic-of-seoul.ko.srt) · [英语 SRT](script/republic-of-seoul.en.srt) · [韩语画面文稿](script/한국어-화면-대본.md) | 字幕和台本 |
| [人口占比版](renders/covers/capital-share.png) · [城市版](renders/covers/seoul-and-capital-region.png) · [历史版](renders/covers/seventy-years.png) | 三张 1280×720 封面 |
