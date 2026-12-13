"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import AskThread, { type ThreadTurn } from "@/components/AskThread";
import IssueBoard from "@/components/IssueBoard";
import IssueSquare from "@/components/IssueSquare";
import type { MapData } from "@/lib/geo";
import type { Issue, IssueStore } from "@/lib/issues";
import type { MapPin, SiteOrigin, StateCard } from "@/lib/types";

interface Tip {
  nameEn: string;
  x: number;
  y: number;
  flip: boolean;
}

interface Hit {
  state: StateCard;
  label: string;
  sub: string;
}

interface PinCluster {
  x: number;
  y: number;
  origin: SiteOrigin;
  pins: MapPin[];
}

interface PinTip {
  cluster: PinCluster;
  x: number;
  y: number;
  flip: boolean;
}

const PIN_STATUS: Record<string, string> = {
  가동: "run",
  "건설 중": "plan",
  "계획·검토": "plan",
  "본사·R&D": "hq",
  협력: "hq",
  중단: "stop",
};
const ORIGIN_KO: Record<SiteOrigin, string> = { kr: "한국", us: "미국" };

/** 전국 지도에서 가까운 같은 국적 거점끼리 묶기 */
function clusterPins(pins: MapPin[], radius: number): PinCluster[] {
  const out: PinCluster[] = [];
  for (const p of pins) {
    const near = out.find((c) => c.origin === p.origin && Math.hypot(c.x - p.x, c.y - p.y) < radius);
    if (near) {
      near.pins.push(p);
      const n = near.pins.length;
      near.x += (p.x - near.x) / n;
      near.y += (p.y - near.y) / n;
    } else out.push({ x: p.x, y: p.y, origin: p.origin, pins: [p] });
  }
  // 한국 묶음과 겹치는 미국 묶음은 비켜 두고, 한국 표시를 위에 그립니다
  for (const c of out) {
    if (c.origin === "us" && out.some((k) => k.origin === "kr" && Math.hypot(k.x - c.x, k.y - c.y) < radius))
      c.x += radius * 1.1;
  }
  return out.sort((a, b) => (a.origin === b.origin ? 0 : a.origin === "us" ? -1 : 1));
}

const norm = (s: string) => s.toLowerCase().replace(/[\s·\-()]/g, "");

