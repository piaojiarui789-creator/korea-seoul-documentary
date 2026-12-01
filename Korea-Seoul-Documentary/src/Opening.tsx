import {useEffect, useLayoutEffect, useRef} from "react";
import {
  AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame,
  useDelayRender, useVideoConfig,
} from "remotion";
import copy from "../script/opening-30.json";
import {CityOpening} from "./CityOpening";
import facts from "../data/verified/opening.json";
import map from "../data/geodata/opening-map.json";
import "./opening.css";

const red = "#D75A49";
const blue = "#628AA3";
const ink = "#0B1422";
const seoul = map.labels.find((label) => label.name === "서울")!;
const busan = map.labels.find((label) => label.name === "부산")!;
const show = (time: number, from: number, to: number) =>
  interpolate(time, [from, to], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 0.75, 0.25, 1),
  });
const between = (a: number, b: number, progress: number) => a + (b - a) * progress;

export function Typography() {
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const handle = useRef<number | null>(null);
  if (handle.current === null) handle.current = delayRender("Opening typefaces");
  useEffect(() => {
    Promise.all([
      document.fonts.load("550 40px Pretendard", "수도권 인구"),
      document.fonts.load("700 80px NotoSerifKR", "서울공화국"),
      document.fonts.load("600 26px Inter", "South Korea"),
    ]).then(() => continueRender(handle.current!)).catch(cancelRender);
  }, [cancelRender, continueRender]);
  return <style>{`
    @font-face{font-family:Pretendard;src:url(${staticFile("fonts/PretendardVariable.woff2")});font-weight:100 900;font-display:block}
    @font-face{font-family:NotoSerifKR;src:url(${staticFile("fonts/NotoSerifKR.ttf")});font-weight:200 900;font-display:block}
    @font-face{font-family:Inter;src:url(${staticFile("fonts/Inter.ttf")});font-weight:100 900;font-display:block}
  `}</style>;
}

function Population({time, history}: {time: number; history: number}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, map.width, map.height);
    if (time < 4.9 || history >= 1) return;
    const tile = show(time, 9.9, 11.2);
    const threshold = show(time, 6.9, 8.0);
    let outsideIndex = 0;
    let capitalIndex = 0;
    for (const dot of map.dots) {
      const isCapital = dot[2] === 1;
      const index = isCapital ? capitalIndex++ : outsideIndex++;
      const column = Math.floor(index / 16);
      const row = index % 16;
      const targetX = 101 + column * 5.0 + (isCapital ? 0 : 430);
      const targetY = 387 + row * 8.2;
      const born = show(time, 4.9 + dot[3] * 1.5, 5.4 + dot[3] * 1.5);
      const size = between(isCapital ? 3.1 : 2.55, 3.05, tile);
      const x = between(dot[0], targetX, tile);
      const y = between(dot[1], targetY, tile);
      context.globalAlpha = born * (1 - history) * (isCapital ? 0.86 : 0.8);
      context.fillStyle = isCapital && threshold > dot[3] ? "#ffad92" : "#afd2e7";
      context.beginPath();
      context.arc(x, y, size / 2, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }, [time, history]);
  return <canvas className="population-canvas" ref={canvas} width={map.width} height={map.height}/>;
}

