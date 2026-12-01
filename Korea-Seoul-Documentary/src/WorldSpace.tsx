import {PerspectiveCamera, Vector3} from "three";
import {gsap} from "gsap";
import {AbsoluteFill} from "remotion";

export const glide = gsap.parseEase("sine.inOut");
export const ramp = (value:number, start:number, end:number) => glide(Math.max(0, Math.min(1, (value-start)/(end-start))));
export const mix = (a:number,b:number,f:number) => a+(b-a)*f;

type World = "atlas"|"rail"|"town"|"curve"|"office"|"home"|"port"|"civic"|"return";
type Box = readonly [x:number,z:number,w:number,d:number,h:number,tone:number];
type Layout = {boxes:Box[]; floor:string; sky:string; light:string; camera:readonly [number,number,number]; rail:number; water:number; windows:number};
const toneColors=[
  ["#587680","#334d59","#253c49"],["#8c8772","#5d625b","#444e51"],
  ["#648280","#436263","#314e57"],["#9b6559","#704c49","#543d42"],
];

const terraces = (count:number, distance:number, height:number, length=130):Box[] =>
  Array.from({length:count},(_,i)=>{
    const lane=i%2;
    const row=Math.floor(i/2)%5;
    const x=(lane===0?-1:1)*(distance+Math.floor(i/10)*188+(i%3)*18);
    return [x,(row-2)*183+(i%4)*15,82+i%4*18,length-i%5*8,height*(.54+(i*17%11)/12),(i*3+row)%4];
  });

const halls:Box[]=[
  [-340,115,132,180,55,1],[-106,-245,198,116,81,2],[200,-122,145,130,104,0],
  [435,15,124,124,90,1],[-425,-315,118,152,82,0],[541,-270,141,165,122,2],
  [62,207,84,105,35,1],[-155,320,55,82,35,2],
];
const furnished:Box[]=[
  [-565,-232,380,26,202,1],[-734,-60,25,347,158,1],[-492,-90,27,154,124,2],
  [-580,57,126,79,30,2],[-605,-150,90,90,80,0],[-309,-105,186,115,43,3],
  [180,-261,390,24,170,0],[398,-80,24,338,192,0],[310,35,119,78,41,2],
  [195,-145,126,71,39,1],[460,-162,117,100,25,0],[528,16,70,107,60,3],
];
const stacks:Box[]=Array.from({length:24},(_,i)=>[
  -560+(i%6)*119,-413+Math.floor(i/6)*109,93,45,24+(i%3===1?23:0),i%4,
]);
const layouts:Record<World,Layout>={
  atlas:{boxes:[],floor:"#1a2f38",sky:"#0d1a25",light:"#213944",camera:[0,440,1150],rail:0,water:0,windows:0},
  rail:{boxes:terraces(16,180,122),floor:"#253841",sky:"#172731",light:"#4d5961",camera:[-320,245,1060],rail:1,water:0,windows:.74},
  town:{boxes:terraces(24,123,188),floor:"#344448",sky:"#1a282e",light:"#6b6758",camera:[-520,585,1150],rail:.6,water:0,windows:.8},
  curve:{boxes:[],floor:"#162a34",sky:"#0f1b29",light:"#2e4857",camera:[-88,620,1070],rail:.22,water:0,windows:.2},
  office:{boxes:terraces(24,144,308,154),floor:"#21363c",sky:"#101f2a",light:"#546364",camera:[480,420,1080],rail:.4,water:0,windows:.75},
  home:{boxes:furnished,floor:"#4c403a",sky:"#24252c",light:"#8d6350",camera:[-375,515,1130],rail:.14,water:0,windows:.25},
  port:{boxes:stacks,floor:"#31414a",sky:"#152b38",light:"#53747a",camera:[415,500,1050],rail:.18,water:1,windows:0},
  civic:{boxes:halls,floor:"#243a37",sky:"#14262c",light:"#52665f",camera:[-495,464,1170],rail:.35,water:0,windows:.38},
  return:{boxes:terraces(18,144,125),floor:"#263a42",sky:"#14242d",light:"#495a61",camera:[-257,330,1140],rail:.9,water:0,windows:.72},
};

export function worldFor(view:string, segment:number):World {
  switch(view) {
    case "road": case "flows": case "designation": case "projection": return "atlas";
    case "train": case "commute": return "rail";
    case "population1975": case "stadium": case "towns": return "town";
    case "reasons": case "economy": case "establishments": case "innovation": case "wages": return "office";
    case "income": case "housingPIR": case "housingRIR": case "life": case "school": return "home";
    case "busan": return "port";
    case "sejong": case "sejongFlows": case "future": return "civic";
    case "question": case "credits": return "return";
    default: return segment===4?"atlas":"curve";
  }
}

const width=1920, height=1080;
const base:Box=[0,0,24,24,0,0];
const ground:readonly [number,number,number,number]=[-1220,-910,1220,880];

