# 制作工具、素材及授权

## 实际使用

| 工序 | 使用的工具与素材 |
| --- | --- |
| 编制与实现 | ChatGPT · Codex，TypeScript，React，Remotion 4.0.545 |
| 3D 与图形 | Three.js 透视投影、GSAP 缓动与颜色插值、Remotion Paths、Canvas、SVG、D3 scale 和 shape |
| 地理处理 | GeoPandas、Shapely、韩国 SGIS 市道数据、Mapzen Terrain Tiles |
| 音乐与编码 | Scott Buckley 原曲、FFmpeg、FFprobe、librosa |
| 核对和质检 | 韩国官方统计表、官方页面、Python、OpenCV |
| 应用的 Skills | Remotion best practices、Remotion markup、Remotion render、Remotion maps |
| 本地动画资料 | `code-animation-prompts` 的地理、数据、等距与纪录片样例和 `video-claude` 工程方法 |

模型署名使用本次制作环境可确认的 ChatGPT · Codex 名称。Remotion Paths 用于轮廓变形与路线测距，Three.js 摄像机同时投影轨道、列车与其他三维对象。研究使用网页搜索与官方统计原表。地图路径、统计刻度和场景模型保存在工程内。

## 地图、统计与历史

- 韩国国家数据处 SGIS，2025 年第二季度市道边界，并保留原件。 [韩国公共数据门户](https://www.data.go.kr/data/15129688/fileData.do)
- 地形阴影来自 16 片 Terrarium 高程瓦片。上游署名按 Terrain Tiles 各覆盖区域的来源说明继承。 [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) · [上游归属](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)
- 2025 年人口住房普查，2025 年 11 月 1 日。粒子按两组和市道权重示意，市道内点位为可复现的合成采样。 [人口普查](https://www.mods.go.kr/board.es?act=view&bid=203&list_no=446219&mid=a10301020200)
- 历史人口系列来自《한국의 사회동향 2025》表 I-3，国土面积约 12% 来自韩国银行的区域人口迁移研究。 [历史表](https://mods.go.kr/boardDownload.es?bid=12303&list_no=443112&seq=1) · [韩国银行](https://www.bok.or.kr/portal/bbs/P0002353/view.do?menuNo=200433&nttId=10080338)
- 岛屿位置和地名对照韩国外交部资料。 [독도](https://dokdo.mofa.go.kr/kor/introduce/location.jsp) · [동해](https://www.mofa.go.kr/www/wpge/m_3838/contents.do)
- 全片各指标、历史事件和逐项直达链接见 [数据源索引](data/verified/film-data.json)。京釜高速公路和地铁的画面展示连接关系，设施形态均为程序化示意。 [京釜高速](https://www.korea.kr/news/policyNewsView.do?newsId=148696466) · [首尔地铁史料](https://archives.seoul.go.kr/contents/seoulmt1st) · [第一代新城](https://theme.archives.go.kr/next/govpo/detail.do?policySeq=317)

## 音乐

每首音乐均由 Scott Buckley 创作，按 CC BY 4.0 提供。成片使用截取、双秒等功率交叉淡化、增益与首尾包络。对应原件、混音母轨与重音表分别保存在 `public/audio` 和 `timeline/music-beats.json`。节拍为软件估计，片中一部分红色光点强调跟随分析所得节点。 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

- ‘Ascension’ by Scott Buckley – released under CC BY 4.0. [曲目原页](https://www.scottbuckley.com.au/library/ascension/)
- ‘Tears in Rain’ by Scott Buckley – released under CC BY 4.0. [曲目原页](https://www.scottbuckley.com.au/library/tears-in-rain/)
- ‘A Kind of Hope’ by Scott Buckley – released under CC BY 4.0. [曲目原页](https://www.scottbuckley.com.au/library/a-kind-of-hope/)

## 字体

Pretendard 1.3.9、Noto Serif KR 和 Inter 均按 SIL Open Font License 使用，字体和对应许可证已随工程保存。 [Pretendard](https://github.com/orioncactus/pretendard/tree/v1.3.9) · [Noto Serif KR](https://github.com/google/fonts/tree/main/ofl/notoserifkr) · [Inter](https://github.com/google/fonts/tree/main/ofl/inter)
