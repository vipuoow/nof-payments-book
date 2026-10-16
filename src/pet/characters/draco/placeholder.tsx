import type { ReactNode } from "react";
import type { DracoImg } from "./imgs";

/**
 * 그림이 오기 전 쓰는 임시 드라코(코드로 그린 도형). 주황색 아기 용, 분홍 하트 꼬리 끝(불 없음), 등 뒤 작은 날개 한 쌍.
 * 상자(w×h) 안에 그린다. 그림이 오면 art.ts에 파일만 적으면 이것 대신 그림이 나온다.
 */
const ORANGE = "#ff9442";
const DARK = "#e0702a";
const BELLY = "#ffe2b8";
const PINK = "#ff6fa5";
const CREAM = "#fff3dc";
const SHELL = "#e9c89a";
const INK = "#3a2416";

const eggPath = (w: number, h: number) =>
  `M${w / 2} 0 C${w * 0.95} 0 ${w} ${h * 0.55} ${w} ${h * 0.68} C${w} ${h * 0.9} ${w * 0.78} ${h} ${w / 2} ${h} C${w * 0.22} ${h} 0 ${h * 0.9} 0 ${h * 0.68} C0 ${h * 0.55} ${w * 0.05} 0 ${w / 2} 0Z`;
const crack = (pts: Array<[number, number]>, w: number, h: number, key: number) => (
  <polyline key={key} points={pts.map(([x, y]) => `${x * w},${y * h}`).join(" ")} fill="none" stroke="#8a5a2b" strokeWidth={1.4} strokeLinejoin="round" />
);
const CRACKS: Array<Array<[number, number]>> = [
  [[0.35, 0.3], [0.45, 0.4], [0.38, 0.48], [0.5, 0.56]],
  [[0.62, 0.22], [0.56, 0.34], [0.66, 0.42], [0.6, 0.5]],
  [[0.2, 0.55], [0.32, 0.6], [0.26, 0.7], [0.4, 0.74]],
];
const zigzag = (w: number, y: number) =>
  Array.from({ length: 7 }, (_, i) => `${(i / 6) * w},${y + (i % 2 ? 3 : -3)}`).join(" L");
const eye = (cx: number, cy: number, kind: string, key: number): ReactNode => {
  switch (kind) {
    case "eyes-closed": return <path key={key} d={`M${cx - 4} ${cy} Q${cx} ${cy + 3} ${cx + 4} ${cy}`} stroke={INK} strokeWidth={1.6} fill="none" strokeLinecap="round" />;
    case "eyes-happy": return <path key={key} d={`M${cx - 4} ${cy + 1} Q${cx} ${cy - 4} ${cx + 4} ${cy + 1}`} stroke={INK} strokeWidth={1.6} fill="none" strokeLinecap="round" />;
    case "eyes-tired": return <g key={key}><ellipse cx={cx} cy={cy + 1} rx={3} ry={2} fill={INK} /><line x1={cx - 4} y1={cy - 1} x2={cx + 4} y2={cy - 1} stroke={DARK} strokeWidth={1.6} /></g>;
    case "eyes-angry": return <g key={key}><ellipse cx={cx} cy={cy + 1} rx={2.6} ry={3} fill={INK} /><line x1={cx - 4} y1={cy - (key ? 5 : 3)} x2={cx + 4} y2={cy - (key ? 3 : 5)} stroke={INK} strokeWidth={1.6} strokeLinecap="round" /></g>;
    default: return <g key={key}><ellipse cx={cx} cy={cy} rx={2.8} ry={3.4} fill={INK} /><circle cx={cx + 1} cy={cy - 1.3} r={1} fill="#fff" /></g>;
  }
};

