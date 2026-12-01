import {getLength, getPointAtLength, interpolatePath} from "@remotion/paths";
import {scaleLinear} from "d3-scale";
import {line} from "d3-shape";
import timeline from "../timeline/film.json";
import data from "../data/verified/film-data.json";
import map from "../data/geodata/opening-map.json";
import accents from "../timeline/music-beats.json";
import {ramp, mix} from "./WorldSpace";

const chapters = ["인구 집중","교통과 신도시","서울과 수도권","국내 이동","일자리와 산업","생활 여건","지역의 변화","미래의 선택"];
const years:Record<number,string> = {
  3:"2025",4:"2025",5:"1955",6:"1966",7:"1970",8:"1974",9:"1975",10:"1985",11:"1988",12:"1989–1996",
  13:"1995–2005",14:"2015",15:"2019",16:"2024–2025",17:"2016–2025",18:"2025",19:"1970–2017",20:"2010–2025",
  21:"2015–2024",22:"2025",23:"2025",24:"2025",25:"1985–2024",26:"2024",27:"2025",28:"2021–2025",
  29:"2022",30:"2020",31:"2014–2025",32:"2025",33:"2022",34:"2010–2025",35:"2016–2025",36:"2020–2024",
  37:"2020–2023",38:"2024–2025",39:"2021 · 2026",40:"2052 추계",41:"2012–2025",42:"2025",
};
type Point = readonly [number,number];
const axis = line<Point>().x(v=>v[0]).y(v=>v[1]);
const path = (points:readonly Point[])=>axis(points)!;
const at = (name:string)=>{
  const position=map.labels.find(place=>place.name===name)!;
  return [830+position.x,10+position.y] as const;
};
const [sx,sy]=at("서울");
const [bx,by]=at("부산");
const rail=`M570 783 C 790 681 933 630 1242 580 Q 1516 526 1730 520`;
const roofs=path([[248,708],[350,708],[350,649],[490,649],[490,585],[629,585],[629,530],[745,530]]);
const twinRoof=path([[248,754],[312,754],[312,707],[440,707],[440,670],[590,670],[590,620],[745,620]]);
const blocks=path([[922,488],[1160,488],[1160,547],[1430,547],[1430,613],[1760,613]]);
const flat=path([[935,650],[1175,650],[1530,650],[1780,650]]);
const homes=path([[618,701],[780,701],[780,589],[1019,589],[1019,674],[1310,674],[1310,610],[1660,610]]);
const harbor=path([[460,714],[745,714],[889,735],[1249,735],[1411,608],[1630,608]]);
const pullback=`M${bx} ${by} Q 1350 675 1090 672 Q 844 680 711 719`;
const route=`M${bx} ${by} Q ${bx-180} ${by-195} ${sx} ${sy}`;
const railLoop=`M874 640 C1080 655 1499 633 1645 564 C1785 487 1558 419 1334 481 C1052 552 961 603 874 640`;
const charts={
  share: [1,2].map(i=>{
    const x=scaleLinear().domain([1955,2025]).range([661,1747]);
    const y=scaleLinear().domain([0,60]).range([743,311]);
    return path(data.populationShare.map(row=>[x(row[0]),y(row[i])]));
  }),
  migration: path(data.migration.map(([year,count])=>[
    scaleLinear().domain([1970,2025]).range([928,1780])(year),
    scaleLinear().domain([-40000,650000]).range([670,300])(count),
  ])),
  housing: path(data.housingPIR.map(([year,pir])=>[
    scaleLinear().domain([2014,2025]).range([968,1792])(year),
    scaleLinear().domain([5,11]).range([620,290])(pir),
  ])),
};
const arrangements:Record<number,readonly (readonly [string,string])[]> = {
  8:[[route,rail]],
  9:[[rail,blocks]],
  10:[[blocks,charts.share[0]]],
  11:[[charts.share[0],railLoop]],
  12:[[railLoop,roofs]],
  13:[[roofs,charts.share[0]],[twinRoof,charts.share[1]]],
  17:[[charts.share[0],blocks],[charts.share[1],flat]],
  18:[[blocks,route]],
  19:[[route,charts.migration]],
  20:[[charts.migration,flat]],
  22:[[flat,blocks]],
  24:[[blocks,roofs]],
  25:[[roofs,blocks]],
  28:[[blocks,charts.share[0]]],
  29:[[charts.share[0],homes]],
  30:[[homes,rail]],
  31:[[rail,charts.housing]],
  32:[[charts.housing,homes]],
  35:[[homes,harbor]],
  36:[[harbor,pullback]],
  39:[[charts.share[0],route]],
  40:[[route,flat]],
  41:[[flat,roofs]],
  43:[[blocks,railLoop]],
  44:[[railLoop,rail]],
  45:[[rail,flat]],
};

