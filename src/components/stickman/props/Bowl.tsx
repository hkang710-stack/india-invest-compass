/** 식품 — 김이 나는 그릇: 반원 그릇 + 물결선 2개 (36×36) */
export default function Bowl() {
  return (
    <g>
      <path d="M13 14 Q10 11 13 8 Q16 5 13 2" />
      <path d="M22 14 Q19 11 22 8 Q25 5 22 2" />
      <path className="stk-y" d="M4 19 A14 14 0 0 0 32 19 Z" />
    </g>
  );
}
