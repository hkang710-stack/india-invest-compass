"use client";

import Link from "next/link";
import type { Report } from "@/lib/report";

const OPINION_CLASS = { 긍정적: "pos", 중립: "neu", 신중: "neg" } as const;

/** 증권사 산업 분석 리포트 형식 */
export default function ReportView({
  report: r,
  picks,
  onRestart,
}: {
  report: Report;
  picks: string[];
  onRestart: () => void;
}) {
  const today = new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });

  return (
    <article className="rp">
      <div className="rp-bar">
        <span className="rp-house">INDIA COMPASS RESEARCH</span>
        <span>산업 분석 · {today}</span>
      </div>

      <header className="rp-head">
        <div>
          <span className="rp-sector">{r.sector}</span>
          <h2>{r.title}</h2>
          <div className="rp-tags">
            {picks.map((p) => (
              <span key={p}>#{p}</span>
            ))}
          </div>
        </div>
        <div className={`rp-opinion ${OPINION_CLASS[r.opinion]}`}>
          <small>산업 전망</small>
          <b>{r.opinion}</b>
        </div>
      </header>

      <div className="rp-grid">
        <div className="rp-main">
          <section>
            <h3>Investment Summary</h3>
            <ul className="rp-summary">
              {r.summary.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            {r.opinionReason && <p className="rp-reason"><b>전망 근거</b> {r.opinionReason}</p>}
          </section>

          {r.points.length > 0 && (
            <section>
              <h3>투자 포인트</h3>
              {r.points.map((p, i) => (
                <div key={i} className="rp-point">
                  <h4><span>{i + 1}</span>{p.title}</h4>
                  <p>{p.body}</p>
                </div>
              ))}
            </section>
          )}

          {r.risks.length > 0 && (
            <section>
              <h3>리스크 요인</h3>
              {r.risks.map((p, i) => (
                <div key={i} className="rp-point risk">
                  <h4><span>!</span>{p.title}</h4>
                  <p>{p.body}</p>
                </div>
              ))}
            </section>
          )}

          {r.checklist.length > 0 && (
            <section>
              <h3>다음에 확인할 것</h3>
              <ol className="rp-check">
                {r.checklist.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <aside className="rp-side">
          {r.metrics.length > 0 && (
            <section>
              <h3>핵심 지표</h3>
              <table className="rp-table">
                <tbody>
                  {r.metrics.map((m, i) => (
                    <tr key={i}>
                      <th>{m.label}</th>
                      <td>
                        {m.value}
                        {m.basis && <small className={m.basis.includes("확인 필요") ? "warn" : ""}>{m.basis}</small>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {r.states.length > 0 && (
            <section>
              <h3>주목할 주</h3>
              {r.states.map((s) => (
                <Link key={s.id} href={`/states/${s.id}`} className="rp-state">
                  <b>{s.name} →</b>
                  <span>{s.reason}</span>
                </Link>
              ))}
            </section>
          )}

          {r.companies.length > 0 && (
            <section>
              <h3>관련 기업</h3>
              <ul className="rp-companies">
                {r.companies.map((c, i) => (
                  <li key={i}>
                    <b>{c.name}</b>
                    <span>{c.role}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {r.links.length > 0 && (
        <div className="ai-links rp-links">
          {r.links.map((l) => (
            <Link key={l.href} href={l.href}>{l.label} →</Link>
          ))}
        </div>
      )}

      <footer className="rp-foot">
        <p>
          Compliance Notice · 이 리포트는 AI가 사이트 자료와 일반 지식으로 작성한 참고 자료이며 투자 권유가 아닙니다.
          수치와 기업 정보는 원문으로 확인하세요. 관련 기업은 종목 추천이 아닙니다.
        </p>
        <div className="rp-actions">
          <button type="button" onClick={() => window.print()}>PDF로 저장</button>
          <button type="button" onClick={onRestart}>다른 리포트 만들기</button>
          <Link href="/">지도로 돌아가기</Link>
        </div>
      </footer>
    </article>
  );
}