const SHAPES: Record<DracoImg, (w: number, h: number) => ReactNode> = {
  none: () => null,
  "egg-base": (w, h) => (
    <g>
      <path d={eggPath(w, h)} fill={CREAM} stroke={SHELL} strokeWidth={1.2} />
      <circle cx={w * 0.3} cy={h * 0.62} r={w * 0.09} fill="#ffb574" />
      <circle cx={w * 0.7} cy={h * 0.45} r={w * 0.07} fill="#ffb574" />
      <path d={`M${w * 0.55} ${h * 0.78} c-2 -3 -6 -1 -4 2 l4 4 l4 -4 c2 -3 -2 -5 -4 -2z`} fill={PINK} />
    </g>
  ),
  "egg-crack-1": (w, h) => <g>{CRACKS.slice(0, 1).map((p, i) => crack(p, w, h, i))}</g>,
  "egg-crack-2": (w, h) => <g>{CRACKS.slice(0, 2).map((p, i) => crack(p, w, h, i))}</g>,
  "egg-crack-3": (w, h) => <g>{CRACKS.map((p, i) => crack(p, w, h, i))}</g>,
  // 실제 그림처럼 알 전체 크기 상자의 위쪽(약 43%)에만 그린다
  "egg-shell-top": (w, full) => {
    const h = full * 0.43;
    return <path d={`M0 ${h} C0 ${h * 0.3} ${w * 0.25} 0 ${w / 2} 0 C${w * 0.75} 0 ${w} ${h * 0.3} ${w} ${h} L${zigzag(w, h).split(" L").reverse().join(" L")}Z`} fill={CREAM} stroke={SHELL} strokeWidth={1.2} />;
  },
  "egg-shell-bottom": (w, h) => <path d={`M${zigzag(w, h * 0.42)} L${w} ${h * 0.68} C${w} ${h * 0.9} ${w * 0.78} ${h} ${w / 2} ${h} C${w * 0.22} ${h} 0 ${h * 0.9} 0 ${h * 0.68}Z`} fill={CREAM} stroke={SHELL} strokeWidth={1.2} />,
  "egg-glow": (w, h) => (
    <g>
      <circle cx={w / 2} cy={h / 2} r={w / 2} fill="#fff6b0" opacity={0.35} />
      <circle cx={w / 2} cy={h / 2} r={w * 0.34} fill="#fff6b0" opacity={0.5} />
    </g>
  ),
  body: (w, h) => (
    <g>
      <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={ORANGE} />
      <ellipse cx={w / 2} cy={h * 0.58} rx={w * 0.3} ry={h * 0.34} fill={BELLY} />
    </g>
  ),
  head: (w, h) => (
    <g>
      <path d={`M${w * 0.28} ${h * 0.18} l-3 -7 l7 4z M${w * 0.72} ${h * 0.18} l3 -7 l-7 4z`} fill="#ffd27a" />
      <ellipse cx={w / 2} cy={h * 0.55} rx={w / 2} ry={h * 0.45} fill={ORANGE} />
      <ellipse cx={w * 0.18} cy={h * 0.7} rx={3.5} ry={2.2} fill={PINK} opacity={0.6} />
      <ellipse cx={w * 0.82} cy={h * 0.7} rx={3.5} ry={2.2} fill={PINK} opacity={0.6} />
    </g>
  ),
  "arm-l": (w, h) => <rect x={0} y={0} width={w} height={h} rx={w / 2} fill={ORANGE} stroke={DARK} strokeWidth={0.8} />,
  "arm-r": (w, h) => <rect x={0} y={0} width={w} height={h} rx={w / 2} fill={ORANGE} stroke={DARK} strokeWidth={0.8} />,
  "leg-l": (w, h) => <rect x={0} y={0} width={w} height={h} rx={w * 0.4} fill={DARK} />,
  "leg-r": (w, h) => <rect x={0} y={0} width={w} height={h} rx={w * 0.4} fill={DARK} />,
  "wing-l": (w, h) => <path d={`M${w} ${h * 0.8} Q${w * 0.4} ${h} 0 ${h * 0.2} Q${w * 0.5} ${h * 0.1} ${w} ${h * 0.5}Z`} fill="#ffb066" stroke={DARK} strokeWidth={0.9} />,
  "wing-r": (w, h) => <path d={`M0 ${h * 0.8} Q${w * 0.6} ${h} ${w} ${h * 0.2} Q${w * 0.5} ${h * 0.1} 0 ${h * 0.5}Z`} fill="#ffb066" stroke={DARK} strokeWidth={0.9} />,
  tail: (w, h) => <path d={`M0 ${h * 0.2} Q${w * 0.6} ${h * 0.1} ${w} ${h * 0.5} Q${w * 0.6} ${h} 0 ${h * 0.85}Z`} fill={ORANGE} />,
  "tail-tip": (w, h) => <path d={`M${w / 2} ${h} L${w * 0.08} ${h * 0.5} C${-w * 0.08} ${h * 0.2} ${w * 0.3} 0 ${w / 2} ${h * 0.28} C${w * 0.7} 0 ${w * 1.08} ${h * 0.2} ${w * 0.92} ${h * 0.5}Z`} fill={PINK} />,
  "eyes-open": (w, h) => <g>{eye(w * 0.25, h / 2, "eyes-open", 0)}{eye(w * 0.75, h / 2, "eyes-open", 1)}</g>,
  "eyes-closed": (w, h) => <g>{eye(w * 0.25, h / 2, "eyes-closed", 0)}{eye(w * 0.75, h / 2, "eyes-closed", 1)}</g>,
  "eyes-happy": (w, h) => <g>{eye(w * 0.25, h / 2, "eyes-happy", 0)}{eye(w * 0.75, h / 2, "eyes-happy", 1)}</g>,
  "eyes-angry": (w, h) => <g>{eye(w * 0.25, h / 2, "eyes-angry", 0)}{eye(w * 0.75, h / 2, "eyes-angry", 1)}</g>,
  "eyes-tired": (w, h) => <g>{eye(w * 0.25, h / 2, "eyes-tired", 0)}{eye(w * 0.75, h / 2, "eyes-tired", 1)}</g>,
  "mouth-smile": (w, h) => <path d={`M${w * 0.15} ${h * 0.3} Q${w / 2} ${h} ${w * 0.85} ${h * 0.3}`} stroke={INK} strokeWidth={1.5} fill="none" strokeLinecap="round" />,
  "mouth-open": (w, h) => <g><ellipse cx={w / 2} cy={h / 2} rx={w * 0.42} ry={h * 0.48} fill="#7a2e1e" /><ellipse cx={w / 2} cy={h * 0.72} rx={w * 0.22} ry={h * 0.18} fill="#ff8a8a" /></g>,
  "mouth-o": (w, h) => <ellipse cx={w / 2} cy={h / 2} rx={w * 0.2} ry={h * 0.32} fill="#7a2e1e" />,
  "mouth-grit": (w, h) => <g><rect x={w * 0.1} y={h * 0.15} width={w * 0.8} height={h * 0.7} rx={2} fill="#fff" stroke={INK} strokeWidth={1.2} /><line x1={w * 0.1} y1={h / 2} x2={w * 0.9} y2={h / 2} stroke={INK} strokeWidth={0.8} /></g>,
};

export function dracoPlaceholder(img: string, w: number, h: number): ReactNode {
  const draw = SHAPES[img as DracoImg];
  return draw ? draw(w, h) : null;
}
