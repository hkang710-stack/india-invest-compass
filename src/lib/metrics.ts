import metricsJson from "@data/metrics.json";
import type { CompassData, CriterionId, KoreanSite } from "./types";

/** 체크리스트 한 줄 (인센티브) */
export interface ChecklistRow {
  id: string;
  label: string;
  yes: boolean;
  doc: string;
}

/** 조건 하나의 점수와 근거 — 화면에 그대로 보여 줍니다 */
export interface Evidence {
  score: number;
  /** 원래 숫자를 사람이 읽는 형태로 ("연 38.1만 루피") */
  value: string;
  /** 숫자 뒤에 붙는 짧은 설명 ("스리페룸부두르 → 첸나이항") */
  detail: string;
  metric: string;
  source: string;
  year: string;
  how: string;
  sourceUrls: string[];
  /** 8개 주 중 순위 (1 = 가장 좋음) */
  rank: number;
  /** 수치가 없거나 검증 전이면 표시 */
  flag?: string;
  checklist?: ChecklistRow[];
  portal?: string;
}

const M = metricsJson;
const FLOOR = M.meta.floor;

export const scoringFormula = M.meta.formula;
export const scoringFloor = FLOOR;

/** 최고 = 100, 최저 = FLOOR, 나머지는 비율대로. lower=true면 낮을수록 좋음. null은 FLOOR */
function minMax(raw: Record<string, number | null>, lower: boolean): Record<string, number> {
  const vals = Object.values(raw).filter((v): v is number => v !== null);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  return Object.fromEntries(
    Object.entries(raw).map(([id, v]) => {
      if (v === null || max === min) return [id, v === null ? FLOOR : 100];
      const t = (v - min) / (max - min);
      return [id, Math.round(FLOOR + (100 - FLOOR) * (lower ? 1 - t : t))];
    }),
  );
}

function ranks(raw: Record<string, number | null>, lower: boolean): Record<string, number> {
  const ids = Object.keys(raw).sort((a, b) => {
    const va = raw[a], vb = raw[b];
    if (va === null) return 1;
    if (vb === null) return -1;
    return lower ? va - vb : vb - va;
  });
  // 같은 값은 같은 순위 (1, 1, 3 …)
  return Object.fromEntries(ids.map((id) => [id, ids.findIndex((x) => raw[x] === raw[id]) + 1]));
}

function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const won = (n: number) => n.toLocaleString("ko-KR");

function clusterRaw(data: CompassData, byState: Record<string, KoreanSite[]>, ids: string[]) {
  return Object.fromEntries(
    ids.map((id) => [
      id,
      Math.round((byState[id] ?? []).reduce((s, x) => s + (data.koreanStatusWeights[x.status] ?? 0), 0) * 10) / 10,
    ]),
  ) as Record<string, number>;
}

