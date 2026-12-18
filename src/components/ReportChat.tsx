"use client";

import { useEffect, useRef, useState } from "react";
import Fold from "@/components/Fold";
import ReportView from "@/components/ReportView";
import { REPORT_SEED_KEY, REPORT_STEPS, type Report, type ReportReply, type ReportSeed } from "@/lib/report";

/** 화면에 쌓이는 말풍선 */
type Bubble =
  | { who: "ai"; text: string; muted?: boolean }
  | { who: "me"; text: string }
  | { who: "ask"; step: number; question: string; options: string[] };

export default function ReportChat({ industries }: { industries: string[] }) {
  const [ready, setReady] = useState(false);
  const [topic, setTopic] = useState("");
  const [turns, setTurns] = useState<ReportSeed["turns"]>([]);
  const [picks, setPicks] = useState<string[]>([]);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const reqId = useRef(0);

  const push = (...b: Bubble[]) => setBubbles((prev) => [...prev, ...b]);

  /** picks 까지 고른 상태로 다음 질문(또는 리포트)을 받아 옵니다 */
  const fetchNext = async (t: string, seedTurns: ReportSeed["turns"], nextPicks: string[]) => {
    const id = ++reqId.current;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: t, turns: seedTurns, picks: nextPicks }),
      });
      const data = (await res.json()) as ReportReply | { error: string };
      if (id !== reqId.current) return;
      if ("error" in data) {
        setError(data.error);
      } else if (data.kind === "refused") {
        push({ who: "ai", text: data.message, muted: true });
        // 받아들여지지 않은 답은 되돌립니다 (주제를 직접 적은 경우엔 주제부터 다시)
        if (nextPicks.length === 0) setTopic("");
        else setPicks(nextPicks.slice(0, -1));
        if (nextPicks.length > 0) {
          setBubbles((prev) => {
            const lastAsk = [...prev].reverse().find((b) => b.who === "ask");
            return lastAsk ? [...prev, lastAsk] : prev;
          });
        }
      } else if (data.kind === "step") {
        push(...(data.intro ? [{ who: "ai" as const, text: data.intro }] : []), {
          who: "ask",
          step: data.step,
          question: data.question,
          options: data.options,
        });
      } else {
        setReport(data.report);
      }
    } catch {
      if (id === reqId.current) setError("AI 응답을 받지 못했습니다.");
    }
    if (id === reqId.current) setLoading(false);
  };

  // AI 묻기에서 넘겨 준 대화(sessionStorage)를 읽고 첫 질문을 받습니다 — 브라우저에서만 읽을 수 있어 effect 에서 처리
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    let seed: ReportSeed | null = null;
    try {
      seed = JSON.parse(sessionStorage.getItem(REPORT_SEED_KEY) ?? "null");
    } catch {}
    if (seed?.topic) {
      setTopic(seed.topic);
      setTurns(seed.turns ?? []);
      setBubbles([
        { who: "ai", text: `좋아요. ‘${seed.topic}’ 리포트를 맞춤으로 정리하려고 세 가지만 여쭤볼게요.` },
      ]);
      fetchNext(seed.topic, seed.turns ?? [], []);
    } else {
      setBubbles([{ who: "ai", text: "어떤 산업의 투자 리포트를 볼까요? 고르거나 직접 적어 주세요." }]);
    }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: report ? "start" : "end" });
  }, [bubbles, loading, report]);

  const answer = (a: string) => {
    if (loading || report) return;
    setText("");
    push({ who: "me", text: a });
    if (!topic) {
      setTopic(a);
      push({ who: "ai", text: `‘${a}’ 리포트를 맞춤으로 정리하려고 세 가지만 여쭤볼게요.` });
      fetchNext(a, turns, []);
      return;
    }
    const next = [...picks, a];
    setPicks(next);
    fetchNext(topic, turns, next);
  };

  const restart = () => {
    reqId.current++;
    try {
      sessionStorage.removeItem(REPORT_SEED_KEY);
    } catch {}
    setTopic("");
    setTurns([]);
    setPicks([]);
    setReport(null);
    setError("");
    setLoading(false);
    setBubbles([{ who: "ai", text: "어떤 산업의 투자 리포트를 볼까요? 고르거나 직접 적어 주세요." }]);
  };

  const lastBubble = bubbles[bubbles.length - 1];
  const waitingTopic = ready && !topic && !loading;
  const currentAsk = !loading && !report && lastBubble?.who === "ask" ? lastBubble : null;
  const canType = !loading && !report && (waitingTopic || !!currentAsk);

  return (
    <div className="rc">
      <header className="rc-head">
        <div>
          <span className="eyebrow">맞춤 투자 리포트</span>
          <h1>{topic || "리포트 주제 고르기"}</h1>
        </div>
        {topic && (
          <ol className="rc-steps" aria-label="진행 단계">
            {REPORT_STEPS.map((_, i) => (
              <li key={i} className={picks.length > i ? "done" : picks.length === i && !report ? "now" : ""}>
                {picks[i] ?? ["관심 키워드", "궁금한 점", "필요한 정보"][i]}
              </li>
            ))}
            <li className={report ? "done" : ""}>리포트</li>
          </ol>
        )}
      </header>

      {turns.length > 0 && (
        <Fold label={`이전 대화 ${turns.length}개`} className="rc-prev">
          {turns.map((t, i) => (
            <div key={i} className="rc-prev-turn">
              <b>Q. {t.q}</b>
              <p>{t.a}</p>
            </div>
          ))}
        </Fold>
      )}

      <div className="rc-thread" aria-live="polite">
        {bubbles.map((b, i) =>
          b.who === "me" ? (
            <div key={i} className="rc-msg me">{b.text}</div>
          ) : b.who === "ai" ? (
            <div key={i} className={`rc-msg ai${b.muted ? " muted" : ""}`}>{b.text}</div>
          ) : (
            <div key={i} className="rc-msg ai ask">
              <span className="rc-step">{b.step + 1} / {REPORT_STEPS.length}</span>
              <p>{b.question}</p>
              <div className="ai-options">
                {b.options.map((o) => (
                  <button key={o} type="button" disabled={b !== currentAsk} onClick={() => answer(o)}>
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ),
        )}
        {waitingTopic && (
          <div className="rc-msg ai ask">
            <div className="ai-options">
              {industries.map((o) => (
                <button key={o} type="button" onClick={() => answer(o)}>{o}</button>
              ))}
            </div>
          </div>
        )}
        {loading && (
          <div className="rc-msg ai muted rc-typing">
            {picks.length >= REPORT_STEPS.length ? "리포트를 작성하는 중… 20초 정도 걸려요" : "생각하는 중…"}
          </div>
        )}
        {error && (
          <div className="rc-msg ai muted">
            {error}{" "}
            <button type="button" className="rc-retry" onClick={() => fetchNext(topic, turns, picks)}>다시 시도</button>
          </div>
        )}
        <div ref={endRef} className="rc-end" />
        {report && <ReportView report={report} picks={picks} onRestart={restart} />}
      </div>

      {!report && (
        <form
          className="rc-input"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) answer(text.trim());
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={100}
            disabled={!canType}
            placeholder={canType ? "직접 적어도 돼요" : "잠시만요…"}
            aria-label="직접 답하기"
            autoComplete="off"
          />
          <button type="submit" disabled={!canType || !text.trim()}>보내기</button>
        </form>
      )}
    </div>
  );
}
