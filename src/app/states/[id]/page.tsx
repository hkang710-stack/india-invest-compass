import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CompanySites, { type TaggedSite } from "@/components/CompanySites";
import CriteriaBoard from "@/components/CriteriaBoard";
import KotraNews from "@/components/KotraNews";
import NewsList from "@/components/NewsList";
import IndustryDiagnosis from "@/components/IndustryDiagnosis";
import { loadCompassData } from "@/lib/data";
import { buildStateMap } from "@/lib/geo";
import { kotraForState, loadKotra } from "@/lib/kotra";
import { loadNews, newsForState } from "@/lib/news";
import { computeEvidence, scoringFloor, scoringFormula } from "@/lib/metrics";
import type { CentralPolicy, DiagnosisIndustry, StateIndustryData } from "@/lib/diagnosis";
import stateIndustryJson from "@data/state-industry.json";
import centralPoliciesJson from "@data/central-policies.json";

const stateIndustry = stateIndustryJson.states as Record<string, StateIndustryData>;
const centralPolicies = centralPoliciesJson as { industries: DiagnosisIndustry[]; policies: CentralPolicy[] };

const STATUS_ORDER = ["가동", "건설 중", "본사·R&D", "협력", "계획·검토", "중단"];

export function generateStaticParams() {
  return loadCompassData().states.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/states/[id]">): Promise<Metadata> {
  const { id } = await params;
  const state = loadCompassData().states.find((s) => s.id === id);
  return { title: state ? `${state.nameKo} · 인도 주별 투자 나침반` : "인도 주별 투자 나침반" };
}

export default async function StatePage({ params }: PageProps<"/states/[id]">) {
  const { id } = await params;
  const data = loadCompassData();
  const index = data.states.findIndex((s) => s.id === id);
  if (index === -1) notFound();

  const state = data.states[index];
  const news = loadNews();
  const evidence = computeEvidence(data)[state.id];
  const byStatus = (a: { status: string }, b: { status: string }) =>
    STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);
  const sites = [...(data.koreanSites[state.id] ?? [])].sort(byStatus);
  const usSites = [...(data.usSites[state.id] ?? [])].sort(byStatus);
  const allSites: TaggedSite[] = [
    ...sites.map((s) => ({ ...s, origin: "kr" as const })),
    ...usSites.map((s) => ({ ...s, origin: "us" as const })),
  ];
  const prev = data.states[(index - 1 + data.states.length) % data.states.length];
  const next = data.states[(index + 1) % data.states.length];

  return (
    <main className="page">
      <nav className="crumbs">
        <Link href="/">← 전체 지도</Link>
        <span>
          <Link href={`/states/${prev.id}`}>‹ {prev.nameKo}</Link>
          <Link href={`/states/${next.id}`}>{next.nameKo} ›</Link>
        </span>
      </nav>

      <article className="card top detail-head">
        <p className="eyebrow">{state.type}</p>
        <h1>
          {state.nameKo} <span className="en">{state.nameEn}</span>
        </h1>
        <p className="tags">
          <span className="tag">{state.region}</span>
          <span className="tag">주도 {state.capital}</span>
          <span className="tag">한국 기업 {sites.length}곳</span>
          <span className="tag">미국 기업 {usSites.length}곳</span>
        </p>
        <p className="summary">{state.summary}</p>
      </article>

      <CriteriaBoard
        stateName={state.nameKo}
        criteria={data.criteria}
        evidence={evidence}
        formula={scoringFormula}
        floor={scoringFloor}
        total={data.states.length}
      />

      <CompanySites sites={allSites} map={buildStateMap(state.nameEn, allSites)} />

      <div className="detail-grid one" id="diagnosis">
        <IndustryDiagnosis
          stateId={state.id}
          stateName={state.nameKo}
          stateData={stateIndustry[state.id]}
          industries={centralPolicies.industries}
          policies={centralPolicies.policies}
          compareHref={`/compare?a=${state.id}&b=${state.id === "gujarat" ? "tamil-nadu" : "gujarat"}`}
        />
        <section className="dx-compare">
          <Link
            href={`/compare?a=${state.id}&b=${state.id === "gujarat" ? "tamil-nadu" : "gujarat"}`}
            className="cta inline"
          >
            다른 주와 비교하기 →
          </Link>
        </section>
      </div>

      <KotraNews store={loadKotra()} stateItems={kotraForState(state.id)} stateName={state.nameKo} first={3} />

      <NewsList items={newsForState(state.id)} retentionDays={news.retentionDays} updatedAt={news.updatedAt} />

      <footer className="foot">
        <p>
          최종 업데이트 {data.meta.updatedAt} · 기업 거점: 언론 보도 및 기업 공시 자료 기준
        </p>
      </footer>
    </main>
  );
}
