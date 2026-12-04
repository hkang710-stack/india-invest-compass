/** 섬유 — 실타래: 원 + 감긴 선 + 늘어진 실 (36×36) */
export default function Yarn() {
  return (
    <g>
      <circle className="stk-g" cx="16" cy="16" r="12" />
      <path d="M8 8 Q18 15 11 27 M15 4 Q26 11 21 27 M5 17 Q16 13 28 19" />
      <path d="M24 25 Q28 34 34 31" />
    </g>
  );
}
