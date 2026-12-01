import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {CityOpening} from "./CityOpening";
import {ConnectedScene} from "./ConnectedScenes";
import {FilmGraphic, MapPlate} from "./FilmViews";
import type {AtlasPose} from "./FilmViews";
import {Opening, Typography} from "./Opening";
import {StoryTrack, TrackBridge} from "./StoryTrack";
import {mix, ramp, WorldSpace, worldFor} from "./WorldSpace";
import timeline from "../timeline/film.json";
import scenes from "../script/film-scenes.json";
import filmCues from "../script/film-cues.json";
import "./film.css";
import "./continuity.css";

type Shot = (typeof timeline.shots)[number];
const textBeats = new Map(scenes.map(scene=>[scene.shot,scene]));
const drawin=20;
const drawout=15;
const atlasMain:AtlasPose = {x:830,y:10,zoom:1,turn:0};
const atlasContext:AtlasPose = {x:888,y:58,zoom:.97,turn:0};
const layouts = new Map([
  ["historical","plate"], ["share","panorama"], ["migrationLong","panorama"], ["migrationRecent","panorama"],
  ["migrationAge","plate"], ["sejongFlows","plate"],
  ["wages","reverse"], ["economy","reverse"], ["establishments","reverse"], ["innovation","reverse"],
  ["income","reverse"], ["life","reverse"], ["school","reverse"], ["aging","reverse"], ["fertility","panorama"],
  ["projection","plate"], ["housingRIR","reverse"], ["reasons","reverse"], ["future","center"],
]);
const poseFor = (view:string):AtlasPose => {
  switch(view) {
    case "road": case "flows": return atlasMain;
    case "busan": return {x:583,y:-31,zoom:1.16,turn:0};
    case "sejong": return {x:871,y:65,zoom:.98,turn:0};
    case "designation": case "projection": return {x:709,y:36,zoom:1.025,turn:-2};
    case "share": case "registered": return {x:844,y:57,zoom:1.05,turn:-3};
    case "migrationLong": case "migrationRecent": case "migrationAge": return {x:742,y:38,zoom:1.04,turn:2};
    case "credits": return {x:1120,y:64,zoom:.84,turn:0};
    default: return atlasContext;
  }
};
const atlasOpacity = (view:string) => {
  switch(view) {
    case "road": return 1;
    case "flows": return .99;
    case "busan": return .39;
    case "sejong": return .62;
    case "designation": case "projection": return .64;
    case "share": case "registered": case "migrationLong": case "migrationRecent": case "migrationAge": return .17;
    case "credits": return .24;
    case "question": return 0;
    default: return .025;
  }
};

function Credits({frame, opacity}: {frame:number;opacity:number}) {
  const seconds=frame/30;
  const card=seconds < 230 ? 0 : seconds < 235 ? 1 : 2;
  const local=frame-(6750+150*card);
  const change=ramp(local,0,13);
  const depart=card===2?0:ramp(local,137,150);
  const text = [
    {heading:"제작",lines:["ChatGPT · Codex","Remotion · Three.js · GSAP · D3","Canvas · SVG · GeoPandas · FFmpeg · librosa"]},
    {heading:"지도 및 통계",lines:["국가데이터처 SGIS · Mapzen Terrain Tiles","국가데이터처 · 행정안전부","국토교통부 · 한국은행 · 부산항만공사"]},
    {heading:"음악 · CC BY 4.0",lines:["Scott Buckley","Ascension · Tears in Rain · A Kind of Hope","www.scottbuckley.com.au"]},
  ][card];
  return <div className="credits-header" style={{opacity:Math.min(change,opacity)*(1-depart),
    translate:`0 ${12*(1-change)-11*depart}px`}}>
    <div className="overline">대한민국은 왜 ‘서울공화국’이 되었을까?</div>
    <h1>{text.heading}</h1>
    <div>{text.lines.map(value=><p key={value}>{value}</p>)}</div>
  </div>;
}

function transitionAt(index:number, frame:number) {
  const shot=timeline.shots[index];
  if (index>6 && frame<shot.startFrame+drawin) {
    return {from:timeline.shots[index-1],to:shot,t:ramp(frame,shot.startFrame-drawout,shot.startFrame+drawin)};
  }
  const next=timeline.shots[index+1];
  if (next && frame>=next.startFrame-drawout) {
    return {from:shot,to:next,t:ramp(frame,next.startFrame-drawout,next.startFrame+drawin)};
  }
  return {from:shot,to:shot,t:1};
}
const viewOf=(shot:Shot)=>textBeats.get(shot.shot)!.view;

