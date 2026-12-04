"use client";

import Link from "next/link";
import { useState } from "react";
import Fold from "./Fold";
import Stickman from "./stickman/Stickman";
import {
  diagnose,
  type CentralPolicy,
  type DiagnosisAnswers,
  type DiagnosisIndustry,
  type DiagnosisType,
  type Source,
  type StateIndustryData,
} from "@/lib/diagnosis";

type Key = keyof DiagnosisAnswers;
interface Question {
  key: Key;
  title: string;
  hint?: string;
  options: { value: string; label: string }[];
}

const TYPE_INFO: Record<DiagnosisType, { badge: string; title: (s: string) => string; line: string }> = {
  fit: {
    badge: "잘 맞는 산업",
    title: (s) => `당신의 산업은 ${s}주와 잘 맞는 기업입니다`,
    line: "지원책과 수요가 있고, 제품을 크게 바꾸지 않아도 바로 시작할 수 있어요.",
  },
  adapt: {
    badge: "맞춰야 하는 산업",
    title: (s) => `당신의 산업은 ${s}주에 맞추려고 노력해야 하는 기업입니다`,
    line: "기회는 있지만 제품·인증·현지 거점 중 준비해야 할 부분이 있어요.",
  },
  someday: {
    badge: "언젠가 볼 산업",
    title: (s) => `당신의 산업은 ${s}주에서 지금보다 언젠가를 준비할 기업입니다`,
    line: "아직 시장이나 지원책이 무르익지 않았어요. 흐름을 지켜보며 준비하세요.",
  },
};

function buildQuestions(industries: DiagnosisIndustry[]): Question[] {
  return [
    { key: "industry", title: "어떤 산업인가요?", options: industries.map((i) => ({ value: i.id, label: i.label })) },
    {
      key: "demand",
      title: "이 제품이나 서비스를 인도 소비자·기업이 이미 찾고 있나요?",
      options: [
        { value: "yes", label: "그렇다" },
        { value: "no", label: "아니다" },
        { value: "unsure", label: "잘 모르겠다" },
      ],
    },
    {
      key: "customer",
      title: "인도에 이미 진출한 고객사나 거래처가 있나요?",
      options: [
        { value: "yes", label: "있다" },
        { value: "no", label: "없다" },
      ],
    },
    {
      key: "channel",
      title: "어떻게 팔 계획인가요?",
      options: [
        { value: "online", label: "온라인 플랫폼·수출로 시작" },
        { value: "factory", label: "현지 공장·법인이 필요" },
      ],
    },
    {
      key: "localize",
      title: "인도에 맞게 제품을 바꿔야 하나요?",
      hint: "채식·할랄·더운 기후·낮은 가격대 등",
      options: [
        { value: "big", label: "크게 바꿔야 한다" },
        { value: "little", label: "조금" },
        { value: "none", label: "거의 없다" },
      ],
    },
    {
      key: "cert",
      title: "인도 인증이나 허가가 필요한가요?",
      hint: "BIS·CDSCO·검역·무선기기 승인 등",
      options: [
        { value: "need", label: "필요하다" },
        { value: "no", label: "필요 없다" },
        { value: "unsure", label: "잘 모르겠다" },
      ],
    },
    {
      key: "timing",
      title: "진출 시점은 언제쯤인가요?",
      options: [
        { value: "1y", label: "1년 안" },
        { value: "3y", label: "3년 안" },
        { value: "exploring", label: "아직 탐색 중" },
      ],
    },
  ];
}

const isPortal = (s: Source) => s.label.includes("투자 포털");
const isKorean = (s: Source) => s.label.startsWith("한국 기업");

/** 항목 종류에 맞는 출처만 고르기 (클러스터 ↔ 조사 자료, 정책 ↔ 투자 포털, 한국 사례 ↔ 진출 현황) */
function pick(sources: Source[], kind: "cluster" | "policy" | "case"): Source[] {
  const by =
    kind === "policy"
      ? sources.filter((s) => isPortal(s))
      : kind === "case"
        ? sources.filter((s) => isKorean(s))
        : sources.filter((s) => !isPortal(s) && !isKorean(s));
  return by.length ? by : sources.filter((s) => !isKorean(s));
}

function Sources({ sources }: { sources: Source[] }) {
  if (!sources.length) return <span className="dx-src pending">출처 확인 필요</span>;
  return (
    <>
      {sources.map((s) =>
        s.url ? (
          <a key={s.label} className="dx-src" href={s.url} target="_blank" rel="noopener noreferrer">
            출처: {s.label} ↗
          </a>
        ) : (
          <span key={s.label} className="dx-src plain">
            출처: {s.label}
          </span>
        ),
      )}
    </>
  );
}

