import type { ReactNode } from "react";
import type { DiagnosisType } from "@/lib/diagnosis";
import Bowl from "./props/Bowl";
import Briefcase from "./props/Briefcase";
import Car from "./props/Car";
import Cat from "./props/Cat";
import Chip from "./props/Chip";
import Coin from "./props/Coin";
import Flask from "./props/Flask";
import Hardhat from "./props/Hardhat";
import Laptop from "./props/Laptop";
import Lipstick from "./props/Lipstick";
import Ship from "./props/Ship";
import Yarn from "./props/Yarn";

/**
 * 진출러 — 진단 결과에 따라 자세가 바뀌는 막대 인간
 * 구조: 상태별 자세(몸) + 산업 소품을 겹쳐 그림.
 * 선은 currentColor, 포인트 색은 CSS 클래스(.stk-g 초록 / .stk-y 노랑)로 칠함.
 */

const PROPS: Record<string, () => ReactNode> = {
  auto: Car,
  electronics: Chip,
  chemical: Flask,
  shipbuilding: Ship,
  beauty: Lipstick,
  food: Bowl,
  petcare: Cat,
  it: Laptop,
  finance: Coin,
  textile: Yarn,
  other: Briefcase,
};

/** 36×36 소품을 중심 (cx, cy)에 배율 s로 놓기 */
function Place({ cx, cy, s = 1, children }: { cx: number; cy: number; s?: number; children: ReactNode }) {
  return <g transform={`translate(${cx - 18 * s} ${cy - 18 * s}) scale(${s})`}>{children}</g>;
}

function Eyes({ a, b }: { a: [number, number]; b: [number, number] }) {
  return (
    <>
      <circle className="stk-dot" cx={a[0]} cy={a[1]} r="2.5" />
      <circle className="stk-dot" cx={b[0]} cy={b[1]} r="2.5" />
    </>
  );
}

/** 안전모는 손에 들지 않고 머리 위에 씌움 (머리 중심 기준) */
const Hat = ({ hx, hy }: { hx: number; hy: number }) => (
  <g transform={`translate(${hx - 27} ${hy - 50}) scale(1.5)`}>
    <Hardhat />
  </g>
);

export default function Stickman({
  verdict,
  industry,
  size = 200,
  muted = false,
  className,
  label,
}: {
  verdict: DiagnosisType;
  industry?: string;
  size?: number;
  /** 자료 부족: 회색 실루엣 */
  muted?: boolean;
  className?: string;
  /** 스크린리더용 설명 */
  label?: string;
}) {
  const Prop = industry ? PROPS[industry] : undefined;
  const hat = industry === "construction";
  const height = Math.round((size * 260) / 200);

  let body: ReactNode;
  if (muted) {
    body = (
      <>
        <circle className="stk-sil" cx="100" cy="90" r="24" />
        <path d="M100 114 V190 M100 132 L78 178 M100 132 L122 178 M100 190 L80 246 M100 190 L120 246" />
        <text className="stk-dot stk-nostroke" x="100" y="99" textAnchor="middle" fontSize="26" fontWeight="700">
          ?
        </text>
      </>
    );
  } else if (verdict === "fit") {
    body = (
      <>
        <circle cx="100" cy="90" r="24" />
        <Eyes a={[91, 86]} b={[109, 86]} />
        <path d="M89 96 Q100 106 111 96" />
        <path d="M100 114 L100 190" />
        <path d="M100 132 L66 84 M100 132 L134 84" />
        <path d="M100 190 L76 246 M100 190 L124 246" />
        <polygon className="stk-g" points="96,116 104,116 106,150 100,158 94,150" />
        {hat && <Hat hx={100} hy={90} />}
        {Prop && (
          <Place cx={140} cy={62}>
            <Prop />
          </Place>
        )}
      </>
    );
  } else if (verdict === "adapt") {
    body = (
      <>
        <circle cx="90" cy="130" r="24" />
        <Eyes a={[81, 126]} b={[99, 126]} />
        <path d="M82 140 L98 140" />
        <path d="M90 154 L82 200" />
        <path d="M82 200 L110 218 L104 246 M82 200 L64 222 L76 246" />
        <path d="M87 168 L126 190 M87 168 L122 208" />
        <rect className="stk-y" x="126" y="186" width="22" height="7" rx="2" />
        <path className="stk-y" d="M122 108 Q116 118 122 122 Q128 118 122 108 Z" />
        {hat && <Hat hx={90} hy={130} />}
        {Prop ? (
          <Place cx={166} cy={226}>
            <Prop />
          </Place>
        ) : (
          <rect className="stk-dash" x="138" y="206" width="56" height="40" rx="4" />
        )}
      </>
    );
  } else {
    body = (
      <>
        {Prop && (
          <Place cx={82} cy={108} s={0.6}>
            <Prop />
          </Place>
        )}
        <rect className="stk-n" x="72" y="120" width="20" height="44" rx="4" />
        <circle cx="100" cy="90" r="24" />
        <Eyes a={[94, 86]} b={[110, 86]} />
        <path d="M93 101 L107 101" />
        <path d="M100 114 L100 190" />
        <path d="M100 132 L130 98 M100 132 L76 172" />
        <path d="M100 190 L80 246 M100 190 L122 246" />
        <polygon className="stk-y" points="116,84 166,68 170,80 120,94" />
        {hat && <Hat hx={100} hy={90} />}
      </>
    );
  }

  return (
    <svg
      className={`stk${muted ? " muted" : ""}${className ? ` ${className}` : ""}`}
      viewBox="0 0 200 260"
      width={size}
      height={height}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <g fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <path className="stk-ground" d="M30 250 H170" />
        {body}
      </g>
    </svg>
  );
}