function FilmPicture({frame}:{frame:number}) {
  const index=timeline.shots.findIndex(candidate=>frame<candidate.endFrameExclusive);
  const shot=timeline.shots[index];
  const scene=textBeats.get(shot.shot)!;
  const previous=timeline.shots[index-1];
  const following=timeline.shots[index+1];
  const blend=transitionAt(index,frame);
  const from=viewOf(blend.from), to=viewOf(blend.to);
  const worldA=worldFor(from,blend.from.segment), worldB=worldFor(to,blend.to.segment);
  const firstPose=poseFor(from), nextPose=poseFor(to);
  const view=scene.view;
  const layout=layouts.get(view) ?? "default";
  const phase=(frame-shot.startFrame)/(shot.endFrameExclusive-shot.startFrame);
  const atlasAlpha=mix(atlasOpacity(from),atlasOpacity(to),blend.t);
  const atlasPose = {
    x:mix(firstPose.x,nextPose.x,blend.t),
    y:mix(firstPose.y,nextPose.y,blend.t),
    zoom:mix(firstPose.zoom,nextPose.zoom,blend.t),
    turn:mix(firstPose.turn,nextPose.turn,blend.t),
  };
  const atlas = view==="road"?"road":view==="flows"?"flows":view==="registered"?"capital":
    shot.segment===2?"historic":"plain";
  const narrow=scene.title.length>16 || view==="wages";
  const sameFrom=previous.shot>6 && viewOf(previous)===view;
  const sameTo=following && viewOf(following)===view;
  const startFade=shot.shot===7?1:ramp(frame,shot.startFrame+1,shot.startFrame+12);
  const endFade=following?1-ramp(frame,shot.endFrameExclusive-10,shot.endFrameExclusive):1;
  const graphicIn=sameFrom?1:ramp(frame,shot.startFrame-2,shot.startFrame+22);
  const graphicOut=sameTo?1:following?1-ramp(frame,shot.endFrameExclusive-14,shot.endFrameExclusive+1):1;
  const graphicAlpha=Math.min(graphicIn,graphicOut);
  const photoInk=mix(.61,.27,ramp(atlasAlpha,.41,1));
  const facing=mix(layouts.get(from)==="reverse"?1:0,layouts.get(to)==="reverse"?1:0,blend.t);
  const contrast=`linear-gradient(${mix(91,269,facing)}deg,#07111f 6%,#0d1723e0 30%,#0d17235b 66%,#0d172371 100%)`;
  const cityAlpha=mix(from==="question"?1:0,to==="question"?1:0,blend.t);
  return <AbsoluteFill className={`opening film-late film-layout-${layout} film-scene-${view}`}>
    <Typography/>
    <WorldSpace from={worldA} to={worldB} blend={blend.t} frame={frame}
      train={mix(from==="train" || from==="commute"?1:0,to==="train" || to==="commute"?1:0,blend.t)}/>
    <div className="world-ink" style={{opacity:photoInk,background:contrast}}/>
    {atlasAlpha>.003 && <MapPlate mode={atlas} phase={phase} pose={atlasPose} opacity={atlasAlpha}/>}
    {cityAlpha>.002 && <CityOpening time={Math.min(2.2,1.4+Math.max(0,frame-6669)*.011)} opacity={cityAlpha}
      anchor={{x:960,y:790}}/>}
    <TrackBridge frame={frame} nextShot={blend.to.shot} blend={blend.t}/>
    {view==="credits" ? <Credits frame={frame} opacity={startFade}/> : <>
      {view==="sejong" && <div style={{opacity:graphicAlpha}}>
        <ConnectedScene view={view} phase={phase}/>
      </div>}
      <div className={`film-heading ${view==="road"?"film-road-heading":""} ${view==="question"?"film-question":""}`}
        style={{opacity:Math.min(startFade,endFade),translate:`0 ${(1-startFade)*17-(1-endFade)*8}px`}}>
        {scene.kicker && <div className="overline">{scene.kicker}</div>}
        <h1 className={narrow?"film-title-narrow":undefined}>{scene.title}</h1>
        {scene.note && <p>{scene.note}</p>}
      </div>
      <div className={`film-graphic film-graphic-${view}`}
         style={{opacity:graphicAlpha,translate:`${(1-graphicIn)*(layout==="reverse"?-26:26)}px 0`}}>
        <FilmGraphic view={view} shot={scene.shot} progress={phase}
          appear={sameFrom?1:ramp(frame,shot.startFrame+3,shot.startFrame+32)}/>
      </div>
      {["towns","busan","train","commute","housingPIR","housingRIR"].includes(view) && <div className="world-concept" style={{opacity:graphicAlpha}}>
        {view==="busan"?"컨테이너 부두 개념도":view==="train" || view==="commute"?"교통 공간 개념도":view==="towns"?"1기 신도시 · 주거 배치 개념도":"공동주택 공간 개념도"}
      </div>}
      {scene.source && <div className="film-source" style={{opacity:Math.min(startFade,endFade)}}>{scene.source}</div>}
      {view==="road" && <div className="historic-boundary-note">현재 행정구역은 위치 안내용 · SGIS</div>}
    </>}
    <div className="subtitle-vignette"/>
    <FilmCaption frame={frame}/>
  </AbsoluteFill>;
}

function FilmCaption({frame}:{frame:number}) {
  const now=frame*1000/30;
  const cue=filmCues.find(entry=>now>=entry.startMs && now<entry.endMs);
  return cue ? <div className="caption" lang="ko">
    <div className="caption-ko">{cue.ko}</div>
    <div className="caption-en" lang="en">{cue.en}</div>
  </div> : null;
}

export function Documentary({segment}: {segment?: number}) {
  const frame=useCurrentFrame();
  const {fps}=useVideoConfig();
  const offset=segment===undefined?0:(segment-1)*30*fps;
  const globalFrame=offset+frame;
  return <>
    {globalFrame<30*fps ? <Opening music={false}/> : <FilmPicture frame={globalFrame}/>}
    <StoryTrack frame={globalFrame}/>
    <Audio src={staticFile("audio/film-music.wav")} trimBefore={offset}/>
  </>;
}
