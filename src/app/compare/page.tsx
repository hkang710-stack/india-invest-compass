import type { Metadata } from "next";
import { Suspense } from "react";
import Versus, { type VsState } from "@/components/Versus";
import { loadCompassData } from "@/lib/data";
import { computeEvidence } from "@/lib/metrics";

export const metadata: Metadata = { title: "주 비교 · 인도 주별 투자 나침반" };

export default function ComparePage() {
  const data = loadCompassData();
  const evidence = computeEvidence(data);
  const states: VsState[] = data.states.map((s) => ({
    id: s.id,
    nameKo: s.nameKo,
    nameEn: s.nameEn,
    type: s.type,
    capital: s.capital,
    krCount: (data.koreanSites[s.id] ?? []).length,
    usCount: (data.usSites[s.id] ?? []).length,
    industryFit: s.industryFit,
    evidence: Object.fromEntries(
      data.criteria.map((c) => {
        const e = evidence[s.id][c.id];
        return [c.id, { score: e.score, value: e.value, detail: e.detail, rank: e.rank, flag: e.flag }];
      }),
    ),
  }));

  return (
    <main className="page">
      <header className="hero compact">
        <p className="eyebrow">1:1 비교</p>
        <h1>주 vs 주</h1>
        <p className="lead">두 주를 골라 항목별로 비교합니다. 점수가 높은 쪽이 해당 라운드를 가져갑니다.</p>
      </header>

      <Suspense fallback={<p className="muted">불러오는 중…</p>}>
        <Versus
          states={states}
          criteria={data.criteria.map((c) => ({ id: c.id, label: c.label }))}
          industries={data.industries.map((i) => ({ id: i.id, label: i.label }))}
          total={data.states.length}
        />
      </Suspense>

      <footer className="foot">
        <p>최종 업데이트 {data.meta.updatedAt} · 점수 산출 방식은 각 주 상세 페이지에서 확인할 수 있습니다.</p>
      </footer>
    </main>
  );
}