function Atlas({time}: {time: number}) {
  const opening = show(time, 2.0, 5.2);
  const separation = show(time, 9.9, 11.2);
  const history = show(time, 17.4, 18.8);
  const boundary = show(time, 3.6, 5.4);
  const highlight = show(time, 7.1, 8.2);
  const labels = show(time, 4.25, 5.45) * (1 - separation);
  const mapOpacity = show(time, 2, 4.0);
  const left = between(960 - seoul.x, 830, opening);
  const top = between(790 - seoul.y, 10, opening);
  const scale = between(5.9, 1, opening);
  // Pivot the perspective move around the same real map anchor throughout the reveal.
  const pitch = between(58, 0, opening);
  const roadReveal = show(time, 26.2, 28.1);
  const historicLight = show(time, 20.3, 23.3) * (1 - roadReveal);
  const longitudeGrid = map.grid.lon;
  const latitudeGrid = map.grid.lat;

  return <div className="map-camera" style={{opacity: mapOpacity}}>
    <div className="map-plane" style={{
      left, top, width: map.width, height: map.height,
      transformOrigin: `${seoul.x}px ${seoul.y}px`,
      transform: `perspective(1550px) rotateX(${pitch}deg) rotateZ(${between(-17, 0, opening)}deg) scale(${scale})`,
    }}>
      <svg className="atlas-grid" width={map.width} height={map.height} aria-hidden>
        {longitudeGrid.map(({at, text}) => <g key={text}>
          <path d={`M ${at} 66 V 853`}/>
          <text x={at + 7} y={95}>{text}</text>
        </g>)}
        {latitudeGrid.map(({at, text}) => <g key={text}>
          <path d={`M 64 ${at} H 976`}/>
          <text x={968} y={at - 8} textAnchor="end">{text}</text>
        </g>)}
      </svg>
      <div className="relief" style={{opacity: between(1, .18, separation * (1 - history))}}>
        <svg className="coast-depth" width={map.width} height={map.height} aria-hidden>
          {[12, 8, 4].map((offset) => <path key={offset} d={map.coast}
            transform={`translate(0 ${offset})`} fill="#111e2d" fillRule="evenodd"/>)}
        </svg>
        <Img className="relief-image" src={staticFile("images/korea-relief.webp")}
          style={{filter: `brightness(${1 - show(time, 5.8, 7.7) * .27 * (1 - history)}) sepia(${history * 0.65}) saturate(${1 - history * 0.46})`}}/>
        <svg className="boundaries" width={map.width} height={map.height} aria-hidden
          style={{opacity: boundary}}>
          {map.regions.map((region) => <path key={region.name} d={region.path}
            fill={region.capital ? red : "none"} fillOpacity={highlight * (1 - history) * 0.47 + historicLight * .25}
            fillRule="evenodd" stroke={region.capital && time > 11 ? "#ffb198" : "#c8d2bf"}
            strokeWidth={region.capital ? 1.7 : .95} strokeOpacity={.67 - history * .18}/>)}
        </svg>
      </div>
      <Population time={time} history={history}/>
      <div className="atlas-labels" style={{opacity: Math.max(labels, history * .96)}}>
        {map.labels.map(({name, x, y, dx, dy}) => <div key={name} className="place"
          style={{left: x, top: y}}>
          <span className={name === "서울" ? "seoul-point" : "place-point"}/>
          <span className="place-name" style={{left: dx, top: dy}}>{name}</span>
        </div>)}
        <span className="sea">동해</span>
      </div>
      {roadReveal > 0 && <svg className="connection-axis" width={map.width} height={map.height} aria-hidden>
        <defs><clipPath id="connection-reveal">
          <rect x={0} y={0} width={map.width} height={between(seoul.y, busan.y + 24, roadReveal)}/>
        </clipPath></defs>
        <g clipPath="url(#connection-reveal)">
          <path d={`M ${seoul.x} ${seoul.y} Q ${seoul.x-16} ${busan.y-92} ${busan.x} ${busan.y}`}
            fill="none" stroke="#091421" strokeWidth={10} strokeLinecap="round"/>
          <path d={`M ${seoul.x} ${seoul.y} Q ${seoul.x-16} ${busan.y-92} ${busan.x} ${busan.y}`}
            fill="none" stroke="#f3ca8f" strokeWidth={4} strokeDasharray="8 10" strokeLinecap="round"/>
          <circle cx={seoul.x} cy={seoul.y} r={8} fill="#d75a49" stroke="#f7d5a4" strokeWidth={2}/>
          <circle cx={busan.x} cy={busan.y} r={8} fill="#d75a49" stroke="#f7d5a4" strokeWidth={2}/>
        </g>
      </svg>}
    </div>
    <div className="map-note" style={{opacity:show(time, 5.3, 6.6) * (1-separation)}}>
      점 1개 ≈ 2만 명 · 시·도 내 위치는 예시
      <span>대한민국 통계 범위 · 경계 SGIS · 지형 Mapzen Terrain Tiles</span>
    </div>
  </div>;
}

