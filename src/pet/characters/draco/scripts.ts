import type { Script, Step } from "@/pet/script";

/** 한도 카드 위 정지 비행 자리(막대 끝 왼쪽 위) */
const HOVER = { to: "limit-end", dx: -40, dy: -58 } as const;

const s = (id: string, steps: Step[], extra: Omit<Script, "id" | "steps"> = {}): Script => ({ id, steps, ...extra });

/** ⑤ 드라코 행동 대본(설계 드라코 3장·4-1). 반응 대본은 정지 비행(arrive) 중에 실행된다 */
export const scripts: Record<string, Script> = Object.fromEntries([
  // ── 알 ──
  s("egg-ok", [{ do: "fx", fx: "sparkle", ms: 1400, wait: false }, { do: "play", clip: "egg-bounce" }]),
  s("egg-caution", [{ do: "fx", fx: "sweat", ms: 1400, wait: false }, { do: "play", clip: "egg-shiver" }]),
  s("egg-bad", [{ do: "fx", fx: "push", ms: 1600, wait: false }, { do: "play", clip: "egg-shake-hard" }]),
  s("egg-over", [{ do: "fx", fx: "egg-smoke", ms: 2000, wait: false }, { do: "play", clip: "egg-fume" }]),
  s("egg-tap", [{ do: "play", clip: "egg-tap" }]),
  s("egg-roll-left", [{ do: "play", clip: "egg-roll-left" }]),
  s("egg-roll-right", [{ do: "play", clip: "egg-roll-right" }]),
  // 만나기 직후: 카드 위로 톡 떨어져 한도 선 자리로 굴러간다
  s("egg-drop", [
    { do: "place", to: "limit-card", dx: -120 },
    { do: "play", clip: "egg-drop" },
    { do: "face", dir: 1 },
    { do: "fly", to: "rest", ms: 800, arc: 0, wobble: 0, clip: "egg-rolling" },
  ]),
  s("egg-home", [{ do: "fly", to: "rest", ms: 500, arc: 0, wobble: 0, clip: "egg-rolling" }]),
  // 부화(한 번뿐): 빛남 → 금 번짐 → 크게 흔들림 → 껍데기가 튐 → 아기가 고개를 내밀고 두리번 → 처음 날아올라 대기 자리로
  s("hatch-egg", [
    { do: "play", clip: "egg-glow-shake" },
    { do: "fx", fx: "shell-bits", ms: 900, wait: false },
    { do: "fx", fx: "flash", ms: 400, wait: false },
    { do: "play", clip: "egg-burst" },
  ], { rig: "egg", then: "hatch-baby" }),
  s("hatch-baby", [
    { do: "grow", to: "baby" },
    { do: "fx", fx: "shell-bottom", ms: 3800, wait: false },
    { do: "play", clip: "peek" },
    { do: "play", clip: "look-around" },
    { do: "play", clip: "wings-open" },
    { do: "say", text: "안녕! 나는 {name}", ms: 2200 },
    { do: "fly", to: "rest", arc: 0.5 },
    { do: "play", clip: "land" },
    { do: "signal", name: "hatched" },
  ], { rig: "baby" }),

  // ── 아기: 오가기 ──
  s("enter-top", [{ do: "place", to: "offscreen-top", scale: 1 }]),
  s("enter-left", [{ do: "place", to: "offscreen-left", scale: 1 }]),
  s("enter-right", [{ do: "place", to: "offscreen-right", scale: 1 }]),
  s("arrive", [{ do: "layer", clip: null }, { do: "fly", ...HOVER, scale: 1 }, { do: "layer", clip: "flap" }, { do: "face", dir: 1 }]),
  s("go-perch", [{ do: "layer", clip: null }, { do: "fly", to: "rest", arc: 0.25 }, { do: "play", clip: "land" }]),
  s("month-left", [
    { do: "layer", clip: null },
    { do: "fly", to: "limit-card", dx: -110, dy: -50, scale: 1, ms: 320 },
    { do: "face", dir: -1 },
    { do: "fly", to: "offscreen-left", ms: 420, arc: 0.06, clip: "drag" },
  ]),
  s("month-right", [
    { do: "layer", clip: null },
    { do: "fly", to: "limit-card", dx: -110, dy: -50, scale: 1, ms: 320 },
    { do: "face", dir: 1 },
    { do: "fly", to: "offscreen-right", ms: 420, arc: 0.06, clip: "drag" },
  ]),
  s("idle-blink", [{ do: "play", clip: "blink" }]),
  s("idle-tail", [{ do: "play", clip: "tail-wag" }]),

  // ── 아기: 한도 카드 반응(같은 상태라도 여러 대본 중 하나) ──
  // 50% 이하: 불 묘기 후 우쭐
  s("baby-ok-ring", [{ do: "play", clip: "spin" }, { do: "fx", fx: "fire-ring", ms: 1800, wait: false }, { do: "wait", ms: 1800 }, { do: "play", clip: "smug" }]),
  s("baby-ok-juggle", [{ do: "fx", fx: "juggle", ms: 2200, wait: false }, { do: "play", clip: "juggle-arms", ms: 2200 }, { do: "play", clip: "smug" }]),
  s("baby-ok-fireworks", [
    { do: "play", clip: "inhale", ms: 500 },
    { do: "fx", fx: "fireworks", ms: 1900, wait: false },
    { do: "play", clip: "breath-fire", ms: 600 },
    { do: "wait", ms: 1300 },
    { do: "play", clip: "smug" },
  ]),
  // 85% 미만: 막대 끝으로 불 뿜기(막대가 밀렸다 돌아오며 끝이 그을림)
  s("baby-caution-breath", [
    { do: "face", dir: 1 },
    { do: "play", clip: "inhale" },
    { do: "fx", fx: "flame", ms: 1300, at: "limit-end", wait: false },
    { do: "play", clip: "breath-fire" },
  ]),
  s("baby-caution-puff", [
    { do: "face", dir: 1 },
    { do: "play", clip: "inhale", ms: 400 },
    { do: "fx", fx: "flame", ms: 600, at: "limit-end", wait: false },
    { do: "play", clip: "breath-fire", ms: 700 },
    { do: "wait", ms: 200 },
    { do: "play", clip: "inhale", ms: 400 },
    { do: "fx", fx: "flame", ms: 600, at: "limit-end", wait: false },
    { do: "play", clip: "breath-fire", ms: 700 },
  ]),
  // 85~100%: 숨을 크게 들이쉬고 더 세게 오래 뿜다가 지쳐 헐떡임
  s("baby-bad-big", [
    { do: "face", dir: 1 },
    { do: "play", clip: "inhale", ms: 1100 },
    { do: "fx", fx: "flame-big", ms: 2300, at: "limit-end", wait: false },
    { do: "play", clip: "breath-fire-big" },
    { do: "play", clip: "pant" },
  ]),
  s("baby-bad-long", [
    { do: "face", dir: 1 },
    { do: "play", clip: "inhale" },
    { do: "fx", fx: "flame-big", ms: 1800, at: "limit-end", wait: false },
    { do: "play", clip: "breath-fire-big", ms: 1800 },
    { do: "fx", fx: "smoke", ms: 1200, wait: false },
    { do: "play", clip: "pant" },
  ]),
  // 100% 넘음: 화내기(발 구르기, 💢, 콧김 연기), 막대를 째려보며 씩씩거림
  s("baby-over-stomp", [
    { do: "fx", fx: "anger", ms: 2600, wait: false },
    { do: "play", clip: "stomp" },
    { do: "fx", fx: "smoke", ms: 1400, wait: false },
    { do: "play", clip: "glare" },
  ]),
  s("baby-over-glare", [
    { do: "face", dir: 1 },
    { do: "play", clip: "glare" },
    { do: "fx", fx: "anger", ms: 1600, wait: false },
    { do: "fx", fx: "smoke", ms: 1600, wait: false },
    { do: "play", clip: "stomp" },
  ]),
  s("baby-none", [{ do: "play", clip: "smug" }, { do: "say", text: "한도를 정하면 같이 지켜볼게요." }]),
  // 달을 넘긴 뒤 짧은 반응
  s("baby-ok-short", [{ do: "play", clip: "spin" }, { do: "fx", fx: "sparkle", ms: 800, wait: false }, { do: "play", clip: "smug", ms: 600 }]),
  s("baby-caution-short", [{ do: "play", clip: "inhale", ms: 400 }, { do: "fx", fx: "flame", ms: 700, at: "limit-end", wait: false }, { do: "play", clip: "breath-fire", ms: 800 }]),
  s("baby-bad-short", [{ do: "play", clip: "pant", ms: 1200 }]),
  s("baby-over-short", [{ do: "fx", fx: "anger", ms: 1200, wait: false }, { do: "play", clip: "stomp", ms: 1200 }]),
].map((x) => [x.id, x]));
