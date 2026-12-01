import type {ReactNode} from "react";
import {Img, staticFile} from "remotion";
import {getLength, getPointAtLength} from "@remotion/paths";
import {ramp} from "./WorldSpace";
import data from "../data/verified/film-data.json";
import map from "../data/geodata/opening-map.json";
import {Bars, CompareRows, Lines, RevealContext, Values, palette} from "./Charts";
import type {BarRow, Series} from "./Charts";

const {red,blue,gold,sage,pale} = palette;
const formatter = Intl.NumberFormat("ko-KR");
const format = (value:number) => formatter.format(value);
const net = (v:number) => `${v < 0 ? "−" : "+"}${format(Math.abs(v))}`;
const man = (v:number, digits=1) => (v / 10000).toFixed(digits);
const series = (
  rows: readonly (readonly number[])[], labels: readonly string[], colors: readonly string[], divisor=1,
): Series[] => labels.map((name,i)=>({name,color:colors[i],values:rows.map(row=>[row[0],row[i+1] / divisor])}));
const values = (rows: readonly (readonly (string|number)[])[], suffix:string):BarRow[] =>
  rows.map(([name,raw],index)=>({name:String(name),value:Number(raw),
    display:format(Number(raw)) + suffix,color:index===0?red:blue}));
const [firstRegistry] = data.registered;
const lastRegistry = data.registered[data.registered.length - 1];
const [nationalChange, seoulChange, gyeonggiChange, incheonChange] =
  lastRegistry.slice(1).map((count,i)=>(count-firstRegistry[i+1])*1000);
const capitalChange=seoulChange+gyeonggiChange+incheonChange;
const groupLabels = ["수도권 이동","비수도권 잔류"] as const;

export type AtlasPose = {x:number;y:number;zoom:number;turn:number};

export function MapPlate({mode, scale=1, opacity=1, phase=0, pose}:{
  mode:"road"|"historic"|"capital"|"region"|"projection"|"plain"|"flows"; scale?:number; opacity?:number; phase?:number; pose?:AtlasPose;
}) {
  const seoul = map.labels.find((p)=>p.name==="서울")!;
  const busan = map.labels.find((p)=>p.name==="부산")!;
  const historic = mode==="road" || mode==="historic";
  return <div className="film-map" style={{
    opacity, left:pose?.x,top:pose?.y,
    transform:pose ? `rotate(${pose.turn}deg) scale(${pose.zoom})` : `scale(${scale})`,
  }}>
    <Img className="film-terrain" src={staticFile("images/korea-relief.webp")}
      style={{filter:historic?"sepia(.62) saturate(.62)":undefined}}/>
    <svg viewBox="0 0 1000 920" className="film-regions">
      {map.regions.map(region=><path key={region.name} d={region.path} fillRule="evenodd"
        fill={mode==="capital" && region.capital ? "#d75a4973" : "none"} stroke="#d7ddd399"
        strokeWidth={region.capital?1.7:1.1}/>)}
      {mode==="road" && <>
        <path d={`M ${seoul.x} ${seoul.y} Q ${seoul.x-16} ${busan.y-92} ${busan.x} ${busan.y}`}
          fill="none" stroke="#10202d" strokeWidth={10}/>
        <path d={`M ${seoul.x} ${seoul.y} Q ${seoul.x-16} ${busan.y-92} ${busan.x} ${busan.y}`}
          fill="none" stroke="#f3ca8f" strokeWidth={4} strokeDasharray="8 10"/>
      </>}
      {mode==="flows" && <MigrationRoutes phase={phase}/>}
      {map.labels.map(place=><g key={place.name}>
        <circle cx={place.x} cy={place.y} r={place.name==="서울"?7.5:4.7}
          fill={place.name==="서울"?red:palette.cream} stroke="#12202f" strokeWidth={2.4}/>
        <text className="film-map-label" x={place.x+place.dx} y={place.y+place.dy+21}>{place.name}</text>
      </g>)}
      <text x={804} y={557} className="film-map-sea">동해</text>
    </svg>
  </div>;
}

