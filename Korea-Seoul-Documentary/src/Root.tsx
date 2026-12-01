import {Composition, Still, useCurrentFrame} from "remotion";
import {Opening} from "./Opening";
import {StoryTrack} from "./StoryTrack";
import {Documentary} from "./Documentary";
import {Cover} from "./Cover";

function OpeningPreview() {
  const frame=useCurrentFrame();
  return <><Opening/><StoryTrack frame={frame}/></>;
}

export function RemotionRoot() {
  return <>
    <Still id="Cover01" component={Cover} defaultProps={{variant:1 as const}} width={1920} height={1080}/>
    <Still id="Cover02" component={Cover} defaultProps={{variant:2 as const}} width={1920} height={1080}/>
    <Still id="Cover03" component={Cover} defaultProps={{variant:3 as const}} width={1920} height={1080}/>
    <Composition id="Opening30" component={OpeningPreview}
      width={1920} height={1080} fps={30} durationInFrames={900}/>
    <Composition id="FullFilm" component={Documentary}
      width={1920} height={1080} fps={30} durationInFrames={7200}/>
    <Composition id="Segment01" component={Documentary} defaultProps={{segment:1}}
      width={1920} height={1080} fps={30} durationInFrames={900}/>
    <Composition id="Segment02" component={Documentary} defaultProps={{segment:2}}
      width={1920} height={1080} fps={30} durationInFrames={900}/>
    <Composition id="Segment03" component={Documentary} defaultProps={{segment:3}}
      width={1920} height={1080} fps={30} durationInFrames={900}/>
    <Composition id="Segment04" component={Documentary} defaultProps={{segment:4}}
      width={1920} height={1080} fps={30} durationInFrames={900}/>
    <Composition id="Segment05" component={Documentary} defaultProps={{segment:5}}
      width={1920} height={1080} fps={30} durationInFrames={900}/>
    <Composition id="Segment06" component={Documentary} defaultProps={{segment:6}}
      width={1920} height={1080} fps={30} durationInFrames={900}/>
    <Composition id="Segment07" component={Documentary} defaultProps={{segment:7}}
      width={1920} height={1080} fps={30} durationInFrames={900}/>
    <Composition id="Segment08" component={Documentary} defaultProps={{segment:8}}
      width={1920} height={1080} fps={30} durationInFrames={900}/>
  </>;
}
