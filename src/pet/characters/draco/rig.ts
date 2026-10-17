import type { Rig } from "@/pet/rig";

/**
 * 드라코 뼈대(설계 드라코 4-1 ①). 좌표는 화면 표시 크기(px, 크기 1 기준), 기준점은 발 사이 바닥(알은 알 바닥 가운데).
 * 그림이 오면 정리 도구가 낸 크기와 rig-map.json의 회전점으로 숫자만 바꾼다.
 * 알 크기 37×42는 공통 알 그림(common, 같은 캔버스 자르기 745×846 → 225×256)의 비율이다. 금 3단계의 튄 조각까지 들어가는 폭이다.
 */
export const eggRig: Rig = {
  id: "draco-egg",
  parts: [
    // 빛: 공통 그림은 정사각형(rig-assets 256×256). 알 가운데에 알보다 크게 놓아 둘레로 퍼지게 한다
    { id: "glow", at: [0, -21], pivot: [32, 32], size: [64, 64], z: 0, img: "egg-glow", rest: { opacity: 0 } },
    { id: "egg", at: [0, 0], pivot: [18.5, 42], size: [37, 42], z: 1, img: "egg-base" },
    // 금 간 알은 알 전체 그림이라 알과 같은 자리·같은 크기로 덮는다
    { id: "crack", parent: "egg", at: [0, 0], pivot: [18.5, 42], size: [37, 42], z: 2, img: "none" },
    // 위 껍데기도 알 전체 크기 캔버스(위쪽에만 그림). 회전점은 껍데기 아래 깨진 선 가까이(튀어 오를 때 여기를 축으로 돈다)
    { id: "shell-top", parent: "egg", at: [0, -26], pivot: [18.5, 16], size: [37, 42], z: 3, img: "egg-shell-top", rest: { opacity: 0 } },
  ],
};

/** 아기(정면). 날개는 등 뒤(몸통보다 뒤), 팔·머리는 앞. 꼬리 끝은 분홍 하트(불 없음).
 * 숫자는 pnpm pet:compose(scripts/pet-compose/draco-baby.json)가 낸 rig.json 값이다. 그림을 바꾸면 다시 돌려 옮긴다 */
export const babyRig: Rig = {
  id: "draco-baby",
  parts: [
    { id: "wing-l", parent: "body", at: [-9, -17.1], pivot: [10.5, 7.9], size: [11.6, 8.7], z: 0, img: "wing-l" },
    { id: "wing-r", parent: "body", at: [9, -17.1], pivot: [1.1, 7.9], size: [11.6, 8.7], z: 0, img: "wing-r" },
    { id: "tail", parent: "body", at: [9.8, -2.5], pivot: [2.1, 10.3], size: [14.9, 12.7], z: 1, img: "tail" },
    { id: "tail-tip", parent: "tail", at: [10.6, -7.1], pivot: [2.8, 5.3], size: [7.1, 5.7], z: 1, img: "tail-tip" },
    { id: "leg-l", parent: "body", at: [-8.3, -3.5], pivot: [5.3, 3.5], size: [9.9, 12.7], z: 2, img: "leg-l" },
    { id: "leg-r", parent: "body", at: [8.3, -3.5], pivot: [4.6, 3.5], size: [9.9, 12.7], z: 2, img: "leg-r" },
    { id: "body", at: [0, -5.7], pivot: [14.4, 21.5], size: [28.9, 22.2], z: 3, img: "body" },
    { id: "arm-l", parent: "body", at: [-9.9, -20.9], pivot: [7.5, 1.9], size: [9.8, 14.7], z: 5, img: "arm-l" },
    { id: "arm-r", parent: "body", at: [9.9, -20.9], pivot: [2.3, 1.6], size: [9.8, 13.9], z: 5, img: "arm-r" },
    { id: "head", parent: "body", at: [0, -19.8], pivot: [21, 37.5], size: [41.2, 38.5], z: 6, img: "head" },
    { id: "eyes", parent: "head", at: [0, -15.7], pivot: [15.5, 12.1], size: [31.8, 17.2], z: 7, img: "eyes-open" },
    { id: "mouth", parent: "head", at: [0, -8.1], pivot: [9.2, 3.2], size: [17.4, 7.8], z: 7, img: "mouth-smile" },
  ],
};