const busan = map.labels.find(place=>place.name==="부산")!;
const junction = {x:452, y:367};
const trunk = `M${busan.x} ${busan.y} C 580 514 513 439 ${junction.x} ${junction.y}`;
const animatedBranches = data.migration2025.busanToCapitalNet2025People.map(([name,people],index)=>{
  const place=map.labels.find(item=>item.name===name)!;
  const d=`M${junction.x} ${junction.y} Q ${405-index*19} ${335-index*9} ${place.x} ${place.y}`;
  return {place,people:Number(people),d,length:getLength(d)};
});
const trunkLength=getLength(trunk);
const busanNet=data.migration2025.busanToCapitalNet2025People.reduce((sum,[,people])=>sum+Number(people),0);
function MigrationRoutes({phase}: {phase:number}) {
  const trunkDraw=ramp(phase,0,.36);
  const head=getPointAtLength(trunk,trunkLength*trunkDraw);
  return <g className="migration-routes">
    <path d={trunk} pathLength="1" fill="none" stroke="#1a2029" strokeWidth="11" strokeLinecap="round"/>
    <path d={trunk} pathLength="1" fill="none" stroke="#f4a588" strokeWidth="5.5" strokeLinecap="round"
      strokeDasharray={`${trunkDraw} 1`}/>
    <circle cx={busan.x} cy={busan.y} r="15" fill="none" stroke="#f29a7b" strokeWidth="2.4"/>
    {head && trunkDraw<.999 && <circle cx={head.x} cy={head.y} r="6" fill="#ffd3aa"/>}
    {animatedBranches.map(({place,people,d,length},index)=>{
      const progress=ramp(phase,.28+index*.044,.67+index*.055);
      const point=getPointAtLength(d,length*progress);
      return <g key={place.name} opacity={ramp(progress,0,.08)}>
        <path d={d} pathLength="1" fill="none" stroke="#ef9d80" strokeWidth={2.6+people/1450}
          strokeDasharray={`${progress} 1`} strokeLinecap="round"/>
        {point && <circle cx={point.x} cy={point.y} r={progress<.99?6:4.3} fill="#ffcea9"/>}
        {progress>.9 && <circle cx={place.x} cy={place.y} r="13" stroke="#f5b096" strokeWidth="1.8" fill="none"/>}
      </g>;
    })}
    <text x={615} y={508} className="film-map-label">부산 → 수도권</text>
    <text x={615} y={540} className="film-map-label">+{format(busanNet)}명</text>
  </g>;
}

function Transit({kind}: {kind:"stadium"|"future"}) {
  return <svg viewBox="0 0 935 529" className="film-plot film-infrastructure">
    {kind==="stadium" && <>
      <path d="M34 396C164 316 258 345 392 382s269 19 511-100" stroke="#4c818e" strokeWidth="49" fill="none"/>
      {[0,1,2].map(i=><ellipse key={i} cx="476" cy={361-i*22} rx={240-i*11} ry={101-i*2}
        fill={i===2?"#688d87":"#263d48"} stroke="#c6cfc0" strokeWidth="3"/>)}
      <ellipse cx="476" cy="317" rx="155" ry="59" fill="#233f40" stroke="#d5b783" strokeWidth="9"/>
      {Array.from({length:10},(_,i)=><path key={i} d={`M ${290+i*38} 270 v ${-(30+i%3*13)}`} stroke="#c2a977" strokeWidth="3"/>)}
      <text x="375" y="324" className="plot-label">잠실 주경기장</text>
      <text x="739" y="315" className="plot-unit">한강</text>
    </>}
    {kind==="future" && <>
      {[[206,250,441,134],[441,134,719,237],[206,250,447,409],[719,237,447,409]].map(([x1,y1,x2,y2],i)=>
        <path key={i} d={`M${x1} ${y1}Q${(x1+x2)/2+37} ${(y1+y2)/2-55} ${x2} ${y2}`}
          fill="none" stroke="#86adbf" strokeWidth="2" strokeDasharray="8 10"/>)}
      {([[206,250,"일자리"],[441,134,"주거"],[719,237,"교육"],[447,409,"교통"]] as const).map(([x,y,label])=>
        <g key={label}><circle cx={x} cy={y} r="12" fill={red}/><circle cx={x} cy={y} r="30" fill="none" stroke="#e69a7d70"/>
          <text x={x+37} y={y+10} className="plot-label">{label}</text></g>)}
    </>}
  </svg>;
}