/** 8개 주 × 6개 조건의 점수와 근거를 한 번에 계산 */
export function computeEvidence(data: CompassData): Record<string, Record<CriterionId, Evidence>> {
  const ids = data.states.map((s) => s.id);
  const out: Record<string, Partial<Record<CriterionId, Evidence>>> = Object.fromEntries(ids.map((id) => [id, {}]));

  // 인건비: 총보수(₹ lakh) × 10만 ÷ 근로자 수
  {
    const L = M.laborCost;
    const vals = L.values as Record<string, { emolumentsLakh: number; workers: number }>;
    const raw = Object.fromEntries(ids.map((id) => [id, Math.round((vals[id].emolumentsLakh * 1e5) / vals[id].workers)]));
    const sc = minMax(raw, true), rk = ranks(raw, true);
    for (const id of ids) {
      out[id].laborCost = {
        score: sc[id], rank: rk[id],
        value: `연 ${(raw[id] / 1e5).toFixed(2)}라크 루피 (₹${won(raw[id])})`,
        detail: `총보수 ₹${won(vals[id].emolumentsLakh)}라크 ÷ 근로자 ${won(vals[id].workers)}명`,
        metric: L.metric, source: L.source, year: L.year, how: L.how, sourceUrls: L.sourceUrls,
      };
    }
  }

  // 금융 인프라: FDI 지분 유입액
  {
    const F = M.finance;
    const raw = F.values as Record<string, number | null>;
    const sc = minMax(raw, false), rk = ranks(raw, false);
    for (const id of ids) {
      const v = raw[id];
      out[id].finance = {
        score: sc[id], rank: rk[id],
        value: v === null ? "자료 없음" : `₹${won(v)}크로르`,
        detail: v === null ? F.missingNote : `전국 FDI의 ${((v / F.nationalTotal) * 100).toFixed(1)}% (1크로르 = 1천만 루피)`,
        metric: F.metric, source: F.source, year: F.year, how: F.how, sourceUrls: F.sourceUrls,
        flag: v === null ? "수치 미확인" : undefined,
      };
    }
  }

  // 항만: 공업지대 → 가장 가까운 큰 항구 직선거리
  {
    const P = M.port;
    const hubs = P.hubs as Record<string, { name: string; lat: number; lng: number }>;
    const nearest: Record<string, { port: string; d: number }> = {};
    for (const id of ids) {
      let best = { port: "", d: Infinity };
      for (const p of P.ports) {
        const d = km(hubs[id], p);
        if (d < best.d) best = { port: p.name, d };
      }
      nearest[id] = { port: best.port, d: Math.round(best.d) };
    }
    const raw = Object.fromEntries(ids.map((id) => [id, nearest[id].d]));
    const sc = minMax(raw, true), rk = ranks(raw, true);
    for (const id of ids) {
      out[id].port = {
        score: sc[id], rank: rk[id],
        value: `${won(raw[id])}km`,
        detail: `${hubs[id].name} → ${nearest[id].port} (직선거리)`,
        metric: P.metric, source: P.source, year: P.year, how: P.how, sourceUrls: P.sourceUrls,
      };
    }
  }

  // 인센티브: 같은 질문 체크리스트
  {
    const I = M.incentive;
    const answers = I.answers as unknown as Record<string, Record<string, { yes: boolean; doc: string } | string>>;
    const raw: Record<string, number> = {};
    const rows: Record<string, ChecklistRow[]> = {};
    for (const id of ids) {
      rows[id] = I.questions.map((q) => {
        const a = answers[id][q.id] as { yes: boolean; doc: string };
        return { id: q.id, label: q.label, yes: a.yes, doc: a.doc };
      });
      raw[id] = rows[id].filter((r) => r.yes).length;
    }
    const rk = ranks(raw, false);
    for (const id of ids) {
      out[id].incentive = {
        score: Math.round((raw[id] / I.questions.length) * 100), rank: rk[id],
        value: `${raw[id]} / ${I.questions.length}개 해당`,
        detail: "6개 항목 기준",
        metric: I.metric, source: I.source, year: I.year, how: I.how, sourceUrls: [],
        checklist: rows[id], portal: answers[id].portal as string,
        flag: I.verified ? undefined : "검토 중",
      };
    }
  }

  // 한국·미국 기업 클러스터: 상태 가중 거점 합계 → 같은 공식
  {
    const C = M.clusters;
    for (const [cid, byState, who] of [
      ["korean", data.koreanSites, "한국"],
      ["us", data.usSites, "미국"],
    ] as const) {
      const raw = clusterRaw(data, byState, ids);
      const sc = minMax(raw, false), rk = ranks(raw, false);
      for (const id of ids) {
        const n = (byState[id] ?? []).length;
        out[id][cid] = {
          score: sc[id], rank: rk[id],
          value: `가중 합계 ${raw[id]}`,
          detail: `${who} 기업 거점 ${n}곳`,
          metric: `${who} ${C.metric}`, source: C.source, year: "거점 데이터 기준", how: C.how, sourceUrls: [],
        };
      }
    }
  }

  return out as Record<string, Record<CriterionId, Evidence>>;
}

/** 점수 막대에 마우스를 올렸을 때 보이는 한 줄 */
export const evidenceLine = (e: Evidence) => `${e.value} · ${e.year} ${e.source.split(" — ")[0]}`;
