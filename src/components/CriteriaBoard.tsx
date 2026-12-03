import type { Criterion, CriterionId } from "@/lib/types";
import type { Evidence } from "@/lib/metrics";
import Fold from "./Fold";

interface Props {
  stateName: string;
  criteria: Criterion[];
  evidence: Record<CriterionId, Evidence>;
  formula: string;
  floor: number;
  total: number;
}

/** 주 상세 페이지 위쪽: 조건별 점수를 "무슨 통계, 어떤 공식"과 함께 크게 보여 줍니다 */
export default function CriteriaBoard({ stateName, criteria, evidence, formula, floor, total }: Props) {
  return (
    <section className="card criteria-board" aria-labelledby="criteria-title">
      <header className="cb-head">
        <div>
          <p className="eyebrow">투자 환경</p>
          <h2 id="criteria-title">{stateName} 항목별 평가</h2>
          <p className="muted">
            {total}개 주 공식 통계 기준 · {floor}~100점
          </p>
        </div>
      </header>

      <Fold label="점수 산출 방식" className="cb-how">
        <p className="cb-formula">{formula}</p>
      </Fold>

      <div className="cb-grid">
        {criteria.map((c) => {
          const e = evidence[c.id];
          return (
            <article key={c.id} className={c.id === "incentive" ? "cb-item wide" : "cb-item"}>
              <header>
                <h3>{c.label}</h3>
                <p className="cb-score">
                  <strong>{e.score}</strong>
                  <span>
                    점 · {e.rank}위/{total}
                  </span>
                </p>
              </header>
              <span className="bar-track big" aria-hidden="true">
                <span className="bar-fill" style={{ width: `${e.score}%` }} />
              </span>
              <p className="cb-metric">{e.metric}</p>
              <p className="cb-value">{e.value}</p>
              {e.flag && <em className="cb-flag">⚠ {e.flag}</em>}

              <Fold label={e.checklist ? "체크리스트·근거 보기" : "근거 보기"}>
              <p className="cb-detail">{e.detail}</p>

              {e.checklist && (
                <ul className="cb-check">
                  {e.checklist.map((r) => (
                    <li key={r.id} className={r.yes ? "yes" : "no"}>
                      <span className="mark" aria-label={r.yes ? "예" : "아니오"}>
                        {r.yes ? "✓" : "✕"}
                      </span>
                      <span>
                        {r.label}
                        <small>{r.doc}</small>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <footer className="cb-source">
                <span>
                  출처: {e.source} ({e.year})
                </span>
                <span>산출: {e.how}</span>
                {e.sourceUrls.map((u, i) => (
                  <a key={u} href={u} target="_blank" rel="noopener noreferrer">
                    자료 {i + 1} ↗
                  </a>
                ))}
                {e.portal && (
                  <a href={e.portal} target="_blank" rel="noopener noreferrer">
                    주 정부 투자 포털 ↗
                  </a>
                )}
              </footer>
              </Fold>
            </article>
          );
        })}
      </div>
    </section>
  );
}
