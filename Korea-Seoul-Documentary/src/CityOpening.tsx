import {useLayoutEffect, useRef} from "react";

type Point = readonly [x: number, distance: number, height: number];
type Pixel = {x: number; y: number; depth: number};
type Building = {x: number; y: number; width: number; length: number; height: number; tone: number; seed: number};
type Project = (point: Point) => Pixel;

const palette = [
  ["#566e78", "#344853", "#50636b"],
  ["#697a7a", "#3a515b", "#647177"],
  ["#7d7d6b", "#45585e", "#70817f"],
  ["#626e70", "#384852", "#52676f"],
];
const random = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};
const smooth = (time: number, start: number, end: number) => {
  const position = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return position * position * (3 - 2 * position);
};

const buildings: Building[] = [];
for (let row = 0; row < 13; row++) {
  for (let col = 0; col < 12; col++) {
    const seed = row * 113 + col * 23 + 17;
    const x = (col - 5.5) * 165;
    if (Math.abs(x) < 155 || random(seed + 11) < 0.10) continue;
    const distance = row * 145 - 500;
    const width = 74 + random(seed + 1) * 65;
    const length = 63 + random(seed + 2) * 45;
    const height = 22 + Math.pow(random(seed + 3), 1.4) * (row > 5 ? 172 : 108);
    buildings.push({x: x - width / 2 + (random(seed + 4) - 0.5) * 21,
      y: distance, width, length, height, tone: seed % palette.length, seed});
  }
}

function face(context: CanvasRenderingContext2D, project: Project, points: Point[], fill: string) {
  const [first, ...rest] = points.map(project);
  context.beginPath();
  context.moveTo(first.x, first.y);
  for (const point of rest) context.lineTo(point.x, point.y);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
}

function line(context: CanvasRenderingContext2D, project: Project, start: Point, end: Point, color: string, width: number) {
  const a = project(start);
  const b = project(end);
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(a.x, a.y);
  context.lineTo(b.x, b.y);
  context.stroke();
}

function renderBuilding(context: CanvasRenderingContext2D, project: Project, building: Building, eyeX: number) {
  const {x, y, width, length, height, tone, seed} = building;
  const right = x + width;
  const back = y + length;
  const side = eyeX > x + width / 2 ? right : x;
  const [roof, lateral, front] = palette[tone];

  face(context, project, [[x,y,0],[right+12,y+10,0],[right+29,back+29,0],[x+16,back+24,0]], "#0c1824a8");
  face(context, project, [[side,y,0],[side,back,0],[side,back,height],[side,y,height]], lateral);
  face(context, project, [[x,y,0],[right,y,0],[right,y,height],[x,y,height]], front);
  face(context, project, [[x,y,height],[right,y,height],[right,back,height],[x,back,height]], roof);

  const floors = Math.floor((height - 12) / 19);
  for (let floor = 0; floor < floors; floor++) {
    const z = 11 + floor * 19;
    for (let window = 1; window <= 4; window++) {
      const left = x + window * (width / 5) - 4;
      const lit = random(seed + floor * 19 + window) > 0.61;
      face(context, project, [[left,y-.1,z],[left+8,y-.1,z],[left+8,y-.1,z+7],[left,y-.1,z+7]],
        lit ? "#ecca8f" : "#243947");
    }
    for (let window = 1; window <= 3; window++) {
      const along = y + window * (length / 4);
      const lit = random(seed + 20 + floor * 19 + window) > 0.76;
      face(context, project, [[side,along,z],[side,along+7,z],[side,along+7,z+7],[side,along,z+7]],
        lit ? "#c6a678" : "#253846");
    }
  }
  const inset = 8;
  line(context, project, [x+inset,y+inset,height+.1], [right-inset,y+inset,height+.1], "#bdc8bc83", 1.2);
}

export function CityOpening({time, opacity, anchor}: {time: number; opacity: number; anchor: {x: number; y: number}}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || opacity <= 0) return;
    const rise = smooth(time, 0, 3.4);
    const pivotY = -115 + 375 * rise;
    const tilt = (29 + 44 * rise) * Math.PI / 180;
    const yaw = (-21 + 13 * rise) * Math.PI / 180;
    const eyeX = Math.sin(yaw) * -780;
    const distance = 910 + 680 * rise;
    const project: Project = ([x, y, z]) => {
      const forward = y - pivotY;
      const lateral = x * Math.cos(yaw) + forward * Math.sin(yaw);
      const depth = -x * Math.sin(yaw) + forward * Math.cos(yaw);
      const cameraDepth = distance + depth * Math.cos(tilt) - z * Math.sin(tilt);
      const scale = 1060 / Math.max(150, cameraDepth);
      return {x: anchor.x + lateral * scale,
        y: anchor.y - (depth * Math.sin(tilt) + z * Math.cos(tilt)) * scale,
        depth: cameraDepth};
    };

    const sky = ctx.createLinearGradient(0, 0, 0, 940);
    sky.addColorStop(0, "#0b1422");
    sky.addColorStop(.52, "#20333f");
    sky.addColorStop(1, "#152734");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1920, 1080);
    const road = (start: number, end: number, color: string) =>
      face(ctx, project, [[start,-535,0],[end,-535,0],[end,1750,0],[start,1750,0]], color);
    road(-1320, 1320, "#253942");
    road(-76, 76, "#182831");
    road(-116, -78, "#435761");
    road(78, 116, "#435761");

    for (let row = 0; row < 16; row++) {
      const y = row * 145 - 525;
      line(ctx, project, [-1260,y,0], [-117,y,0], "#40505a", 1.6);
      line(ctx, project, [117,y,0], [1260,y,0], "#40505a", 1.6);
    }
    for (let x = -1030; x <= 1030; x += 165) {
      if (Math.abs(x) > 121) line(ctx, project, [x,-525,0], [x,1730,0], "#40505a", 1.6);
    }
    for (let y = -520; y <= 1730; y += 23) {
      line(ctx, project, [-37,y,1], [37,y,1], "#546570", 2.3);
    }
    line(ctx, project, [-26,-535,2], [-26,1740,2], "#9ea99d", 2.65);
    line(ctx, project, [26,-535,2], [26,1740,2], "#9ea99d", 2.65);

    const ordered = buildings.map((building) => ({
      building, depth: project([building.x + building.width / 2, building.y + building.length / 2, 0]).depth,
    })).sort((a,b) => b.depth - a.depth);
    for (const {building} of ordered) renderBuilding(ctx, project, building, eyeX);

    // A rolling highlight on the tracks converges into the map's Seoul marker.
    for (let i = 12; i > 0; i--) {
      const marker = project([0,pivotY - i * 13,1]);
      ctx.beginPath();
      ctx.arc(marker.x, marker.y, 2.1 + (12-i)*.24, 0, Math.PI*2);
      ctx.fillStyle = `rgba(230,126,105,${(13-i)*.049})`;
      ctx.fill();
    }
    const edge = ctx.createLinearGradient(0,0,0,1080);
    edge.addColorStop(0, "#0b1422b0");
    edge.addColorStop(.27, "#0b142200");
    edge.addColorStop(.75, "#0b142200");
    edge.addColorStop(1, "#0b1422a8");
    ctx.fillStyle = edge;
    ctx.fillRect(0,0,1920,1080);
  }, [anchor.x, anchor.y, opacity, time]);

  return <div className="city-opening" style={{opacity}}>
    <canvas className="city-canvas" ref={canvas} width={1920} height={1080}/>
    <span className="city-note">도시 공간 개념도</span>
  </div>;
}
