/** 자동차·부품 — 옆에서 본 작은 자동차 (36×36) */
export default function Car() {
  return (
    <g>
      <path d="M9 14 L13 7 H24 L28 14" />
      <rect x="3" y="14" width="30" height="10" rx="3" />
      <circle className="stk-y" cx="10" cy="26" r="4" />
      <circle className="stk-y" cx="26" cy="26" r="4" />
    </g>
  );
}
