import {Easing, interpolate} from "remotion";
import map from "../data/geodata/opening-map.json";
import music from "../timeline/music-beats.json";

type Solid = readonly [x:number, y:number, width:number, depth:number, height:number, tone?:number];
const tones=[
  ["#8ea8a6","#435e6b","#668590"],
  ["#b9a17b","#735e4c","#94836c"],
  ["#839ca6","#354d63","#597482"],
  ["#c97b65","#824c45","#a55e51"],
];
const camera = (x:number,y:number,z=0)=>[345+(x-y)*1.45,175+(x+y)*.44-z] as const;
const point = (x:number,y:number,z=0)=>camera(x,y,z).join(",");
const draw = (a:number,b:number,c:number,d:number,z:number)=>
  `${point(a,b,z)} ${point(c,b,z)} ${point(c,d,z)} ${point(a,d,z)}`;
const windowColor = (i:number)=> i%4===0 ? "#e8c995" : "#bed4c9";

function Prism({solid, phase, index, lit}: {solid:Solid;phase:number;index:number;lit:boolean}) {
  const [x,y,w,d,h,tone=0]=solid;
  const z=h*(.72+.28*phase);
  const [top,front,side]=tones[tone];
  return <g>
    <polygon points={`${point(x,y+d)} ${point(x+w,y+d)} ${point(x+w,y+d,z)} ${point(x,y+d,z)}`} fill={front}/>
    <polygon points={`${point(x+w,y)} ${point(x+w,y+d)} ${point(x+w,y+d,z)} ${point(x+w,y,z)}`} fill={side}/>
    <polygon points={draw(x,y,x+w,y+d,z)} fill={top} stroke="#cdd8cc54"/>
    {lit && Array.from({length:Math.floor(z/18)},(_,floor)=>
      Array.from({length:Math.max(1,Math.floor(w/12))},(_,bay)=>{
        const x0=x+4+bay*12;
        const y0=y+d+.3;
        const z0=8+floor*18;
        return <polygon key={`${floor}-${bay}`}
          points={`${point(x0,y0,z0)} ${point(x0+5,y0,z0)} ${point(x0+5,y0,z0+4)} ${point(x0,y0,z0+4)}`}
          fill={windowColor(floor+bay+index)} fillOpacity={.73}/>;
      }))}
  </g>;
}

const residences:Solid[]=[
  [-82,-30,36,31,75,2],[-18,-31,40,24,108,0],[51,-27,34,24,77,2],[-90,25,39,26,92,0],
  [-16,31,39,27,77,1],[53,32,39,29,98,0],[-65,81,28,20,52,1],[54,82,32,23,55,2],
];
const workshops:Solid[]=[
  [-88,-28,38,38,59,2],[-28,-40,32,29,123,2],[31,-38,42,40,152,0],[-83,30,46,31,78,0],
  [-12,25,31,35,100,1],[56,31,40,36,119,2],[-54,80,36,24,51,1],[32,80,38,23,42,0],
];
const containers:Solid[]=Array.from({length:16},(_,i)=>{
  const col=i%4;const row=Math.floor(i/4);
  return [-97+col*45,-8+row*23,35,13,10+(i%3===0?9:0),i%4];
});
const campus:Solid[]=[
  [-89,-9,52,31,50,2],[-15,-29,42,32,63,0],[57,-34,42,30,57,1],
  [-64,51,42,37,49,1],[10,42,49,38,77,2],[79,41,33,32,49,0],
];
const sceneLayouts: Record<string,{name:string;solids:Solid[]}> = {
  towns:{name:"1기 신도시 · 주거 배치 개념도",solids:residences},
  economy:{name:"업무 지구 개념도",solids:workshops},
  establishments:{name:"업무 지구 개념도",solids:workshops},
  innovation:{name:"연구·교육 시설 개념도",solids:campus},
  housingPIR:{name:"공동주택 개념도",solids:residences},
  housingRIR:{name:"공동주택 개념도",solids:residences},
  busan:{name:"컨테이너 부두 개념도",solids:containers},
  sejong:{name:"행정시설 배치 개념도",solids:campus},
  sejongFlows:{name:"행정시설 배치 개념도",solids:campus},
};

