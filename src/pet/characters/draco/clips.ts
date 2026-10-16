import type { Clip } from "@/pet/anim";
import { wobble } from "@/pet/shake";

/** ② 드라코 동작(설계 드라코 4-1). 각도는 도, 위치는 px(크기 1 기준). 반복 동작은 loop */
export const clips: Record<string, Clip> = {
  // ── 아기 ──
  fly: { ms: 360, loop: true, tracks: {
    "wing-l": [{ t: 0, rot: 20 }, { t: 180, rot: -40 }, { t: 360, rot: 20 }],
    "wing-r": [{ t: 0, rot: -20 }, { t: 180, rot: 40 }, { t: 360, rot: -20 }],
    "leg-l": [{ t: 0, rot: 18 }], "leg-r": [{ t: 0, rot: -18 }],
    tail: [{ t: 0, rot: -10 }, { t: 180, rot: 6 }, { t: 360, rot: -10 }],
    body: [{ t: 0, y: 0 }, { t: 180, y: -2 }, { t: 360, y: 0 }],
  } },
  flap: { ms: 420, loop: true, tracks: {
    "wing-l": [{ t: 0, rot: 15 }, { t: 210, rot: -32 }, { t: 420, rot: 15 }],
    "wing-r": [{ t: 0, rot: -15 }, { t: 210, rot: 32 }, { t: 420, rot: -15 }],
    body: [{ t: 0, y: 0 }, { t: 210, y: -3 }, { t: 420, y: 0 }],
    "leg-l": [{ t: 0, rot: 10 }], "leg-r": [{ t: 0, rot: -10 }],
  } },
  land: { ms: 380, tracks: {
    body: [{ t: 0, sx: 1, sy: 1 }, { t: 90, sx: 1.1, sy: 0.86 }, { t: 220, sx: 0.97, sy: 1.05 }, { t: 380, sx: 1, sy: 1 }],
    "wing-l": [{ t: 0, rot: -30 }, { t: 380, rot: 0 }], "wing-r": [{ t: 0, rot: 30 }, { t: 380, rot: 0 }],
  } },
  blink: { ms: 220, tracks: { eyes: [{ t: 0, img: "eyes-closed" }, { t: 200, img: "eyes-open" }] } },
  "tail-wag": { ms: 900, tracks: {
    tail: [{ t: 0, rot: 0 }, { t: 225, rot: 18 }, { t: 450, rot: -12 }, { t: 675, rot: 14 }, { t: 900, rot: 0 }],
    "tail-tip": [{ t: 0, rot: 0 }, { t: 300, rot: -15 }, { t: 600, rot: 12 }, { t: 900, rot: 0 }],
  } },
  "look-around": { ms: 1600, tracks: {
    head: [{ t: 0, rot: 0 }, { t: 400, rot: -14 }, { t: 800, rot: -14 }, { t: 1100, rot: 14 }, { t: 1400, rot: 14 }, { t: 1600, rot: 0 }],
    eyes: [{ t: 0, img: "eyes-open" }, { t: 700, img: "eyes-closed" }, { t: 800, img: "eyes-open" }],
  } },
  inhale: { ms: 700, tracks: {
    body: [{ t: 0, sx: 1, sy: 1 }, { t: 700, sx: 1.12, sy: 1.08, ease: "out" }],
    head: [{ t: 0, rot: 0 }, { t: 700, rot: -10 }],
    mouth: [{ t: 0, img: "mouth-o" }],
  } },
  "breath-fire": { ms: 1400, tracks: {
    body: [{ t: 0, sx: 1.12, sy: 1.08 }, { t: 150, sx: 0.96, sy: 0.98, ease: "out" }, { t: 1400, sx: 1, sy: 1 }],
    head: [{ t: 0, rot: -10 }, { t: 150, rot: 8, ease: "out" }, { t: 1250, rot: 8 }, { t: 1400, rot: 0 }],
    mouth: [{ t: 0, img: "mouth-open" }, { t: 1300, img: "mouth-smile" }],
    eyes: [{ t: 0, img: "eyes-angry" }, { t: 1300, img: "eyes-open" }],
  } },
  "breath-fire-big": { ms: 2400, tracks: {
    body: [{ t: 0, sx: 1.18, sy: 1.12 }, { t: 200, sx: 0.94, sy: 0.96, ease: "out" }, { t: 2200, sx: 0.98, sy: 0.98 }, { t: 2400, sx: 1, sy: 1 }],
    head: [{ t: 0, rot: -14 }, { t: 200, rot: 10, ease: "out" }, ...wobble(2000, 100, 2, { decay: false }).slice(1).map((k) => ({ ...k, t: k.t + 200, rot: 10 + (k.rot ?? 0) })), { t: 2400, rot: 0 }],
    mouth: [{ t: 0, img: "mouth-open" }, { t: 2300, img: "mouth-o" }],
    eyes: [{ t: 0, img: "eyes-angry" }],
  } },
  pant: { ms: 1600, tracks: {
    body: [{ t: 0, sy: 1 }, { t: 200, sy: 0.94 }, { t: 400, sy: 1.02 }, { t: 600, sy: 0.94 }, { t: 800, sy: 1.02 }, { t: 1000, sy: 0.94 }, { t: 1200, sy: 1.02 }, { t: 1600, sy: 1 }],
    head: [{ t: 0, rot: 12 }, { t: 1600, rot: 4 }],
    mouth: [{ t: 0, img: "mouth-open" }, { t: 1500, img: "mouth-smile" }],
    eyes: [{ t: 0, img: "eyes-tired" }, { t: 1500, img: "eyes-open" }],
    "arm-l": [{ t: 0, rot: 30 }, { t: 1600, rot: 0 }], "arm-r": [{ t: 0, rot: -30 }, { t: 1600, rot: 0 }],
  } },
  smug: { ms: 1200, tracks: {
    head: [{ t: 0, rot: 0 }, { t: 300, rot: -12, ease: "back" }, { t: 1000, rot: -12 }, { t: 1200, rot: 0 }],
    eyes: [{ t: 0, img: "eyes-happy" }, { t: 1150, img: "eyes-open" }],
    mouth: [{ t: 0, img: "mouth-smile" }],
    "arm-l": [{ t: 0, rot: 0 }, { t: 300, rot: -70 }, { t: 1000, rot: -70 }, { t: 1200, rot: 0 }],
    "arm-r": [{ t: 0, rot: 0 }, { t: 300, rot: 70 }, { t: 1000, rot: 70 }, { t: 1200, rot: 0 }],
    body: [{ t: 0, sy: 1 }, { t: 300, sy: 1.06 }, { t: 1200, sy: 1 }],
  } },
  spin: { ms: 700, tracks: {
    body: [{ t: 0, rot: 0 }, { t: 700, rot: 360 }],
    eyes: [{ t: 0, img: "eyes-happy" }, { t: 680, img: "eyes-open" }],
  } },
  "juggle-arms": { ms: 600, loop: true, tracks: {
    "arm-l": [{ t: 0, rot: -30 }, { t: 300, rot: -80 }, { t: 600, rot: -30 }],
    "arm-r": [{ t: 0, rot: 80 }, { t: 300, rot: 30 }, { t: 600, rot: 80 }],
    head: [{ t: 0, rot: -6 }, { t: 300, rot: 6 }, { t: 600, rot: -6 }],
    eyes: [{ t: 0, img: "eyes-happy" }], mouth: [{ t: 0, img: "mouth-smile" }],
  } },
  stomp: { ms: 1200, tracks: {
    "leg-l": [{ t: 0, rot: 0 }, { t: 150, rot: -25 }, { t: 300, rot: 0, ease: "in" }, { t: 600, rot: 0 }, { t: 750, rot: -25 }, { t: 900, rot: 0, ease: "in" }],
    "leg-r": [{ t: 300, rot: 0 }, { t: 450, rot: 25 }, { t: 600, rot: 0, ease: "in" }, { t: 900, rot: 0 }, { t: 1050, rot: 25 }, { t: 1200, rot: 0, ease: "in" }],
    body: [{ t: 0, y: 0 }, { t: 300, y: 2 }, { t: 350, y: 0 }, { t: 600, y: 2 }, { t: 650, y: 0 }, { t: 900, y: 2 }, { t: 950, y: 0 }, { t: 1200, y: 2 }],
    eyes: [{ t: 0, img: "eyes-angry" }], mouth: [{ t: 0, img: "mouth-grit" }],
    "arm-l": [{ t: 0, rot: -40 }], "arm-r": [{ t: 0, rot: 40 }],
  } },
  glare: { ms: 1400, tracks: {
    head: [{ t: 0, rot: 0, x: 0 }, { t: 300, rot: 10, x: 3 }, { t: 1400, rot: 10, x: 3 }],
    eyes: [{ t: 0, img: "eyes-angry" }], mouth: [{ t: 0, img: "mouth-grit" }],
    body: [{ t: 0, sx: 1 }, { t: 200, sx: 1.05 }, { t: 400, sx: 1 }, { t: 600, sx: 1.05 }, { t: 800, sx: 1 }, { t: 1000, sx: 1.05 }, { t: 1200, sx: 1 }, { t: 1400, sx: 1 }],
  } },
  peek: { ms: 1200, tracks: {
    body: [{ t: 0, y: 22, sy: 0.9 }, { t: 600, y: 6, sy: 1.05, ease: "back" }, { t: 1200, y: 6, sy: 1 }],
    eyes: [{ t: 0, img: "eyes-closed" }, { t: 700, img: "eyes-open" }],
    "wing-l": [{ t: 0, rot: 30 }], "wing-r": [{ t: 0, rot: -30 }],
  } },
  "wings-open": { ms: 700, tracks: {
    body: [{ t: 0, y: 6 }, { t: 700, y: 0 }],
    "wing-l": [{ t: 0, rot: 30 }, { t: 350, rot: -50, ease: "back" }, { t: 700, rot: 10 }],
    "wing-r": [{ t: 0, rot: -30 }, { t: 350, rot: 50, ease: "back" }, { t: 700, rot: -10 }],
    eyes: [{ t: 0, img: "eyes-happy" }], mouth: [{ t: 0, img: "mouth-open" }],
  } },

  // 부르기 버튼에서 튀어나옴 / 들어감(설계 고침 3장)
  pop: { ms: 420, tracks: {
    body: [{ t: 0, sx: 0.05, sy: 0.05 }, { t: 90, sx: 0.5, sy: 0.7 }, { t: 220, sx: 1.15, sy: 1.12 }, { t: 320, sx: 0.95, sy: 0.98 }, { t: 420, sx: 1, sy: 1 }],
    "wing-l": [{ t: 0, rot: 30 }, { t: 220, rot: -40 }, { t: 420, rot: 10 }], "wing-r": [{ t: 0, rot: -30 }, { t: 220, rot: 40 }, { t: 420, rot: -10 }],
    eyes: [{ t: 0, img: "eyes-happy" }, { t: 400, img: "eyes-open" }], mouth: [{ t: 0, img: "mouth-open" }, { t: 400, img: "mouth-smile" }],
  } },
  shrink: { ms: 340, tracks: {
    body: [{ t: 0, sx: 1, sy: 1 }, { t: 110, sx: 1.1, sy: 0.9 }, { t: 340, sx: 0.05, sy: 0.05, ease: "in" }],
    eyes: [{ t: 0, img: "eyes-happy" }],
  } },
  // 둘러보기: 고개 숙여 내려다보며 살짝 둥실(반복)
  peer: { ms: 1200, loop: true, tracks: {
    head: [{ t: 0, rot: 10 }, { t: 600, rot: 14 }, { t: 1200, rot: 10 }],
    body: [{ t: 0, y: 0 }, { t: 600, y: -2 }, { t: 1200, y: 0 }],
    "wing-l": [{ t: 0, rot: 12 }, { t: 300, rot: -22 }, { t: 600, rot: 12 }, { t: 900, rot: -22 }, { t: 1200, rot: 12 }],
    "wing-r": [{ t: 0, rot: -12 }, { t: 300, rot: 22 }, { t: 600, rot: -12 }, { t: 900, rot: 22 }, { t: 1200, rot: -12 }],
    eyes: [{ t: 0, img: "eyes-open" }], mouth: [{ t: 0, img: "mouth-smile" }],
  } },
  // 큰 결제 앞에서 살짝 화냄
  huff: { ms: 700, tracks: {
    body: [{ t: 0, sx: 1, sy: 1 }, { t: 120, sx: 1.08, sy: 0.94 }, { t: 260, sx: 0.98, sy: 1.04 }, { t: 400, sx: 1.06, sy: 0.96 }, { t: 700, sx: 1, sy: 1 }],
    head: [{ t: 0, rot: 0 }, { t: 150, rot: 8 }, { t: 700, rot: 6 }],
    eyes: [{ t: 0, img: "eyes-angry" }], mouth: [{ t: 0, img: "mouth-grit" }],
  } },
  // 한도 카드 가장자리를 붙잡고 끌기(반복)
  grab: { ms: 500, loop: true, tracks: {
    "arm-l": [{ t: 0, rot: -95 }, { t: 250, rot: -105 }, { t: 500, rot: -95 }], "arm-r": [{ t: 0, rot: 95 }, { t: 250, rot: 105 }, { t: 500, rot: 95 }],
    body: [{ t: 0, rot: -8 }, { t: 250, rot: -11 }, { t: 500, rot: -8 }],
    "wing-l": [{ t: 0, rot: 20 }, { t: 250, rot: -40 }, { t: 500, rot: 20 }], "wing-r": [{ t: 0, rot: -20 }, { t: 250, rot: 40 }, { t: 500, rot: -20 }],
    eyes: [{ t: 0, img: "eyes-closed" }], mouth: [{ t: 0, img: "mouth-grit" }],
  } },

  // ── 알 ──
  // 방의 알: 숨 쉬듯 살짝 기울며 둥실
  "egg-sway": { ms: 2400, tracks: { egg: [{ t: 0, rot: -2, y: 0 }, { t: 1200, rot: 2, y: -1.5 }, { t: 2400, rot: -2, y: 0 }] } },
  "egg-tap": { ms: 560, tracks: { egg: [
    { t: 0, rot: 0, sy: 1 }, { t: 70, rot: 0, sy: 0.92 }, { t: 170, rot: -9, sy: 1.04 }, { t: 300, rot: 6, sy: 1 }, { t: 430, rot: -2 }, { t: 560, rot: 0 },
  ] } },
  "egg-glow-shake": { ms: 2200, tracks: {
    egg: wobble(2200, 80, (u) => 2 + 12 * u, { decay: false }),
    glow: [{ t: 0, opacity: 0 }, { t: 1600, opacity: 0.9 }, { t: 2200, opacity: 1 }],
    crack: [{ t: 0, img: "egg-crack-1" }, { t: 450, img: "egg-crack-2" }, { t: 900, img: "egg-crack-3" }],
  } },
  "egg-burst": { ms: 700, tracks: {
    "shell-top": [{ t: 0, opacity: 1, x: 0, y: 0, rot: 0 }, { t: 700, opacity: 0, x: 40, y: -90, rot: 200, ease: "out" }],
    egg: [{ t: 0, img: "egg-shell-bottom" }],
    crack: [{ t: 0, opacity: 0 }],
    glow: [{ t: 0, opacity: 1 }, { t: 700, opacity: 0 }],
  } },
};