export default function MapExplorer({
  map,
  cards,
  issues,
  pins,
}: {
  map: MapData;
  cards: StateCard[];
  issues: IssueStore;
  pins: MapPin[];
}) {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [showPins, setShowPins] = useState<Record<SiteOrigin, boolean>>({ kr: true, us: false });
  const [pinTip, setPinTip] = useState<PinTip | null>(null);
  const [turns, setTurns] = useState<ThreadTurn[]>([]);
  // 대화를 닫거나 새로 물으면 늦게 도착한 이전 답은 버립니다
  const askId = useRef(0);
  const clusters = useMemo(() => clusterPins(pins.filter((p) => showPins[p.origin]), 9), [pins, showPins]);
  const pinCount = (o: SiteOrigin) => pins.filter((p) => p.origin === o).length;
  const pinStates = (o: SiteOrigin) => new Set(pins.filter((p) => p.origin === o).map((p) => p.stateId)).size;

  const byEn = useMemo(() => new Map(cards.map((c) => [c.nameEn, c])), [cards]);
  // 한국 기업 거점이 있는 주 (비교 대상이 아니어도 색칠) — 주 id는 영문 이름의 slug
  const krCountByEn = useMemo(() => {
    const m = new Map<string, number>();
    for (const sh of map.shapes) {
      const id = sh.nameEn.toLowerCase().replace(/\s+/g, "-");
      const n = pins.filter((p) => p.origin === "kr" && p.stateId === id).length;
      if (n) m.set(sh.nameEn, n);
    }
    return m;
  }, [map, pins]);
  const krOnlyCount = [...krCountByEn.keys()].filter((en) => !byEn.has(en)).length;
  const go = (id: string) => router.push(`/states/${id}`);

  // 지도 왼쪽에는 서쪽 주의 최신 이슈, 오른쪽에는 동쪽 주의 최신 이슈를 하나씩
  const [leftIssue, rightIssue] = useMemo<[Issue | undefined, Issue | undefined]>(() => {
    const [minX, , w] = map.viewBox.split(/s+/).map(Number);
    const mid = minX + w / 2;
    const xOf = (id: string) => {
      const en = cards.find((c) => c.id === id)?.nameEn;
      return map.shapes.find((s) => s.nameEn === en)?.cx ?? mid;
    };
    const list = issues.issues;
    const left = list.find((i) => xOf(i.states[0]) < mid) ?? list[0];
    const right = list.find((i) => i !== left && xOf(i.states[0]) >= mid) ?? list.find((i) => i !== left);
    return [left, right];
  }, [issues, cards, map]);
  const nameKo = (id: string) => cards.find((c) => c.id === id)?.nameKo ?? id;

  const hits = useMemo<Hit[]>(() => {
    const q = norm(query);
    if (!q) return [];
    const out: Hit[] = [];
    for (const c of cards) {
      if ([c.nameKo, c.nameEn, c.capital, c.region].some((v) => norm(v).includes(q))) {
        out.push({ state: c, label: c.nameKo, sub: `${c.nameEn} · ${c.type}` });
      }
    }
    for (const c of cards) {
      for (const company of c.companies) {
        if (norm(company).includes(q)) out.push({ state: c, label: company, sub: `한국 기업 → ${c.nameKo}` });
      }
      for (const company of c.usCompanies) {
        if (norm(company).includes(q)) out.push({ state: c, label: company, sub: `미국 기업 → ${c.nameKo}` });
      }
    }
    return out.slice(0, 8);
  }, [query, cards]);

  const onMove = (e: React.MouseEvent, nameEn: string) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    setTip({ nameEn, x, y: e.clientY - rect.top, flip: x > rect.width * 0.55 });
  };

  const onPin = (e: React.MouseEvent, cluster: PinCluster) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    setTip(null);
    setPinTip({ cluster, x, y: e.clientY - rect.top, flip: x > rect.width * 0.55 });
  };

  /** prev = 이어지는 지난 대화. 검색창에서 새로 물으면 빈 배열로 시작합니다. */
  const ask = async (q: string, prev: ThreadTurn[]) => {
    const id = ++askId.current;
    setTurns([...prev, { q }]);
    let done: ThreadTurn;
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          history: prev.map((t) => ({ q: t.q, a: t.reply?.answer, followUp: t.reply?.followUp?.question })),
        }),
      });
      const data = await res.json();
      done = data.error ? { q, error: data.error } : { q, reply: data };
    } catch {
      done = { q, error: "AI 응답을 받지 못했습니다." };
    }
    if (id === askId.current) setTurns([...prev, done]);
  };
  const askFromSearch = () => {
    const q = query.trim();
    if (!q) return;
    setQuery("");
    ask(q, []);
  };
  const closeThread = () => {
    askId.current++;
    setTurns([]);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, hits.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === "Enter") {
      if (hits[cursor]) go(hits[cursor].state.id);
      else askFromSearch();
    }
  };

  const tipCard = tip ? byEn.get(tip.nameEn) : undefined;
  const tipShape = tip ? map.shapes.find((s) => s.nameEn === tip.nameEn) : undefined;
  const highlighted = focusId ?? (tipCard?.id || null);

  return (
    <>
          <div className="search gsearch" role="search">
            <svg className="gsearch-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input
              id="search"
              type="search"
              placeholder="주·도시·기업 검색, 또는 인도 경제 질문"
              aria-label="주·도시·한국·미국 기업 검색"
              autoComplete="off"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCursor(0);
              }}
              onKeyDown={onKey}
              role="combobox"
              aria-expanded={!!query}
              aria-controls="search-results"
            />
            {query && (
              <button type="button" className="gsearch-clear" aria-label="지우기" onClick={() => setQuery("")}>×</button>
            )}
            {query && (
              <ul id="search-results" className="results-list" role="listbox">
                {hits.map((h, i) => (
                  <li key={`${h.state.id}-${h.label}`} role="option" aria-selected={i === cursor}>
                    <Link
                      href={`/states/${h.state.id}`}
                      className={i === cursor ? "active" : undefined}
                      onMouseEnter={() => {
                        setCursor(i);
                        setFocusId(h.state.id);
                      }}
                      onMouseLeave={() => setFocusId(null)}
                    >
                      <b>{h.label}</b>
                      <span>{h.sub}</span>
                    </Link>
                  </li>
                ))}
                <li role="option" aria-selected={cursor === hits.length}>
                  <button
                    type="button"
                    className={`ask-row${cursor === hits.length ? " active" : ""}`}
                    onMouseEnter={() => setCursor(hits.length)}
                    onClick={askFromSearch}
                  >
                    <b>AI에게 묻기 · “{query.trim()}”</b>
                    <span>인도 경제·투자 질문만 답합니다</span>
                  </button>
                </li>
              </ul>
            )}
          </div>

          {turns.length > 0 && (
            <AskThread
              turns={turns}
              // 답을 받은 대화만 이어 붙입니다 (거절·오류는 새로 시작하거나 다시 시도)
              onAsk={(q) => ask(q, turns.filter((t) => t.reply && !t.reply.refused))}
              onClose={closeThread}
            />
          )}

      <div className="explorer">
        <div
          className="map-wrap"
          ref={wrapRef}
          onMouseLeave={() => {
            setTip(null);
            setPinTip(null);
          }}
        >
          <svg viewBox={map.viewBox} className="map" role="img" aria-label="인도 주 지도">
            {map.shapes.map((s) => {
              const card = byEn.get(s.nameEn);
              const cls = card
                ? `st target${highlighted === card.id ? " on" : ""}`
                : krCountByEn.has(s.nameEn)
                  ? "st kr"
                  : "st";
              return (
                <path
                  key={s.nameEn}
                  d={s.d}
                  className={cls}
                  onMouseMove={(e) => onMove(e, s.nameEn)}
                  onClick={card ? () => go(card.id) : undefined}
                >
                  <title>{s.nameKo}</title>
                </path>
              );
            })}
            {map.shapes
              .filter((s) => byEn.has(s.nameEn))
              .map((s) => (
                <text key={s.nameEn} x={s.cx} y={s.cy} className="map-label">
                  {s.nameKo}
                </text>
              ))}
            <g className="pins">
              {clusters.map((c) => {
                const n = c.pins.length;
                const r = n > 1 ? 4.6 + Math.min(n, 12) * 0.45 : 3.4;
                const target = cards.find((k) => k.id === c.pins[0].stateId);
                const s = r * 1.15;
                return (
                  <g
                    key={`${c.origin}-${c.x}-${c.y}`}
                    className={`pin ${PIN_STATUS[c.pins[0].status] ?? "hq"} ${c.origin}`}
                    onMouseMove={(e) => onPin(e, c)}
                    onMouseLeave={() => setPinTip(null)}
                    onClick={target ? () => go(target.id) : undefined}
                  >
                    {c.origin === "kr" ? (
                      <circle cx={c.x} cy={c.y} r={r} />
                    ) : (
                      <polygon points={`${c.x},${c.y - s} ${c.x + s},${c.y} ${c.x},${c.y + s} ${c.x - s},${c.y}`} />
                    )}
                    {n > 1 && (
                      <text x={c.x} y={c.y}>
                        {n}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          {pinTip && (
            <div
              className={`tip pin-tip${pinTip.flip ? " flip" : ""}`}
              style={{ left: pinTip.x, top: pinTip.y }}
              role="tooltip"
            >
              <p className="tip-type">
                {ORIGIN_KO[pinTip.cluster.origin]} 기업 거점 {pinTip.cluster.pins.length}곳
              </p>
              <ul>
                {pinTip.cluster.pins.slice(0, 8).map((p, i) => (
                  <li key={i}>
                    <b>{p.company}</b> <span>{p.site}</span>
                    <small>
                      {p.stateKo} · {p.status}
                    </small>
                  </li>
                ))}
                {pinTip.cluster.pins.length > 8 && <li className="tip-muted">외 {pinTip.cluster.pins.length - 8}곳</li>}
              </ul>
            </div>
          )}

          {tip && tipShape && !pinTip && (
            <div
              className={`tip${tip.flip ? " flip" : ""}`}
              style={{ left: tip.x, top: tip.y }}
              role="tooltip"
            >
              {tipCard ? (
                <>
                  <p className="tip-type">{tipCard.type}</p>
                  <p className="tip-name">
                    {tipCard.nameKo} <span>{tipCard.nameEn}</span>
                  </p>
                  <dl>
                    <dt>주도</dt>
                    <dd>{tipCard.capital}</dd>
                    <dt>강한 산업</dt>
                    <dd>{tipCard.topIndustries.join(" · ")}</dd>
                    <dt>한국 기업</dt>
                    <dd>
                      운영 거점 {tipCard.siteCount}곳 · 클러스터 {tipCard.koreanScore}점
                    </dd>
                    <dt>미국 기업</dt>
                    <dd>
                      운영 거점 {tipCard.usSiteCount}곳 · 클러스터 {tipCard.usScore}점
                    </dd>
                  </dl>
                  <p className="tip-cta">클릭 → 상세 정보</p>
                </>
              ) : (
                <>
                  <p className="tip-name">
                    {tipShape.nameKo} <span>{tipShape.nameEn}</span>
                  </p>
                  {krCountByEn.has(tipShape.nameEn) && (
                    <p className="tip-summary">한국 기업 거점 {krCountByEn.get(tipShape.nameEn)}곳</p>
                  )}
                  <p className="tip-muted">비교 대상 8개 주에 포함되지 않습니다</p>
                </>
              )}
            </div>
          )}

          <p className="map-legend">
            <span className="swatch target" /> 비교 대상 8개 주 <span className="swatch kr" /> 그 밖의 한국 기업 진출 주 ({krOnlyCount}곳){" "}
            <span className="swatch" /> 기타 지역
          </p>
          <div className="pin-toggles" role="group" aria-label="지도에 표시할 기업 거점">
            {(["kr", "us"] as SiteOrigin[]).map((o) => (
              <label key={o} className={`pin-toggle ${o}`}>
                <input
                  type="checkbox"
                  checked={showPins[o]}
                  onChange={(e) => setShowPins((v) => ({ ...v, [o]: e.target.checked }))}
                />
                <span>
                  {ORIGIN_KO[o]} 기업 거점 {pinCount(o)}곳 <small>({pinStates(o)}개 주)</small>
                </span>
              </label>
            ))}
            <details className="fold pin-note">
              <summary>범례</summary>
              <div className="fold-body">
                ● 한국 · ◆ 미국 · 초록 가동 · 주황 건설·계획 · 파랑 본사·R&amp;D · 회색 중단 · 숫자는 모인 거점 수
              </div>
            </details>
          </div>
        </div>

        <aside className="side">
          <h2 className="side-title">비교 대상 8개 주</h2>
          <ul className="state-list">
            {cards.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/states/${c.id}`}
                  onMouseEnter={() => setFocusId(c.id)}
                  onMouseLeave={() => setFocusId(null)}
                  onFocus={() => setFocusId(c.id)}
                  onBlur={() => setFocusId(null)}
                >
                  <span>
                    <b>{c.nameKo}</b>
                    <small>{c.type}</small>
                  </span>
                  <span className="count">
                    <i className="origin kr">한</i>
                    {c.siteCount}
                    <i className="origin us">미</i>
                    {c.usSiteCount}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="side-note">운영 중인 기업 거점 수</p>

          <Link href="/recommend" className="cta">
            산업·조건으로 주 추천받기 →
          </Link>
        </aside>

        <div className="issue-rail">
          {leftIssue && <IssueSquare issue={leftIssue} stateName={nameKo(leftIssue.states[0])} onFocus={setFocusId} />}
          {rightIssue && <IssueSquare issue={rightIssue} stateName={nameKo(rightIssue.states[0])} onFocus={setFocusId} />}
        </div>
      </div>

      {issues.issues.length > 0 && <IssueBoard store={issues} cards={cards} onFocus={setFocusId} />}
    </>
  );
}
