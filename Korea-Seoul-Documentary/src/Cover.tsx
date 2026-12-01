import {AbsoluteFill} from "remotion";
import {CityOpening} from "./CityOpening";
import {MapPlate} from "./FilmViews";
import {Typography} from "./Opening";
import facts from "../data/verified/film-data.json";
import "./cover.css";

export function Cover({variant}: {variant: 1|2|3}) {
  const [first]=facts.populationShare;
  const recent=facts.populationShare[facts.populationShare.length-1];
  return <AbsoluteFill className={`opening cover cover-${variant}`}>
    <Typography/>
    <AbsoluteFill className="ocean"/>
    {variant===2
      ? <CityOpening time={1.3} opacity={1} anchor={{x:1250,y:673}}/>
      : <MapPlate mode={variant===1?"capital":"historic"} opacity={variant===1?1:.66}/>}
    {variant===2 && <AbsoluteFill className="cover-city-shade"/>}
    <div className="cover-content">
      {variant===1 && <>
        <div className="cover-kicker">2025 인구주택총조사</div>
        <div className="cover-number">{recent[1].toFixed(1)}<span>%</span></div>
        <h1>한국의 절반이<br/>수도권에 산다</h1>
        <div className="cover-detail">서울 · 인천 · 경기</div>
      </>}
      {variant===2 && <>
        <div className="cover-kicker">2016–2025년 주민등록인구</div>
        <h1>서울은 줄고<br/>수도권은 커졌다</h1>
        <div className="cover-detail">서울 −63만 명 <b>·</b> 수도권 +49만 명</div>
      </>}
      {variant===3 && <>
        <div className="cover-kicker">1955–2025년 인구총조사</div>
        <h1>수도권으로<br/>모인 70년</h1>
        <div className="cover-trend">
          <span>{first[1].toFixed(1)}%</span><i>→</i><strong>{recent[1].toFixed(1)}%</strong>
        </div>
        <div className="cover-detail">전국 인구에서 수도권이 차지하는 비중</div>
      </>}
    </div>
  </AbsoluteFill>;
}
