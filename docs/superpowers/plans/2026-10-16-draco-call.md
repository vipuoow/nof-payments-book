# 드라코 부르기·결제 둘러보기·달 넘기기 작업 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**목표:** 홈에서는 캐릭터를 숨기고 맨 위 가운데 부르기 버튼으로만 불러내며, 불려 나온 드라코가 한도 막대·결제 줄·한도 카드를 실제로 만지며 움직이게 한다. 알과 부화는 '상태 보러가기' 화면으로 옮긴다. 움직임을 곡선·스프링으로 부드럽게 만든다.

**구조:** 지금의 다섯 조각(`src/pet/anim.ts` 동작, `rig.ts` 뼈대, `path.ts` 비행 경로, `engine.ts` 움직임 관리자, `script.ts` 대본)을 그대로 쓴다. 순수 계산(곡선 이어짐, 떨림, 스프링, 큰 결제 판정, 대본 줄 만들기)을 먼저 테스트와 함께 고치고, 그다음 움직임 관리자에 스크롤·초점 단계와 '숨은 쉬는 자리'를 더한다. 마지막으로 그림판(`stage.tsx`)이 홈(화면 고정)·방(상태 보러가기, 칸 안)·미리보기 세 곳에서 돌게 하고 화면을 연결한다.

**기술:** Next.js 16.3.7(App Router, `next/dynamic`), React 19, Supabase, Tailwind 4, Vitest(`src`), Playwright(`e2e`, iPhone 13 기기 설정).

**설계:** `docs/superpowers/specs/2026-10-16-draco-call-design.md` (바탕: `docs/superpowers/specs/2026-10-15-draco-character-design.md`)

> **바뀐 점(달 넘기기, 2026-10-16):** 아래 Task 5·6의 카드 끌기(`card-pull-left/right`, 70px로 흔들었다 돌아오기, `--pet-pull` px 단위)는 쓰지 않는다. 지금은 드라코가 먼저 카드를 잡아 화면 밖으로 끌어낸 뒤(`card-out-left/right`) 달이 바뀌고, 새 카드는 반대쪽에서 들어온다(`card-in-left/right`). `--pet-pull`은 카드 너비 비율(−1~1)이다. 대본은 `month-grab-*`·`month-hold`·`month-in-*`, 기다리는 문지기는 `src/components/ledger/month-gate.ts`. 아래 코드 조각은 처음 계획 기록으로 남겨 둔다.

## 전체 제약

- 화면 문구·주석·커밋 메시지는 한국어. 코드·파일 이름은 영어.
- 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 해당 안내를 읽는다(AGENTS.md).
- 홈 평소: 알도 드라코도 보이지 않는다. 부르기 버튼은 맨 위 줄 가운데(메뉴와 결제 직접입력 사이), 캐릭터 단계가 아기 이상이고 이 사람의 `pet_seen_stage`도 아기 이상일 때만.
- 부화 조건 그대로: `stage = 'egg'` + `met_at + interval '1 month' <= now()` + `growth >= 100`(DB `pet_for_home`). 금은 부화 장면에서만.
- 큰 결제: 금액 ≥ 이번 달 한도 × `BIG_TX_RATIO`(0.1). 한도가 없으면 금액 ≥ `BIG_TX_FALLBACK`(100,000원). 멈추는 곳은 금액이 큰 순서로 최대 `BIG_TX_MAX`(3)건, 목록 위에서부터 차례로. 상수는 `src/pet/rules.ts` 한곳에.
- 둘러보기 스크롤: 초당 약 500px, 내려가는 데 최대 6초. 맨 위로 올라올 때는 최대 1.2초.
- 달 넘기기: 부르기 버튼이 보이는 사람에게는 드라코가 나와 있든 없든 드라코가 카드를 넘긴다.
- 움직이는 동안에만 `requestAnimationFrame`을 돌린다. 홈에서 드라코가 버튼에 들어가 있으면 아무것도 그리지 않는다. '상태 보러가기' 화면에서는 쉬는 움직임을 계속 그린다(다른 화면으로 가면 멈춤).
- 휴대폰 '동작 줄이기'가 켜져 있으면 날기·자동 스크롤·부화 장면을 하지 않는다. 부르기는 말풍선만.
- 홈 그림판은 `createPortal(…, document.body)`로 붙인다(거래 화면의 `.lx-zoomed main` transform 때문). 상태 보러가기 화면은 칸 안에 그린다.
- 홈이 뜨는 속도를 해치지 않는다: 그림판 코드는 지금처럼 `next/dynamic`(ssr: false)으로 홈이 뜬 뒤 쉬는 때에 불러온다. 부르기 버튼은 그보다 먼저 보이고, 불러오기 전에 누르면 바로 불러와서 부른다.
- 린트 규칙 `react-hooks/set-state-in-effect`: 효과 본문에서 바로 setState 하지 않는다.
- 앱 실행에 쓰는 새 패키지는 더하지 않는다. 로컬 DB에 `supabase db reset` 금지.
- 커밋은 각 Task 끝에서. 메시지 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. push·운영 DB 적용·NAS 배포는 사용자 승인 뒤. `reference/`와 `media/`는 커밋하지 않는다.
- e2e는 켜 둔 개발 서버(3100)를 다시 쓸 수 있다. 그 서버는 저장소 `media/`를 읽는다(공통 알 그림이 있어야 캐릭터가 뜬다).

## 검토 초점

1. **둘러보는 중 사용자가 화면을 만짐** — 자동 스크롤이 바로 멈추고(화면은 사용자가 둔 자리에 남음) 드라코는 버튼으로 돌아간다(Task 6 e2e "직접 만지면 멈춤").
2. **달을 연달아 넘김(드라코가 숨어 있다가)** — 매번 카드 옆에서 넘기고, 끝에는 버튼에 들어가 있으며 카드가 제자리(`--pet-pull` 0)다(Task 6 e2e "연달아 넘기기").
3. **결제가 적어 스크롤할 게 없음 / 결제가 하나도 없음** — 화면을 움직이지 않고 끝나며 버튼으로 돌아간다(Task 5 단위 "스크롤 없는 끝", Task 6 e2e "결제 없음").
4. **부화 장면을 보다가 화면을 떠남** — 본 기록이 남지 않아 다음에 다시 나오고, 같은 가계부의 다른 사람에게도 한 번 나온다(Task 7 e2e).
5. **그림판 코드가 불러지기 전에 부르기를 누름** — 누른 것이 버려지지 않고 불러온 뒤 바로 부른다(Task 6 e2e "불러오기 전에 눌러도").

---

## 파일 구조

| 파일 | 책임 |
|---|---|
| `src/pet/anim.ts` | 열쇠 장면 이어짐: 곡선(단조 3차 에르미트) 기본, `ease`를 적은 곳은 그대로 |
| `src/pet/shake.ts` (새) | 떨림 열쇠 만들기 `wobble` — 폭·간격이 조금씩 다르고 잦아듦, 씨앗으로 같은 결과 |
| `src/pet/follow.ts` (새) | 따라오는 움직임(스프링): 몸이 움직인 만큼 꼬리·날개·머리가 늦게 따라 돌고 출렁임 |
| `src/pet/rules.ts` | 큰 결제 판정 `bigTxThreshold`·`bigTxs`, 상수. `crackLevel` 삭제 |
| `src/pet/anchors.ts` | 새 자리: `call`, `browse`, `tx-focus`, `list-end`, `card-left`, `card-right`, `room-rest`. `perch`·`offscreen-*` 삭제 |
| `src/pet/script.ts` | 새 단계 `scroll`, `focus` |
| `src/pet/engine.ts` | 스크롤 단계, 초점, 이름 없는 대본 줄, 숨은 쉬는 자리, 스프링 적용, `out()` |
| `src/pet/character.ts` | `rest`에 방 여부·숨김, `returnTo` 집/방, `follow`, 효과 신호에 `pull` |
| `src/pet/plan.ts` | 일 → 대본 줄: `call`, `month-start/end`, 방 `open`·`tap`·`idle` |
| `src/pet/characters/draco/*` | 새 동작·대본(`pop-out`, `hover-bar`, `browse-in`, `browseScripts`, `month-grab-*`, `go-home`, 방 대본), 알 홈 대본 삭제, 스프링 설정 |
| `src/pet/fx/fire.tsx` | 카드 끌기 효과 `card-out-left/right`·`card-in-left/right`(처음 계획은 `card-pull-*`) |
| `src/pet/stage.tsx` | 그림판: `place` = `home`(화면 고정·부르기·둘러보기·달 넘기기) / `room`(칸 안·부화·쉬기). 미리보기는 `room` + `lab` |
| `src/components/pet/pet-layer.tsx` | 홈 맨 위 가운데 부르기 버튼 + 그림판 늦게 불러오기 |
| `src/components/pet/pet-room.tsx` (새) | 상태 보러가기 화면의 그림판 칸(늦게 불러오기) |
| `src/app/page.tsx` | 머리줄 3칸, 부르기 버튼, 메뉴 알림 점, `MonthSwitch`가 머리줄까지 감쌈, 홈 알 삭제 |
| `src/app/pet/page.tsx` | "상태 보러가기": 알·부화·쉬는 드라코 |
| `src/components/app-menu.tsx` | 메뉴 이름 "상태 보러가기", 알림 점 |
| `src/components/ledger/tx-rows.tsx` | 결제 줄 `data-pet-tx`·`data-amount` |
| `src/components/pet/meet-flow.tsx` | 만나기 뒤 `/pet`으로 |
| `src/app/globals.css` | 카드 끌기 `translate`, 결제 줄 그을림, 부르기 버튼, 방 칸. 홈 알 여백 삭제 |
| `src/components/pet/pet-lab.tsx` | 미리보기: 방 칸에서 재생, 새 대본 목록 |
| `e2e/pet.spec.ts`, `e2e/pet-page.spec.ts`, `e2e/pet-meet.spec.ts`, `e2e/pet-lab.spec.ts` | 새 동작 화면 테스트. `e2e/pet-baby.spec.ts`는 삭제(부화는 pet-page로) |

---

### Task 1: 곡선 이어짐과 자연스러운 떨림

**Files:**
- Modify: `src/pet/anim.ts` (`sampleTrack`)
- Create: `src/pet/shake.ts`
- Modify: `src/pet/characters/draco/clips.ts` (`shake` → `wobble`, `egg-tap`·`land` 박자)
- Test: `src/pet/anim.test.ts`, `src/pet/shake.test.ts`

**Interfaces:**
- Produces: `sampleTrack(keys, t)` 동작 변경(ease가 없는 구간은 곡선), `wobble(ms: number, every: number, amp: number | ((u: number) => number), opts?: { field?: "rot" | "x"; seed?: number; decay?: boolean }): Key[]`

- [ ] **Step 1: 실패하는 테스트**

`src/pet/anim.test.ts`의 `describe("sampleTrack", …)` 안에 더한다:

```ts
  it("이어짐을 적지 않은 열쇠 사이는 곡선: 열쇠를 지날 때 멈추지 않는다", () => {
    const keys = [{ t: 0, y: 0 }, { t: 100, y: 10 }, { t: 200, y: 20 }];
    // 가운데 열쇠(100)에서 속도가 0이 아니다: 99와 101 사이 변화가 직선 속도(0.1/ms)에 가깝다
    const v = ((sampleTrack(keys, 101).y ?? 0) - (sampleTrack(keys, 99).y ?? 0)) / 2;
    expect(v).toBeGreaterThan(0.08);
    expect(sampleTrack(keys, 100).y).toBeCloseTo(10);
  });
  it("곡선은 열쇠 값을 넘지 않는다(오르내림이 바뀌는 열쇠에서 멈춘다)", () => {
    const keys = [{ t: 0, rot: 0 }, { t: 100, rot: 20 }, { t: 200, rot: 0 }];
    for (let t = 0; t <= 200; t += 5) expect(sampleTrack(keys, t).rot!).toBeLessThanOrEqual(20.0001);
  });
  it("이어짐을 적은 구간은 그 이어짐을 따른다", () => {
    const keys = [{ t: 0, x: 0 }, { t: 100, x: 10, ease: "step" as const }];
    expect(sampleTrack(keys, 99).x).toBe(0);
  });
```

`src/pet/shake.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { wobble } from "./shake";

describe("wobble", () => {
  it("처음과 끝은 0, 좌우가 번갈아 바뀐다", () => {
    const k = wobble(1000, 80, 6);
    expect(k[0]).toMatchObject({ t: 0, rot: 0 });
    expect(k.at(-1)).toMatchObject({ t: 1000, rot: 0 });
    const mid = k.slice(1, -1).map((x) => x.rot!);
    for (let i = 1; i < mid.length; i++) expect(Math.sign(mid[i])).toBe(-Math.sign(mid[i - 1]));
  });
  it("간격과 폭이 조금씩 다르지만 폭은 amp를 넘지 않는다", () => {
    const k = wobble(1000, 80, 6).slice(1, -1);
    const gaps = k.slice(1).map((x, i) => x.t - k[i].t);
    expect(new Set(gaps.map((g) => Math.round(g))).size).toBeGreaterThan(1);
    for (const x of k) expect(Math.abs(x.rot!)).toBeLessThanOrEqual(6);
  });
  it("씨앗이 같으면 같은 결과, 잦아듦이 기본(뒤쪽 폭이 앞쪽보다 작다)", () => {
    expect(wobble(800, 70, 4, { seed: 7 })).toEqual(wobble(800, 70, 4, { seed: 7 }));
    const k = wobble(2000, 80, 10).slice(1, -1);
    const avg = (a: typeof k) => a.reduce((s, x) => s + Math.abs(x.rot!), 0) / a.length;
    expect(avg(k.slice(-4))).toBeLessThan(avg(k.slice(0, 4)));
  });
  it("decay: false면 잦아들지 않고, field: x면 x 값을 쓴다", () => {
    const k = wobble(1000, 100, (u) => 2 + 10 * u, { decay: false, field: "x" });
    expect(k[0]).toMatchObject({ t: 0, x: 0 });
    expect(Math.abs(k.at(-2)!.x!)).toBeGreaterThan(Math.abs(k[1].x!));
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `pnpm test src/pet/anim src/pet/shake`
Expected: FAIL — 곡선 테스트의 속도가 0에 가깝고(`toBeGreaterThan(0.08)` 실패), `./shake`를 찾을 수 없음

- [ ] **Step 3: 구현**

`src/pet/anim.ts`의 `sampleTrack`을 바꾼다(위 주석도 고친다):

```ts
/**
 * 한 부품의 t 시각 값. 값마다 그 값을 가진 열쇠끼리 잇는다.
 * 다음 열쇠에 이어짐(ease)을 적었으면 그 이어짐으로, 아니면 앞뒤 열쇠까지 보는 곡선(단조 3차)으로 잇는다.
 * 곡선은 열쇠를 지날 때 멈추지 않고, 오르내림이 바뀌는 열쇠에서는 넘치지 않게 멈춘다.
 */
