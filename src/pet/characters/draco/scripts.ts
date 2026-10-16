import type { Script, Step } from "@/pet/script";

/** 한도 카드 위 정지 비행 자리(막대 끝 왼쪽 위) */
const HOVER = { to: "limit-end", dx: -40, dy: -58 } as const;
/** 결제 목록 둘러보기: 둘러보기 자리 둘레 좌우 120px·위아래 70px 안을 2.2초에 한 바퀴 누빈다 */
const ROAM = { x: 120, y: 70, every: 2200 };

const s = (id: string, steps: Step[], extra: Omit<Script, "id" | "steps"> = {}): Script => ({ id, steps, ...extra });

/** ⑤ 드라코 행동 대본(설계 드라코 3장·4-1). 반응 대본은 막대 위 정지 비행(hover-bar) 중에 실행된다 */
export const scripts: Record<string, Script> = Object.fromEntries([
  // ── 알 ──
  s("egg-tap", [{ do: "play", clip: "egg-tap" }]),
  s("egg-sway", [{ do: "play", clip: "egg-sway" }]),
  s("egg-home", [{ do: "fly", to: "rest", ms: 500, arc: 0, wobble: 0 }]),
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

  // ── 아기(홈): 부르기 버튼에서 나오고 들어가기 ──
  s("pop-out", [{ do: "place", to: "call", scale: 0.5 }, { do: "play", clip: "pop" }]),
  s("hover-bar", [{ do: "fly", ...HOVER, scale: 1 }, { do: "layer", clip: "flap" }, { do: "face", dir: 1 }]),
  s("go-home", [{ do: "focus", index: -1 }, { do: "layer", clip: null }, { do: "fly", to: "call", scale: 0.5, arc: 0.2 }, { do: "play", clip: "shrink" }]),
  // 둘러보기 시작: 화면 위쪽 3분의 1로 가서 내려다본다
  s("browse-in", [{ do: "layer", clip: null }, { do: "fly", to: "browse", scale: 0.9, ms: 500 }, { do: "face", dir: 1 }, { do: "layer", clip: "peer" }]),
  // 달 넘기기(설계 달 넘기기 2026-10-16): 누르자마자 버튼에서 카드 가장자리로 빠르게 날아가 잡고 카드를 화면 밖으로 끌어낸다.
  // 끌기 시작하고 조금 뒤 "flip"(넘겨도 돼)을 보내면 그때 달 바꾸기가 시작된다. 다음 달이면 오른쪽 가장자리를 잡고 왼쪽으로, 지난달이면 반대
  ...([["month-grab-right", "card-right", 4, -1, "card-out-left"], ["month-grab-left", "card-left", -4, 1, "card-out-right"]] as const).map(([id, edge, dx, face, out]) =>
    s(id, [
      { do: "layer", clip: null }, { do: "fly", to: edge, dx, ms: 250, scale: 0.9 }, { do: "face", dir: face },
      // 앞 넘기기의 들어오기가 남아 있으면 날아가는 동안은 두고, 잡는 순간 끈다(끌기는 카드가 있던 자리에서 이어진다)
      { do: "fx-stop", fx: "card-" },
      // 끌어낸 카드는 새 달이 올 때까지 밖에 머문다(month-in이 끈다. 너무 오래면 끝나 갈 때 부드럽게 돌아온다)
      { do: "fx", fx: out, ms: 8000, wait: false }, { do: "play", clip: "grab", ms: 150 },
      { do: "signal", name: "flip" },
      { do: "play", clip: "grab", ms: 150 },
    ])),
  // 새 달 데이터를 기다리는 동안 카드 옆에서 붙잡고 있다(오래 걸리면 끝난 뒤 엔진의 returnTo가 버튼으로 데려간다)
  s("month-hold", [{ do: "play", clip: "grab", ms: 4000 }]),
  // 새 달이 옴: 손을 놓고 막대 위로 날아오르는 동안 새 카드가 반대쪽에서 감속하며 들어온다. 이어서 짧은 반응
  ...([["month-in-left", "card-in-left"], ["month-in-right", "card-in-right"]] as const).map(([id, fx]) =>
    s(id, [
      { do: "fx-stop", fx: "card-" },
      { do: "fx", fx, ms: 350, wait: false },
      { do: "layer", clip: null }, { do: "fly", ...HOVER, ms: 350, scale: 1 }, { do: "layer", clip: "flap" }, { do: "face", dir: 1 },
    ])),

  // ── 상태 보러가기(방) ──
  s("room-home", [{ do: "layer", clip: null }, { do: "fly", to: "rest", arc: 0.2 }, { do: "play", clip: "land" }]),
  s("room-hello", [{ do: "play", clip: "spin" }, { do: "play", clip: "smug", ms: 700 }]),
  s("idle-look", [{ do: "play", clip: "look-around" }]),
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
  // 달을 넘긴 뒤 짧은 반응
  s("baby-ok-short", [{ do: "play", clip: "spin" }, { do: "fx", fx: "sparkle", ms: 800, wait: false }, { do: "play", clip: "smug", ms: 600 }]),
  s("baby-caution-short", [{ do: "play", clip: "inhale", ms: 400 }, { do: "fx", fx: "flame", ms: 700, at: "limit-end", wait: false }, { do: "play", clip: "breath-fire", ms: 800 }]),
  s("baby-bad-short", [{ do: "play", clip: "pant", ms: 1200 }]),
  s("baby-over-short", [{ do: "fx", fx: "anger", ms: 1200, wait: false }, { do: "play", clip: "stomp", ms: 1200 }]),
].map((x) => [x.id, x]));