export function StoryTrack({frame}:{frame:number}) {
  const shot=timeline.shots.find(item=>frame<item.endFrameExclusive)!;
  const start=104, end=1800;
  const x=(index:number)=>mix(start,end,index/8);
  const played=x(8*frame/(timeline.shots[timeline.shots.length-1].endFrameExclusive));
  const active=shot.segment-1;
  const year=years[shot.shot];
  return <svg className="story-track" viewBox="0 0 1920 1080" aria-label="영상 진행과 주요 시기">
    <defs><linearGradient id="chapter-rail-fade"><stop stopColor="#0d1721" stopOpacity=".94"/>
      <stop offset="1" stopColor="#0d1721" stopOpacity=".6"/></linearGradient></defs>
    <rect x="0" y="0" width="1920" height="104" fill="url(#chapter-rail-fade)"/>
    <line x1={start} x2={end} y1="64" y2="64" stroke="#b5c5c3" strokeOpacity=".39"/>
    <line x1={start} x2={played} y1="64" y2="64" stroke="#e58a73" strokeWidth="2.5"/>
    {chapters.map((label,index)=><g key={label}>
      <circle cx={x(index)} cy={64} r={index===active?4:2.5} fill={index===active?"#f1a38a":"#91a29e"}/>
      <text x={x(index)+1} y={43} className="story-chapter" fill={index===active?"#f4ddd0":"#a5b4b0"}>{label}</text>
    </g>)}
    <circle cx={played} cy="64" r="5.6" fill="#f3a388"/>
    {year && <text x={Math.min(played+13,1710)} y={91} className="story-year">{year}</text>}
  </svg>;
}

export function TrackBridge({frame, nextShot, blend}: {frame:number; nextShot:number; blend:number}) {
  const routes=arrangements[nextShot];
  if (!routes || blend<=0 || blend>=1) return null;
  const strength=Math.sin(blend*Math.PI);
  const synced=accents.cueAnchors.find(cue=>Math.abs(cue.visualPulseFrame-frame)<8 && Math.abs(cue.offsetFrames)<=6);
  const glow=synced ? (1-Math.abs(synced.visualPulseFrame-frame)/8)*.28 : 0;
  return <svg className="track-bridge" viewBox="0 0 1920 1080" aria-hidden>
    {routes.map(([first,last],index)=>{
      const curve=interpolatePath(blend,first,last);
      const head=getPointAtLength(curve,getLength(curve)*ramp(blend,0,1));
      return <g key={index} opacity={strength}>
        <path d={curve} fill="none" stroke={index===0?"#e78065":"#8db7c9"} strokeWidth="7" strokeLinecap="round" strokeOpacity=".35"/>
        <path d={curve} fill="none" stroke={index===0?"#f5a789":"#b4d1d9"} strokeWidth="2.8" strokeLinecap="round" strokeOpacity=".87"/>
        {head && <><circle cx={head.x} cy={head.y} r={12+glow*15} fill="#e7876d" opacity={.20+glow}/>
          <circle cx={head.x} cy={head.y} r={5.8} fill="#ffba99"/></>}
      </g>;
    })}
  </svg>;
}
