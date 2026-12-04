import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Stickman from "@/components/stickman/Stickman";
import { loadCompassData } from "@/lib/data";
import {
  diagnose,
  type CentralPolicy,
  type DiagnosisAnswers,
  type DiagnosisIndustry,
  type DiagnosisType,
  type Source,
  type StateIndustryData,
} from "@/lib/diagnosis";
import stateIndustryJson from "@data/state-industry.json";
import centralPoliciesJson from "@data/central-policies.json";

export const metadata: Metadata = { title: "캐릭터로 주 비교 · 인도 주별 투자 나침반" };

const stateIndustry = stateIndustryJson.states as Record<string, StateIndustryData>;
const central = centralPoliciesJson as { industries: DiagnosisIndustry[]; policies: CentralPolicy[] };

/** 설문 답으로 올 수 있는 값 (industry는 산업 목록에서 확인) */
const ALLOWED: Record<Exclude<keyof DiagnosisAnswers, "industry">, string[]> = {
  demand: ["yes", "no", "unsure"],
  customer: ["yes", "no"],
  channel: ["online", "factory"],
  localize: ["big", "little", "none"],
  cert: ["need", "no", "unsure"],
  timing: ["1y", "3y", "exploring"],
};

type Group = DiagnosisType | "none";
const ORDER: Group[] = ["fit", "adapt", "someday", "none"];
const BADGE: Record<Group, string> = {
  fit: "잘 맞는 산업",
  adapt: "맞춰야 하는 산업",
  someday: "언젠가 볼 산업",
  none: "자료 부족",
};

function readAnswers(sp: Record<string, string | string[] | undefined>): DiagnosisAnswers | null {
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const industry = get("industry");
  if (!central.industries.some((i) => i.id === industry)) return null;
  for (const [k, vals] of Object.entries(ALLOWED)) if (!vals.includes(get(k))) return null;
  return {
    industry,
    demand: get("demand"),
    customer: get("customer"),
    channel: get("channel"),
    localize: get("localize"),
    cert: get("cert"),
    timing: get("timing"),
  } as DiagnosisAnswers;
}

export default function CharactersPage({ searchParams }: PageProps<"/characters">) {
  return (
    <Suspense fallback={<main className="page"><p className="muted">불러오는 중…</p></main>}>
      <CharacterBoard searchParams={searchParams} />
    </Suspense>
  );
}

async function CharacterBoard({ searchParams }: { searchParams: PageProps<"/characters">["searchParams"] }) {
  const sp = await searchParams;
  const data = loadCompassData();
  const answers = readAnswers(sp);
  const from = typeof sp.from === "string" ? sp.from : "";
  const fromState = data.states.find((s) => s.id === from);
  const backHref = fromState ? `/states/${fromState.id}` : `/states/${data.states[0].id}`;

  if (!answers) {
    return (
      <main className="page">
        <header className="hero compact">
          <p className="eyebrow">캐릭터 비교</p>
          <h1>캐릭터로 다른 주 비교하기</h1>
          <p className="lead">주 페이지에서 &lsquo;내 산업 진단하기&rsquo;를 먼저 마쳐 주세요. 같은 답으로 모든 주를 비교해 드려요.</p>
        </header>
        <Link href={backHref} className="cta inline">
          진단하러 가기 →
        </Link>
      </main>
    );
  }

  const industry = central.industries.find((i) => i.id === answers.industry)!;

  const cards = data.states
    .map((s, i) => {
      const result = diagnose(answers, s.nameKo, stateIndustry[s.id], central.industries, central.policies);
      // 그 주의 이 산업 자료가 없으면 '자료 부족' (신흥 산업은 자료와 관계없이 '언젠가 볼 산업')
      const group: Group = !result.stateEntry && !industry.emerging ? "none" : result.type;
      const source: Source | undefined =
        result.stateEntry?.sources.find((x) => x.url) ??
        (result.centralPolicies.find((p) => p.source)
          ? { label: "중앙정부 정책", url: result.centralPolicies.find((p) => p.source)!.source }
          : undefined);
      const reason =
        group === "none" ? `${s.nameKo}주의 ${industry.label} 자료는 아직 조사 중이에요` : result.reasons[0];
      return { state: s, i, group, reason, source };
    })
    .sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group) || a.i - b.i);

  const counts = ORDER.map((g) => [g, cards.filter((c) => c.group === g).length] as const).filter(([, n]) => n);

  return (
    <main className="page">
      <header className="hero compact">
        <p className="eyebrow">캐릭터 비교</p>
        <h1>캐릭터로 다른 주 비교하기</h1>
        <p className="lead">
          {industry.label} · 같은 답으로 {cards.length}개 주를 진단했어요.
        </p>
        <p className="stk-sum muted">{counts.map(([g, n]) => `${BADGE[g]} ${n}`).join(" · ")}</p>
      </header>

      <ul className="stk-grid">
        {cards.map(({ state, group, reason, source }) => (
          <li key={state.id} className={`card stk-card${state.id === from ? " me" : ""}`}>
            <div className="stk-card-head">
              <Link href={`/states/${state.id}`} className="stk-name">
                {state.nameKo}
              </Link>
              {state.id === from && <span className="stk-me">진단한 주</span>}
            </div>
            <Stickman
              verdict={group === "none" ? "someday" : group}
              industry={answers.industry}
              size={120}
              muted={group === "none"}
              label={`진출러: ${state.nameKo} ${BADGE[group]}`}
            />
            <span className={`dx-badge ${group === "none" ? "someday" : group}`}>
              {group === "none" ? "조사 중" : BADGE[group]}
            </span>
            <p className="stk-reason">{reason}</p>
            {source ? (
              <a className="dx-src" href={source.url} target="_blank" rel="noopener noreferrer">
                출처: {source.label} ↗
              </a>
            ) : (
              <span className="dx-src pending">출처 확인 필요</span>
            )}
          </li>
        ))}
      </ul>

      <p className="dx-note">참고용 진단이며, 실제 진출 전에는 KOTRA 등 전문기관과 상담하세요.</p>
      <div className="stk-back">
        <Link href={backHref} className="dx-retry">
          ← {fromState ? `${fromState.nameKo}주 진단으로` : "진단하러 가기"}
        </Link>
      </div>
    </main>
  );
}
