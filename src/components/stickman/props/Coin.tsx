/** 금융 — 동전, 가운데 ₹ (36×36) */
export default function Coin() {
  return (
    <g>
      <circle className="stk-y" cx="18" cy="18" r="15" />
      <circle cx="18" cy="18" r="10.5" />
      <text className="stk-dot stk-nostroke" x="18" y="23.5" textAnchor="middle" fontSize="15" fontWeight="700">
        ₹
      </text>
    </g>
  );
}
