"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";

export interface VsState {
  id: string;
  nameKo: string;
  nameEn: string;
  type: string;
  capital: string;
  krCount: number;
  usCount: number;
  industryFit: Record<string, number>;
  evidence: Record<string, { score: number; value: string; detail: string; rank: number; flag?: string }>;
}

interface Props {
  states: VsState[];
  criteria: { id: string; label: string }[];
  industries: { id: string; label: string }[];
  total: number;
}

type Side = "a" | "b" | "draw";

const winner = (a: number, b: number): Side => (a > b ? "a" : b > a ? "b" : "draw");

function tally(rows: { win: Side }[]) {
  return {
    a: rows.filter((r) => r.win === "a").length,
    b: rows.filter((r) => r.win === "b").length,
    draw: rows.filter((r) => r.win === "draw").length,
  };
}

/** 가운데에서 양쪽으로 뻗는 막대. 이긴 쪽이 진하게 */
function Duel({ a, b, win }: { a: number; b: number; win: Side }) {
  return (
    <div className="vs-duel" aria-hidden="true">
      <span className="vs-half left">
        <span className={`vs-fill a${win === "a" ? " win" : ""}`} style={{ width: `${a}%` }} />
      </span>
      <span className="vs-half right">
        <span className={`vs-fill b${win === "b" ? " win" : ""}`} style={{ width: `${b}%` }} />
      </span>
    </div>
  );
}

function Radar({ labels, a, b }: { labels: string[]; a: number[]; b: number[] }) {
  const c = 150, r = 105, n = labels.length;
  const pt = (i: number, v: number) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [c + Math.cos(ang) * r * (v / 100), c + Math.sin(ang) * r * (v / 100)];
  };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).join(",")).join(" ");
  return (
    <svg viewBox="0 0 300 300" className="vs-radar" role="img" aria-label="조건별 점수 비교 차트">
      {[25, 50, 75, 100].map((g) => (
        <polygon key={g} points={poly(labels.map(() => g))} className="vr-grid" />
      ))}
      {labels.map((_, i) => {
        const [x, y] = pt(i, 100);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} className="vr-grid" />;
      })}
      <polygon points={poly(a)} className="vr-a" />
      <polygon points={poly(b)} className="vr-b" />
      {labels.map((l, i) => {
        const [x, y] = pt(i, 122);
        return (
          <text key={l} x={x} y={y} className="vr-label" textAnchor={x < c - 5 ? "end" : x > c + 5 ? "start" : "middle"}>
            {l}
          </text>
        );
      })}
    </svg>
  );
}