function Comparison({time}: {time: number}) {
  const reveal = show(time, 10.6, 11.4);
  return <div className="comparison" style={{opacity: reveal * (1 - show(time, 17, 18.1))}}>
    <div className="compare-labels">
      <span><i style={{background:red}}/>수도권 <strong>약 2,638만 명</strong></span>
      <span><i style={{background:blue}}/>비수도권 <strong>약 2,544만 명</strong></span>
    </div>
    <div className="compare-pop-note">점 1개 ≈ 2만 명 · 반올림한 인구 기준</div>
    <div className="land-line">
      <div>국토 면적에서 수도권이 차지하는 비중</div>
      <div className="land-track">
        <span style={{width:`${facts.land.capitalShareApproxPercent * reveal}%`}}/>
      </div>
      <div className="land-scale"><span>약 12%</span><span>100%</span></div>
    </div>
  </div>;
}

function Editorial({time}: {time: number}) {
  const history = show(time, 17.4, 18.8);
  const compare = show(time, 9.9, 11.2);
  const ratio = show(time, 7.1, 7.8);
  return <>
    <div className="opening-title" style={{opacity:show(time, 2.85, 3.75) * (1 - show(time, 4.45, 5.1)),
      translate:`0 ${between(28, 0, show(time, 2.85, 3.75))}px`}}>
      <div className="overline">인구로 보는 대한민국</div>
      <h1>대한민국은 왜<br/>‘서울공화국’이<br/>되었을까?</h1>
    </div>
    <div className="census-tag" style={{opacity:show(time, 6.5, 7.5) * (1-history)}}>
      <span/>2025년 11월 1일 · 인구주택총조사
    </div>
    <div className="metric metric-total" style={{opacity:show(time, 4.97, 5.62) * (1 - show(time, 7.03, 7.72))}}>
      <div className="description">대한민국 인구</div>
      <div className="big total-number">5,182<span>만 명</span></div>
    </div>
    <div className="metric" style={{opacity:ratio * (1-history), translate:`0 ${between(28, 0, ratio)}px`}}>
      <div className="description">전국 인구 중 수도권 비중</div>
      <div className="big capital-number">{facts.census.capitalSharePercent.toFixed(1)}<span>%</span></div>
      <div className="metric-detail" style={{opacity:1-compare}}>약 2,638만 명 <b>·</b> 서울 <b>·</b> 인천 <b>·</b> 경기도</div>
      <div className="metric-detail" style={{opacity:compare}}>국토 면적의 약 <strong>{facts.land.capitalShareApproxPercent}%</strong></div>
    </div>
    <div className="source" style={{opacity:show(time, 6.6, 7.3) * (1-history)}}>
      <span>인구 국가데이터처 「2025 인구주택총조사」</span>
      <span style={{opacity:compare}}>면적 한국은행 「지역간 인구이동과 지역경제」</span>
    </div>
    {time >= 17.9 && <HistoricalComparison time={time}/>}
    <div className="historic-boundary-note" style={{opacity:history}}>
      현재 행정구역은 위치 안내용 <span>·</span> SGIS
    </div>
  </>;
}

