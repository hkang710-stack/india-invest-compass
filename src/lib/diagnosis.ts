/**
 * 내 산업 진단하기 — 판정 로직 (화면과 분리된 순수 함수)
 * 데이터: data/state-industry.json, data/central-policies.json
 */

export type Q2 = "yes" | "no" | "unsure";
export type Q3 = "yes" | "no";
export type Q4 = "online" | "factory";
export type Q5 = "big" | "little" | "none";
export type Q6 = "need" | "no" | "unsure";
export type Q7 = "1y" | "3y" | "exploring";

export interface DiagnosisAnswers {
  industry: string; // Q1 — central-policies.json industries[].id
  demand: Q2;
  customer: Q3;
  channel: Q4;
  localize: Q5;
  cert: Q6;
  timing: Q7;
}

export interface Source {
  label: string;
  url: string;
}

export interface StateIndustryEntry {
  clusters: string[];
  statePolicies: string[];
  koreanCases: string[];
  sources: Source[];
}

/** 한 주의 자료: 산업 id → 자료, 'common'은 주 전체 공통 */
export type StateIndustryData = Record<string, StateIndustryEntry>;

export interface DiagnosisIndustry {
  id: string;
  label: string;
  emerging: boolean;
  certs: string;
}

export interface CentralPolicy {
  id: string;
  name: string;
  summary: string;
  industries: string[];
  source: string;
}

export type DiagnosisType = "fit" | "adapt" | "someday";

export interface DiagnosisResult {
  type: DiagnosisType;
  /** 이렇게 판정한 이유 (2~4개) */
  reasons: string[];
  stateSupport: boolean;
  centralSupport: boolean;
  /** 그 산업만의 주 자료 (없으면 null → '조사 중') */
  stateEntry: StateIndustryEntry | null;
  /** 주 전체 공통 정책 (없으면 null) */
  commonEntry: StateIndustryEntry | null;
  centralPolicies: CentralPolicy[];
  /** 먼저 확인할 것 */
  checks: string[];
}

const hasContent = (e?: StateIndustryEntry | null): e is StateIndustryEntry =>
  !!e && (e.clusters?.length ?? 0) + (e.statePolicies?.length ?? 0) + (e.koreanCases?.length ?? 0) > 0;

const DEMAND_TEXT: Record<Q2, string> = {
  yes: "인도 소비자·기업이 이미 찾는 제품이라고 답했어요",
  no: "인도에서 아직 찾는 수요가 없다고 답했어요",
  unsure: "인도 수요가 있는지 아직 모른다고 답했어요",
};
const TIMING_TEXT: Record<Q7, string> = {
  "1y": "1년 안에 진출할 계획이에요",
  "3y": "3년 안에 진출할 계획이에요",
  exploring: "진출 시점은 아직 탐색 중이에요",
};