export default function Versus({ states, criteria, industries, total }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const ids = states.map((s) => s.id);
  const aId = ids.includes(params.get("a") ?? "") ? params.get("a")! : ids[0];
  let bId = ids.includes(params.get("b") ?? "") ? params.get("b")! : ids[1];
  if (bId === aId) bId = ids.find((id) => id !== aId)!;
  const A = states.find((s) => s.id === aId)!;
  const B = states.find((s) => s.id === bId)!;

  const go = (a: string, b: string) => router.replace(`/compare?a=${a}&b=${b}`, { scroll: false });
  const random = () => {
    const pool = [...ids].sort(() => Math.random() - 0.5);
    go(pool[0], pool[1]);
  };

  const rounds = useMemo(
    () =>
      criteria.map((c) => {
        const ea = A.evidence[c.id], eb = B.evidence[c.id];
        return { ...c, ea, eb, win: winner(ea.score, eb.score), gap: Math.abs(ea.score - eb.score) };
      }),
    [A, B, criteria],
  );
  const indRounds = useMemo(
    () =>
      industries.map((i) => {
        const a = A.industryFit[i.id], b = B.industryFit[i.id];
        return { ...i, a, b, win: winner(a, b) };
      }),
    [A, B, industries],
  );
  const score = tally(rounds);
  const indScore = tally(indRounds);
  const avg = (s: VsState) => Math.round(criteria.reduce((t, c) => t + s.evidence[c.id].score, 0) / criteria.length);
  const avgA = avg(A), avgB = avg(B);
  const overall: Side = score.a !== score.b ? (score.a > score.b ? "a" : "b") : winner(avgA, avgB);

  const leads = (side: "a" | "b") =>
    rounds
      .filter((r) => r.win === side)
      .sort((x, y) => y.gap - x.gap)
      .slice(0, 3)
      .map((r) => r.label);
  const leadA = leads("a"), leadB = leads("b");

  const picker = (side: "a" | "b", cur: VsState, other: VsState) => (
    <select
      className="vs-select"
      value={cur.id}
      aria-label={side === "a" ? "왼쪽 주 선택" : "오른쪽 주 선택"}
      onChange={(e) => (side === "a" ? go(e.target.value, other.id) : go(other.id, e.target.value))}
    >
      {states.map((s) => (
        <option key={s.id} value={s.id} disabled={s.id === other.id}>
          {s.nameKo}
        </option>
      ))}
    </select>
  );

  const fighter = (side: "a" | "b", s: VsState, other: VsState, wins: number, avgScore: number) => (
    <div className={`vs-fighter ${side}${overall === side ? " champ" : ""}`}>
      {picker(side, s, other)}
      <p className="vs-name">
        {s.nameKo} <span className="en">{s.nameEn}</span>
      </p>
      <p className="vs-meta">
        {s.type} · 주도 {s.capital} · 한국 {s.krCount} · 미국 {s.usCount}
      </p>
      <p className="vs-wins">
        <strong>{wins}</strong>승
      </p>
      <div className="vs-power" title="6개 항목 평균 점수">
        <span className="vs-power-fill" style={{ width: `${avgScore}%` }} />
        <span className="vs-power-label">평균 {avgScore}점</span>
      </div>
      {overall === side && <span className="vs-crown">우세</span>}
      <Link href={`/states/${s.id}`} className="vs-more">
        상세 보기 →
      </Link>
    </div>
  );

  return (
    <div className="versus" key={`${A.id}-${B.id}`}>
      <section className="card vs-stage">
        {fighter("a", A, B, score.a, avgA)}
        <div className="vs-center">
          <span className="vs-badge">VS</span>
          <p className="vs-score">
            <b className="a">{score.a}</b>
            <span>:</span>
            <b className="b">{score.b}</b>
          </p>
          {score.draw > 0 && <p className="vs-draw">무승부 {score.draw}</p>}
          <div className="vs-actions">
            <button type="button" onClick={() => go(B.id, A.id)} aria-label="좌우 바꾸기">
              ⇄ 바꾸기
            </button>
            <button type="button" onClick={random}>
              🎲 랜덤
            </button>
          </div>
        </div>
        {fighter("b", B, A, score.b, avgB)}
      </section>

      <p className="vs-verdict">
        {overall === "draw" ? (
          <>두 주가 동점입니다.</>
        ) : (
          <>
            <b className={overall}>{overall === "a" ? A.nameKo : B.nameKo}</b> 우세 ({Math.max(score.a, score.b)}승{" "}
            {Math.min(score.a, score.b)}패{score.draw ? ` ${score.draw}무` : ""}).
          </>
        )}{" "}
        {leadA.length > 0 && (
          <>
            {A.nameKo}는 {leadA.join("·")}
            {leadB.length > 0 ? ", " : "에서 앞섭니다."}
          </>
        )}
        {leadB.length > 0 && (
          <>
            {B.nameKo}는 {leadB.join("·")}에서 앞섭니다.
          </>
        )}
      </p>

      <div className="vs-grid">
        <section className="card">
          <h2 className="section-title">항목별 대결</h2>
          <p className="muted vs-sub">
            {total}개 주 공식 통계 기준 20~100점 · 괄호는 {total}개 주 중 순위
          </p>
          <ol className="vs-rounds">
            {rounds.map((r, i) => (
              <li key={r.id} className={`vs-round w-${r.win}`} style={{ animationDelay: `${i * 90}ms` }}>
                <div className="vs-round-head">
                  <span className={`vs-pts a${r.win === "a" ? " win" : ""}`}>
                    {r.ea.score}
                    <small>({r.ea.rank}위)</small>
                  </span>
                  <span className="vs-label">
                    <small>R{i + 1}</small> {r.label}
                  </span>
                  <span className={`vs-pts b${r.win === "b" ? " win" : ""}`}>
                    <small>({r.eb.rank}위)</small>
                    {r.eb.score}
                  </span>
                </div>
                <Duel a={r.ea.score} b={r.eb.score} win={r.win} />
                <div className="vs-raw">
                  <span title={r.ea.detail}>
                    {r.ea.value}
                    {r.ea.flag && <em> ⚠</em>}
                  </span>
                  <span className="vs-result">{r.win === "draw" ? "무승부" : r.win === "a" ? "◀ 승" : "승 ▶"}</span>
                  <span title={r.eb.detail}>
                    {r.eb.value}
                    {r.eb.flag && <em> ⚠</em>}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="card vs-side">
          <h2 className="section-title">한눈에 보기</h2>
          <Radar
            labels={criteria.map((c) => c.label.replace(" 기업 클러스터", " 기업"))}
            a={criteria.map((c) => A.evidence[c.id].score)}
            b={criteria.map((c) => B.evidence[c.id].score)}
          />
          <p className="vs-legend">
            <span className="a">{A.nameKo}</span>
            <span className="b">{B.nameKo}</span>
          </p>
        </section>
      </div>

      <section className="card">
        <header className="vs-ind-head">
          <h2 className="section-title">산업별 대결</h2>
          <p className="vs-mini">
            <b className="a">{indScore.a}</b> : <b className="b">{indScore.b}</b>
            {indScore.draw > 0 && <small> (무 {indScore.draw})</small>}
          </p>
        </header>
        <p className="muted vs-sub">※ 산업 적합도는 정성 평가 기준</p>
        <div className="vs-ind">
          {indRounds.map((r) => (
            <div key={r.id} className={`vs-ind-row w-${r.win}`}>
              <span className={`vs-pts a${r.win === "a" ? " win" : ""}`}>{r.a}</span>
              <span className="vs-label">{r.label}</span>
              <span className={`vs-pts b${r.win === "b" ? " win" : ""}`}>{r.b}</span>
              <Duel a={r.a} b={r.b} win={r.win} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
