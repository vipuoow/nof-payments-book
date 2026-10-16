import { ease } from "@/pet/anim";
import type { FxCtx, FxDef } from "@/pet/character";

/**
 * ④ 불 속성 효과(설계 드라코 4-1). 만화풍으로 겹겹이 칠한 불꽃 모양.
 * 막대에는 신호만 준다: push(막대가 밀리는 px), scorch(끝 그을림 0~1). 한도 카드에는 pull(카드 너비 비율, +오른쪽).
 */
const DROP = "M0 -10 C6 -4 7 3 0 8 C-7 3 -6 -4 0 -10Z";
/** 카드를 끝까지 끌어내는 시간(ms). 그 뒤에는 효과가 끝날 때까지 밖에 머문다 */
const CARD_OUT_MS = 300;
/** 끌어낸 카드가 효과가 끝나기 전에 제자리로 돌아오는 시간(ms). 새 달이 너무 늦을 때만 보인다 */
const CARD_BACK_MS = 350;
/**
 * 끌어 나가기(dir -1 왼쪽, 1 오른쪽): 지금 자리(pull0, 보통 0)에서 점점 빠르게 카드 너비만큼 나가 머문다.
 * 효과가 끝나 가면 나간 쪽에서 감속하며 제자리로 돌아온다(툭 튀지 않게)
 */
const cardOut = (dir: -1 | 1): FxDef => ({
  draw: () => null,
  bar: (c) => {
    const from = c.pull0 ?? 0;
    const out = from + (dir - from) * ease("in", c.t / CARD_OUT_MS);
    const back = (c.ms - c.t) / CARD_BACK_MS;
    return { pull: back < 1 ? out * ease("out", back) : out };
  },
});
/** 들어오기(움직이는 쪽 dir): 반대쪽 바깥에서 감속하며 제자리(0)로 */
const cardIn = (dir: -1 | 1): FxDef => ({ draw: () => null, bar: (c) => ({ pull: dir * ease("out", c.u) - dir }) });

/** 켜지고 꺼지는 정도(0~1) */
const env = (u: number, inn = 0.12, out = 0.2) => Math.max(0, Math.min(1, u / inn, (1 - u) / out));

function Flame({ x, y, s, rot = 0, o = 1 }: { x: number; y: number; s: number; rot?: number; o?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>
      <path d={DROP} fill="#ff5a2e" />
      <path d={DROP} fill="#ffa62b" transform="scale(.68)" />
      <path d={DROP} fill="#fff2a8" transform="scale(.36)" />
    </g>
  );
}

/** 입에서 목표까지 불꽃 줄기. 꼬리가 입 쪽을 향하게 눕힌다 */
function stream(c: FxCtx, power: number) {
  const from = c.mouth;
  const to = c.target ?? { x: from.x + 140 * c.facing, y: from.y + 10 };
  const k = env(c.u);
  const ang = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  const n = Math.round(8 * power);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const p = (c.t / 480 + i / n) % 1;
        const x = from.x + (to.x - from.x) * p;
        const y = from.y + (to.y - from.y) * p + Math.sin(c.t / 70 + i * 1.7) * 4 * p;
        return <Flame key={i} x={x} y={y} s={(0.5 + p * 1.4) * power * k * c.scale} rot={ang - 90} o={1 - p * 0.5} />;
      })}
    </g>
  );
}

/**
 * 줄 전체를 쓰는 불 브레스. 캐릭터는 줄 오른쪽 위에 떠 있고 target은 줄 왼쪽 끝.
 * 입에서 넓게 퍼지는 불기둥(빛 + 겹친 불꽃)의 끝이 캐릭터 바로 아래에서 줄 왼쪽 끝까지 갔다가 되돌아오고,
 * 지나간 자리에는 줄을 따라 불길이 일렁이며 남는다
 */