function HistoricalComparison({time}: {time: number}) {
  const initial = facts.historical;
  const next = initial.nextObservation;
  const change = (next.capitalSharePercent - initial.capitalSharePercent).toFixed(1);
  const visible = show(time, 18.2, 19.15);
  const secondObservation = show(time, 22.2, 23.1);
  const city = show(time, 22.9, 23.65);
  const route = show(time, 27.05, 27.9);
  const dismissHistory = show(time, 26.2, 27.05);
  const date = new Date(`${facts.expressway.openingISODate}T00:00:00Z`);
  const dateText = `${date.getUTCFullYear()}년 ${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일`;

  return <>
    <div className="historical-comparison" style={{opacity:visible*(1-dismissHistory),translate:`0 ${between(0,-20,dismissHistory)}px`}}>
      <div className="overline">인구주택총조사 · 역사 자료</div>
      <h2>수도권 인구 비중의 변화</h2>
      <div className="historical-axis" aria-hidden><span>0%</span><span>10%</span><span>20%</span><span>30%</span></div>
      <div className="historical-bars">
        <div className="historical-row">
          <span>{initial.year}년</span>
          <div className="historical-track">
            <i style={{width:`${initial.capitalSharePercent / 30 * 100 * visible}%`}}/>
          </div>
          <strong>{initial.capitalSharePercent.toFixed(1)}%</strong>
        </div>
        <div className="historical-row" style={{opacity:secondObservation}}>
          <span>{next.year}년</span>
          <div className="historical-track">
            <i className="historical-next" style={{width:`${next.capitalSharePercent / 30 * 100 * secondObservation}%`}}/>
          </div>
          <strong>{next.capitalSharePercent.toFixed(1)}%</strong>
        </div>
      </div>
      <p className="historical-change" style={{opacity:show(time, 22.8, 23.5)}}>11년 사이 <strong>+{change}%p</strong></p>
      <p className="historical-seoul" style={{opacity:city}}>
        <span>전국 인구 중 <b>서울시</b> 비중</span>
        <strong>{initial.seoulSharePercent.toFixed(1)}% → {next.seoulSharePercent.toFixed(1)}%</strong>
      </p>
      <div className="historic-source">국가데이터처 「한국의 사회동향 2025」 표 I-3</div>
    </div>
    <div className="road-intro" style={{opacity:route, translate:`0 ${between(21, 0, route)}px`}}>
      <div className="overline">서울–부산 연결축 · 개념도</div>
      <h2>경부고속도로</h2>
      <p>{dateText} <strong>전 구간 개통</strong></p>
      <div className="historic-source">국토해양부 자료 · 대한민국 정책브리핑</div>
    </div>
  </>;
}

export function Opening({music = true}: {music?: boolean}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const time = frame / fps;
  const cityOpacity = 1 - show(time, 2.0, 4.15);
  const opening = show(time, 2.0, 5.2);
  const anchor = {x: between(960, 830 + seoul.x, opening), y: between(790, 10 + seoul.y, opening)};
  const cue = copy.find(({startMs, endMs}) => time * 1000 >= startMs && time * 1000 < endMs);

  return <AbsoluteFill className="opening">
    <Typography/>
    <AbsoluteFill style={{background:ink}}/>
    <AbsoluteFill className="ocean" style={{opacity:show(time, 1.8, 4.35)}}/>
    <Atlas time={time}/>
    <Comparison time={time}/>
    {cityOpacity > 0 && <CityOpening time={time} opacity={cityOpacity} anchor={anchor}/>}
    {time < 5.45 && <span className="atlas-origin city-anchor" style={{
      left:anchor.x, top:anchor.y, opacity:1 - show(time, 4.45, 5.45),
      scale:String(1 + Math.sin(time * 4.8) * .12),
    }}/>}
    <Editorial time={time}/>
    <div className="subtitle-vignette"/>
    {cue && <div className="caption" lang="ko">
      <div className="caption-ko">{cue.ko}</div>
      <div className="caption-en" lang="en">{cue.en}</div>
    </div>}
    {music && <Audio src={staticFile("audio/opening-30-music.wav")}/>}
  </AbsoluteFill>;
}