export function diagnose(
  answers: DiagnosisAnswers,
  stateName: string,
  stateData: StateIndustryData | undefined,
  industries: DiagnosisIndustry[],
  policies: CentralPolicy[],
): DiagnosisResult {
  const industry = industries.find((i) => i.id === answers.industry);
  const label = industry?.label ?? "이 산업";
  const stateEntry = hasContent(stateData?.[answers.industry]) ? stateData![answers.industry] : null;
  const commonEntry = hasContent(stateData?.common) ? stateData!.common : null;
  const centralPolicies = policies.filter((p) => p.industries.includes(answers.industry));

  // 주 지원 = 그 산업만의 클러스터·주정부 정책 (공통 정책은 세지 않음)
  const stateSupport = !!stateEntry && stateEntry.clusters.length + stateEntry.statePolicies.length > 0;
  const centralSupport = centralPolicies.length > 0;
  const anySupport = stateSupport || centralSupport;

  const stateReason = stateSupport
    ? `${stateName}주에 ${label} 클러스터·정책이 있어요 (${[...stateEntry!.clusters, ...stateEntry!.statePolicies][0]})`
    : `${stateName}주에서 ${label}만을 위한 클러스터·정책은 아직 확인되지 않았어요`;
  const centralReason = centralSupport
    ? `중앙정부가 ${label}에 지원 정책을 걸었어요 (${centralPolicies.map((p) => p.name).join(", ")})`
    : `중앙정부의 ${label} 보조금·세제 정책은 아직 확인되지 않았어요`;

  let type: DiagnosisType;
  const primary: string[] = [];
  const extra: string[] = [];

  if (industry?.emerging || (!anySupport && answers.demand === "no")) {
    // 1. 언젠가 볼 산업
    type = "someday";
    if (industry?.emerging) primary.push(`${label} 산업은 인도에서 아직 막 커지는 신흥 시장으로 분류돼 있어요`);
    if (!anySupport) primary.push(`${stateName}주와 중앙정부 모두 ${label} 지원책이 아직 없어요`);
    if (answers.demand === "no") primary.push(DEMAND_TEXT.no);
    extra.push(centralSupport ? centralReason : stateReason, TIMING_TEXT[answers.timing]);
  } else if (
    anySupport &&
    (answers.customer === "yes" || answers.demand === "yes") &&
    answers.localize === "none" &&
    answers.cert !== "need"
  ) {
    // 2. 잘 맞는 산업
    type = "fit";
    primary.push(stateSupport ? stateReason : centralReason);
    primary.push(
      answers.customer === "yes" ? "인도에 이미 진출한 고객사·거래처가 있어요" : DEMAND_TEXT.yes,
    );
    primary.push("인도에 맞게 제품을 거의 바꾸지 않아도 돼요");
    primary.push(answers.cert === "no" ? "따로 필요한 인도 인증·허가가 없어요" : "인증 부담이 크다고 답하지 않았어요");
    if (stateSupport && centralSupport) extra.push(centralReason);
  } else {
    // 3. 맞춰야 하는 산업
    type = "adapt";
    if (!anySupport) primary.push(`${stateName}주와 중앙정부의 ${label} 지원책이 아직 확인되지 않았어요`);
    if (answers.localize === "big") primary.push("인도에 맞게 제품을 크게 바꿔야 해요");
    if (answers.localize === "little") primary.push("인도에 맞게 제품을 조금 바꿔야 해요");
    if (answers.cert === "need") primary.push("인도 인증·허가가 필요해요");
    if (answers.customer === "no" && answers.demand !== "yes")
      primary.push("인도 고객사가 없고, 수요도 아직 확인되지 않았어요");
    if (answers.channel === "factory") primary.push("현지 공장·법인을 세워야 해요");
    if (anySupport) extra.push(stateSupport ? stateReason : centralReason);
    extra.push(DEMAND_TEXT[answers.demand]);
  }

  const reasons = [...primary];
  for (const r of extra) if (reasons.length < 2 && !reasons.includes(r)) reasons.push(r);

  return {
    type,
    reasons: reasons.slice(0, 4),
    stateSupport,
    centralSupport,
    stateEntry,
    commonEntry,
    centralPolicies,
    checks: buildChecks(answers, industry),
  };
}

function buildChecks(a: DiagnosisAnswers, industry?: DiagnosisIndustry): string[] {
  const out: string[] = [];
  if (a.cert === "need" || a.cert === "unsure")
    out.push(`인증·허가 확인${industry?.certs ? ` — ${industry.certs}` : ""}`);
  if (a.channel === "factory") out.push("공장 부지와 주정부 투자 인센티브(보조금·세제·전력 요금) 확인");
  if (a.channel === "online") out.push("온라인 플랫폼 입점 조건과 쿠리어 수출·통관 절차 확인");
  if (a.localize !== "none") out.push("현지화 범위 확인 — 채식·할랄, 더운 기후, 가격대에 맞춘 제품 조정");
  if (a.customer === "no") out.push("현지 바이어·파트너 찾기 (KOTRA 무역관 바이어 매칭)");
  if (a.demand !== "yes") out.push("인도 시장 수요 조사 (검색량·온라인 판매 순위·경쟁 제품 가격)");
  if (a.timing === "1y" && (a.cert !== "no" || a.channel === "factory"))
    out.push("1년 일정에 맞춰 인증·법인 설립에 걸리는 기간부터 확인");
  return out.slice(0, 5);
}