function sweep(c: FxCtx) {
  const from = c.mouth;
  const end = c.target ?? { x: from.x - 280, y: from.y + 40 };
  const start = { x: from.x, y: end.y };
  const k = env(c.u, 0.08, 0.18);
  const s = 0.5 - 0.5 * Math.cos(2 * Math.PI * Math.min(1, c.u));
  const tip = { x: start.x + (end.x - start.x) * s, y: start.y + (end.y - start.y) * s };
  // 왼쪽 끝까지 간 뒤에는 줄 전체가 탄다
  const reached = c.u < 0.5 ? s : 1;
  const dx = tip.x - from.x;
  const dy = tip.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  // 불기둥 끝의 반폭(입 쪽은 좁고 끝으로 갈수록 넓다)
  const w = 30 * c.scale * k;
  const cone = (f: number) =>
    `M${from.x} ${from.y} L${tip.x + nx * w * f} ${tip.y + ny * w * f} Q${tip.x + (dx / len) * w * f} ${tip.y + (dy / len) * w * f} ${tip.x - nx * w * f} ${tip.y - ny * w * f}Z`;
  const left = Math.min(start.x, start.x + (end.x - start.x) * reached);
  const right = start.x;
  const n = 24;
  const m = 14;
  return (
    <g>
      {/* 줄을 따라 남는 열기와 불길 */}
      <rect x={left - 10} y={end.y - 22} width={Math.max(0, right - left + 20)} height={44} rx={22} fill="#ff7a2e" opacity={0.22 * k} />
      {Array.from({ length: m }, (_, i) => {
        const q = (i + 0.5) / m;
        if (q > reached) return null;
        const x = start.x + (end.x - start.x) * q + Math.sin(i * 7.3) * 6;
        const flick = 0.7 + 0.3 * Math.sin(c.t / 85 + i * 2.1);
        return <Flame key={`t${i}`} x={x} y={end.y + 6 - 6 * flick} s={2 * flick * k * c.scale} o={0.9} />;
      })}
      {/* 불기둥: 바깥 빛과 안쪽 밝은 빛 */}
      <path d={cone(1)} fill="#ff5a2e" opacity={0.45 * k} />
      <path d={cone(0.55)} fill="#ffc24a" opacity={0.6 * k} />
      {Array.from({ length: n }, (_, i) => {
        const p = (c.t / 360 + i / n) % 1;
        // 불길은 끝으로 갈수록 넓게 퍼진다
        const spread = Math.sin(c.t / 55 + i * 1.9) * w * 0.8 * p;
        const x = from.x + dx * p + nx * spread;
        const y = from.y + dy * p + ny * spread;
        return <Flame key={i} x={x} y={y} s={(0.7 + p * 2.2) * k * c.scale} rot={ang - 90} o={1 - p * 0.35} />;
      })}
    </g>
  );
}

function Star({ x, y, s, o }: { x: number; y: number; s: number; o: number }) {
  return <path d="M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5Z" fill="#ffe58a" transform={`translate(${x} ${y}) scale(${s})`} opacity={o} />;
}

