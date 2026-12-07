import type { LedgerChoices } from "./home-types";

const TONES = 6;

/**
 * 카테고리 표시(둥근 네모 + 첫 글자). 카테고리 목록 순서로 옅은 색 6가지를 돌려 써서 줄마다 구분되게 한다.
 * 목록에 없는 카테고리(숨김 등)는 이름으로 색을 고른다. 미지정은 점선 테두리에 "?".
 */
export function CategoryBadge({ id, choices, size = "sm" }: { id: string | null; choices: LedgerChoices; size?: "sm" | "lg" }) {
  const name = id ? choices.categoryNames[id] : undefined;
  const box = size === "lg" ? "h-16 w-16 rounded-[22px] text-xl font-extrabold" : "h-9 w-9 rounded-xl text-[13px] font-bold";
  if (!name) return <span aria-hidden className={`cat-badge is-none grid shrink-0 place-items-center ${box}`}>?</span>;
  const i = choices.categories.findIndex((c) => c.id === id);
  const tone = (i >= 0 ? i : [...name].reduce((s, ch) => s + ch.codePointAt(0)!, 0)) % TONES;
  return <span aria-hidden data-tone={tone} className={`cat-badge grid shrink-0 place-items-center ${box}`}>{name.slice(0, 1)}</span>;
}
