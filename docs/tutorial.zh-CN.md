# 用代码制作数据纪录片

[English](tutorial.en.md) · [한국어](tutorial.ko.md)

用《首尔共和国》的 4 分钟工程练习资料整理、地图与图表设计、连续动画和逐帧验收。正片使用韩语与英语字幕，以及授权器乐。

## 1. 搭建环境

克隆私有仓库需要该仓库的访问权限。使用符合 `package.json` 要求的 Node.js 和 npm。视频构建需要 Chrome 或 Remotion 提供的 Chromium。Apple Silicon Mac 上可用 Pixi 复现随库附带的 FFmpeg、OpenCV、librosa 和 GeoPandas 环境。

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

选择 `FullFilm` 预览全片，选择 `Opening30` 看开场。其他平台可安装自己的 FFmpeg、FFprobe 和所需 Python 库，通过 PATH 使用。 [Pixi 安装文档](https://pixi.sh/latest/installation/) · [工具配置](../动画制作工具/pixi.toml)

## 2. 更新资料和字幕

在 `data/verified/film-data.json` 更新核验过的数据和来源，在 `timeline/film.json` 管理镜头顺序与帧数。修改 `script/opening-30.json` 或 `script/film-scenes.json` 后重建字幕与母带。

```bash
python3 tools/prepare-film.py
python3 tools/export-screenplay.py
```

画面注明指标年份、范围和统计口径。人口普查、登记人口和净迁移各有定义，预测也须标明推计情景。地图路径与城市点共用 SGIS 投影。 [统计与授权](../Korea-Seoul-Documentary/ATTRIBUTION.md) · [地理重建脚本](../Korea-Seoul-Documentary/tools/prepare-atlas.py)

## 3. 修改连续动画

在 `src/WorldSpace.tsx` 调整摄像机和三维场景，在 `src/StoryTrack.tsx` 调整章节时间线和路径过渡。图表与地图位于 `src/FilmViews.tsx` 和 `src/Charts.tsx`。先预览新城轮廓转成人口曲线的 **01:00** 附近，再看 **01:33** 的釜山迁移线，检查它是否与城市标记共用坐标。换音乐后可运行 `python3 tools/analyze-music.py` 更新节拍表。 [视觉设计说明](../Korea-Seoul-Documentary/DESIGN.md)

## 4. 渲染和验收

```bash
npm run render:film
python3 tools/conform-and-check-opening.py 240
python3 tools/check-temporal.py --report quality-check/temporal.json
npm run render:segments
python3 tools/check-picture.py
python3 tools/check-sound.py
```

检查 7,200 帧的时间戳、孤立闪帧、重复图块和正式音轨。八段首尾帧与连续母版核对。技术检查、资料核验和独立母语终审的状态写在审查报告。 [发布前审查](../Korea-Seoul-Documentary/quality-check/RELEASE-REVIEW.md)

## 5. 取回交付文件

从 Release 下载正片和 `video-deliverables.zip`。将正片存入 `Korea-Seoul-Documentary/renders/final/`，将分段 ZIP 解压到 `Korea-Seoul-Documentary/`，即可恢复工程中对应的分段、封面、预览和独立字幕路径。 `SHA256SUMS.txt` 提供完整性校验。 [下载 Release](https://github.com/piaojiarui789-creator/korea-seoul-documentary/releases/latest)