export default function IndustryDiagnosis({
  stateId,
  stateName,
  stateData,
  industries,
  policies,
  compareHref,
}: {
  stateId: string;
  stateName: string;
  stateData: StateIndustryData | undefined;
  industries: DiagnosisIndustry[];
  policies: CentralPolicy[];
  compareHref: string;
}) {
  const questions = buildQuestions(industries);
  const total = questions.length;
  const [step, setStep] = useState(-1); // -1 시작, 0..total-1 질문, total 결과
  const [answers, setAnswers] = useState<Partial<DiagnosisAnswers>>({});

  const choose = (key: Key, value: string) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    setStep((s) => s + 1);
  };
  const restart = () => {
    setAnswers({});
    setStep(-1);
  };

  if (step < 0) {
    return (
      <section className="card dx">
        <h2 className="section-title">내 산업 진단하기</h2>
        <p className="dx-lead">
          질문에 답하면 {stateName}주와 내 산업의 궁합을 알려 드려요.
        </p>
        <p className="muted dx-meta">질문 {total}개 · 1분</p>
        <button type="button" className="cta dx-start" onClick={() => setStep(0)}>
          진단 시작하기
        </button>
      </section>
    );
  }

  if (step < total) {
    const q = questions[step];
    const current = answers[q.key];
    return (
      <section className="card dx" aria-live="polite">
        <div className="dx-progress">
          <span>
            {step + 1}/{total}
          </span>
          <div className="dx-track" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1}>
            <div className="dx-fill" style={{ width: `${((step + 1) / total) * 100}%` }} />
          </div>
        </div>
        <h3 className="dx-q">
          Q{step + 1}. {q.title}
        </h3>
        {q.hint && <p className="muted dx-hint">{q.hint}</p>}
        <div className={`dx-options${q.options.length > 4 ? " many" : ""}`}>
          {q.options.map((o) => (
            <button
              key={o.value}
              type="button"
              className={`dx-opt${current === o.value ? " on" : ""}`}
              onClick={() => choose(q.key, o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>
        <div className="dx-nav">
          <button type="button" className="dx-back" onClick={() => setStep((s) => s - 1)}>
            ← 이전
          </button>
        </div>
      </section>
    );
  }

  const result = diagnose(answers as DiagnosisAnswers, stateName, stateData, industries, policies);
  const info = TYPE_INFO[result.type];
  const industryLabel = industries.find((i) => i.id === answers.industry)?.label ?? "";
  const se = result.stateEntry;
  const ce = result.commonEntry;
  const charactersHref = `/characters?${new URLSearchParams({ from: stateId, ...(answers as Record<string, string>) })}`;

  return (
    <section className="card dx dx-result">
      <p className="dx-for muted">
        {stateName}주 · {industryLabel}
      </p>
      <div className="stk-hero">
        <Stickman
          verdict={result.type}
          industry={answers.industry}
          size={200}
          className="stk-pop"
          label={`진출러: ${info.badge}, ${industryLabel}`}
        />
        <p className="stk-cap">{stateName}주에서 당신의 사업은 이런 모습이에요</p>
      </div>
      <span className={`dx-badge ${result.type}`}>{info.badge}</span>
      <h2 className="dx-title">{info.title(stateName)}</h2>
      <p className="dx-line">{info.line}</p>

      <div className="dx-block">
        <h3>이렇게 판정한 이유</h3>
        <ul className="dx-list">
          {result.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </div>

      <Fold className="dx-block" label={`${stateName}주는 이런 곳입니다`}>
        {se && se.clusters.length + se.statePolicies.length > 0 ? (
          <ul className="dx-list">
            {se.clusters.map((c) => (
              <li key={c}>
                <span className="dx-kind">클러스터</span> {c} <Sources sources={pick(se.sources, "cluster")} />
              </li>
            ))}
            {se.statePolicies.map((p) => (
              <li key={p}>
                <span className="dx-kind">주정부 정책</span> {p} <Sources sources={pick(se.sources, "policy")} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="dx-empty">{stateName}주의 이 산업 자료는 아직 조사 중이에요.</p>
        )}
        {ce && ce.clusters.length + ce.statePolicies.length > 0 && (
          <ul className="dx-list">
            {ce.clusters.map((c) => (
              <li key={c}>
                <span className="dx-kind">주 전체 거점</span> {c} <Sources sources={pick(ce.sources, "cluster")} />
              </li>
            ))}
            {ce.statePolicies.map((p) => (
              <li key={p}>
                <span className="dx-kind">주 전체 정책</span> {p} <Sources sources={pick(ce.sources, "policy")} />
              </li>
            ))}
          </ul>
        )}
      </Fold>

      <Fold className="dx-block" label="중앙정부 정책">
        {result.centralPolicies.length ? (
          <ul className="dx-list">
            {result.centralPolicies.map((p) => (
              <li key={p.id}>
                <b>{p.name}</b> — {p.summary}{" "}
                <Sources sources={p.source ? [{ label: "바로가기", url: p.source }] : []} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="dx-empty">이 산업에 걸린 중앙정부 정책은 아직 정리되지 않았어요.</p>
        )}
      </Fold>

      {se && se.koreanCases.length > 0 && (
        <Fold className="dx-block" label="비슷한 한국 기업 사례">
          <ul className="dx-list">
            {se.koreanCases.map((k) => (
              <li key={k}>
                {k} <Sources sources={pick(se.sources, "case")} />
              </li>
            ))}
          </ul>
        </Fold>
      )}

      {result.checks.length > 0 && (
        <div className="dx-block">
          <h3>먼저 확인할 것</h3>
          <ol className="dx-list dx-checks">
            {result.checks.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ol>
        </div>
      )}

      <p className="dx-note">참고용 진단이며, 실제 진출 전에는 KOTRA 등 전문기관과 상담하세요.</p>

      <div className="dx-actions">
        <Link href={charactersHref} className="cta">
          캐릭터로 다른 주 비교하기
        </Link>
        <Link href={compareHref} className="cta">
          다른 주와 비교해보시겠어요?
        </Link>
        <button type="button" className="dx-retry" onClick={restart}>
          다시 진단하기
        </button>
      </div>
    </section>
  );
}
