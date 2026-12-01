import {createContext,useContext} from "react";
import {scaleLinear} from "d3-scale";
import {line} from "d3-shape";

export const RevealContext=createContext(1);

export const palette = {
  ink:"#0b1422", cream:"#efe7d6", red:"#e9826b", blue:"#85aec3",
  gold:"#d5b783", sage:"#a1bbb0", pale:"#d1d9d2", dim:"#9eaeb3",
};
const W = 935;
const H = 529;

export type BarRow = {name: string; value: number; display?: string; color?: string};
export type Series = {name: string; values: ReadonlyArray<readonly [number, number]>; color: string};
export type Value = {label: string; text: string; note?: string; color?: string};

export function Bars({rows, extent, unit, progress = 1, projected = false}: {
  rows: readonly BarRow[]; extent: readonly [number, number]; unit: string; progress?: number; projected?: boolean;
}) {
  const play=useContext(RevealContext);
  const origin = 185;
  const chart = scaleLinear().domain(extent).range([origin, 783]);
  const zero = chart(0);
  const lane = Math.min(85, (H - 86) / rows.length);
  return <svg viewBox={`0 0 ${W} ${H}`} className="film-plot" role="img">
    <text className="plot-unit" x="15" y="40">{unit}</text>
    {[extent[0], (extent[0]+extent[1])/2, extent[1]].map((v,i) =>
      <line key={i} x1={chart(v)} x2={chart(v)} y1={70} y2={72 + lane*rows.length} className="plot-grid"/>)}
    <line x1={zero} x2={zero} y1={68} y2={72 + lane*rows.length} className="plot-zero"/>
    {rows.map(({name,value,display,color}, index)=>{
      const y = 97 + lane*index;
      const traced = Math.max(0,Math.min(1,(play-index*.045)*1.35));
      const point = chart(value * Math.min(progress,traced));
      return <g key={name}>
        <text x={15} y={y+7} className="plot-label">{name}</text>
        <rect x={origin} y={y-14} width={598} height={28} fill="#879ca51a"/>
        <rect x={Math.min(zero,point)} width={Math.abs(zero-point)} y={y-14} height={28}
          fill={projected ? "#779fb231" : (color ?? (value < 0 ? palette.blue : palette.red))}
          stroke={projected ? palette.blue : undefined} strokeDasharray={projected ? "6 5" : undefined}/>
        <text x="915" y={y+8} className="plot-number" textAnchor="end" fill={color ?? palette.cream} opacity={.5+.5*traced}>
          {display ?? Intl.NumberFormat("ko-KR").format(value)}
        </text>
      </g>;
    })}
  </svg>;
}

export function Lines({series, yDomain, ticks, years, unit, focus, threshold, marked, decimals = 0, progress = 1}: {
  series: readonly Series[]; yDomain: readonly [number, number]; ticks: readonly number[]; years: readonly number[];
  unit: string; focus?: number; threshold?: number; marked?: readonly number[]; decimals?: number; progress?: number;
}) {
  const play=useContext(RevealContext);
  const dataYears = series.flatMap(({values}) => values.map(([year])=>year));
  const x = scaleLinear().domain([Math.min(...dataYears,...years),Math.max(...dataYears,...years)]).range([104, 905]);
  const y = scaleLinear().domain(yDomain).range([411,93]);
  const buildPath = line<readonly [number,number]>().x(([year])=>x(year)).y(([,value])=>y(value));
  const markerYears = new Set(marked ?? []);
  return <svg viewBox={`0 0 ${W} ${H}`} className="film-plot" role="img">
    <text className="plot-unit" x="30" y="39">{unit}</text>
    {ticks.map(tick=><g key={tick}>
      <line x1={104} x2={905} y1={y(tick)} y2={y(tick)} className={tick===0?"plot-zero":"plot-grid"}/>
      <text className="plot-tick" x={86} y={y(tick)+7} textAnchor="end">{tick.toFixed(decimals)}</text>
    </g>)}
    {threshold !== undefined && <line x1={104} x2={905} y1={y(threshold)} y2={y(threshold)}
      stroke={palette.gold} strokeDasharray="7 6" strokeOpacity=".72"/>}
    {focus !== undefined && <line y1={82} y2={418} x1={x(focus)} x2={x(focus)}
      stroke="#e7c28d" strokeDasharray="6 7" strokeOpacity=".75"/>}
    {years.map(year=><text className="plot-tick" key={year} x={x(year)} y="448" textAnchor="middle">{year}</text>)}
    {series.map(({name,values,color})=><g key={name} opacity={progress}>
      <path d={buildPath(values) ?? undefined} fill="none" stroke={color} strokeWidth={4.5} strokeLinejoin="round" pathLength="1" strokeDasharray={`${play} 1`}/>
      {values.map(([year,value])=><circle key={year} cx={x(year)} cy={y(value)}
        r={markerYears.has(year) || focus===year ? 8 : 4.3} fill={color}
        stroke="#111d28" strokeWidth={2.5}
        opacity={Math.max(0,Math.min(1,(play*.98+.10 - (x(year)-104)/801)*10))}/>)}
    </g>)}
    {series.map(({name,color},i)=>{
      const start = 104 + i * (802 / series.length);
      return <g key={name}>
        <line x1={start} x2={start+28} y1="497" y2="497" stroke={color} strokeWidth={4}/>
        <text className="plot-legend" x={start+37} y="504">{name}</text>
      </g>;
    })}
  </svg>;
}

export function Values({items, columns = 2}: {items: readonly Value[]; columns?: number}) {
  const play=useContext(RevealContext);
  return <div className="film-values" style={{gridTemplateColumns:`repeat(${columns}, minmax(0, 1fr))`}}>
    {items.map(({label,text,note,color},i)=><div className="film-value" key={label}
      style={{translate:`0 ${(1-play)*(10+i*5)}px`}}>
      <div>{label}</div><strong style={{color}}>{text}</strong>{note && <small>{note}</small>}
    </div>)}
  </div>;
}

export function CompareRows({labels, rows}: {labels: readonly [string,string]; rows: readonly {
  name: string; first: string; second: string;
}[]}) {
  const play=useContext(RevealContext);
  const number=(label:string)=>Number.parseFloat(label.replace(/,/g,""));
  return <div className="film-pair-table">
    <div/><div className="pair-first">{labels[0]}</div><div className="pair-second">{labels[1]}</div>
    {rows.map(({name,first,second})=>{
      const max=Math.max(number(first),number(second),1);
      return <div className="film-pair-row" key={name}>
        <span>{name}</span>
        {([first,second] as const).map((amount,index)=><strong key={index}
          className={index===0?"pair-first":"pair-second"}>
          {amount}<span className="pair-meter">
            <i style={{width:`${play*Math.max(0,number(amount))/max*100}%`}}/>
          </span>
        </strong>)}
      </div>;
    })}
  </div>;
}
