export type IndustryId = "auto" | "electronics" | "chemical" | "textile" | "it" | "finance";
export type CriterionId = "port" | "korean" | "us" | "incentive" | "laborCost" | "finance";
/** states.json에 직접 적는 조건 (korean·us는 거점 데이터에서 계산) */
export type ManualCriterionId = Exclude<CriterionId, "korean" | "us">;
/** 거점 기업의 국적 */
export type SiteOrigin = "kr" | "us";

export interface Industry {
  id: IndustryId;
  label: string;
  suggested: CriterionId[];
}

export interface Criterion {
  id: CriterionId;
  label: string;
  description: string;
}

export interface StateProfile {
  id: string;
  nameKo: string;
  nameEn: string;
  capital: string;
  region: string;
  type: string;
  summary: string;
  industryFit: Record<IndustryId, number>;
  /** 정성 메모 (점수 계산에는 쓰지 않음) */
  basis: Record<ManualCriterionId, string>;
}

export interface KoreanSite {
  company: string;
  site: string;
  product: string;
  status: string;
  /** 도시·산업단지 단위 근사 좌표 */
  lat: number;
  lng: number;
}

export interface DataMeta {
  version: string;
  updatedAt: string;
  status: string;
  note: string;
}

export interface CompassData {
  meta: DataMeta;
  states: StateProfile[];
  industries: Industry[];
  criteria: Criterion[];
  industryWeight: number;
  koreanStatusWeights: Record<string, number>;
  koreanSites: Record<string, KoreanSite[]>;
  koreanSitesSource: string;
  usSites: Record<string, KoreanSite[]>;
  usSitesSource: string;
}

export interface ScoreBreakdown {
  id: "industry" | CriterionId;
  label: string;
  score: number;
  basis: string;
  /** 마우스를 올렸을 때 보이는 근거 한 줄 */
  hint?: string;
}

export interface RankedState {
  state: StateProfile;
  rank: number;
  total: number;
  industryFit: number;
  breakdown: ScoreBreakdown[];
  sites: KoreanSite[];
  usSites: KoreanSite[];
}

/** 전국 지도에 찍는 기업 거점 하나 */
export interface MapPin {
  x: number;
  y: number;
  origin: SiteOrigin;
  company: string;
  site: string;
  status: string;
  stateId: string;
  stateKo: string;
}

/** 지도·검색에 쓰는 주 요약 정보 */
export interface StateCard {
  id: string;
  nameKo: string;
  nameEn: string;
  capital: string;
  region: string;
  type: string;
  summary: string;
  koreanScore: number;
  siteCount: number;
  usScore: number;
  usSiteCount: number;
  usCompanies: string[];
  topIndustries: string[];
  companies: string[];
  newsCount: number;
}
