// 맞춤 투자 리포트 — 서버와 화면이 주고받는 형태 (데이터 파일을 읽지 않으므로 화면에서도 import 가능)
import type { AskLink } from "./ask";

/** AI 묻기 대화에서 리포트 화면으로 넘기는 값 (sessionStorage) */
export const REPORT_SEED_KEY = "compass-report-seed";
export interface ReportSeed {
  topic: string;
  turns: { q: string; a: string }[];
}

/** 리포트 전에 묻는 세 단계 질문 */
export const REPORT_STEPS = [
  "이 중 어떤 것에 가장 관심이 가세요?",
  "그중에서 무엇이 더 궁금하세요?",
  "최종적으로 리포트에서 꼭 얻고 싶은 정보는 무엇인가요?",
] as const;

export type ReportOpinion = "긍정적" | "중립" | "신중";

export interface Report {
  title: string;
  sector: string;
  opinion: ReportOpinion;
  opinionReason: string;
  summary: string[];
  metrics: { label: string; value: string; basis: string }[];
  points: { title: string; body: string }[];
  risks: { title: string; body: string }[];
  states: { id: string; name: string; reason: string }[];
  companies: { name: string; role: string }[];
  checklist: string[];
  links: AskLink[];
}

export type ReportReply =
  | { kind: "step"; step: number; intro: string; question: string; options: string[] }
  | { kind: "report"; report: Report }
  | { kind: "refused"; message: string };