export const fireFx: Record<string, FxDef> = {
  // 한도 카드 끌어 넘기기(설계 달 넘기기 2026-10-16): 드라코가 카드를 화면 밖으로 끌어내고, 새 달 카드는 반대쪽에서 들어온다.
  // 이름의 left/right는 카드가 움직이는 쪽. 그림은 드라코 팔이 대신한다
  "card-out-left": cardOut(-1),
  "card-out-right": cardOut(1),
  "card-in-left": cardIn(-1),
  "card-in-right": cardIn(1),
  flame: {
    draw: (c) => stream(c, 1),
    bar: (c) => ({ push: 7 * env(c.u), scorch: Math.min(0.6, c.u * 1.5) }),
  },
  // 결제 줄 전체에 쓰는 브레스(at: tx-focus-start). 줄은 크게 그을린다
  "flame-sweep": {
    draw: sweep,
    bar: (c) => ({ scorch: Math.min(0.9, c.u * 2) }),
  },
  "flame-big": {
    draw: (c) => stream(c, 1.5),
    bar: (c) => ({ push: 13 * env(c.u), scorch: Math.min(0.85, c.u * 1.5) }),
  },
  "fire-ring": {
    draw: (c) => {
      const k = env(c.u);
      const cx = c.head.x;
      const cy = c.head.y - 30 * c.scale;
      const r = 26 * c.scale * k;
      return (
        <g>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2 + c.t / 260;
            return <Flame key={i} x={cx + Math.cos(a) * r} y={cy + Math.sin(a) * r * 0.45} s={0.7 * k * c.scale} rot={(a * 180) / Math.PI + 90} />;
          })}
        </g>
      );
    },
  },
  juggle: {
    draw: (c) => {
      const k = env(c.u, 0.08, 0.1);
      return (
        <g>
          {[0, 1, 2].map((i) => {
            const th = (c.t / 700 + i / 3) * Math.PI * 2;
            const x = c.body.x + Math.cos(th) * 18 * c.scale;
            const y = c.head.y - (24 + Math.abs(Math.sin(th)) * 26) * c.scale;
            return <Flame key={i} x={x} y={y} s={0.6 * k * c.scale} />;
          })}
        </g>
      );
    },
  },
  fireworks: {
    draw: (c) => (
      <g>
        {[0.1, 0.4, 0.68].map((at, i) => {
          const local = (c.u - at) / 0.32;
          if (local < 0 || local > 1) return null;
          const dx = [-34, 6, 38][i] * c.scale;
          const top = { x: c.mouth.x + dx, y: c.mouth.y - 95 * c.scale };
          if (local < 0.4) {
            const p = local / 0.4;
            return <Flame key={i} x={c.mouth.x + dx * p} y={c.mouth.y - 95 * c.scale * p} s={0.45 * c.scale} />;
          }
          const p = (local - 0.4) / 0.6;
          return (
            <g key={i} opacity={1 - p}>
              {Array.from({ length: 10 }, (_, j) => {
                const a = (j / 10) * Math.PI * 2;
                const r = 6 + 26 * p;
                return <line key={j} x1={top.x + Math.cos(a) * r * 0.5} y1={top.y + Math.sin(a) * r * 0.5} x2={top.x + Math.cos(a) * r} y2={top.y + Math.sin(a) * r}
                  stroke={j % 2 ? "#ffd23f" : "#ff6b3d"} strokeWidth={2.2} strokeLinecap="round" />;
              })}
            </g>
          );
        })}
      </g>
    ),
  },
  smoke: {
    draw: (c) => (
      <g>
        {[0, 1, 2, 3].map((i) => {
          const p = (c.t / 900 + i / 4) % 1;
          const side = i % 2 ? 1 : -1;
          return <circle key={i} cx={c.head.x + side * (6 + p * 10) * c.scale} cy={c.head.y - p * 30 * c.scale} r={(3 + p * 7) * c.scale}
            fill="#9a9a9a" opacity={(1 - p) * 0.55 * env(c.u)} />;
        })}
      </g>
    ),
  },
  anger: {
    draw: (c) => {
      const pulse = 1 + 0.15 * Math.sin(c.t / 80);
      return (
        <text x={c.head.x + 16 * c.scale} y={c.head.y - 22 * c.scale} fontSize={18 * c.scale * pulse} textAnchor="middle" opacity={env(c.u, 0.05, 0.15)}>
          💢
        </text>
      );
    },
  },
  sparkle: {
    draw: (c) => (
      <g>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2 + 0.6;
          const tw = 0.5 + 0.5 * Math.sin(c.t / 120 + i * 1.3);
          return <Star key={i} x={c.body.x + Math.cos(a) * 26 * c.scale} y={c.body.y + Math.sin(a) * 22 * c.scale} s={0.6 + tw * 0.5} o={tw * env(c.u)} />;
        })}
      </g>
    ),
  },
  "shell-bits": {
    draw: (c) => (
      <g>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
          const d = 46 * c.u * c.scale;
          const x = c.start.x + Math.cos(a) * d;
          const y = c.start.y - 24 * c.scale + Math.sin(a) * d + 60 * c.u * c.u * c.scale;
          return <path key={i} d="M-4 -3 L4 -2 L1 4Z" fill="#fff3dc" stroke="#e9c89a" strokeWidth={0.8}
            transform={`translate(${x} ${y}) rotate(${c.t / 3 + i * 40})`} opacity={1 - c.u} />;
        })}
      </g>
    ),
  },
  flash: {
    draw: (c) => <circle cx={c.start.x} cy={c.start.y - 21 * c.scale} r={10 + 80 * c.u} fill="#fffbe0" opacity={1 - c.u} />,
  },
  // 부화 중 아기 앞에 남는 아래 껍데기(처음 알 자리에 고정)
  "shell-bottom": {
    draw: (c) => (
      <g transform={`translate(${c.start.x - 18.5 * c.scale} ${c.start.y - 42 * c.scale}) scale(${c.scale})`} opacity={env(c.u, 0.01, 0.15)}>
        {c.img("egg-shell-bottom", 37, 42)}
      </g>
    ),
  },
};
