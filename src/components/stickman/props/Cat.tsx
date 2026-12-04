/** 펫케어 — 고양이 얼굴: 원 + 삼각 귀 2개 + 수염 (36×36) */
export default function Cat() {
  return (
    <g>
      <path className="stk-y" d="M9 16 L8 4 L16 11 Z" />
      <path className="stk-y" d="M27 16 L28 4 L20 11 Z" />
      <circle className="stk-bg" cx="18" cy="21" r="11" />
      <circle className="stk-dot" cx="14" cy="19" r="1.6" />
      <circle className="stk-dot" cx="22" cy="19" r="1.6" />
      <path d="M17 24 H19" />
      <path d="M2 22 L10 23 M2 27 L10 26 M34 22 L26 23 M34 27 L26 26" />
    </g>
  );
}