const trendValues = {
  share: series(data.populationShare,["수도권","서울시"],[red,blue]),
  migrationLong: series(data.migration.filter(row=>row[0]<=2017),["수도권"],[gold],10000),
  migrationRecent: series(data.migration.filter(row=>row[0]>=2010),["수도권"],[red],10000),
  migrationAge: series(data.migrationAge,["19~34세","40~64세"],[red,blue],10000),
  wages: series(data.regularWage10KWon,["전국","수도권","서울","경기","인천"],[pale,gold,red,sage,blue]),
  pir: series(data.housingPIR,["수도권"],[red]),
  school: series(data.educationSpending10KWon,["전국","서울"],[blue,red]),
  aging: series(data.age65Share,["전국","수도권","서울"],[pale,red,blue]),
  fertility: series(data.fertility,["전국","수도권","서울"],[pale,red,blue]),
};

type ViewArgs = {shot:number; progress:number};
const graphics: Record<string,(args:ViewArgs)=>ReactNode> = {
  road:()=>null,
  train:({progress})=><div className="station-guide" style={{opacity:ramp(progress,.04,.31)}}>
    <span>서울역</span><i/><span>청량리</span>
  </div>,
  population1975:()=> <Values items={[
    {label:"수도권 인구 비중",text:"31.5%",note:"1975년 인구총조사",color:red},
    {label:"수도권 국내 순유입",text:"약 64.1만 명",note:"1975년 국내인구이동통계",color:gold},
  ]}/>,
  historical:()=> <Lines series={series(data.populationShare.slice(0,4),["수도권","서울시"],[red,blue])}
    yDomain={[0,45]} ticks={[0,15,30,45]} years={[1955,1966,1975,1985]} unit="전국 인구 중 비중 (%)" marked={[1985]}/>,
  stadium:()=> <Transit kind="stadium"/>,
  towns:()=> <>
    <Values items={[{label:"1기 신도시 5곳",text:"29.2만 호",color:gold},{label:"조성 자료 기준 인구 규모",text:"약 117만 명"}]}/>
    <div className="film-place-row">분당 <span/> 일산 <span/> 평촌 <span/> 산본 <span/> 중동</div>
  </>,
  share:({shot})=> <Lines series={trendValues.share} yDomain={[0,60]} ticks={[0,15,30,45,60]}
    years={shot===15?[1955,1975,1995,2005,2019,2025]:[1955,1975,1995,2005,2015,2025]} unit="전국 인구 중 비중 (%)" threshold={50}
    focus={shot===13?2005:shot===14?2015:shot===15?2019:2025} marked={[1995,2005,2015,2019,2024,2025]}/>,
  registered:()=> <>
    <Bars rows={[
      {name:"서울",value:seoulChange/10000,display:net(seoulChange/10000)+"만",color:blue},
      {name:"경기",value:gyeonggiChange/10000,display:net(gyeonggiChange/10000)+"만",color:red},
      {name:"인천",value:incheonChange/10000,display:net(incheonChange/10000)+"만",color:red},
    ]} extent={[-75,115]} unit="주민등록인구 증감 (만 명)"/>
    <div className="film-complement">수도권 약 {net(capitalChange/10000)}만 · 비수도권 약 {net((nationalChange-capitalChange)/10000)}만 · 전국 약 {net(nationalChange/10000)}만 명</div>
  </>,
  flows:()=> <><Values items={[
    {label:"수도권 전체 국내 순유입",text:"약 +3.8만 명",color:red},
    {label:"수도권 20대 국내 순유입",text:"약 +4.8만 명",color:gold},
  ]}/>
    <div className="flow-annotations">
      <div>부산발 순이동&nbsp; {animatedBranches.map(({place,people})=>`${place.name} +${format(people)}`).join(" · ")}명</div>
      <div>권역 간 순이동&nbsp; 영남권→수도권 3만 2천 명 · 호남권→수도권 1만 명</div>
      <div>수도권→중부권 6천 명</div>
    </div>
  </>,
  migrationLong:()=> <Lines series={trendValues.migrationLong} yDomain={[-9,70]} ticks={[-5,0,20,40,60]}
    years={[1970,1985,2000,2010,2017]} unit="순이동 (만 명)" marked={[1975,2011,2015]}/>,
  migrationRecent:()=> <Lines series={trendValues.migrationRecent} yDomain={[-4,10]} ticks={[-4,0,4,8]}
    years={[2010,2012,2015,2018,2020,2022,2025]} unit="순이동 (만 명)" marked={[2012,2020,2024,2025]}/>,
  migrationAge:()=> <Lines series={trendValues.migrationAge} yDomain={[-5,10]} ticks={[-5,0,5,10]}
    years={[2015,2017,2019,2022,2024]} unit="수도권 순이동 (만 명)" marked={[2015,2024]}/>,
  age2025:()=> <Bars rows={[
    {name:"서울 20대",value:data.migration2025.seoul20sApproxPeople/10000,display:"약 +3.59만"},
    {name:"서울 30대",value:data.migration2025.seoul30sApproxPeople/10000,display:"약 −1.87만"},
    {name:"대전 20대",value:data.migration2025.daejeon20sApproxPeople/10000,display:"약 +0.22만",color:gold}
  ]} extent={[-2.2,4]} unit="시도 및 연령별 순이동 (만 명)"/>,
  inside:()=> <Bars rows={data.migration2025.insideCapitalApproxPeople.map(([name,raw])=>{
    const v=Number(raw);
    return {name:String(name),value:v/10000,display:`약 ${v < 0 ? "−" : "+"}${man(Math.abs(v))}만`,color:v<0?blue:red};
  })} extent={[-6,3.5]} unit="수도권 내부 순이동 (만 명)"/>,
  reasons:()=> <Bars rows={values(data.migration2025.southeastStatedReasonsPercent,"%")} extent={[0,55]} unit="신고 사유 (%)"/>,
  economy:()=> <><Values items={[
    {label:"수도권 GRDP",text:"1,352조 원",color:red,note:"전국의 52.8%"},
    {label:"전국 GRDP",text:"2,561조 원",note:"2024년 잠정, 명목"},
  ]}/>
    <div className="film-vintages">
      {([["2015년 기준 공표",data.grdpCapitalShareHistory],["2024년 잠정 공표",data.grdpCapitalShareLatest]] as const).map(([label,rows])=>
        <section key={label}><small>{label}</small><div>{rows.map(([year,share])=>
          <span key={year}>{year} <b>{share.toFixed(1)}%</b></span>)}</div></section>)}
    </div>
  </>,
  establishments:()=> <Bars rows={[
    {name:"사업체",value:data.economy2024.capitalEstablishmentsShare,display:"48.8%",color:gold},
    {name:"종사자",value:data.economy2024.capitalWorkersShare,display:"51.8%",color:red},
  ]} extent={[0,60]} unit="전국 대비 수도권 비중 (%)"/>,
  innovation:()=> <>
    <Bars rows={values(data.educationInnovation2025.patentApplicationsPerMillion,"건")}
      extent={[0,6000]} unit="인구 100만 명당 특허 출원"/>
    <div className="film-complement">수도권 외국인 유학생 <strong>{format(data.educationInnovation2025.capitalInternationalStudents)}명</strong></div>
  </>,
  wages:()=> <Lines series={trendValues.wages} yDomain={[300,470]} ticks={[300,350,400,450]}
    years={[2021,2022,2023,2024,2025]} unit="상용근로자 월평균 임금 (만 원)" marked={[2025]}/>,
  income:()=> <CompareRows labels={groupLabels} rows={[
    {name:"연간 총소득",first:format(data.youthStudy2022.income10KWon[0])+"만 원",second:format(data.youthStudy2022.income10KWon[1])+"만 원"},
    {name:"부채",first:format(data.youthStudy2022.debt10KWon[0])+"만 원",second:format(data.youthStudy2022.debt10KWon[1])+"만 원"},
  ]}/>,
  commute:()=> <Bars rows={[
    {name:"수도권",value:data.commute2020Minutes[0],display:"35.9분",color:red},
    {name:"비수도권",value:data.commute2020Minutes[1],display:"25.3분",color:blue}
  ]} extent={[0,40]} unit="평균 통근 시간 (분)"/>,
  housingPIR:()=> <>
    <Lines series={trendValues.pir} yDomain={[5,11]} ticks={[6,8,10]}
      years={[2014,2017,2019,2021,2023,2025]} unit="수도권 자가가구 PIR (배)" marked={[2021,2025]}/>
    <div className="film-complement">2025년 · 전국 6.3배 · 광역시 등 5.8배 · 도 지역 3.8배</div>
  </>,
  housingRIR:()=> <><Bars rows={values(data.housing2025.map(([name,,rir])=>[name,rir]),"%")}
    extent={[0,22]} unit="임차가구 월소득 대비 임대료 (%)"/>
    <div className="film-complement">2025년 1인 가구 비중 · 서울 40.5% · 전국 36.6% (인구총조사)</div>
  </>,
  life:()=> <CompareRows labels={groupLabels} rows={[
    {name:"번아웃 경험",first:"42.0%",second:"29.7%"},
    {name:"행복감 (10점)",first:"6.76점",second:"6.92점"},
  ]}/>,
  school:()=> <Lines series={trendValues.school} yDomain={[0,75]} ticks={[0,15,30,45,60,75]}
    years={[2010,2015,2022,2025]} unit="학생 월평균 사교육비 (만 원)" marked={[2024,2025]}/>,
  busan:()=> <>
    <CompareRows labels={["2016년","2025년"]} rows={data.registeredCases10K.slice(0,4).map(([name,a,b])=>({
      name:String(name),first:Number(a).toFixed(1)+"만",second:Number(b).toFixed(1)+"만"}))}/>
    <div className="film-complement">2025년 부산항 컨테이너 물동량 <strong>약 2,488만 TEU</strong></div>
  </>,
  aging:()=> <Lines series={trendValues.aging} yDomain={[13,21]} ticks={[14,16,18,20]}
    years={[2020,2021,2022,2023,2024]} unit="65세 이상 인구 비중 (%)" marked={[2021,2022,2024]}/>,
  fertility:({shot})=> <Lines series={trendValues.fertility} yDomain={[.5,.9]} ticks={[.5,.6,.7,.8,.9]}
    years={[2020,2021,2022,2023,2024,2025]} unit="합계출산율 (명)" focus={shot===37?2023:2025}
    marked={shot===37?[2023]:[2024,2025]} decimals={1}/>,
  designation:()=> <Values items={[
    {label:"2021년 지정",text:"89곳",color:blue},{label:"2026년 재지정",text:"92곳",color:gold},
  ]}/>,
  projection:()=> <Bars rows={values(data.projection.age65Share,"%")} extent={[0,55]}
    unit="2052년 65세 이상 비중 · 중위 추계 (%)" projected/>,
  sejong:()=> <Values items={[
    {label:"2016년 주민등록인구",text:"24.3만 명",color:blue},
    {label:"2025년 주민등록인구",text:"39.2만 명",color:gold},
  ]}/>,
  sejongFlows:()=> <Bars rows={data.migration2025.sejong2025NetByAge.map(([name,count])=>({
    name:String(name),value:Number(count),display:net(Number(count))+"명",
  }))} extent={[-450,1050]} unit="세종 연령대별 시도 간 순이동 (명)"/>,
  future:()=> <Transit kind="future"/>,
};

export function FilmGraphic({view, shot, progress, appear}:{view:string;shot:number;progress:number;appear:number}) {
  return <RevealContext.Provider value={appear}>{graphics[view]?.({shot,progress})}</RevealContext.Provider>;
}
