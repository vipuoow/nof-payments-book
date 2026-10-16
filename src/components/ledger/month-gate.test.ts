import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FLIP_WAIT_MS, MonthGate, type MonthReq } from "./month-gate";

const prev: MonthReq = { href: "/?month=2026-09", label: "2026년 9월", dir: -1 };
const prev2: MonthReq = { href: "/?month=2026-08", label: "2026년 8월", dir: -1 };

function setup() {
  const done: MonthReq[] = [];
  const gate = new MonthGate((r) => done.push(r));
  return { done, gate };
}
/** 드라코 흉내: 부르면 Promise를 주고, flip()으로 "넘겨도 돼"를 보낸다 */
function fakePet() {
  let flip = () => {};
  const calls: Array<-1 | 1> = [];
  const fn = vi.fn((d: -1 | 1) => {
    calls.push(d);
    return new Promise<void>((res) => { flip = res; });
  });
  return { fn, calls, flip: () => flip() };
}

describe("MonthGate — 드라코가 먼저 잡고 넘길 때 달을 바꾼다", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("드라코가 없으면(null) 바로 바꾼다", () => {
    const { done, gate } = setup();
    gate.go(prev, null);
    expect(done).toEqual([prev]);
  });

  it("드라코가 못 하면(null을 줌) 바로 바꾼다", () => {
    const { done, gate } = setup();
    gate.go(prev, () => null);
    expect(done).toEqual([prev]);
  });

  it("방향이 없으면 드라코를 부르지 않고 바로", () => {
    const { done, gate } = setup();
    const pet = fakePet();
    gate.go({ href: "/", label: "이번 달" }, pet.fn);
    expect(pet.fn).not.toHaveBeenCalled();
    expect(done).toHaveLength(1);
  });

  it("손가락 밀기(now)면 드라코를 부르지 않고 바로", () => {
    const { done, gate } = setup();
    const pet = fakePet();
    gate.go(prev, pet.fn, true);
    expect(pet.fn).not.toHaveBeenCalled();
    expect(done).toEqual([prev]);
  });

  it("드라코가 있으면 '넘겨도 돼'가 올 때까지 기다렸다 바꾼다", async () => {
    const { done, gate } = setup();
    const pet = fakePet();
    gate.go(prev, pet.fn);
    expect(pet.calls).toEqual([-1]);
    await vi.advanceTimersByTimeAsync(300);
    expect(done).toEqual([]);
    pet.flip();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toEqual([prev]);
    // 안전장치 시간이 지나도 두 번 바꾸지 않는다
    await vi.advanceTimersByTimeAsync(FLIP_WAIT_MS);
    expect(done).toEqual([prev]);
  });

  it("0.9초 안에 신호가 없으면 그냥 바꾼다(늦은 신호는 무시)", async () => {
    const { done, gate } = setup();
    const pet = fakePet();
    gate.go(prev, pet.fn);
    await vi.advanceTimersByTimeAsync(FLIP_WAIT_MS - 1);
    expect(done).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toEqual([prev]);
    pet.flip();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toEqual([prev]);
  });

  it("기다리는 동안 또 누르면 드라코를 다시 부르지 않고 마지막 것으로 바꾼다", async () => {
    const { done, gate } = setup();
    const pet = fakePet();
    gate.go(prev, pet.fn);
    gate.go(prev2, pet.fn);
    expect(pet.calls).toEqual([-1]);
    pet.flip();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toEqual([prev2]);
  });

  it("기다리는 동안 손가락으로 밀면 기다림을 버리고 민 달로 바로", async () => {
    const { done, gate } = setup();
    const pet = fakePet();
    gate.go(prev, pet.fn);
    gate.go(prev2, pet.fn, true);
    expect(done).toEqual([prev2]);
    pet.flip();
    await vi.advanceTimersByTimeAsync(FLIP_WAIT_MS);
    expect(done).toEqual([prev2]);
  });

  it("cancel(화면을 떠남)하면 기다리던 것은 바꾸지 않는다", async () => {
    const { done, gate } = setup();
    const pet = fakePet();
    gate.go(prev, pet.fn);
    gate.cancel();
    pet.flip();
    await vi.advanceTimersByTimeAsync(FLIP_WAIT_MS);
    expect(done).toEqual([]);
  });

  it("한 번 끝나면 다음 누르기는 다시 드라코를 부른다", async () => {
    const { done, gate } = setup();
    const pet = fakePet();
    gate.go(prev, pet.fn);
    pet.flip();
    await vi.advanceTimersByTimeAsync(0);
    gate.go(prev2, pet.fn);
    expect(pet.calls).toEqual([-1, -1]);
    pet.flip();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toEqual([prev, prev2]);
  });
});