export function ConnectedScene({view, phase}: {view:string;phase:number}) {
  const layout=sceneLayouts[view];
  if (!layout) return null;
  const port=view==="busan";
  return <svg className="connected-scene" viewBox="0 0 660 320">
    <g transform={`translate(${(-.5+phase)*26},0)`}>
      {port && <polygon points={draw(-150,-114,159,108,-13)} fill="#315764" stroke="#76959955"/>}
      <polygon points={draw(-135,-59,131,112,0)} fill={port?"#263b44":"#263d46"} stroke="#90b1b253"/>
      <polygon points={draw(-106,-41,111,101,0)} fill="none" stroke="#728d8f69" strokeDasharray="4 7"/>
      {[-10,57,93].map(y=><line key={y} x1={camera(-133,y)[0]} y1={camera(-133,y)[1]}
        x2={camera(131,y)[0]} y2={camera(131,y)[1]} stroke="#9ab4b044"/>)}
      {[...layout.solids].sort((a,b)=>a[0]+a[1]-b[0]-b[1]).map((solid,i)=><Prism
        key={i} solid={solid} phase={phase} index={i} lit={!port}/>)}
      {port && [(-82),17,106].map(x=><g key={x} stroke="#c48770" fill="none" strokeWidth="3">
        <polyline points={`${point(x,-30)} ${point(x,-30,67)} ${point(x,-102,67)}`}/>
        <polyline points={`${point(x+16,-27)} ${point(x+16,-27,67)} ${point(x+16,-91,67)}`}/>
        <line x1={camera(x,-84,67)[0]} y1={camera(x,-84,67)[1]} x2={camera(x,-84,29)[0]} y2={camera(x,-84,29)[1]}/>
      </g>)}
      <text x="192" y="309" className="connected-label">{layout.name}</text>
    </g>
  </svg>;
}

const cityPoint = (name:string)=>{
  const place=map.labels.find(entry=>entry.name===name)!;
  return [830+place.x, 10+place.y] as const;
};
const anchors:ReadonlyArray<readonly [number,number,number]> = [
  [900,...cityPoint("서울")],[977,...cityPoint("부산")],[1047,1024,663],[1087,1248,623],
  [1205,1079,519],[1347,1020,613],[1488,1251,626],[1644,696,609],[1779,871,678],
  [1904,967,708],[2405,1016,644],[2700,1051,655],[3048,1104,644],[3720,964,688],
  [3860,693,637],[4290,725,661],[4500,903,718],[4860,710,613],[5370,741,637],
  [5530,...cityPoint("부산")],[5680,992,720],[6267,1056,664],[6380,738,635],
  [6585,1074,628],[6669,960,790],[6801,960,790],[6840,1221,502],[6990,1321,494],[7199,1439,508],
];
export function Continuity({frame}: {frame:number}) {
  const index=anchors.findIndex(([at])=>at>frame);
  const next=anchors[index<0?anchors.length-1:index];
  const previous=anchors[index<1?0:index-1];
  const at=(f:number,n:number)=>{
    if (next===previous) return previous[n];
    return interpolate(f,[previous[0],next[0]],[previous[n],next[n]],{
      extrapolateLeft:"clamp",extrapolateRight:"clamp",easing:Easing.bezier(.35,.42,.65,.58),
    });
  };
  const x=at(frame,1), y=at(frame,2);
  const a=at(frame-10,1), b=at(frame-10,2);
  const alpha=frame<927||frame>=6669&&frame<6750?.36:.86;
  const nearby=music.cueAnchors.find(cue=>Math.abs(cue.offsetFrames)<=6 && Math.abs(cue.visualPulseFrame-frame)<10);
  const accent=nearby ? 1-Math.abs(nearby.visualPulseFrame-frame)/10 : 0;
  return <svg className="continuity-dot" viewBox="0 0 1920 1080" aria-hidden>
    <line x1={a} y1={b} x2={x} y2={y} stroke="#ed866b" strokeOpacity={alpha*.6} strokeWidth="2.4"/>
    <circle cx={x} cy={y} r={11+Math.sin(frame/8)*2+accent*11} fill="#e8785b" fillOpacity={alpha*.14}/>
    <circle cx={x} cy={y} r="4.7" fill="#f3967e" fillOpacity={alpha}/>
  </svg>;
}