export function WorldSpace({from,to,blend,frame,train}:{from:World;to:World;blend:number;frame:number;train:number}) {
  const a=layouts[from], b=layouts[to];
  const color=(x:string,y:string)=>String(gsap.utils.interpolate(x,y,blend));
  const phase=frame/30;
  const camera=new PerspectiveCamera(48, width/height, 12, 6500);
  camera.position.set(
    mix(a.camera[0],b.camera[0],blend)+Math.sin(phase*.23)*108,
    mix(a.camera[1],b.camera[1],blend)+Math.sin(phase*.31)*31,
    mix(a.camera[2],b.camera[2],blend)+Math.cos(phase*.18)*61,
  );
  camera.lookAt(new Vector3(Math.sin(phase*.14)*88,55,-75));
  camera.updateMatrixWorld();
  const point=(x:number,z:number,y=0)=>{
    const vector=new Vector3(x,y,z).project(camera);
    return [(vector.x*.5+.5)*width,(.5-vector.y*.5)*height] as const;
  };
  const p=(x:number,z:number,y=0)=>point(x,z,y).join(",");
  const plane=(x:number,z:number,w:number,d:number,y=0)=>
    `${p(x,z,y)} ${p(w,z,y)} ${p(w,d,y)} ${p(x,d,y)}`;
  const boxes=Array.from({length:Math.max(a.boxes.length,b.boxes.length)},(_,i)=>{
    const first=a.boxes[i] ?? (b.boxes[i] ? [...b.boxes[i].slice(0,4),0,b.boxes[i][5]] as unknown as Box : base);
    const next=b.boxes[i] ?? ([...first.slice(0,4),0,first[5]] as unknown as Box);
    const [x,z,w,d,h]=first.map((value,j)=>mix(value,next[j],blend));
    const rgb=toneColors[first[5]].map((value,j)=>color(value,toneColors[next[5]][j]));
    const alpha=first[4]===0?blend:next[4]===0?1-blend:1;
    return {key:i,x,z,w,d,h,rgb,alpha};
  }).sort((v,k)=>(k.x-camera.position.x)**2+(k.z-camera.position.z)**2-
    ((v.x-camera.position.x)**2+(v.z-camera.position.z)**2));
  const rail=mix(a.rail,b.rail,blend);
  const water=mix(a.water,b.water,blend);
  const home=mix(from==="home"?1:0,to==="home"?1:0,blend);
  const boarding=frame<2000?1035:4650;
  const railcar=-615+Math.min(1,Math.max(0,(frame-boarding)/171))*950;
  const windows=mix(a.windows,b.windows,blend);
  return <AbsoluteFill aria-hidden className="world-space">
    <svg viewBox="0 0 1920 1080">
      <defs>
        <linearGradient id="world-air" x2="0" y2="1">
          <stop stopColor={color(a.sky,b.sky)}/><stop offset="1" stopColor={color(a.light,b.light)}/>
        </linearGradient>
        <linearGradient id="world-ground" x2="0" y2="1">
          <stop stopColor={color(a.floor,b.floor)} stopOpacity=".44"/>
          <stop offset="1" stopColor={color(a.floor,b.floor)}/>
        </linearGradient>
      </defs>
      <rect width={width} height={height} fill="url(#world-air)"/>
      <polygon points={plane(...ground)} fill="url(#world-ground)"/>
      <g opacity={water}>
        <polygon points={plane(-1210,-110,1220,871,-2)} fill="#355e69"/>
        <polygon points={plane(-1220,-530,1220,-100,2)} fill="#3b4848" stroke="#dfa982" strokeOpacity=".6" strokeWidth="3"/>
        {Array.from({length:13},(_,i)=>{
          const z=-49+i*42;
          const x=-1210+(i*83+phase*25)%455;
          return <polyline key={i} points={`${p(x,z)} ${p(830,z+2)}`} fill="none" stroke="#8ca7a3" strokeOpacity={.14+i%3*.035}/>;
        })}
      </g>
      <g opacity={home} stroke="#c2a28b" strokeOpacity=".56" fill="none">
        <polygon points={plane(-745,-244,-163,120,2)} fill="#806957" fillOpacity=".42"/>
        <polygon points={plane(156,-277,605,132,2)} fill="#56737a" fillOpacity=".40"/>
        <polygon points={plane(-578,-41,-436,118,4)} fill="#aa8171" fillOpacity=".4"/>
        <polygon points={plane(270,-52,458,125,4)} fill="#a17c6b" fillOpacity=".34"/>
        <polyline points={`${p(-735,-31,6)} ${p(-504,-31,6)} ${p(-504,-213,6)}`} strokeWidth="3"/>
        <polyline points={`${p(154,-16,6)} ${p(398,-16,6)} ${p(398,122,6)}`} strokeWidth="3"/>
      </g>
      {Array.from({length:17},(_,i)=>{
        const x=-1120+141*i, z=-885+105*i;
        return <g key={i} stroke="#a6b8a9" strokeOpacity={.12+rail*.1}><polyline points={`${p(x,-870)} ${p(x,820)}`} fill="none"/>
          <polyline points={`${p(-1120,z)} ${p(1136,z)}`} fill="none"/></g>;
      })}
      <g opacity={rail}>
        <polygon points={plane(-65,-890,65,860)} fill="#263036"/>
        {[-29,29].map(x=><polyline key={x} points={`${p(x,-890,3)} ${p(x,860,3)}`} stroke="#cebb9c" strokeWidth="3" fill="none"/>)}
        {Array.from({length:31},(_,i)=>{
          const z=-862+55*i;
          return <polyline key={i} points={`${p(-51,z,2)} ${p(51,z,2)}`} stroke="#7e837c" strokeWidth="2" fill="none"/>;
        })}
      </g>
      {boxes.filter(box=>box.h>.5).map(({key,x,z,w,d,h,rgb,alpha})=>{
        const nearZ=z+d/2, farZ=z-d/2, l=x-w/2, r=x+w/2;
        return <g key={key} opacity={alpha}>
          <polygon points={plane(l,farZ,r,nearZ,h)} fill={rgb[0]} stroke="#a7bac3" strokeOpacity=".24"/>
          <polygon points={`${p(l,nearZ)} ${p(r,nearZ)} ${p(r,nearZ,h)} ${p(l,nearZ,h)}`} fill={rgb[1]}/>
          <polygon points={`${p(r,farZ)} ${p(r,nearZ)} ${p(r,nearZ,h)} ${p(r,farZ,h)}`} fill={rgb[2]}/>
          <polygon points={`${p(l,farZ)} ${p(l,nearZ)} ${p(l,nearZ,h)} ${p(l,farZ,h)}`} fill={rgb[2]}/>
          {windows>.035 && [18,42,66,90,114,138].filter(level=>level<h-14).map((level,i)=><polyline key={level}
            points={`${p(l+9,nearZ+.2,level)} ${p(r-9,nearZ+.2,level)}`} fill="none"
            stroke={i%3===0?"#e9ba83":"#c1d0ca"} strokeOpacity={windows*.47} strokeWidth="2.8" strokeDasharray="7 6"/>)}
        </g>;
      })}
      <g opacity={water} stroke="#d8a382" strokeWidth="3" fill="none">
        {[-525,-225,75,375].map(x=><g key={x}>
          <polyline points={`${p(x,-135)} ${p(x,-135,155)} ${p(x,142,155)} ${p(x,134,136)}`}/>
          <polyline points={`${p(x+22,-135)} ${p(x+22,-135,155)} ${p(x-18,135,155)}`}/>
          <polyline points={`${p(x,-133,102)} ${p(x-8,28,155)}`} opacity=".59"/>
          <polyline points={`${p(x-12,99,154)} ${p(x-12,99,41+14*Math.sin(phase+x))}`} opacity=".78"/>
        </g>)}
      </g>
      {train>.003 && <g opacity={train}>
        <polygon points={plane(-44,railcar-168,44,railcar+102,82)} fill="#a7b3af" stroke="#c3c2af" strokeWidth="2"/>
        <polygon points={`${p(-44,railcar+102,8)} ${p(44,railcar+102,8)} ${p(44,railcar+102,82)} ${p(-44,railcar+102,82)}`} fill="#8da1a6"/>
        <polygon points={`${p(44,railcar-168,8)} ${p(44,railcar+102,8)} ${p(44,railcar+102,82)} ${p(44,railcar-168,82)}`} fill="#5d7a85"/>
        <polygon points={`${p(-44,railcar-168,8)} ${p(-44,railcar+102,8)} ${p(-44,railcar+102,82)} ${p(-44,railcar-168,82)}`} fill="#536d78"/>
        <polygon points={`${p(-33,railcar+102.2,45)} ${p(33,railcar+102.2,45)} ${p(33,railcar+102.2,67)} ${p(-33,railcar+102.2,67)}`} fill="#243741"/>
        {[-44.4,44.4].map(x=>[38,62].map(y=><polyline key={`${x}-${y}`} points={`${p(x,railcar-149,y)} ${p(x,railcar+81,y)}`}
          stroke={y===62?"#e2ca9b":"#253e4a"} strokeWidth={y===62?4:5} strokeDasharray={y===62?"13 7":undefined} fill="none"/>))}
        {[-26,26].map(x=>{
          const [tx,ty]=point(x,railcar+102.5,24);
          return <circle key={x} cx={tx} cy={ty} r="4.2" fill="#fee5ac"/>;
        })}
      </g>}
    </svg>
  </AbsoluteFill>;
}
