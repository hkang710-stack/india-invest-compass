"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AskReply } from "@/lib/ask";
import { REPORT_SEED_KEY, type ReportSeed } from "@/lib/report";

/** 질문 하나와 그 답 (답을 기다리는 중이면 reply·error 없음) */
export interface ThreadTurn {
  q: string;
  reply?: AskReply;
  error?: string;
}

/** 질문이 거절됐을 때 대신 눌러 볼 만한 질문 */
const STARTERS = ["한국 기업이 가장 많은 주는?", "인건비가 낮은 주는 어디야?", "처음 진출하면 뭐부터 확인해?"];

export default function AskThread({
  turns,
  onAsk,
  onClose,
}: {
  turns: ThreadTurn[];
  onAsk: (q: string) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [skipReport, setSkipReport] = useState(false);
  const router = useRouter();
  const last = turns[turns.length - 1];
  const followUp = last.reply?.followUp;
  const options = last.reply?.refused ? STARTERS : (followUp?.options ?? []);
  const send = (q: string) => {
    setText("");
    onAsk(q);
  };
  const reportTopic = last.reply?.reportTopic;
  /** 지금까지의 대화를 넘기고 리포트 채팅 화면으로 이동 */
  const openReport = (topic: string) => {
    const seed: ReportSeed = {
      topic,
      turns: turns.filter((t) => t.reply && !t.reply.refused).map((t) => ({ q: t.q, a: t.reply!.answer })),
    };
    try {
      sessionStorage.setItem(REPORT_SEED_KEY, JSON.stringify(seed));
    } catch {}
    router.push("/report");
  };

  return (
    <section className="ai-answer" aria-live="polite">
      <button type="button" className="gsearch-clear" aria-label="닫기" onClick={onClose}>×</button>
      {turns.map((t, i) => (
        <div key={i} className="ai-turn">
          <div className="ai-q">
            <b>{i === 0 ? "Q." : "↳"}</b> {t.q}
          </div>
          {t.error ? (
            <p className="ai-muted">{t.error}</p>
          ) : !t.reply ? (
            <p className="ai-muted">답변을 정리하는 중…</p>
          ) : (
            <p className={t.reply.refused ? "ai-muted" : undefined}>{t.reply.answer}</p>
          )}
          {t === last && !!t.reply?.links?.length && (
            <div className="ai-links">
              {t.reply.links.map((l) => (
                <Link key={l.href} href={l.href}>{l.label} →</Link>
              ))}
            </div>
          )}
          {/* 지나간 꼬리 질문은 다음 대답 위에 그대로 남겨 둡니다 */}
          {i < turns.length - 1 && t.reply?.followUp && <p className="ai-muted ai-past">{t.reply.followUp.question}</p>}
        </div>
      ))}

      {last.error && (
        <div className="ai-options">
          <button type="button" onClick={() => send(last.q)}>다시 시도</button>
        </div>
      )}

      {(followUp || last.reply?.refused) && (
        <div className="ai-follow">
          <p>{followUp?.question ?? "이런 질문은 어떠세요?"}</p>
          <div className="ai-options">
            {options.map((o) => (
              <button key={o} type="button" onClick={() => send(o)}>{o}</button>
            ))}
          </div>
          {followUp && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (text.trim()) send(text.trim());
              }}
            >
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={300}
                placeholder="직접 답하기"
                aria-label="꼬리 질문에 직접 답하기"
                autoComplete="off"
              />
              <button type="submit" disabled={!text.trim()}>보내기</button>
            </form>
          )}
        </div>
      )}
      {reportTopic && !skipReport && (
        <div className="ai-follow ai-report-offer">
          <p>‘{reportTopic}’ 투자 리포트를 정리해 볼까요?</p>
          <span className="ai-muted">세 가지만 고르면 증권사 리포트 형식으로 정리해 드려요.</span>
          <div className="ai-options">
            <button type="button" className="primary" onClick={() => openReport(reportTopic)}>네, 정리해 주세요</button>
            <button type="button" onClick={() => setSkipReport(true)}>괜찮아요</button>
          </div>
        </div>
      )}
      {last.reply && !last.reply.refused && <small>AI 답변 · 수치는 원문으로 확인하세요</small>}
    </section>
  );
}
