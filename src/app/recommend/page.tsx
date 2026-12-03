import type { Metadata } from "next";
import Compass from "@/components/Compass";
import Fold from "@/components/Fold";
import { loadCompassData } from "@/lib/data";

export const metadata: Metadata = { title: "주 추천 · 인도 주별 투자 나침반" };

export default function RecommendPage() {
  const data = loadCompassData();

  return (
    <main className="page">
      <header className="hero">
        <p className="eyebrow">산업·조건별 추천</p>
        <h1>어느 주로 진출할까?</h1>
        <p className="lead">산업과 조건을 고르면 8개 주 중 가장 잘 맞는 주를 추천합니다.</p>
      </header>

      <Compass data={data} />

      <footer className="foot">
        <Fold label={`데이터 기준 · ${data.meta.updatedAt}`}>
          <p>
            <b>데이터 상태: {data.meta.status}</b> (v{data.meta.version}) — {data.meta.note}
          </p>
          <p>한국 기업 거점: {data.koreanSitesSource}</p>
          <p>미국 기업 거점: {data.usSitesSource}</p>
        </Fold>
      </footer>
    </main>
  );
}