export function sampleTrack(keys: Key[], t: number): Partial<PartPose> {
  const out: Partial<PartPose> = {};
  for (const f of NUM_FIELDS) {
    const ks = keys.filter((k) => k[f] !== undefined);
    if (!ks.length) continue;
    let i = -1;
    while (i + 1 < ks.length && ks[i + 1].t <= t) i++;
    if (i < 0) { out[f] = ks[0][f]; continue; }
    if (i >= ks.length - 1) { out[f] = ks[ks.length - 1][f]; continue; }
    const a = ks[i];
    const b = ks[i + 1];
    const u = (t - a.t) / (b.t - a.t);
    out[f] = b.ease ? a[f]! + (b[f]! - a[f]!) * ease(b.ease, u) : hermite(ks, f, i, u);
  }
  const imgs = keys.filter((k) => k.img !== undefined);
  const at = [...imgs].reverse().find((k) => k.t <= t) ?? imgs[0];
  if (at) out.img = at.img;
  return out;
}

/** 단조 3차 에르미트(Fritsch–Carlson). 끝 열쇠의 기울기는 0(부드럽게 출발·도착) */
function hermite(ks: Key[], f: NumField, i: number, u: number): number {
  const v = (j: number) => ks[j][f]!;
  const dt = (j: number) => ks[j + 1].t - ks[j].t;
  const d = (j: number) => (v(j + 1) - v(j)) / dt(j);
  const slope = (j: number): number => {
    if (j <= 0 || j >= ks.length - 1) return 0;
    const l = d(j - 1);
    const r = d(j);
    if (l * r <= 0) return 0;
    const m = (l + r) / 2;
    return Math.sign(m) * Math.min(Math.abs(m), 3 * Math.abs(l), 3 * Math.abs(r));
  };
  const h = dt(i);
  const m0 = slope(i) * h;
  const m1 = slope(i + 1) * h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v(i) + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v(i + 1) + (u3 - u2) * m1;
}
```

`src/pet/shake.ts`:

```ts
import type { Key } from "./anim";

/** 정해진 씨앗으로 0~1 수열(같은 씨앗이면 같은 떨림 — 테스트와 화면이 같다) */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 떨림 열쇠: 대략 every ms마다 좌우가 바뀐다. 간격(±30%)과 폭(60~100%)이 조금씩 다르고,
 * decay(기본)면 끝으로 갈수록 잦아든다. 처음과 끝은 0. 이어짐은 곡선(anim.ts)에 맡긴다.
 */
export function wobble(
  ms: number, every: number, amp: number | ((u: number) => number),
  opts: { field?: "rot" | "x"; seed?: number; decay?: boolean } = {},
): Key[] {
  const field = opts.field ?? "rot";
  const decay = opts.decay ?? true;
  const r = rng(opts.seed ?? 1);
  const key = (t: number, v: number): Key => (field === "rot" ? { t, rot: v } : { t, x: v });
  const keys: Key[] = [key(0, 0)];
  let sign = 1;
  for (let t = every * (0.7 + 0.6 * r()); t < ms - every * 0.5; t += every * (0.7 + 0.6 * r())) {
    const u = t / ms;
    const a = (typeof amp === "number" ? amp : amp(u)) * (0.6 + 0.4 * r()) * (decay ? Math.sqrt(1 - u) : 1);
    keys.push(key(Math.round(t), sign * a));
    sign = -sign;
  }
  keys.push(key(ms, 0));
  return keys;
}
```

`src/pet/characters/draco/clips.ts`: 맨 위 `shake` 함수를 지우고 `import { wobble } from "@/pet/shake";`를 더한 뒤, `shake(…)`를 쓰던 곳을 바꾼다:
- `"breath-fire-big"`의 head: `...wobble(2000, 100, 2, { decay: false }).map((k) => ({ ...k, t: k.t + 200, rot: 10 + (k.rot ?? 0) }))`
- `"egg-shiver"`: `egg: wobble(1400, 70, 4)`
- `"egg-shake-hard"`: `egg: wobble(1600, 90, (u) => 6 + 8 * Math.sin(u * Math.PI), { decay: false })`
- `"egg-fume"`: `egg: wobble(2000, 110, 6)`
- `"egg-glow-shake"`: `egg: wobble(2200, 80, (u) => 2 + 12 * u, { decay: false })`

`egg-tap`과 `land`를 준비 동작·넘침이 있게 바꾼다:

```ts
  land: { ms: 380, tracks: {
    body: [{ t: 0, sx: 1, sy: 1 }, { t: 90, sx: 1.1, sy: 0.86 }, { t: 220, sx: 0.97, sy: 1.05 }, { t: 380, sx: 1, sy: 1 }],
    "wing-l": [{ t: 0, rot: -30 }, { t: 380, rot: 0 }], "wing-r": [{ t: 0, rot: 30 }, { t: 380, rot: 0 }],
  } },
```

```ts
  "egg-tap": { ms: 560, tracks: { egg: [
    { t: 0, rot: 0, sy: 1 }, { t: 70, rot: 0, sy: 0.92 }, { t: 170, rot: -9, sy: 1.04 }, { t: 300, rot: 6, sy: 1 }, { t: 430, rot: -2 }, { t: 560, rot: 0 },
  ] } },
```

- [ ] **Step 4: 통과 확인**

Run: `pnpm test src/pet`
Expected: PASS. 기존 테스트 중 이어짐을 적지 않은 열쇠의 **정확한 중간값**을 확인하던 것이 깨지면, 그 테스트가 지키려던 뜻(예: "올라간다", "끝값에 닿는다")을 유지하는 쪽으로 기대값만 고치고 보고서에 적는다. 동작 코드를 되돌려 맞추지 않는다.

- [ ] **Step 5: 커밋**

```bash
git add src/pet/anim.ts src/pet/anim.test.ts src/pet/shake.ts src/pet/shake.test.ts src/pet/characters/draco/clips.ts
git commit -m "feat: 동작을 곡선으로 잇고 떨림을 자연스럽게(간격·폭 변화, 잦아듦)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: 따라오는 움직임(스프링)

**Files:**
- Create: `src/pet/follow.ts`
- Modify: `src/pet/character.ts` (`follow?: FollowSpec`)
- Modify: `src/pet/engine.ts` (매 장면 스프링 적용, `busy`·`settle`)
- Modify: `src/pet/characters/draco/index.ts` (`follow` 설정)
- Test: `src/pet/follow.test.ts`, `src/pet/engine.test.ts`

**Interfaces:**
- Produces: `type FollowSpec = Record<string, { k: number; damp: number; gain: number; gainY?: number; max: number }>`, `class Follow { constructor(spec: FollowSpec); step(dtMs: number, pos: Pt): Record<string, number>; settled(): boolean; reset(): void }`. `Character.follow?: FollowSpec`.

- [ ] **Step 1: 실패하는 테스트**

`src/pet/follow.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { Follow } from "./follow";

const spec = { tail: { k: 180, damp: 14, gain: 0.04, max: 25 } };

describe("Follow", () => {
  it("몸이 오른쪽으로 움직이면 꼬리는 반대쪽(음수)으로 늦게 돈다", () => {
    const f = new Follow(spec);
    let off = 0;
    for (let i = 0; i <= 30; i++) off = f.step(16, { x: i * 8, y: 0 }).tail; // 초당 500px
    expect(off).toBeLessThan(-5);
    expect(off).toBeGreaterThanOrEqual(-25);
  });
  it("멈추면 출렁이다 제자리(0)로 돌아오고 settled가 된다", () => {
    const f = new Follow(spec);
    for (let i = 0; i <= 30; i++) f.step(16, { x: i * 8, y: 0 });
    expect(f.settled()).toBe(false);
    let off = 0;
    for (let i = 0; i < 120; i++) off = f.step(16, { x: 240, y: 0 }).tail;
    expect(Math.abs(off)).toBeLessThan(0.05);
    expect(f.settled()).toBe(true);
  });
  it("큰 시간 간격(앱을 나갔다 옴)에도 튀지 않고, reset이면 바로 0", () => {
    const f = new Follow(spec);
    f.step(16, { x: 0, y: 0 });
    const off = f.step(5000, { x: 2000, y: 0 }).tail;
    expect(Math.abs(off)).toBeLessThanOrEqual(25);
    f.reset();
    expect(f.step(16, { x: 2000, y: 0 }).tail).toBe(0);
    expect(f.settled()).toBe(true);
  });
});
```

`src/pet/engine.test.ts`의 `describe("PetEngine", …)` 안에 더한다(맨 위 `c`는 그대로 두고 이 테스트에서만 `follow`를 붙인다):

```ts
  it("follow가 있으면 날아가는 동안 그 부품에 회전이 더해지고, 출렁임이 끝날 때까지 busy", () => {
    const withFollow = { ...c, follow: { body: { k: 180, damp: 14, gain: 0.04, max: 25 } } };
    const spots: Partial<Record<AnchorId, Pt>> = { "limit-end": { x: 0, y: 200 }, "offscreen-right": { x: 500, y: 200 } };
    const e = new PetEngine(withFollow, "egg", { name: "드라코" }, (id) => spots[id] ?? null, "ok", 0);
    e.frame(0);
    e.play(["go"], 0);
    let rotated = false;
    for (let t = 16; t <= 100; t += 16) {
      const m = e.frame(t).placed[0].m;
      if (Math.abs(m[1]) > 0.01) rotated = true;
    }
    expect(rotated).toBe(true);
    e.frame(116);
    expect(e.busy()).toBe(true);
  });
```

(`go` 대본은 `offscreen-right`로 날아간다. Task 4에서 `offscreen-*`를 지울 때 이 테스트의 자리 이름도 함께 바꾼다.)

- [ ] **Step 2: 실패 확인**

Run: `pnpm test src/pet/follow src/pet/engine`
Expected: FAIL — `./follow`를 찾을 수 없음, follow 테스트에서 회전이 생기지 않음

- [ ] **Step 3: 구현**

`src/pet/follow.ts`:

```ts
import type { Pt } from "./path";

/** 부품별 스프링: k 굳기(1/s²), damp 흔들림 줄어듦(1/s), gain 몸 속도(px/s)당 기울 각도(도), gainY 세로 속도용, max 최대 각도 */
export type FollowSpec = Record<string, { k: number; damp: number; gain: number; gainY?: number; max: number }>;

const STEP = 4; // ms, 나눠서 계산(안정)
const MAX_DT = 64; // 앱을 나갔다 오면 큰 간격이 온다 — 이보다 크게는 계산하지 않는다

/**
 * 따라오는 움직임(설계 고침 5장): 몸(기준점)이 움직인 속도의 반대쪽으로 부품이 늦게 따라 돌고, 멈추면 출렁이며 0으로.
 * 순수 계산. 엔진이 매 장면 step을 불러 부품 회전에 더한다.
 */
export class Follow {
  private s: Record<string, { x: number; v: number }> = {};
  private last: Pt | null = null;

  constructor(private readonly spec: FollowSpec) {
    this.reset();
  }

  reset() {
    this.s = Object.fromEntries(Object.keys(this.spec).map((id) => [id, { x: 0, v: 0 }]));
    this.last = null;
  }

  step(dtMs: number, pos: Pt): Record<string, number> {
    const dt = Math.min(Math.max(dtMs, 0), MAX_DT);
    const prev = this.last ?? pos;
    this.last = pos;
    if (dt === 0) return this.values();
    const vx = ((pos.x - prev.x) / dt) * 1000; // px/s
    const vy = ((pos.y - prev.y) / dt) * 1000;
    for (const [id, p] of Object.entries(this.spec)) {
      const st = this.s[id];
      const goal = clamp(-(vx * p.gain + vy * (p.gainY ?? 0)), p.max);
      for (let t = 0; t < dt; t += STEP) {
        const h = Math.min(STEP, dt - t) / 1000;
        const a = p.k * (goal - st.x) - p.damp * st.v;
        st.v += a * h;
        st.x = clamp(st.x + st.v * h, p.max);
      }
    }
    return this.values();
  }

  settled(): boolean {
    return Object.values(this.s).every((st) => Math.abs(st.x) < 0.05 && Math.abs(st.v) < 0.5);
  }

  private values(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const [id, st] of Object.entries(this.s)) out[id] = Math.abs(st.x) < 1e-3 ? 0 : st.x;
    return out;
  }
}

const clamp = (x: number, m: number) => Math.max(-m, Math.min(m, x));
```

`src/pet/character.ts`: `import type { FollowSpec } from "./follow";`를 더하고 `Character`에 필드를 더한다:

```ts
  /** 따라오는 움직임(꼬리·날개·머리 스프링). 없으면 쓰지 않는다 */
  follow?: FollowSpec;
```

`src/pet/engine.ts`:
- `import { Follow } from "./follow";`
- 필드: `private follow: Follow;`, `private lastNow: number | null = null;`
- 생성자 끝: `this.follow = new Follow(c.follow ?? {});`
- `frame(now)`에서 `const pos = this.here();` 다음, 자세(`pose`)를 다 만든 뒤 `this.lastPose = pose;` **앞**에:

```ts
    const dt = this.lastNow === null ? 0 : now - this.lastNow;
    this.lastNow = now;
    const swing = this.follow.step(dt, pos);
    for (const [part, deg] of Object.entries(swing)) {
      if (!deg) continue;
      pose = { ...pose, [part]: { ...pose[part], rot: (pose[part]?.rot ?? 0) + deg * this.facing } };
    }
```

(이 줄들은 `this.blend` 처리 **뒤**에 둔다. `pose`가 `let`인지 확인한다.)
- `busy()`: `return this.run !== null || this.fx.length > 0 || this.bubble !== null || this.blend !== null || !this.follow.settled();`
- `settle()` 끝에 `this.follow.reset();`

`src/pet/characters/draco/index.ts`의 `draco`에 더한다:

```ts
  // 따라오는 움직임: 꼬리·하트가 가장 늦게, 날개는 위아래 움직임에도, 머리는 살짝(설계 고침 5장)
  follow: {
    tail: { k: 140, damp: 11, gain: 0.035, max: 22 },
    "tail-tip": { k: 110, damp: 9, gain: 0.05, max: 28 },
    "wing-l": { k: 200, damp: 13, gain: 0.02, gainY: 0.04, max: 18 },
    "wing-r": { k: 200, damp: 13, gain: 0.02, gainY: -0.04, max: 18 },
    head: { k: 260, damp: 18, gain: 0.012, max: 7 },
    egg: { k: 220, damp: 10, gain: 0.02, max: 10 },
  },
```

- [ ] **Step 4: 통과 확인**

Run: `pnpm test src/pet`
Expected: PASS

- [ ] **Step 5: 커밋**

