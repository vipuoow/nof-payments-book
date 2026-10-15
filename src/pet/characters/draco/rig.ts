import type { Rig } from "@/pet/rig";

/**
 * 드라코 뼈대(설계 드라코 4-1 ①). 좌표는 화면 표시 크기(px, 크기 1 기준), 기준점은 발 사이 바닥(알은 알 바닥 가운데).
 * 그림이 오면 정리 도구가 낸 크기와 rig-map.json의 회전점으로 숫자만 바꾼다.
 */
export const eggRig: Rig = {
  id: "draco-egg",
  parts: [
    { id: "glow", at: [0, -21], pivot: [32, 32], size: [64, 64], z: 0, img: "egg-glow", rest: { opacity: 0 } },
    { id: "egg", at: [0, 0], pivot: [17, 42], size: [34, 42], z: 1, img: "egg-base" },
    { id: "crack", parent: "egg", at: [0, 0], pivot: [17, 42], size: [34, 42], z: 2, img: "none" },
    { id: "shell-top", parent: "egg", at: [0, -26], pivot: [17, 16], size: [34, 18], z: 3, img: "egg-shell-top", rest: { opacity: 0 } },
  ],
};

/** 아기(정면). 날개는 등 뒤(몸통보다 뒤), 팔·머리는 앞. 꼬리 끝은 분홍 하트(불 없음) */
export const babyRig: Rig = {
  id: "draco-baby",
  parts: [
    { id: "wing-l", parent: "body", at: [-9, -20], pivot: [15, 12], size: [17, 15], z: 0, img: "wing-l" },
    { id: "wing-r", parent: "body", at: [9, -20], pivot: [2, 12], size: [17, 15], z: 0, img: "wing-r" },
    { id: "tail", parent: "body", at: [12, -4], pivot: [2, 8], size: [18, 10], z: 1, img: "tail" },
    { id: "tail-tip", parent: "tail", at: [16, -2], pivot: [3, 6], size: [12, 11], z: 1, img: "tail-tip" },
    { id: "leg-l", parent: "body", at: [-8, -2], pivot: [5, 2], size: [10, 10], z: 2, img: "leg-l" },
    { id: "leg-r", parent: "body", at: [8, -2], pivot: [5, 2], size: [10, 10], z: 2, img: "leg-r" },
    { id: "body", at: [0, -6], pivot: [17, 28], size: [34, 30], z: 3, img: "body" },
    { id: "arm-l", parent: "body", at: [-14, -16], pivot: [8, 3], size: [10, 12], z: 5, img: "arm-l" },
    { id: "arm-r", parent: "body", at: [14, -16], pivot: [2, 3], size: [10, 12], z: 5, img: "arm-r" },
    { id: "head", parent: "body", at: [0, -24], pivot: [20, 34], size: [40, 36], z: 6, img: "head" },
    { id: "eyes", parent: "head", at: [0, -18], pivot: [14, 5], size: [28, 10], z: 7, img: "eyes-open" },
    { id: "mouth", parent: "head", at: [0, -8], pivot: [6, 3], size: [12, 7], z: 7, img: "mouth-smile" },
  ],
};
