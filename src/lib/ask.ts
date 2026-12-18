import centralPoliciesJson from "@data/central-policies.json";
import { loadCompassData } from "./data";
import { computeEvidence } from "./metrics";

/** AI 묻기에서 서버와 화면이 주고받는 형태 */
export interface AskLink {
  label: string;
  href: string;
}
export interface AskFollowUp {
  question: string;
  options: string[];
}
/** 지난 대화 한 번 (꼬리 질문까지 포함) */
export interface AskTurn {
  q: string;
  a: string;
  followUp?: string;
}
export interface AskReply {
  refused: boolean;
  answer: string;
  followUp?: AskFollowUp;
  links?: AskLink[];
  /** 마지막(정리) 답에서만: 맞춤 투자 리포트로 이어 갈 주제 */
  reportTopic?: string;
}

/** 사이트 자료를 AI가 읽을 짧은 글로 정리 (8개 주 점수·순위·한국 기업) */
export function siteFacts(): string {
  const data = loadCompassData();
  const evidence = computeEvidence(data);
  const states = data.states
    .map((s) => {
      const scores = data.criteria
        .map((c) => {
          const e = evidence[s.id][c.id];
          return `${c.label} ${e.rank}위(${e.value}, ${e.year}${e.flag ? `, ${e.flag}` : ""})`;
        })
        .join(", ");
      const fit = data.industries.map((i) => `${i.label} ${s.industryFit[i.id]}`).join(", ");
      const companies = (data.koreanSites[s.id] ?? [])
        .slice(0, 10)
        .map((k) => `${k.company} ${k.site}(${k.status})`)
        .join(", ");
      return `[${s.id}] ${s.nameKo} (주도 ${s.capital}) — ${s.summary}\n- 8개 주 중 순위: ${scores}\n- 산업 적합도(100점, 정성 평가): ${fit}\n- 한국 기업: ${companies || "없음"}`;
    })
    .join("\n\n");
  // 산업별로 먼저 확인할 인증과 중앙정부 정책
  const industries = centralPoliciesJson.industries
    .map((i) => {
      const policies = centralPoliciesJson.policies.filter((p) => p.industries.includes(i.id)).map((p) => `${p.name}(${p.summary})`);
      return `- ${i.label}: 먼저 확인할 인증·규제 ${i.certs}${policies.length ? ` / 중앙정부 정책 ${policies.join(", ")}` : ""}`;
    })
    .join("\n");
  return `${states}\n\n[산업별 인증·정책]\n${industries}`;
}

/** AI가 고른 링크 키를 실제 주소로 바꿈. 목록에 없는 값은 버립니다. */
export function resolveLinks(keys: unknown): AskLink[] {
  if (!Array.isArray(keys)) return [];
  const names = new Map(loadCompassData().states.map((s) => [s.id, s.nameKo]));
  const out = new Map<string, AskLink>();
  for (const key of keys) {
    if (typeof key !== "string") continue;
    const [kind, a = "", b = ""] = key.split(":");
    const add = (label: string, href: string) => out.set(href, { label, href });
    if (kind === "recommend") add("내 조건으로 주 추천받기", "/recommend");
    else if (kind === "state" && names.has(a)) add(`${names.get(a)} 자세히 보기`, `/states/${a}`);
    else if (kind === "diagnosis" && names.has(a)) add(`${names.get(a)}에서 내 산업 진단하기`, `/states/${a}#diagnosis`);
    else if (kind === "compare" && a !== b && names.has(a) && names.has(b))
      add(`${names.get(a)} vs ${names.get(b)} 비교`, `/compare?a=${a}&b=${b}`);
  }
  return [...out.values()].slice(0, 2);
}