```bash
git add src/pet/follow.ts src/pet/follow.test.ts src/pet/character.ts src/pet/engine.ts src/pet/engine.test.ts src/pet/characters/draco/index.ts
git commit -m "feat: 꼬리·날개·머리가 몸을 늦게 따라 출렁이는 스프링

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: 큰 결제 판정

**Files:**
- Modify: `src/pet/rules.ts` (상수·`bigTxThreshold`·`bigTxs`)
- Test: `src/pet/rules.test.ts`

**Interfaces:**
- Produces: `BIG_TX_RATIO = 0.1`, `BIG_TX_FALLBACK = 100_000`, `BIG_TX_MAX = 3`, `bigTxThreshold(limit: number | null): number`, `bigTxs(amounts: number[], limit: number | null): number[]` — 화면 순서의 금액 목록을 받아 멈출 줄의 번호(화면 순서, 오름차순)

- [ ] **Step 1: 실패하는 테스트**

`src/pet/rules.test.ts`에 더한다(import에 `bigTxs, bigTxThreshold`를 더한다):

```ts
describe("큰 결제", () => {
  it("기준: 한도의 10%(같으면 포함), 한도가 없거나 0이면 10만 원", () => {
    expect(bigTxThreshold(1_000_000)).toBe(100_000);
    expect(bigTxThreshold(null)).toBe(100_000);
    expect(bigTxThreshold(0)).toBe(100_000);
    expect(bigTxThreshold(3_000_000)).toBe(300_000);
  });
  it("기준 이상인 줄 중 금액이 큰 3개를 화면 순서로", () => {
    const amounts = [50_000, 120_000, 300_000, 99_999, 100_000, 500_000, 150_000];
    expect(bigTxs(amounts, 1_000_000)).toEqual([2, 5, 6]);
  });
  it("금액이 같으면 위쪽 줄이 먼저 뽑힌다, 없으면 빈 목록", () => {
    expect(bigTxs([200_000, 200_000, 200_000, 200_000], 1_000_000)).toEqual([0, 1, 2]);
    expect(bigTxs([1_000, 2_000], null)).toEqual([]);
    expect(bigTxs([], 1_000_000)).toEqual([]);
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `pnpm test src/pet/rules`
Expected: FAIL — `bigTxs`가 없음

- [ ] **Step 3: 구현**

`src/pet/rules.ts`에 더한다:

```ts
/** 큰 결제(설계 고침 3장): 이번 달 한도의 이 비율 이상. 사용자가 나중에 바꿀 수 있게 여기 한곳에 둔다 */
export const BIG_TX_RATIO = 0.1;
/** 한도가 없을 때 큰 결제 기준(원) */
export const BIG_TX_FALLBACK = 100_000;
/** 둘러보며 멈추는 최대 건수 */
export const BIG_TX_MAX = 3;

export function bigTxThreshold(limit: number | null): number {
  return limit && limit > 0 ? limit * BIG_TX_RATIO : BIG_TX_FALLBACK;
}

/** 화면 순서의 금액 목록 → 멈출 줄 번호(기준 이상 중 금액이 큰 BIG_TX_MAX개, 화면 순서). 금액이 같으면 위쪽 줄 먼저 */
export function bigTxs(amounts: number[], limit: number | null): number[] {
  const min = bigTxThreshold(limit);
  return amounts
    .map((a, i) => ({ a, i }))
    .filter((x) => x.a >= min)
    .sort((p, q) => q.a - p.a || p.i - q.i)
    .slice(0, BIG_TX_MAX)
    .map((x) => x.i)
    .sort((p, q) => p - q);
}
```

- [ ] **Step 4: 통과 확인**

Run: `pnpm test src/pet/rules`
Expected: PASS

- [ ] **Step 5: 커밋**

```bash
git add src/pet/rules.ts src/pet/rules.test.ts
git commit -m "feat: 큰 결제 판정(한도 10%·한도 없으면 10만 원, 큰 순서 최대 3건)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: 움직임 관리자 — 새 자리, 스크롤·초점 단계, 숨은 쉬는 자리, 이름 없는 대본

**Files:**
- Modify: `src/pet/anchors.ts`, `src/pet/script.ts`, `src/pet/engine.ts`, `src/pet/character.ts`
- Modify: `src/pet/characters/draco/index.ts` (`rest`·`returnTo` 새 모양에 맞춤 — 대본 내용은 Task 5)
- Test: `src/pet/anchors.test.ts`(있으면 고치고 없으면 만든다), `src/pet/engine.test.ts`, `src/pet/script.test.ts`

**Interfaces:**
- Consumes: Task 2의 `Follow`(엔진 안)
- Produces:
  - `ANCHORS = ["call", "browse", "tx-focus", "list-end", "card-left", "card-right", "room-rest", "limit-end", "limit-card"] as const`
  - `type Measured = { w: number; h: number; limitEnd: Box | null; limitCard: Box | null; call: Box | null; focus: Box | null; listEnd: Box | null; room: Box | null }`
  - `Step`에 `| { do: "scroll"; to: "bottom" | "top" | "focus"; speed?: number; maxMs?: number } | { do: "focus"; index: number }`
  - `type EngineIO = { room: boolean; scrollRange?: (to: "bottom" | "top" | "focus") => { from: number; to: number } | null; focus?: (index: number) => void }`
  - `new PetEngine(c, stage, vars, spot, mood, growth, io?: EngineIO)`
  - `PetEngine.playScripts(list: Array<string | Script>, now: number): void`, `PetEngine.out(): boolean`
  - `Frame`에 `scrollY: number | null`, `hidden: boolean`. `ActiveFx`에 `at: AnchorId | null`
  - `Character.rest: (stage: PetStage, mood: Mood, room: boolean) => { to: AnchorId; scale: number; hidden?: boolean }`
  - `Character.returnTo: Partial<Record<PetStage, { home?: string; room?: string }>>`
  - `FxDef.bar` 반환에 `pull?: number`(한도 카드를 끄는 px, +오른쪽)

- [ ] **Step 1: 실패하는 테스트**

`src/pet/anchors.test.ts`(없으면 새로, 있으면 `perch`·`offscreen-*` 테스트를 지우고 아래로):

```ts
import { describe, expect, it } from "vitest";
import { spotOf, type Box, type Measured } from "./anchors";

const b = (left: number, top: number, width: number, height: number): Box => ({ left, top, width, height, right: left + width, bottom: top + height });
const m: Measured = {
  w: 390, h: 800,
  limitEnd: b(300, 200, 0, 10), limitCard: b(16, 120, 358, 160),
  call: b(173, 8, 44, 44), focus: b(16, 500, 358, 60), listEnd: b(16, 1400, 358, 60), room: b(16, 100, 358, 260),
};

describe("spotOf", () => {
  it("부르기 버튼 안(발이 버튼 아래쪽)", () => expect(spotOf("call", m)).toEqual({ x: 195, y: 8 + 44 * 0.8 }));
  it("둘러보기 자리는 화면 가운데 위쪽 3분의 1", () => expect(spotOf("browse", m)).toEqual({ x: 195, y: 800 / 3 }));
  it("초점 줄과 마지막 줄은 줄 오른쪽 위", () => {
    expect(spotOf("tx-focus", m)).toEqual({ x: 374 - 40, y: 506 });
    expect(spotOf("list-end", m)).toEqual({ x: 374 - 40, y: 1406 });
  });
  it("카드 왼쪽·오른쪽 가장자리(높이 55%)", () => {
    expect(spotOf("card-left", m)).toEqual({ x: 24, y: 120 + 160 * 0.55 });
    expect(spotOf("card-right", m)).toEqual({ x: 366, y: 120 + 160 * 0.55 });
  });
  it("방 쉬는 자리는 칸 아래 가운데", () => expect(spotOf("room-rest", m)).toEqual({ x: 195, y: 100 + 260 - 24 }));
  it("없는 요소는 null", () => expect(spotOf("tx-focus", { ...m, focus: null })).toBeNull());
});
```

`src/pet/engine.test.ts`: 맨 위 `c`를 새 모양으로 바꾼다 — `rest`와 `returnTo`, `spots`:

```ts
  returnTo: { baby: { home: "home", room: "home" } }, flyClip: {},
  rest: (stage: PetStage, _mood, room) =>
    stage === "egg" ? { to: "limit-end", scale: 1 } : room ? { to: "room-rest", scale: 1 } : { to: "call", scale: 0.5, hidden: true },
```

`setup()`의 자리: `{ call: { x: 100, y: 40 }, "limit-end": { x: 300, y: 200 }, "card-right": { x: 500, y: 100 }, browse: { x: 200, y: 260 }, "room-rest": { x: 150, y: 300 } }`. 대본 `go`는 `to: "card-right"`, `lost`는 `to: "limit-card"`(그대로). 기존 테스트에서 `perch`를 기대하던 곳은 `call`로, `offscreen-right`는 `card-right`로 바꾼다. Task 2의 follow 테스트도 `offscreen-right` → `card-right`.

그리고 더한다:

```ts
  it("홈 아기의 쉬는 자리는 부르기 버튼이고, 쉬는 동안 hidden", () => {
    const { e } = setup("baby");
    const f = e.frame(0);
    expect(f.pos).toEqual({ x: 100, y: 40 });
    expect(f.hidden).toBe(true);
    expect(e.out()).toBe(false);
    e.play(["go"], 0);
    expect(e.frame(10).hidden).toBe(false);
    expect(e.out()).toBe(true);
  });

  it("방에서는 쉬는 자리가 room-rest이고 숨지 않는다", () => {
    const e = new PetEngine(c, "baby", { name: "드라코" }, (id) => ({ "room-rest": { x: 150, y: 300 } } as Partial<Record<AnchorId, Pt>>)[id] ?? null, "ok", 0, { room: true });
    const f = e.frame(0);
    expect(f.pos).toEqual({ x: 150, y: 300 });
    expect(f.hidden).toBe(false);
  });

  it("scroll 단계: 거리/속도만큼(최대 maxMs) 걸리고, 그동안 scrollY가 from→to", () => {
    const focus: number[] = [];
    const e = new PetEngine(c, "baby", { name: "드라코" }, () => ({ x: 0, y: 0 }), "ok", 0, {
      room: false,
      scrollRange: (to) => (to === "bottom" ? { from: 0, to: 1000 } : to === "top" ? { from: 1000, to: 0 } : null),
      focus: (i) => focus.push(i),
    });
    e.playScripts([{ id: "s", steps: [{ do: "focus", index: 2 }, { do: "scroll", to: "bottom" }, { do: "scroll", to: "top", speed: 2500, maxMs: 300 }] }], 0);
    expect(focus).toEqual([2]);
    expect(e.frame(0).scrollY).toBeCloseTo(0);
    expect(e.frame(1000).scrollY).toBeCloseTo(500, 0); // 500px/s → 2초 중 가운데
    expect(e.frame(2000 + 150).scrollY).toBeCloseTo(500, 0); // 위로: 2500px/s면 400ms지만 최대 300ms
    expect(e.frame(2400).scrollY).toBeNull();
  });

  it("scroll 목표가 없으면(초점 없음) 바로 다음 단계, 6초를 넘지 않는다", () => {
    const e = new PetEngine(c, "baby", { name: "드라코" }, () => ({ x: 0, y: 0 }), "ok", 0, {
      room: false, scrollRange: (to) => (to === "bottom" ? { from: 0, to: 100_000 } : null),
    });
    e.playScripts([{ id: "s", steps: [{ do: "scroll", to: "focus" }, { do: "scroll", to: "bottom" }] }], 0);
    expect(e.frame(1).scrollY).not.toBeNull();
    expect(e.frame(6001).scrollY).toBeNull();
  });

  it("playScripts는 이름 있는 대본과 이름 없는 대본을 섞어 차례로 실행한다", () => {
    const { e } = setup("baby");
    e.playScripts(["chain", { id: "made", steps: [{ do: "wait", ms: 30 }] }], 0);
    expect(e.frame(0).scriptId).toBe("chain");
    expect(e.frame(15).scriptId).toBe("up");
    expect(e.frame(120).scriptId).toBe("made");
  });

  it("끊으면 스크롤도 멈춘다", () => {
    const e = new PetEngine(c, "baby", { name: "드라코" }, () => ({ x: 0, y: 0 }), "ok", 0, {
      room: false, scrollRange: () => ({ from: 0, to: 1000 }),
    });
    e.playScripts([{ id: "s", steps: [{ do: "scroll", to: "bottom" }] }], 0);
    e.frame(100);
    e.play(["home"], 100);
    expect(e.frame(116).scrollY).toBeNull();
  });
```

`src/pet/script.test.ts`의 `stepMs` 테스트에 더한다:

```ts
  it("focus는 0ms, scroll은 엔진이 정한다(flyMs처럼 바깥에서)", () => {
    expect(stepMs({ do: "focus", index: 0 }, () => 0, () => 0)).toBe(0);
  });
```

- [ ] **Step 2: 실패 확인**

Run: `pnpm test src/pet`
Expected: FAIL — 새 자리·`hidden`·`scrollY`·`playScripts`가 없음, 타입 오류

- [ ] **Step 3: 구현**

`src/pet/anchors.ts` 전체:

```ts
import type { Pt } from "./path";

/**
 * 화면에 표시해 둔 자리(설계 고침 7장). DOM data-pet-anchor 이름과 같은 것도 있고 계산하는 것도 있다.
 * call: 부르기 버튼(홈에서 숨어 있는 자리) · browse: 둘러보는 동안 떠 있는 화면 자리 · tx-focus: 지금 멈춘 큰 결제 줄
 * list-end: 마지막 결제 줄 · card-left/right: 한도 카드 가장자리(끌어 넘기는 손 자리) · room-rest: 상태 보러가기 칸의 쉬는 자리
 * limit-end: 한도 막대 끝 · limit-card: 한도 카드
 */
export const ANCHORS = ["call", "browse", "tx-focus", "list-end", "card-left", "card-right", "room-rest", "limit-end", "limit-card"] as const;
export type AnchorId = (typeof ANCHORS)[number];
export type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };
/** 화면 크기와 표시 자리의 위치(getBoundingClientRect 값, 화면 좌표) */
export type Measured = {
  w: number; h: number;
  limitEnd: Box | null; limitCard: Box | null; call: Box | null; focus: Box | null; listEnd: Box | null; room: Box | null;
};

/** 캐릭터 기준점(발 사이 바닥)이 놓일 화면 좌표. 없는 자리는 null */
export function spotOf(id: AnchorId, m: Measured): Pt | null {
  const rowSpot = (r: Box | null) => (r ? { x: r.right - 40, y: r.top + 6 } : null);
  switch (id) {
    case "call": return m.call ? { x: m.call.left + m.call.width / 2, y: m.call.top + m.call.height * 0.8 } : null;
    case "browse": return { x: m.w / 2, y: m.h / 3 };
    case "tx-focus": return rowSpot(m.focus);
    case "list-end": return rowSpot(m.listEnd);
    case "card-left": return m.limitCard ? { x: m.limitCard.left + 8, y: m.limitCard.top + m.limitCard.height * 0.55 } : null;
    case "card-right": return m.limitCard ? { x: m.limitCard.right - 8, y: m.limitCard.top + m.limitCard.height * 0.55 } : null;
    case "room-rest": return m.room ? { x: m.room.left + m.room.width / 2, y: m.room.bottom - 24 } : null;
    case "limit-end": return m.limitEnd ? { x: m.limitEnd.right - 18, y: m.limitEnd.top + 3 } : null;
    case "limit-card": return m.limitCard ? { x: m.limitCard.right - 30, y: m.limitCard.top + 92 } : null;
  }
}
```

`src/pet/script.ts`의 `Step`에 두 갈래를 더하고 주석에 한 줄씩 적는다:

```ts
 * - scroll: 화면을 목표(bottom 맨 아래·top 맨 위·focus 초점 줄이 화면 45% 높이)까지 일정 속도로 스크롤(speed px/s 기본 500, 최대 maxMs 기본 6000)
 * - focus: 큰 결제 줄 중 index번째를 초점으로(-1이면 초점 없음). 화면이 그 줄을 tx-focus 자리로 잰다
```

```ts
  | { do: "scroll"; to: "bottom" | "top" | "focus"; speed?: number; maxMs?: number }
  | { do: "focus"; index: number }
```

`stepMs`는 그대로(`scroll`·`focus`는 default 0 — 엔진의 `msOf`가 scroll을 따로 정한다).

`src/pet/character.ts`:
- `FxDef.bar` 반환 타입을 `{ push?: number; scorch?: number; pull?: number }`로, 주석에 "pull: 한도 카드를 끄는 px(+오른쪽)"
- `rest` 타입: `rest: (stage: PetStage, mood: Mood, room: boolean) => { to: AnchorId; scale: number; hidden?: boolean };` 주석: "쉬는 자리와 크기. hidden이면 그 자리에서 쉬는 동안 그리지 않는다(홈 부르기 버튼 안)"
- `returnTo` 타입: `returnTo: Partial<Record<PetStage, { home?: string; room?: string }>>;`
- `restPose` 타입을 `(stage: PetStage) => Pose`로 줄인다(금 단계가 없어짐). 엔진 호출도 `this.c.restPose(this.rigStage)`로.

`src/pet/engine.ts` 바꿀 곳:

```ts
export type EngineIO = {
  /** 상태 보러가기 칸(방)에서 도는가. 쉬는 자리·돌아가기 대본이 달라진다 */
  room: boolean;
  /** 스크롤 단계의 시작·목표(문서 위치 px). 목표가 없으면 null */
  scrollRange?: (to: "bottom" | "top" | "focus") => { from: number; to: number } | null;
  /** 큰 결제 줄 index번째를 초점으로(-1이면 없음) */
  focus?: (index: number) => void;
};
const SCROLL_SPEED = 500;
const SCROLL_MAX_MS = 6000;
```

- `ActiveFx`에 `at: AnchorId | null`, `Frame`에 `scrollY: number | null; hidden: boolean;`
- 필드: `private queue: Array<string | Script> = [];`, `private scroll: { from: number; to: number; start: number; ms: number } | null = null;`, `private rest: { to: AnchorId; scale: number; hidden?: boolean };`
- 생성자 마지막 인자 `private readonly io: EngineIO = { room: false }`, `this.rest = c.rest(stage, mood, io.room)`. `grow`·`setMood`의 `this.c.rest(…)` 호출에도 `this.io.room`을 넘긴다.
- `playScripts(list, now)`: `this.replace(list.filter((x) => typeof x !== "string" || this.c.scripts[x]), null, now);` — `play(ids)`는 `this.playScripts(ids, now)`를 부른다. `replace(ids: Array<string | Script>, …)`로 타입을 넓힌다.
- `next(now)`: `const item = this.queue.shift(); if (item) { this.begin(typeof item === "string" ? this.c.scripts[item] : item, now); return; }` 돌아가기: `const back = this.c.returnTo[this._stage]?.[this.io.room ? "room" : "home"];`
- `out(): boolean { return this.run !== null || !this.atRest(); }`
- `interrupt()`와 `settle()`에 `this.scroll = null;`
- `enter(step, at)` 맨 앞(`this.land();` 다음)에 `this.scroll = null;`, 그리고 갈래 두 개:

```ts
      case "scroll": {
        const r = this.io.scrollRange?.(step.to) ?? null;
        if (r && Math.abs(r.to - r.from) >= 1) {
          const ms = Math.min(step.maxMs ?? SCROLL_MAX_MS, (Math.abs(r.to - r.from) / (step.speed ?? SCROLL_SPEED)) * 1000);
          this.scroll = { from: r.from, to: r.to, start: at, ms };
        }
        break;
      }
      case "focus":
        this.io.focus?.(step.index);
        break;
```

- `msOf(step)`: `if (step.do === "scroll") return this.scroll?.ms ?? 0;` 를 맨 앞에(ScriptRun은 onEnter 뒤에 msOf를 부른다).
- `frame(now)`: 반환에

```ts
      scrollY: this.scroll ? this.scroll.from + (this.scroll.to - this.scroll.from) * ease("inOut", Math.min(1, (now - this.scroll.start) / Math.max(1, this.scroll.ms))) : null,
      hidden: !!this.rest.hidden && !this.run && !this.blend && this.atRest(),
```

  `fx` 매핑에 `at: f.at`을 더한다.

`src/pet/characters/draco/index.ts` — 타입에 맞게 임시로(내용은 Task 5에서 채운다):

```ts
  returnTo: { egg: { room: "egg-home" }, baby: { home: "go-perch", room: "go-perch" } },
  rest: (stage, _mood, room) => (stage === "egg" || room ? { to: "room-rest", scale: stage === "egg" ? 2.2 : 2 } : { to: "call", scale: 0.5, hidden: true }),
  restPose: (): Pose => ({}),
```

`crackLevel`을 쓰던 import를 지운다. 대본에서 없어진 자리(`perch`, `offscreen-*`)를 쓰는 곳은 Task 5에서 대본을 바꾸므로, 이 Task에서는 `draco.test.ts`·타입 검사가 깨지지 않게 그 대본들의 자리만 `call`(perch 대신)·`card-left`/`card-right`(offscreen 대신)로 임시로 바꾼다. `src/pet/stage.tsx`의 `measure`는 새 `Measured`에 맞춰 `call: q("call"), focus: null, listEnd: null, room: null`을 넘기고 `new PetEngine(…, { room: !!lab })`로 고친다(그림판 전체는 Task 6에서 다시 쓴다). `pet-lab.tsx`·`preview.tsx`가 `rest`나 `restPose(stage, growth)`를 부르면 새 모양으로 고친다.

`src/pet/rules.ts`에서 `crackLevel`과 그 테스트를 지운다(금은 부화 장면 동작에서만 바꾼다).

- [ ] **Step 4: 통과 확인**

Run: `pnpm test src/pet && pnpm exec tsc --noEmit && pnpm lint`
Expected: PASS(타입 오류 없음)

- [ ] **Step 5: 커밋**

```bash
git add src/pet src/components/pet
git commit -m "feat: 움직임 관리자에 스크롤·초점 단계, 부르기 버튼 안 숨은 쉬는 자리, 방 자리

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: 드라코 대본 — 부르기·둘러보기·달 넘기기·방, 홈 알 대본 정리

**Files:**
- Modify: `src/pet/characters/draco/clips.ts`, `scripts.ts`, `index.ts`
- Modify: `src/pet/fx/fire.tsx` (`card-pull-left`, `card-pull-right` → 지금은 `card-out-*`·`card-in-*`, 맨 위 '바뀐 점' 참고)
- Modify: `src/pet/plan.ts`
- Test: `src/pet/plan.test.ts`, `src/pet/characters/draco/draco.test.ts`

**Interfaces:**
- Consumes: Task 4의 `Step`(`scroll`, `focus`), `Character.rest/returnTo`, Task 3의 개수(호출하는 쪽이 셈)
- Produces:
  - `browseScripts(big: number, scrollable: boolean): Script[]` (`scripts.ts`에서 export)
  - 대본 id: `pop-out`, `hover-bar`, `browse-in`, `go-home`, `month-grab-left`, `month-grab-right`, `room-home`, `room-hello`, `idle-look`, `egg-home`, `egg-tap`, `hatch-egg`, `hatch-baby`, 아기 반응 대본들(그대로), `idle-blink`, `idle-tail`
  - 동작 id(새): `pop`, `shrink`, `peer`, `huff`, `grab`, `egg-sway`
  - `type PetEvent = { kind: "open" } | { kind: "tap" } | { kind: "call" } | { kind: "month-start"; dir: -1 | 1 } | { kind: "month-end"; dir: -1 | 1 } | { kind: "idle" }`
  - `type PlanCtx = { character; pet: { stage; seenStage }; stage; mood; room: boolean; out: boolean; big?: number; scrollable?: boolean; rand? }`
  - `queueFor(ev, x): Array<string | Script>`

- [ ] **Step 1: 실패하는 테스트**

`src/pet/plan.test.ts`를 새로 쓴다(지금 내용 대신):

```ts
import { describe, expect, it } from "vitest";
import { draco } from "./characters/draco";
import { queueFor, type PlanCtx } from "./plan";
import type { Script } from "./script";

const base: PlanCtx = { character: draco, pet: { stage: "baby", seenStage: "baby" }, stage: "baby", mood: "ok", room: false, out: false, rand: () => 0 };
const ids = (q: Array<string | Script>) => q.map((x) => (typeof x === "string" ? x : x.id));

describe("queueFor — 홈", () => {
  it("부르기: 나옴 → 막대 위 → 반응 → 둘러보기(큰 결제마다 멈춤) → 끝 → 버튼으로", () => {
    expect(ids(queueFor({ kind: "call" }, { ...base, big: 2, scrollable: true }))).toEqual([
      "pop-out", "hover-bar", "baby-ok-ring", "browse-in", "browse-big-0", "browse-big-1", "browse-end", "go-home",
    ]);
  });
  it("한도가 없으면 반응 없이 둘러보기", () => {
    expect(ids(queueFor({ kind: "call" }, { ...base, mood: "none", big: 0, scrollable: false }))).toEqual([
      "pop-out", "hover-bar", "browse-in", "browse-end", "go-home",
    ]);
  });
  it("결제가 하나도 없으면(scrollable false, big 0, empty) 둘러보기를 건너뛴다", () => {
    expect(ids(queueFor({ kind: "call" }, { ...base, big: 0, scrollable: false, empty: true }))).toEqual([
      "pop-out", "hover-bar", "baby-ok-ring", "go-home",
    ]);
  });
  it("이미 나와 있으면 부르기는 무시", () => {
    expect(queueFor({ kind: "call" }, { ...base, out: true })).toEqual([]);
  });
  it("달 넘기기: 숨어 있으면 튀어나와서, 나와 있으면 바로 가장자리를 잡는다", () => {
    expect(ids(queueFor({ kind: "month-start", dir: 1 }, base))).toEqual(["pop-out", "month-grab-right"]);
    expect(ids(queueFor({ kind: "month-start", dir: -1 }, { ...base, out: true }))).toEqual(["month-grab-left"]);
    expect(ids(queueFor({ kind: "month-end", dir: 1 }, base))).toEqual(["baby-ok-short", "go-home"]);
    expect(ids(queueFor({ kind: "month-end", dir: 1 }, { ...base, mood: "none" }))).toEqual(["go-home"]);
  });
  it("홈에서는 열기·대기·누르기에 아무것도 하지 않는다", () => {
    expect(queueFor({ kind: "open" }, base)).toEqual([]);
    expect(queueFor({ kind: "idle" }, base)).toEqual([]);
    expect(queueFor({ kind: "tap" }, base)).toEqual([]);
  });
});

describe("queueFor — 상태 보러가기(방)", () => {
  const room = { ...base, room: true };
  it("부화할 차례면 열자마자 부화, 아니면 아무것도", () => {
    expect(ids(queueFor({ kind: "open" }, { ...room, pet: { stage: "baby", seenStage: "egg" }, stage: "egg" }))).toEqual(["hatch-egg"]);
    expect(queueFor({ kind: "open" }, room)).toEqual([]);
  });
  it("누르기: 알은 톡, 아기는 반가워함. 대기는 가끔 짧은 동작", () => {
    expect(ids(queueFor({ kind: "tap" }, { ...room, stage: "egg", pet: { stage: "egg", seenStage: "egg" } }))).toEqual(["egg-tap"]);
    expect(ids(queueFor({ kind: "tap" }, room))).toEqual(["room-hello"]);
    expect(ids(queueFor({ kind: "idle" }, room))).toEqual(["idle-blink"]);
    expect(ids(queueFor({ kind: "idle" }, { ...room, stage: "egg", pet: { stage: "egg", seenStage: "egg" } }))).toEqual(["egg-sway"]);
  });
});
```

(위 테스트에 맞춰 `PlanCtx`에 `empty?: boolean`(보이는 결제 줄이 0개)을 둔다.)

`src/pet/characters/draco/draco.test.ts`에 더한다(지금 있는 "모든 대본의 동작·효과·자리가 실제로 있다" 같은 검사가 있으면 그대로 두고, `browseScripts` 결과에도 같은 검사를 돌린다):

```ts
import { browseScripts } from "./scripts";

describe("browseScripts", () => {
  it("큰 결제마다 초점→스크롤→내려가 화내고 불→다시 위로, 끝은 맨 아래→맨 위", () => {
    const s = browseScripts(2, true);
    expect(s.map((x) => x.id)).toEqual(["browse-big-0", "browse-big-1", "browse-end"]);
    expect(s[1].steps[0]).toEqual({ do: "focus", index: 1 });
    expect(s[1].steps.some((x) => x.do === "fx" && x.at === "tx-focus")).toBe(true);
    expect(s[2].steps.filter((x) => x.do === "scroll").map((x) => (x as { to: string }).to)).toEqual(["bottom", "top"]);
  });
  it("스크롤할 게 없으면 화면은 그대로 두고 마지막 줄까지 날아갔다 온다", () => {
    const end = browseScripts(0, false)[0];
    expect(end.id).toBe("browse-end");
    expect(end.steps.some((x) => x.do === "scroll")).toBe(false);
    expect(end.steps.some((x) => x.do === "fly" && x.to === "list-end")).toBe(true);
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `pnpm test src/pet/plan src/pet/characters`
Expected: FAIL — `browseScripts` 없음, `queueFor`가 옛 결과

- [ ] **Step 3: 구현**

`src/pet/characters/draco/clips.ts` — 지운다: `egg-bounce`, `egg-shiver`, `egg-shake-hard`, `egg-fume`, `egg-roll-left`, `egg-roll-right`, `egg-drop`, `egg-rolling`, `drag`. 더한다:

```ts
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
  // 방의 알: 숨 쉬듯 살짝 기울며 둥실
  "egg-sway": { ms: 2400, tracks: { egg: [{ t: 0, rot: -2, y: 0 }, { t: 1200, rot: 2, y: -1.5 }, { t: 2400, rot: -2, y: 0 }] } },
```

`egg-glow-shake`의 `crack` 열쇠를 빠르게(금이 순식간에 번짐): `crack: [{ t: 0, img: "egg-crack-1" }, { t: 450, img: "egg-crack-2" }, { t: 900, img: "egg-crack-3" }]`.

`src/pet/fx/fire.tsx` — `fireFx`에 더한다(그림 없음, 카드만 끈다):

```ts
  // 한도 카드 끌어 넘기기(설계 고침 4장): 바깥으로 끌었다 제자리로. 그림은 드라코 팔이 대신한다
  "card-pull-left": { draw: () => null, bar: (c) => ({ pull: -70 * Math.sin(Math.PI * c.u) }) },
  "card-pull-right": { draw: () => null, bar: (c) => ({ pull: 70 * Math.sin(Math.PI * c.u) }) },
```

지운다: `egg-smoke`(알 홈 반응에서만 썼으면), `push`는 아기 반응이 쓰면 둔다 — 대본에서 더 쓰지 않는 효과만 지운다.

`src/pet/characters/draco/scripts.ts` — 지운다: `egg-ok`, `egg-caution`, `egg-bad`, `egg-over`, `egg-roll-left`, `egg-roll-right`, `egg-drop`, `enter-top`, `enter-left`, `enter-right`, `arrive`, `go-perch`, `month-left`, `month-right`, 그리고 `HOVER` 상수. 바꾼다/더한다:

```ts
/** 한도 카드 위 정지 비행 자리(막대 끝 왼쪽 위) */
const HOVER = { to: "limit-end", dx: -40, dy: -58 } as const;

  // ── 아기(홈): 부르기 버튼에서 나오고 들어가기 ──
  s("pop-out", [{ do: "place", to: "call", scale: 0.5 }, { do: "play", clip: "pop" }]),
  s("hover-bar", [{ do: "fly", ...HOVER, scale: 1 }, { do: "layer", clip: "flap" }, { do: "face", dir: 1 }]),
  s("go-home", [{ do: "focus", index: -1 }, { do: "layer", clip: null }, { do: "fly", to: "call", scale: 0.5, arc: 0.2 }, { do: "play", clip: "shrink" }]),
  // 둘러보기 시작: 화면 위쪽 3분의 1로 가서 내려다본다
  s("browse-in", [{ do: "layer", clip: null }, { do: "fly", to: "browse", scale: 0.9, ms: 500 }, { do: "face", dir: 1 }, { do: "layer", clip: "peer" }]),
  // 달 넘기기: 다음 달이면 오른쪽 가장자리를 잡고 왼쪽으로, 지난달이면 반대
  s("month-grab-right", [
    { do: "layer", clip: null }, { do: "fly", to: "card-right", dx: 4, ms: 380, scale: 0.9 }, { do: "face", dir: -1 },
    { do: "fx", fx: "card-pull-left", ms: 900, wait: false }, { do: "play", clip: "grab", ms: 900 },
  ]),
  s("month-grab-left", [
    { do: "layer", clip: null }, { do: "fly", to: "card-left", dx: -4, ms: 380, scale: 0.9 }, { do: "face", dir: 1 },
    { do: "fx", fx: "card-pull-right", ms: 900, wait: false }, { do: "play", clip: "grab", ms: 900 },
  ]),

  // ── 상태 보러가기(방) ──
  s("egg-home", [{ do: "fly", to: "rest", ms: 500, arc: 0, wobble: 0 }]),
  s("room-home", [{ do: "layer", clip: null }, { do: "fly", to: "rest", arc: 0.2 }, { do: "play", clip: "land" }]),
  s("room-hello", [{ do: "play", clip: "spin" }, { do: "play", clip: "smug", ms: 700 }]),
  s("idle-look", [{ do: "play", clip: "look-around" }]),
```

`hatch-baby`는 그대로 두되 마지막 `fly`는 `to: "rest"`(방의 room-rest). 파일 끝에 export:

```ts
/**
 * 결제 둘러보기 대본 줄(설계 고침 3장). big: 멈출 큰 결제 수(화면 순서로 0..big-1이 초점), scrollable: 화면을 스크롤할 수 있나.
 * 큰 결제마다: 초점 → 그 줄로 스크롤 → 줄 위로 내려와 화냄 → 그 줄에 불 → 다시 둘러보기 자리로.
 * 끝: 스크롤할 수 있으면 맨 아래 → 숨 고름 → 빠르게 맨 위, 아니면 마지막 줄까지 날아갔다 온다.
 */
export function browseScripts(big: number, scrollable: boolean): Script[] {
  const stops = Array.from({ length: big }, (_, i): Script => ({
    id: `browse-big-${i}`,
    steps: [
      { do: "focus", index: i },
      { do: "scroll", to: "focus" },
      { do: "layer", clip: null },
      { do: "fly", to: "tx-focus", dy: -6, ms: 420, scale: 0.9 },
      { do: "play", clip: "huff" },
      { do: "fx", fx: "flame", ms: 900, at: "tx-focus", wait: false },
      { do: "play", clip: "breath-fire", ms: 900 },
      { do: "fly", to: "browse", ms: 420 },
      { do: "layer", clip: "peer" },
    ],
  }));
  const end: Script = scrollable
    ? { id: "browse-end", steps: [{ do: "focus", index: -1 }, { do: "scroll", to: "bottom" }, { do: "wait", ms: 500 }, { do: "scroll", to: "top", speed: 2500, maxMs: 1200 }] }
    : { id: "browse-end", steps: [
      { do: "focus", index: -1 }, { do: "layer", clip: null }, { do: "fly", to: "list-end", dy: -6, ms: 700 }, { do: "wait", ms: 400 }, { do: "fly", to: "browse", ms: 500 },
    ] };
  return [...stops, end];
}
```

`src/pet/characters/draco/index.ts`:

```ts
  reactions: {
    baby: {
      ok: ["baby-ok-ring", "baby-ok-juggle", "baby-ok-fireworks"],
      caution: ["baby-caution-breath", "baby-caution-puff"],
      bad: ["baby-bad-big", "baby-bad-long"],
      over: ["baby-over-stomp", "baby-over-glare"],
      none: [],
    },
  },
  shortReactions: {
    baby: { ok: ["baby-ok-short"], caution: ["baby-caution-short"], bad: ["baby-bad-short"], over: ["baby-over-short"], none: [] },
  },
  idles: { egg: ["egg-sway"], baby: ["idle-blink", "idle-tail", "idle-look"] },
  returnTo: { egg: { room: "egg-home" }, baby: { home: "go-home", room: "room-home" } },
  rest: (stage, _mood, room) => (stage === "egg" || room ? { to: "room-rest", scale: stage === "egg" ? 2.2 : 2 } : { to: "call", scale: 0.5, hidden: true }),
```

(`baby-none` 대본은 더 쓰지 않으면 지운다. `flyClip`은 그대로.)

`src/pet/plan.ts` 전체:

```ts
import type { Character } from "./character";
import { browseScripts } from "./characters/draco/scripts";
import type { PetStage } from "./data";
import { needsHatch, type Mood } from "./rules";
import { pick, type Script } from "./script";

/** 그림판에 일어나는 일 */
export type PetEvent =
  | { kind: "open" }
  | { kind: "tap" }
  | { kind: "call" }
  | { kind: "month-start"; dir: -1 | 1 }
  | { kind: "month-end"; dir: -1 | 1 }
  | { kind: "idle" };

export type PlanCtx = {
  character: Character;
  pet: { stage: PetStage; seenStage: PetStage };
  /** 지금 화면에 보이는 단계(부화 장면 전에는 알) */
  stage: PetStage;
  mood: Mood;
  /** 상태 보러가기 칸(방)인가 */
  room: boolean;
  /** 지금 나와 있나(부르기 버튼 밖) */
  out: boolean;
  /** 부르기: 멈출 큰 결제 수, 화면을 스크롤할 수 있나, 결제 줄이 하나도 없나 */
  big?: number;
  scrollable?: boolean;
  empty?: boolean;
  rand?: () => number;
};

/**
 * 일 → 실행할 대본 줄(설계 고침 2~4장).
 * 홈(아기): 부르기 = 나옴 → 막대 위 반응 → 결제 둘러보기 → 버튼으로. 달 넘기기 = (숨어 있으면 나와서) 카드 가장자리를 잡고 넘김 → 새 달 짧은 반응 → 버튼으로.
 * 방: 열기 = 부화할 차례면 부화. 누르기 = 알은 톡, 아기는 반가워함. 대기 = 가끔 짧은 동작.
 */
export function queueFor(ev: PetEvent, x: PlanCtx): Array<string | Script> {
  const rand = x.rand ?? Math.random;
  const one = (list: string[] | undefined) => (list && list.length ? [pick(list, rand)] : []);

  if (x.room) {
    switch (ev.kind) {
      case "open": return needsHatch(x.pet) ? ["hatch-egg"] : [];
      case "tap": return [x.stage === "egg" ? "egg-tap" : "room-hello"];
      case "idle": return one(x.character.idles[x.stage]);
      default: return [];
    }
  }
  switch (ev.kind) {
    case "call": {
      if (x.out) return [];
      const browse = x.empty ? [] : ["browse-in", ...browseScripts(x.big ?? 0, !!x.scrollable)];
      return ["pop-out", "hover-bar", ...one(x.character.reactions[x.stage]?.[x.mood]), ...browse, "go-home"];
    }
    case "month-start": return [...(x.out ? [] : ["pop-out"]), ev.dir < 0 ? "month-grab-left" : "month-grab-right"];
    case "month-end": return [...one(x.character.shortReactions[x.stage]?.[x.mood]), "go-home"];
    default: return [];
  }
}
```

(`browseScripts`가 드라코 파일에 있어 `plan.ts`가 드라코를 안다. 캐릭터가 늘면 `Character`에 `browse` 함수로 옮긴다 — 지금은 한 마리라 그대로 둔다.)

- [ ] **Step 4: 통과 확인**

Run: `pnpm test src/pet && pnpm exec tsc --noEmit`
Expected: PASS. `draco.test.ts`의 "대본이 쓰는 동작·효과·자리가 모두 있다" 검사가 새 대본·`browseScripts`에도 통과해야 한다. 지운 대본을 부르는 곳(`stage.tsx`의 `"enter-top"` 등)은 Task 6에서 그림판을 다시 쓰므로, 여기서는 타입 검사만 통과하게 둔다(문자열이라 타입 오류는 없다).

- [ ] **Step 5: 커밋**

```bash
git add src/pet
git commit -m "feat: 드라코 부르기·결제 둘러보기·달 넘기기·방 대본, 홈 알 대본 정리

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: 홈 연결 — 부르기 버튼, 그림판 다시 쓰기, 둘러보기 스크롤, 달 넘기기

**Files:**
- Modify: `src/pet/stage.tsx` (전체 다시 쓰기)
- Modify: `src/components/pet/pet-layer.tsx` (전체 다시 쓰기)
- Modify: `src/app/page.tsx`, `src/components/app-menu.tsx`, `src/components/ledger/tx-rows.tsx`, `src/components/pet/meet-flow.tsx`, `src/app/globals.css`
- Test: `e2e/pet.spec.ts` (전체 다시 쓰기)

**Interfaces:**
- Consumes: Task 3 `bigTxs`, Task 4 `EngineIO`·`Frame.scrollY/hidden`·`out()`·`playScripts`, Task 5 `queueFor`·대본 id
- Produces:
  - `PetStage` props `{ pet: PetView; mood: Mood; art: Record<string, string> | null; place: "home" | "room"; lab?: boolean; limit?: number | null; callOnMount?: boolean; onFrame?: (now: number) => void; ref?: Ref<StageHandle> }`
  - `type StageHandle = { run(ids: string[]): void; play(clip: string): void; call(): void }`
  - DOM: `.pet-stage[data-pet-script][data-pet-out="yes|no"][data-pet-motion="on|still"]`, 부르기 버튼 `button.pet-call[data-pet-anchor="call"]` 이름 `"<애칭> 부르기"`, 결제 줄 `li[data-pet-tx][data-amount]`, 그을리는 줄 `[data-pet-scorching]`, 카드 `[data-pet-anchor="limit-card"]` style `--pet-pull`
  - `AppMenu` props에 `petDot?: boolean`, 메뉴 항목 이름 "상태 보러가기"
  - `PetLayer({ pet, mood, art, limit })`

- [ ] **Step 1: 화면 테스트 다시 쓰기**

`e2e/pet.spec.ts` 전체:

```ts
import { devices, expect, test, type Page } from "@playwright/test";
import { adminClient } from "../tests/helpers/db";
import { petGroup, petStage as stage, readyGroupFixture, signIn } from "./support";

const db = adminClient();
const call = (page: Page) => page.getByRole("button", { name: "드라코 부르기" });
const monthStart = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`; };

/** 부화를 본 아기 드라코 + 이번 달 한도 100만 원 + 결제(amounts, 위에서부터 최근 순) */
async function babyHome(label: string, amounts: number[]) {
  const g = await petGroup(label, { stage: "baby", growth: 100, met_at: new Date(Date.now() - 40 * 86_400_000).toISOString() });
  await db.from("profiles").update({ pet_seen_stage: "baby" }).in("user_id", [g.owner.userId, g.member.userId]);
  await db.from("budgets").insert({ group_id: g.groupId, category_id: null, month: monthStart(), amount: 1_000_000 });
  const now = Date.now();
  if (amounts.length) {
    await db.from("transactions").insert(amounts.map((amount, i) => ({
      group_id: g.groupId, user_id: g.owner.userId, kind: "manual", amount, merchant: `가게 ${i}`,
      occurred_at: new Date(now - (i + 1) * 60_000).toISOString(),
    })));
  }
  return g;
}
const out = (page: Page) => stage(page).getAttribute("data-pet-out");
const homeIn = (page: Page) => expect(stage(page)).toHaveAttribute("data-pet-out", "no", { timeout: 30_000 });

test("캐릭터가 없거나 알이면 홈에 부르기 버튼도 그림판도 없다", async ({ page, context }) => {
  const none = await readyGroupFixture("e2e-pet-none");
  await signIn(context, none.owner.email);
  await page.goto("/");
  await expect(page.getByTestId("family-total")).toBeVisible();
  await expect(call(page)).toHaveCount(0);
  await page.waitForTimeout(1200);
  await expect(stage(page)).toHaveCount(0);

  const egg = await petGroup("e2e-pet-egg-home");
  await context.clearCookies();
  await signIn(context, egg.owner.email);
  await page.goto("/");
  await expect(page.getByTestId("family-total")).toBeVisible();
  await expect(call(page)).toHaveCount(0);
});

test("부르기: 나와서 반응하고, 화면을 맨 아래까지 둘러보며 큰 결제에서 멈춰 불을 뿜고, 맨 위로 돌아와 버튼에 들어간다", async ({ page, context }) => {
  test.setTimeout(90_000);
  // 큰 결제(10만 원 이상) 2건을 목록 가운데쯤에 둔다
  const amounts = Array.from({ length: 24 }, (_, i) => (i === 6 ? 300_000 : i === 15 ? 150_000 : 3_000));
  const g = await babyHome("e2e-pet-call", amounts);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(call(page)).toBeVisible();
  await homeIn(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await call(page).click();
  await expect(stage(page)).toHaveAttribute("data-pet-out", "yes");
  await expect(stage(page)).toHaveAttribute("data-pet-script", "browse-big-0", { timeout: 15_000 });
  await expect(page.locator("[data-pet-tx][data-pet-scorching]")).toHaveCount(1, { timeout: 10_000 });
  await expect(page.locator("[data-pet-tx][data-pet-scorching]")).toContainText("300,000");
  await expect(stage(page)).toHaveAttribute("data-pet-script", "browse-big-1", { timeout: 15_000 });
  await expect(stage(page)).toHaveAttribute("data-pet-script", "browse-end", { timeout: 15_000 });
  // 맨 아래까지 내려간다
  await expect.poll(() => page.evaluate(() => Math.round(document.documentElement.scrollHeight - window.innerHeight - window.scrollY)), { timeout: 10_000 }).toBeLessThan(4);
  await homeIn(page);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(4);
  await expect(page.locator("[data-pet-scorching]")).toHaveCount(0);
});

test("둘러보는 중 화면을 직접 만지면 자동 스크롤이 멈추고 드라코는 버튼으로 돌아간다(화면은 그 자리)", async ({ page, context }) => {
  test.setTimeout(60_000);
  const g = await babyHome("e2e-pet-touch", Array.from({ length: 30 }, () => 2_000));
  await signIn(context, g.owner.email);
  await page.goto("/");
  await homeIn(page);
  await call(page).click();
  await expect(stage(page)).toHaveAttribute("data-pet-script", "browse-end", { timeout: 15_000 });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
  await page.evaluate(() => window.dispatchEvent(new Event("touchstart")));
  const y = await page.evaluate(() => window.scrollY);
  await expect(stage(page)).toHaveAttribute("data-pet-script", "go-home", { timeout: 3_000 });
  await homeIn(page);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(40);
});

test("결제가 하나도 없으면 둘러보지 않고 반응만 한 뒤 버튼으로", async ({ page, context }) => {
  const g = await babyHome("e2e-pet-empty", []);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await homeIn(page);
  await call(page).click();
  await expect(stage(page)).toHaveAttribute("data-pet-out", "yes");
  await expect(stage(page)).toHaveAttribute("data-pet-script", "go-home", { timeout: 15_000 });
  await homeIn(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("달 넘기기: 숨어 있어도 드라코가 나와 카드를 끌어 넘기고, 연달아 넘겨도 끝에는 버튼에 들어가 있다", async ({ page, context }) => {
  test.setTimeout(60_000);
  const g = await babyHome("e2e-pet-month", [5_000]);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await homeIn(page);
  const card = page.locator('[data-pet-anchor="limit-card"]');
  await page.getByRole("link", { name: /지난달|이전/ }).first().click();
  await expect(stage(page)).toHaveAttribute("data-pet-script", "month-grab-left", { timeout: 5_000 });
  await expect.poll(async () => Number(await card.evaluate((el) => getComputedStyle(el).getPropertyValue("--pet-pull") || "0"))).toBeGreaterThan(5);
  await page.getByRole("link", { name: /지난달|이전/ }).first().click();
  await page.getByRole("link", { name: /다음|다음 달/ }).first().click();
  await homeIn(page);
  expect(Number(await card.evaluate((el) => getComputedStyle(el).getPropertyValue("--pet-pull") || "0"))).toBe(0);
});

test("그림판 코드가 불러지기 전에 눌러도 부르기가 버려지지 않는다", async ({ page, context }) => {
  const g = await babyHome("e2e-pet-early", [5_000]);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await call(page).click(); // 홈이 뜨자마자
  await expect(stage(page)).toHaveAttribute("data-pet-out", "yes", { timeout: 10_000 });
});

test("그림판이 결제 줄·달 링크 누르기를 막지 않고, 거래 화면 동안 숨는다", async ({ page, context }) => {
  const g = await babyHome("e2e-pet-through", [4_500]);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await homeIn(page);
  await call(page).click();
  await expect(stage(page)).toHaveAttribute("data-pet-out", "yes");
  await page.getByTestId("tx-row").first().click({ trial: true }); // 다른 요소가 가로채면 실패
  await page.getByTestId("tx-row").first().click();
  await expect(page.getByRole("dialog", { name: "거래 상세" })).toBeVisible();
  await expect(stage(page)).toBeHidden();
});

test.describe("동작 줄이기", () => {
  test.use({ ...devices["iPhone 13"], reducedMotion: "reduce" });
  test("부르기는 말풍선만(큰 결제 수), 스크롤하지 않는다", async ({ page, context }) => {
    const g = await babyHome("e2e-pet-still", [300_000, 2_000, 150_000]);
    await signIn(context, g.owner.email);
    await page.goto("/");
    await expect(stage(page)).toHaveAttribute("data-pet-motion", "still", { timeout: 15_000 });
    await call(page).click();
    await expect(page.getByTestId("pet-bubble")).toContainText("이번 달 큰 결제 2건이 있어요");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect(await out(page)).toBe("no");
  });
});
```

(달 링크 이름은 `spend-card.tsx`의 실제 `aria-label`을 확인해 맞춘다 — 위 정규식은 예시가 아니라 "지난달로 가는 링크"를 고르는 뜻이다. 실제 이름이 다르면 정확한 이름으로 바꾼다.)

- [ ] **Step 2: 실패 확인**

Run: `pnpm test:e2e e2e/pet.spec.ts`
Expected: FAIL — 부르기 버튼이 없음

- [ ] **Step 3: 결제 줄·카드·메뉴·만나기·CSS**

`src/components/ledger/tx-rows.tsx`의 `<li …>`에 더한다(취소된 결제는 둘러보기 대상이 아니다):

```tsx
                  data-pet-tx={t.cancelled ? undefined : ""}
                  data-amount={t.cancelled ? undefined : t.amount}
```

`src/app/globals.css`:
- 지운다: `main[data-pet] .spend-total, main[data-pet] .spend-members { padding-right: 40px; }`
- 더한다:

```css
/* 드라코가 한도 카드를 끌어 넘김(설계 고침 4장): 손으로 미는 transform과 따로 움직이게 translate를 쓴다 */
.spend-slide { translate: calc(var(--pet-pull, 0) * 1px) 0; }
/* 드라코가 불을 뿜은 큰 결제 줄이 잠깐 그을림 */
[data-pet-tx] { transition: background-color .5s; }
[data-pet-tx][data-pet-scorching] { background-color: color-mix(in oklab, #ff8a3d calc(var(--pet-scorch, 0) * 30%), transparent); }
@media (prefers-reduced-motion: reduce) { [data-pet-tx] { transition: none; } }
/* 부르기 버튼(맨 위 줄 가운데) */
.pet-call { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 9999px; -webkit-tap-highlight-color: transparent; transition: transform .15s; }
.pet-call:active { transform: scale(.92); }
.pet-call:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
/* 상태 보러가기 칸 */
.pet-room { position: relative; height: 260px; }
.pet-room svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
```

`src/components/app-menu.tsx`: "우리 캐릭터" → "상태 보러가기". props에 `petDot?: boolean`을 더하고, 참이면 메뉴 열기 단추와 "상태 보러가기" 항목 옆에 `<i aria-hidden className="notice-dot" />`(지금 홈 "확인할 문자" 점과 같은 클래스)를 붙인다. 메뉴 단추의 접근 이름에 "(새 소식)"을 덧붙인다.

`src/components/pet/meet-flow.tsx`: `router.push("/?met=1")` → `router.push("/pet")`.

- [ ] **Step 4: 그림판 다시 쓰기**

`src/pet/stage.tsx` 전체:

```tsx
"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { createPortal } from "react-dom";
import { markPetSeenAction } from "@/app/pet/actions";
import { useMonthSwitch } from "@/components/ledger/month-switch";
import { spotOf, type AnchorId, type Box } from "./anchors";
import { CHARACTERS } from "./characters";
import type { PetStage, PetView } from "./data";
import { drawImg, fxCtx, Parts } from "./draw";
import { PetEngine, type Frame } from "./engine";
import { queueFor, type PetEvent } from "./plan";
import { bigTxs, eggBubble, needsHatch, type Mood } from "./rules";

export type StageHandle = { run: (ids: string[]) => void; play: (clip: string) => void; call: () => void };

type Props = {
  pet: PetView;
  mood: Mood;
  art: Record<string, string> | null;
  /** home: 홈 위 화면 고정 그림판(부르기·둘러보기·달 넘기기). room: 상태 보러가기 칸 안(부화·쉬기) */
  place: "home" | "room";
  /** 동작 미리보기 화면: 저절로 움직이지 않고 버튼으로만(room 칸에 그린다) */
  lab?: boolean;
  /** 이번 달 한도(큰 결제 기준). 없으면 null */
  limit?: number | null;
  /** 붙자마자 부르기(그림판을 불러오기 전에 버튼을 누름) */
  callOnMount?: boolean;
  onFrame?: (now: number) => void;
  ref?: Ref<StageHandle>;
};
type View = { frame: Frame; stage: PetStage; offset: { x: number; y: number }; bubble: { x: number; y: number } };

const box = (el: Element | null | undefined): Box | null => (el ? el.getBoundingClientRect() : null);
const q = (sel: string) => document.querySelector(sel);
const txRows = () => [...document.querySelectorAll<HTMLElement>("[data-pet-tx]")];
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const zoomed = () => document.documentElement.classList.contains("lx-zoomed");
const STILL_MS = 2600;

/**
 * 가계부 친구 그림판(설계 고침 2~4장).
 * home: 화면 전체에 고정(body에 붙임 — 거래 화면의 main transform 때문). 평소엔 부르기 버튼 안에 숨어 그리지 않는다.
 *   부르기·달 넘기기 때만 나와 움직이고, 둘러보기 동안 화면을 스크롤한다. 사용자가 화면을 만지면 멈추고 버튼으로 돌아간다.
 * room: 상태 보러가기 칸 안. 부화할 차례면 부화 장면, 아니면 쉬며 가끔 짧은 동작(이 화면에서는 계속 그린다).
 * 움직임이 없으면 그리기를 멈춘다.
 */
export default function PetStage({ pet, mood, art, place, lab = false, limit = null, callOnMount = false, onFrame, ref }: Props) {
  const character = CHARACTERS[pet.character];
  const room = place === "room";
  const startStage: PetStage = needsHatch(pet) ? "egg" : pet.stage;
  const supported = !!character?.rigs[startStage] && !!character.rigs[pet.stage];
  const { pending, dir } = useMonthSwitch();
  const [view, setView] = useState<View | null>(null);
  const [hidden, setHidden] = useState(() => !room && zoomed());
  const [still, setStill] = useState(reduced);
  const roomEl = useRef<HTMLDivElement>(null);
  const engine = useRef<PetEngine | null>(null);
  const raf = useRef(0);
  const idleTimer = useRef(0);
  const focus = useRef<HTMLElement | null>(null);
  const big = useRef<HTMLElement[]>([]);
  const monthDir = useRef<-1 | 0 | 1>(0);
  const live = useRef({ mood, still, hidden });
  const img = (key: string, w: number, h: number) => drawImg(character, art, key, w, h);

  const measure = (id: AnchorId) => spotOf(id, {
    w: window.innerWidth, h: window.innerHeight,
    limitEnd: box(q('[data-pet-anchor="limit-end"]')),
    limitCard: box(q('[data-pet-anchor="limit-card"] .spend-slide') ?? q('[data-pet-anchor="limit-card"]')),
    call: box(q('[data-pet-anchor="call"]')),
    focus: box(focus.current),
    listEnd: box(txRows().at(-1)),
    room: box(roomEl.current),
  });

  const plan = (ev: PetEvent, extra: { big?: number; scrollable?: boolean; empty?: boolean } = {}) => {
    const e = engine.current!;
    return queueFor(ev, { character, pet, stage: e.stage, mood: live.current.mood, room, out: e.out(), ...extra });
  };

  function setScorch(el: HTMLElement | null, scorch: number) {
    if (!el) return;
    if (scorch > 0) {
      el.dataset.petScorching = "";
      el.style.setProperty("--pet-scorch", scorch.toFixed(2));
    } else if (el.dataset.petScorching !== undefined) {
      delete el.dataset.petScorching;
      el.style.setProperty("--pet-scorch", "0");
    }
  }

  /** 효과가 화면 요소에 주는 신호: 막대(밀림·그을림), 초점 결제 줄(그을림), 한도 카드(끌기) */
  function writeSignals(f: Frame | null) {
    let push = 0;
    let barScorch = 0;
    let rowScorch = 0;
    let pull = 0;
    for (const a of f?.fx ?? []) {
      const s = character.fx[a.fx]?.bar?.(fxCtx(f!, a, img));
      if (!s) continue;
      if (a.at === "tx-focus") rowScorch = Math.max(rowScorch, s.scorch ?? 0);
      else {
        push = Math.max(push, s.push ?? 0);
        barScorch = Math.max(barScorch, s.scorch ?? 0);
      }
      if (Math.abs(s.pull ?? 0) > Math.abs(pull)) pull = s.pull!;
    }
    const bar = q("[data-pet-bar]") as HTMLElement | null;
    bar?.style.setProperty("--pet-push", push.toFixed(1));
    setScorch(bar, barScorch);
    for (const row of txRows()) setScorch(row, row === focus.current ? rowScorch : 0);
    (q('[data-pet-anchor="limit-card"]') as HTMLElement | null)?.style.setProperty("--pet-pull", pull.toFixed(1));
  }

  /** 본 장면 기록. 서버에 못 남겨도 다음에 다시 보일 뿐이라 조용히 넘긴다 */
  function markSeen(stage: PetStage) {
    markPetSeenAction(stage).catch(() => {});
  }

  function scheduleIdle() {
    window.clearTimeout(idleTimer.current);
    const e = engine.current;
    if (!e || !room || lab || live.current.still || !character.idles[e.stage]?.length) return;
    idleTimer.current = window.setTimeout(() => run(plan({ kind: "idle" })), 3000 + Math.random() * 3000);
  }

  function loop(now: number) {
    raf.current = 0;
    const e = engine.current;
    if (!e) return;
    const f = e.frame(now);
    for (const s of e.takeSignals()) if (s === "hatched") markSeen(e.stage);
    if (f.scrollY !== null) window.scrollTo(0, f.scrollY);
    writeSignals(f);
    const r = room ? roomEl.current?.getBoundingClientRect() : null;
    const offset = r ? { x: r.left, y: r.top } : { x: 0, y: 0 };
    const head = f.points.head;
    // 말풍선(가운데 맞춤, 최대 너비 min(240px, 화면−32px))이 화면 양옆 16px 안에 들게
    const half = Math.min(240, window.innerWidth - 32) / 2 + 16;
    const bubbleY = f.hidden ? (box(q('[data-pet-anchor="call"]'))?.bottom ?? 60) + 46 : head.y - 22 * f.scale;
    setView({
      frame: f, stage: e.stage, offset,
      bubble: { x: Math.min(Math.max(head.x, half), window.innerWidth - half) - offset.x, y: bubbleY - offset.y },
    });
    onFrame?.(now);
    if (e.busy()) {
      raf.current = requestAnimationFrame(loop);
      return;
    }
    writeSignals(null);
    scheduleIdle();
  }

  function kick() {
    if (!raf.current) raf.current = requestAnimationFrame(loop);
  }

  function run(list: Array<string | import("./script").Script>) {
    window.clearTimeout(idleTimer.current);
    if (list.length) engine.current?.playScripts(list, performance.now());
    kick();
  }

  /** 부르기(홈): 보이는 결제 줄에서 큰 결제를 골라 둘러보기 줄을 만든다 */
  function call() {
    const e = engine.current;
    if (!e || room || live.current.hidden) return;
    const rows = txRows();
    big.current = bigTxs(rows.map((el) => Number(el.dataset.amount)), limit).map((i) => rows[i]);
    if (live.current.still) {
      const n = big.current.length;
      e.say(n ? `이번 달 큰 결제 ${n}건이 있어요` : character.lines[live.current.mood], performance.now(), STILL_MS);
      kick();
      return;
    }
    const scrollable = document.documentElement.scrollHeight - window.innerHeight > 40;
    run(plan({ kind: "call" }, { big: big.current.length, scrollable, empty: rows.length === 0 }));
  }

  function tap() {
    const e = engine.current;
    if (!e || !room) return;
    const now = performance.now();
    if (e.stage === "egg") e.say(eggBubble(pet, new Date()), now, STILL_MS);
    if (live.current.still || lab) {
      if (e.stage !== "egg") e.say(character.lines[live.current.mood], now, STILL_MS);
      kick();
      return;
    }
    if (!e.atRest()) return;
    run(plan({ kind: "tap" }));
  }

  useImperativeHandle(ref, () => ({
    run: (ids) => run(ids),
    play: (clip) => {
      engine.current?.playScript({ id: `clip:${clip}`, steps: [{ do: "play", clip }] }, performance.now());
      kick();
    },
    call: () => call(),
  }));

  // 처음 한 번: 움직임 관리자를 만들고, 화면 바뀜(스크롤·거래 화면·앱 나감·동작 줄이기·사용자 만짐)에 맞춘다
  useEffect(() => {
    if (!supported) return;
    const e = new PetEngine(character, startStage, { name: pet.nickname }, measure, live.current.mood, pet.growth, {
      room: room || lab,
      focus: (i) => {
        focus.current = i >= 0 ? big.current[i] ?? null : null;
      },
      scrollRange: (to) => {
        const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const from = window.scrollY;
        if (to === "top") return { from, to: 0 };
        if (to === "bottom") return { from, to: max };
        const el = focus.current;
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { from, to: Math.min(max, Math.max(0, from + r.top + r.height / 2 - window.innerHeight * 0.45)) };
      },
    });
    engine.current = e;
    if (room && !lab) {
      if (live.current.still) {
        // 동작 줄이기: 부화 장면 없이 바로 아기로, 본 것으로 기록
        if (needsHatch(pet)) {
          e.grow(pet.stage);
          markSeen(pet.stage);
        }
        kick();
      } else run(plan({ kind: "open" }));
    } else kick();
    if (!room && callOnMount) call();

    const onScroll = () => kick();
    // 사용자가 화면을 만지면(스크롤·누르기·키) 하던 것을 멈추고 버튼으로. 달 넘기기 중이면 그대로 둔다
    const onUser = () => {
      if (room || !e.out() || monthDir.current) return;
      const id = e.frame(performance.now()).scriptId;
      if (id === "go-home" || id?.startsWith("month-grab")) return;
      run(["go-home"]);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"].includes(ev.key)) onUser();
    };
    const onVisibility = () => {
      if (!document.hidden) return;
      e.settle();
      kick();
    };
    const zoom = new MutationObserver(() => {
      if (room) return;
      const z = zoomed();
      if (z === live.current.hidden) return;
      live.current.hidden = z;
      setHidden(z);
      if (z) e.settle();
      kick();
    });
    zoom.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      live.current.still = mq.matches;
      setStill(mq.matches);
      if (mq.matches) e.settle();
      kick();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("touchstart", onUser, { passive: true });
    window.addEventListener("wheel", onUser, { passive: true });
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    mq.addEventListener("change", onMotion);
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      window.clearTimeout(idleTimer.current);
      zoom.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("touchstart", onUser);
      window.removeEventListener("wheel", onUser);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      mq.removeEventListener("change", onMotion);
      writeSignals(null);
    };
    // 처음 한 번만 만든다(애칭·단계가 바뀌면 key가 바뀌어 다시 만들어진다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 보고 있는 달이 바뀜(홈): 넘기기 시작하면 카드를 잡고, 새 달이 뜨면 짧게 반응하고 버튼으로
  useEffect(() => {
    live.current.mood = mood;
    const e = engine.current;
    if (!e) return;
    e.setMood(mood);
    if (room || lab || live.current.still || live.current.hidden) {
      kick();
      return;
    }
    if (pending && dir) {
      monthDir.current = dir;
      run(plan({ kind: "month-start", dir }));
    } else if (!pending && monthDir.current) {
      const d = monthDir.current;
      monthDir.current = 0;
      run(plan({ kind: "month-end", dir: d }));
    } else kick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, dir, mood]);

  if (!supported) return null;
  const f = view?.frame;
  const label = (view?.stage ?? startStage) === "egg" ? `${pet.nickname} 알` : `${pet.nickname}`;
  const scene = f && !f.hidden && (
    <g transform={`translate(${-view!.offset.x} ${-view!.offset.y})`}>
      <Parts placed={f.placed} character={character} art={art} />
      {f.fx.map((a) => <g key={a.id}>{character.fx[a.fx]?.draw(fxCtx(f, a, img))}</g>)}
      {room && (
        <circle
          className="pet-hit" role="button" tabIndex={0} aria-label={label}
          cx={f.points.body.x} cy={f.points.body.y} r={Math.max(22, 26 * f.scale)} fill="transparent"
          onClick={tap}
          onKeyDown={(ev) => {
            if (ev.key !== "Enter" && ev.key !== " ") return;
            ev.preventDefault();
            tap();
          }}
        />
      )}
    </g>
  );
  const bubble = f?.bubble && (
    <div data-testid="pet-bubble" className="pet-bubble" style={{ left: view!.bubble.x, top: view!.bubble.y }}>
      <b>{pet.nickname}</b>
      {f.bubble}
    </div>
  );
  const attrs = {
    "data-pet-script": f?.scriptId ?? "idle",
    "data-pet-out": engine.current?.out() ? "yes" : "no",
    "data-pet-motion": still ? "still" : "on",
    "data-pet-stage": view?.stage ?? startStage,
  };
  if (room) {
    return (
      <div ref={roomEl} className="pet-room pet-stage-room" {...attrs}>
        <svg>{scene}</svg>
        {bubble}
      </div>
    );
  }
  return createPortal(
    <div className="pet-stage" hidden={hidden} {...attrs}>
      <svg>{scene}</svg>
      {bubble}
    </div>,
    document.body,
  );
}
```

주의(구현자가 확인할 것):
- `data-pet-out`을 렌더 중 `engine.current?.out()`로 읽으면 렌더 중 ref 읽기 린트(`react-hooks/refs`)에 걸릴 수 있다. 걸리면 `View`에 `out: boolean`을 넣고 `loop`에서 `e.out()`을 담아 쓴다(지금 `first`를 `view.first`로 옮긴 것과 같은 방식). 렌더 때 `view`가 없으면 `"no"`.
- `run`의 매개변수 타입은 파일 위에서 `import type { Script } from "./script";`로 가져와 `Array<string | Script>`로 쓴다(위 인라인 import 대신).
- `e.frame(performance.now())`를 `onUser`에서 부르면 엔진 시간이 앞당겨진다. 대신 `View`에 담긴 마지막 `scriptId`를 `live` ref에 함께 저장해 읽는다(`live.current.script = f.scriptId`를 `loop`에서).
- 방(room)의 테스트용 이름: 상태 보러가기 칸은 `.pet-stage-room`, 홈은 `.pet-stage`. `e2e/support.ts`의 `petStage`는 홈(`.pet-stage`)을 가리키게 그대로 둔다.

`src/components/pet/pet-layer.tsx` 전체:

```tsx
"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { PetView } from "@/pet/data";
import type { Mood } from "@/pet/rules";
import type { StageHandle } from "@/pet/stage";

const PetStage = dynamic(() => import("@/pet/stage"), { ssr: false });

type IdleWindow = { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };

/**
 * 홈 맨 위 가운데 부르기 버튼과 그림판(설계 고침 2-1). 버튼은 홈과 함께 바로 보이고,
 * 그림판 코드와 그림은 홈이 다 뜬 뒤 쉬는 때에 불러온다. 그 전에 누르면 바로 불러와서 부른다.
 * 그림을 하나라도 못 받으면 그림판을 띄우지 않는다(버튼은 눌러도 아무 일 없음).
 */
export function PetLayer({ pet, mood, art, limit }: { pet: PetView; mood: Mood; art: Record<string, string> | null; limit: number | null }) {
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [callOnMount, setCallOnMount] = useState(false);
  const stage = useRef<StageHandle | null>(null);

  useEffect(() => {
    const w = window as IdleWindow; // 사파리 옛 버전에는 없다
    const start = () => setLoad(true);
    const idle = w.requestIdleCallback && w.cancelIdleCallback;
    const id = idle ? w.requestIdleCallback!(start, { timeout: 1500 }) : window.setTimeout(start, 300);
    return () => {
      if (idle) w.cancelIdleCallback!(id);
      else window.clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    if (!load) return;
    let off = false;
    const urls = art ? [...new Set(Object.values(art))] : [];
    Promise.all(urls.map((u) => {
      const img = new Image();
      img.src = u;
      return img.decode();
    })).then(() => { if (!off) setReady(true); }, () => {});
    return () => { off = true; };
  }, [load, art]);

  function press() {
    if (stage.current) {
      stage.current.call();
      return;
    }
    setCallOnMount(true);
    setLoad(true);
  }

  return (
    <>
      <button type="button" className="pet-call" data-pet-anchor="call" aria-label={`${pet.nickname} 부르기`} onClick={press}>
        <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
          <circle cx="15" cy="16" r="12" fill="#ff8a3d" />
          <path d="M7 7 L9 2 L11.5 6 M18.5 6 L21 2 L23 7" fill="#ffe9b8" />
          <circle cx="11" cy="15" r="2.4" fill="#1d3b8a" />
          <circle cx="19" cy="15" r="2.4" fill="#1d3b8a" />
          <circle cx="11.7" cy="14.3" r=".8" fill="#fff" />
          <circle cx="19.7" cy="14.3" r=".8" fill="#fff" />
          <path d="M12 20 Q15 22.5 18 20" stroke="#8a2a10" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </svg>
      </button>
      {ready && <PetStage ref={stage} pet={pet} mood={mood} art={art} place="home" limit={limit} callOnMount={callOnMount} />}
    </>
  );
}
```

(`PetStage`가 `dynamic`이라 `ref`가 넘어가는지 확인한다. Next 16의 `next/dynamic`이 React 19 `ref` prop을 그대로 넘기면 위처럼, 아니면 `onReady={(h) => (stage.current = h)}` 같은 콜백 prop을 더해 받는다 — 지금 `pet-lab.tsx`가 `ref={attach}`로 받고 있으니 같은 방식이 된다.)

`src/app/page.tsx`:
- `import { needsHatch } from "@/pet/rules";`(이미 `moodOf`를 가져오면 같은 줄에)
- `const showCall = !!pet && pet.stage !== "egg" && pet.seenStage !== "egg" && art !== "missing";`
- `const petDot = !!pet && needsHatch(pet);`
- `<main …>`에서 `data-pet` 속성을 지운다.
- `petResult === null && <MeetCard />` 줄은 그대로 둔다.
- `<MonthSwitch>`가 머리줄까지 감싸게 옮기고, 머리줄을 3칸으로:

```tsx
      <MonthSwitch>
      <header className="grid grid-cols-[1fr_auto_1fr] items-center py-3">
        <div><AppMenu me={me} showPartner={showPartner} petDot={petDot} /></div>
        {showCall ? <PetLayer key={`${pet!.character}:${pet!.stage}:${pet!.nickname}`} pet={pet!} mood={moodOf(sum.total, limit)} art={art as Record<string, string> | null} limit={limit} /> : <span />}
        <div className="justify-self-end"><AddButton month={monthParam(month)} /></div>
      </header>
      {petResult === null && <MeetCard />}
      <SpendCard … />
```

  예전 `<PetLayer … intro=… />` 줄과 `sp.met` 처리는 지운다. 그룹이 없는 화면(40행 근처 `<header className="flex items-center py-3">`)은 그대로. `art`의 타입이 `"missing"`을 포함하면 `showCall`로 걸렀으므로 단언이 안전하다 — 단언 대신 좁혀지는 변수(`const homeArt = art === "missing" ? null : art`)를 쓰는 편이 낫다.

- [ ] **Step 5: 통과 확인**

Run: `pnpm exec tsc --noEmit && pnpm lint && pnpm test && pnpm test:e2e e2e/pet.spec.ts e2e/month-switch.spec.ts e2e/budget-home.spec.ts e2e/limit-card-fixes.spec.ts`
Expected: PASS. 실패하면 원인을 찾아 고친다(검사를 약하게 하지 않는다). 둘러보기 e2e가 시간에 민감하면 `expect` 시간을 늘리되 확인 내용은 그대로 둔다.

- [ ] **Step 6: 커밋**

```bash
git add src/pet/stage.tsx src/components/pet/pet-layer.tsx src/app/page.tsx src/components/app-menu.tsx src/components/ledger/tx-rows.tsx src/components/pet/meet-flow.tsx src/app/globals.css e2e/pet.spec.ts
git commit -m "feat: 홈 부르기 버튼 — 드라코가 나와 한도에 반응하고 결제를 둘러보며 큰 결제에 불, 달 넘기기는 드라코가 카드를 끌어 넘김

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: 상태 보러가기 — 알·부화 장면·쉬는 드라코

**Files:**
- Create: `src/components/pet/pet-room.tsx`
- Modify: `src/app/pet/page.tsx`
- Modify: `e2e/pet-page.spec.ts` (다시 쓰기), `e2e/pet-meet.spec.ts`
- Delete: `e2e/pet-baby.spec.ts`

**Interfaces:**
- Consumes: Task 6 `PetStage` `place="room"`, DOM `.pet-stage-room[data-pet-script][data-pet-stage]`, Task 6 `AppMenu petDot`
- Produces: `PetRoom({ pet, art })`

- [ ] **Step 1: 화면 테스트**

`e2e/pet-page.spec.ts` 전체:

```ts
import { devices, expect, test, type Page } from "@playwright/test";
import { adminClient } from "../tests/helpers/db";
import { petGroup, readyGroupFixture, signIn } from "./support";

const db = adminClient();
const DAY = 86_400_000;
const room = (page: Page) => page.locator(".pet-stage-room");
const seenOf = async (userId: string) => (await db.from("profiles").select("pet_seen_stage").eq("user_id", userId).single()).data?.pet_seen_stage;

test("상태 보러가기: 메뉴에서 열면 알과 부화 상태를 보여 준다(홈에는 알이 없다)", async ({ page, context }) => {
  const g = await petGroup("e2e-pet-room-egg", { growth: 40 });
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(page.locator(".pet-stage")).toHaveCount(0);
  await page.getByRole("button", { name: /메뉴/ }).click();
  await page.getByRole("link", { name: "상태 보러가기" }).click();
  await expect(page).toHaveURL(/\/pet$/);
  await expect(page.getByRole("heading", { name: "상태 보러가기" })).toBeVisible();
  await expect(page.getByTestId("pet-name")).toHaveText("드라코");
  await expect(page.getByRole("meter", { name: "부화도" })).toHaveAttribute("aria-valuenow", "40");
  await expect(page.getByText(/부화까지 최소 \d+일/)).toBeVisible();
  await expect(room(page)).toHaveAttribute("data-pet-stage", "egg", { timeout: 15_000 });
  await page.getByRole("button", { name: "드라코 알" }).click();
  await expect(page.getByTestId("pet-bubble")).toContainText("부화도 40%");
  await expect(page.getByRole("textbox")).toHaveCount(0);
});

test("부화: 조건을 채우면 메뉴에 점이 뜨고, 상태 보러가기에서 두 사람이 각자 한 번 부화 장면을 본 뒤 홈에 부르기 버튼이 생긴다", async ({ page, context, browser }) => {
  test.setTimeout(120_000);
  const g = await petGroup("e2e-pet-hatch", { met_at: new Date(Date.now() - 35 * DAY).toISOString(), growth: 100 });
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "드라코 부르기" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /메뉴.*새 소식/ })).toBeVisible();

  await page.goto("/pet");
  await expect(room(page)).toHaveAttribute("data-pet-script", "hatch-egg", { timeout: 15_000 });
  await expect(page.getByTestId("pet-bubble")).toContainText("안녕! 나는 드라코", { timeout: 20_000 });
  await expect.poll(() => seenOf(g.owner.userId), { timeout: 20_000 }).toBe("baby");
  await page.reload();
  await expect(room(page)).toHaveAttribute("data-pet-stage", "baby", { timeout: 15_000 });
  await page.waitForTimeout(800);
  await expect(room(page)).not.toHaveAttribute("data-pet-script", "hatch-egg");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "드라코 부르기" })).toBeVisible();

  const other = await browser.newContext({ ...devices["iPhone 13"], baseURL: test.info().project.use.baseURL });
  try {
    await signIn(other, g.member.email);
    const p2 = await other.newPage();
    await p2.goto("/pet");
    await expect(room(p2)).toHaveAttribute("data-pet-script", "hatch-egg", { timeout: 15_000 });
    await expect.poll(() => seenOf(g.member.userId), { timeout: 30_000 }).toBe("baby");
  } finally {
    await other.close();
  }
});

test("부화 장면을 보다가 나가면 기록이 남지 않아 다음에 다시 본다", async ({ page, context }) => {
  const g = await petGroup("e2e-pet-hatch-leave", { met_at: new Date(Date.now() - 35 * DAY).toISOString(), growth: 100 });
  await signIn(context, g.owner.email);
  await page.goto("/pet");
  await expect(room(page)).toHaveAttribute("data-pet-script", "hatch-egg", { timeout: 15_000 });
  await page.goto("/");
  expect(await seenOf(g.owner.userId)).toBe("egg");
  await page.goto("/pet");
  await expect(room(page)).toHaveAttribute("data-pet-script", "hatch-egg", { timeout: 15_000 });
});

test("캐릭터가 없으면 상태 보러가기에서 만나기로 안내한다", async ({ page, context }) => {
  const g = await readyGroupFixture("e2e-pet-room-none");
  await signIn(context, g.owner.email);
  await page.goto("/pet");
  await expect(page.getByRole("link", { name: "우리 가계부 친구를 만나 보세요" })).toBeVisible();
});

test.describe("동작 줄이기", () => {
  test.use({ ...devices["iPhone 13"], reducedMotion: "reduce" });
  test("부화 장면 없이 바로 아기로, 본 것으로 기록", async ({ page, context }) => {
    const g = await petGroup("e2e-pet-room-still", { met_at: new Date(Date.now() - 35 * DAY).toISOString(), growth: 100 });
    await signIn(context, g.owner.email);
    await page.goto("/pet");
    await expect(room(page)).toHaveAttribute("data-pet-stage", "baby", { timeout: 15_000 });
    await expect.poll(() => seenOf(g.owner.userId)).toBe("baby");
  });
});
```

(메뉴 단추 이름은 `app-menu.tsx`의 실제 `aria-label`에 맞춘다.)

`e2e/pet-meet.spec.ts`: 첫 테스트에서 "알이 홈에 떨어진다"를 확인하던 부분을 "확인 뒤 `/pet`으로 가고 알이 보인다"로 바꾼다:

```ts
  await expect(page).toHaveURL(/\/pet$/);
  await expect(page.locator(".pet-stage-room")).toHaveAttribute("data-pet-stage", "egg", { timeout: 15_000 });
```

테스트 이름도 "… → 확인 → 상태 보러가기에서 알을 본다. …"로 바꾼다. 홈 그림판(`.pet-stage`)이나 `?met=1`을 확인하던 줄은 지운다.

`e2e/pet-baby.spec.ts`를 지운다(부화는 pet-page로, 아기 하루는 pet.spec으로 옮겼다).

- [ ] **Step 2: 실패 확인**

Run: `pnpm test:e2e e2e/pet-page.spec.ts`
Expected: FAIL — 제목이 "우리 캐릭터", `.pet-stage-room`이 없음

- [ ] **Step 3: 구현**

`src/components/pet/pet-room.tsx`:

```tsx
"use client";

import dynamic from "next/dynamic";
import type { PetView } from "@/pet/data";

const PetStage = dynamic(() => import("@/pet/stage"), { ssr: false, loading: () => <div className="pet-room" aria-hidden /> });

/** 상태 보러가기 칸(설계 고침 2-2): 알·부화 장면·쉬는 드라코. 기분은 쓰지 않는다(한도 반응은 홈에서) */
export function PetRoom({ pet, art }: { pet: PetView; art: Record<string, string> | null }) {
  return <PetStage pet={pet} mood="none" art={art} place="room" />;
}
```

`src/app/pet/page.tsx` 전체:

```tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "@/components/icons";
import { MeetCard } from "@/components/pet/meet-card";
import { PetRoom } from "@/components/pet/pet-room";
import { loadMe } from "@/lib/session";
import { petArt } from "@/pet/art-server";
import { loadPet } from "@/pet/data";
import { daysMet, eggBubble, needsHatch, STAGE_LABEL } from "@/pet/rules";

/**
 * 상태 보러가기(설계 고침 2-2): 부화 전에는 알과 부화 상태, 조건을 채운 뒤 처음 열면 부화 장면, 부화 뒤에는 드라코가 쉬는 공간.
 * 보기 전용(애칭·캐릭터는 바꿀 수 없다).
 */
export default async function PetPage() {
  const { supabase, me } = await loadMe();
  if (!me.groupId) redirect("/");
  const pet = await loadPet(supabase);
  // 부화 장면에는 알 그림과 아기 그림이 모두 필요하다
  const art = pet ? await petArt(pet.character, needsHatch(pet) ? ["egg", pet.stage] : [pet.stage]) : null;
  const now = new Date();
  const egg = pet?.stage === "egg";
  return (
    <main className="mx-auto w-full max-w-[480px] px-4 pb-16">
      <header className="grid grid-cols-[44px_1fr_44px] items-center py-3">
        <Link href="/" aria-label="홈" className="nav-icon"><ChevronLeft /></Link>
        <h1 className="text-center font-semibold">상태 보러가기</h1>
      </header>
      {pet ? (
        <section className="card flex flex-col items-center gap-2 !py-6 text-center">
          {art !== "missing" && <PetRoom pet={pet} art={art} />}
          <b data-testid="pet-name" className="text-xl">{pet.nickname}</b>
          <p className="text-sm text-muted">{STAGE_LABEL[pet.stage]} · 만난 지 {daysMet(pet.metAt, now)}일째</p>
          {egg && (
            <div className="mt-3 w-full px-2 text-left">
              <div className="flex justify-between text-sm"><span>부화도</span><b className="tabular">{pet.growth}%</b></div>
              <div role="meter" aria-label="부화도" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pet.growth} className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line">
                <i className="block h-full rounded-full bg-accent" style={{ width: `${pet.growth}%` }} />
              </div>
              <p className="mt-2 text-xs text-muted">{eggBubble(pet, now)}</p>
            </div>
          )}
        </section>
      ) : (
        <MeetCard />
      )}
    </main>
  );
}
```

(`loadPet`이 부화 조건을 판정해 단계를 올리는지 확인한다 — 홈과 같은 `pet_for_home`을 부르면 이 화면을 처음 연 사람도 부화가 일어난다. 아니면 `pet_for_home`을 부르는 함수로 바꾼다.)

- [ ] **Step 4: 통과 확인**

Run: `pnpm exec tsc --noEmit && pnpm lint && pnpm test:e2e e2e/pet-page.spec.ts e2e/pet-meet.spec.ts e2e/pet.spec.ts`
Expected: PASS

- [ ] **Step 5: 커밋**

```bash
git add src/components/pet/pet-room.tsx src/app/pet/page.tsx e2e/pet-page.spec.ts e2e/pet-meet.spec.ts e2e/pet-baby.spec.ts
git commit -m "feat: 상태 보러가기 — 알과 부화 상태, 처음 열 때 부화 장면, 쉬는 드라코

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: 동작 미리보기 고치기와 마무리 검사

**Files:**
- Modify: `src/components/pet/pet-lab.tsx`
- Modify: `e2e/pet-lab.spec.ts`
- Modify: `docs/superpowers/specs/2026-10-16-draco-call-design.md` (상태 줄), `docs/superpowers/specs/2026-10-15-draco-character-design.md` (상태 줄에 고침 문서 연결)

**Interfaces:**
- Consumes: Task 6 `PetStage` props(`place`, `lab`), `StageHandle`

- [ ] **Step 1: 미리보기 고치기**

`src/components/pet/pet-lab.tsx`:
- `<PetStage … lab />` → `<PetStage … place="room" lab />`
- `<main data-pet="" …>`의 `data-pet` 속성을 지운다.
- 대본 버튼 목록: 홈에서만 쓰는 대본(`pop-out`, `hover-bar`, `browse-in`, `go-home`, `month-grab-left`, `month-grab-right`)은 방 칸에 `call`·`card-*`·`browse` 자리가 없어 엉뚱한 곳으로 날아가므로 목록에서 뺀다. 알 단계는 `egg-` 로 시작하는 것과 `hatch-egg`, 아기 단계는 나머지(위 홈 전용 제외).
- 성능 숫자·멈춤 표시는 그대로.

`e2e/pet-lab.spec.ts`: 대본 버튼 이름이 바뀌었으면(예: 지운 `egg-bad`를 누르던 줄) 남아 있는 대본(`egg-tap`, `hatch-egg`, `baby-ok-fireworks`, `room-hello`)으로 바꾼다. 확인 내용(재생 → 숫자 → 멈춤)은 그대로.

- [ ] **Step 2: 설계 문서 상태**

- `docs/superpowers/specs/2026-10-16-draco-call-design.md` 3번째 줄 `상태: 검토 대기 · …` → `상태: 구현 완료 · 계획: docs/superpowers/plans/2026-10-16-draco-call.md · 바탕: …`(뒤쪽 바탕 문구는 그대로)
- `docs/superpowers/specs/2026-10-15-draco-character-design.md`의 상태 줄 끝에 ` · 홈 동작은 2026-10-16-draco-call-design.md로 고침`을 더한다.

- [ ] **Step 3: 전체 검사**

Run: `pnpm exec tsc --noEmit && pnpm lint && pnpm test && pnpm test:e2e`
Expected: 모두 PASS. 단 `e2e/operator.spec.ts`의 "서비스 초대 링크"는 로컬 테스트 DB에 쌓인 그룹(7천 개 넘음) 때문에 이 브랜치와 무관하게 실패할 수 있다 — 그 한 건만 실패하면 보고서에 적고 넘어간다. 다른 실패는 원인을 찾아 고친다.

Run: `pnpm build`
Expected: 성공

Run: `grep -n "^import" src/components/pet/pet-layer.tsx src/components/pet/pet-room.tsx src/app/page.tsx | grep -E "pet/(stage|characters|engine|fx|plan)\"" `
Expected: `import type`만 나오거나 출력 없음(그림판 코드는 `next/dynamic`으로만 불러온다)

Run: `curl -s -o /dev/null -w '%{http_code}' http://localhost:3100/dev/pet`
Expected: `200`(개발 서버가 켜져 있을 때)

- [ ] **Step 4: 커밋**

```bash
git add src/components/pet/pet-lab.tsx e2e/pet-lab.spec.ts docs/superpowers/specs/2026-10-16-draco-call-design.md docs/superpowers/specs/2026-10-15-draco-character-design.md
git commit -m "chore: 동작 미리보기를 새 대본에 맞추고 설계 문서 상태 갱신

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 이 계획에 넣지 않은 것

- 실제 아기 드라코 부품 그림 끼우기(뼈대를 위팔·아래팔·손, 흰자·눈동자·눈꺼풀로 나누기, 옆얼굴·펼친 날개 그림이 필요) — 그림이 갖춰지면 따로 계획한다.
- 큰 결제 기준을 화면에서 바꾸기 — 지금은 `src/pet/rules.ts` 상수만. 사용자가 값을 알려 주면 바꾼다.
- 둘러보는 중 새 결제가 들어와 목록이 바뀔 때 큰 결제를 다시 찾기(설계 8장) — 지금은 부를 때 한 번 고르고, 초점 줄이 사라지면 그 멈춤을 건너뛴다(`scrollRange`가 null → 바로 다음 단계). 실제로 문제가 되면 따로 고친다.
- 퇴장할 때 부르기 버튼이 톡 튀는 움직임(설계 3장 4) — 누를 때 줄어드는 움직임만 넣었다.
- 1-2·2·3 단계(미션·성장·꾸미기).
