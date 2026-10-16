import { describe, expect, it } from "vitest";
import { fill, pick, ScriptRun, stepMs, type Script, type Step } from "./script";

describe("ScriptRun", () => {
  it("단계 길이대로 차례로 진행하고, 0ms 단계는 같은 때 지나간다", () => {
    const seen: string[] = [];
    const s: Script = { id: "s", steps: [{ do: "wait", ms: 100 }, { do: "signal", name: "a" }, { do: "wait", ms: 50 }] };
    const run = new ScriptRun(s, (st) => (st.do === "wait" ? st.ms : 0), (_st, i, at) => seen.push(`${i}@${at}`));
    expect(run.advance(0)).toEqual({ index: 0, u: 0, done: false });
    expect(run.advance(50)).toEqual({ index: 0, u: 0.5, done: false });
    expect(run.advance(120)).toEqual({ index: 2, u: 0.4, done: false });
    expect(seen).toEqual(["0@0", "1@100", "2@100"]);
    expect(run.advance(150).done).toBe(true);
  });
  it("늦게 불려도 단계 시작 시각은 밀리지 않는다", () => {
    const seen: number[] = [];
    const s: Script = { id: "s", steps: [{ do: "wait", ms: 10 }, { do: "wait", ms: 10 }, { do: "wait", ms: 10 }] };
    const run = new ScriptRun(s, (st) => (st.do === "wait" ? st.ms : 0), (_st, _i, at) => seen.push(at));
    run.advance(0);
    expect(run.advance(25)).toEqual({ index: 2, u: 0.5, done: false });
    expect(seen).toEqual([0, 10, 20]);
  });
  it("빈 대본은 바로 끝난다", () => {
    expect(new ScriptRun({ id: "e", steps: [] }, () => 0, () => {}).advance(0).done).toBe(true);
  });
});

describe("stepMs", () => {
  const clipMs = (id: string) => (id === "c" ? 300 : 0);
  const flyMs = () => 500;
  const cases: Array<[Step, number]> = [
    [{ do: "fly", to: "call" }, 500],
    [{ do: "fly", to: "call", ms: 200 }, 200],
    [{ do: "play", clip: "c" }, 300],
    [{ do: "play", clip: "c", ms: 900 }, 900],
    [{ do: "fx", fx: "flame", ms: 800 }, 800],
    [{ do: "fx", fx: "flame", ms: 800, wait: false }, 0],
    [{ do: "say", text: "안녕" }, 0],
    [{ do: "wait", ms: 70 }, 70],
    [{ do: "layer", clip: "c" }, 0],
    [{ do: "face", dir: -1 }, 0],
    [{ do: "place", to: "call" }, 0],
    [{ do: "grow", to: "baby" }, 0],
    [{ do: "signal", name: "x" }, 0],
  ];
  it.each(cases)("%j → %d", (step, ms) => expect(stepMs(step, clipMs, flyMs)).toBe(ms));
  it("focus는 0ms, scroll은 엔진이 정한다(flyMs처럼 바깥에서)", () => {
    expect(stepMs({ do: "focus", index: 0 }, () => 0, () => 0)).toBe(0);
  });
});

describe("fill · pick", () => {
  it("{name}을 애칭으로 바꾼다", () => expect(fill("안녕! 나는 {name}", { name: "드라코" })).toBe("안녕! 나는 드라코"));
  it("rand로 하나를 고른다", () => {
    expect(pick(["a", "b", "c"], () => 0)).toBe("a");
    expect(pick(["a", "b", "c"], () => 0.999)).toBe("c");
  });
});
