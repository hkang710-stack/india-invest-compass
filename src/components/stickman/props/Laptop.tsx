/** IT·소프트웨어 — 노트북: 화면 사각형 + 받침 사다리꼴 (36×36) */
export default function Laptop() {
  return (
    <g>
      <rect x="7" y="5" width="22" height="17" rx="2" />
      <rect className="stk-g stk-nostroke" x="10" y="8" width="16" height="11" rx="1" />
      <path d="M3 30 L7 22 H29 L33 30 Z" />
    </g>
  );
}