/**
 * 결제 둘러보기 대본 줄(설계 고침 3장). big: 멈출 큰 결제 수(화면 순서로 0..big-1이 초점), scrollable: 화면을 스크롤할 수 있나.
 * 먼저 맨 아래까지 내려간다(스크롤할 수 없으면 마지막 줄까지 날아감). 올라오면서 아래쪽 큰 결제부터 차례로:
 * 초점 → 그 줄로 스크롤 → 줄 오른쪽 위로 내려옴 → 줄 전체를 쓸듯 불 → 💢 발 구르며 화냄 → 다시 둘러보기 자리로. 끝으로 맨 위로.
 */
export function browseScripts(big: number, scrollable: boolean): Script[] {
  // 내려가는 동안 결제 줄을 하나하나 들여다보듯 목록 위를 좌우로 누비며 오르내린다(천천히)
  const down: Script = scrollable
    ? { id: "browse-down", steps: [
      { do: "focus", index: -1 },
      { do: "scroll", to: "bottom", speed: 260, maxMs: 12000, roam: ROAM },
      { do: "wait", ms: 500 },
    ] }
    : { id: "browse-down", steps: [
      { do: "focus", index: -1 }, { do: "layer", clip: null },
      { do: "fly", to: "list-end", dy: -6, ms: 2800, arc: 0, wobble: 0, roam: ROAM },
      { do: "layer", clip: "peer" }, { do: "wait", ms: 400 },
    ] };
  const stops = Array.from({ length: big }, (_, k): Script => {
    const i = big - 1 - k;
    return {
      id: `browse-big-${i}`,
      steps: [
        { do: "focus", index: i },
        { do: "scroll", to: "focus" },
        { do: "layer", clip: null },
        // 줄 오른쪽 위에 떠서 줄을 내려다보고, 줄 전체를 쓸듯 불을 뿜는다
        { do: "fly", to: "tx-focus", dy: -40, ms: 420, scale: 0.9 },
        { do: "face", dir: -1 },
        { do: "play", clip: "huff" },
        { do: "fx", fx: "flame-sweep", ms: 1600, at: "tx-focus-start", wait: false },
        { do: "play", clip: "breath-fire", ms: 1600 },
        { do: "fx", fx: "anger", ms: 1200, wait: false },
        { do: "play", clip: "stomp" },
        { do: "fly", to: "browse", ms: 420 },
        { do: "layer", clip: "peer" },
      ],
    };
  });
  const end: Script = scrollable
    ? { id: "browse-end", steps: [{ do: "focus", index: -1 }, { do: "scroll", to: "top", speed: 2500, maxMs: 1200 }] }
    : { id: "browse-end", steps: [{ do: "focus", index: -1 }, { do: "layer", clip: null }, { do: "fly", to: "browse", ms: 500 }] };
  return [down, ...stops, end];
}
