import type { Criterion, CriterionId } from "@/lib/types";
import type { Evidence } from "@/lib/metrics";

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
          <p className="eyebrow">평가 기준</p>
          <h2 id="criteria-title">{stateName} 점수는 이렇게 나왔습니다</h2>
          <p className="cb-motto">
            <b>같은 통계</b>로 재고, <b>같은 공식</b>으로 점수 내고, <b>근거</b>를 보여 줍니다.
          </p>
        </div>
        <ol className="cb-steps">
          <li>
            <b>① 같은 통계</b>
            <span>조건마다 공식 통계 하나, 8개 주 모두 같은 연도</span>
          </li>
          <li>
            <b>② 같은 공식</b>
            <span>8개 주 중 최고 100점, 최저 {floor}점, 나머지는 비율대로</span>
          </li>
          <li>
            <b>③ 체크리스트</b>
            <span>숫자로 재기 어려운 인센티브는 같은 질문 6개</span>
          </li>
        </ol>
      </header>

      <p className="cb-formula">
        <span>계산 공식</span> {formula}
      </p>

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
                    점 · {total}개 주 중 {e.rank}위
                  </span>
                </p>
              </header>
              <span className="bar-track big" aria-hidden="true">
                <span className="bar-fill" style={{ width: `${e.score}%` }} />
              </span>
              <p className="cb-metric">{e.metric}</p>
              <p className="cb-value">{e.value}</p>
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
                <span>방법: {e.how}</span>
                {e.sourceUrls.map((u, i) => (
                  <a key={u} href={u} target="_blank" rel="noopener noreferrer">
                    원문 {i + 1} ↗
                  </a>
                ))}
                {e.portal && (
                  <a href={e.portal} target="_blank" rel="noopener noreferrer">
                    주 정부 투자 포털 ↗
                  </a>
                )}
                {e.flag && <em className="cb-flag">⚠ {e.flag}</em>}
              </footer>
            </article>
          );
        })}
      </div>
    </section>
  );
}
