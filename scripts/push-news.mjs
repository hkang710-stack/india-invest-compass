// 매일 수집한 뉴스 파일 두 개만 커밋하고 GitHub main에 푸시합니다 (푸시되면 Vercel이 자동 배포).
// 작업 중인 다른 파일이나 아직 푸시하지 않은 다른 커밋은 절대 함께 올리지 않습니다.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const FILES = ["data/news.json", "data/kotra-news.json"];
const git = (...args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    timeout: 120_000,
    // 예약 작업이 로그인 창을 기다리며 멈추지 않게 함
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never" },
  }).trim();
const stop = (msg) => {
  console.error(`푸시 안 함: ${msg}`);
  process.exit(1);
};

try {
  if (git("branch", "--show-current") !== "main") stop("현재 브랜치가 main이 아닙니다.");

  for (const f of FILES) {
    const { items } = JSON.parse(readFileSync(f, "utf8"));
    if (!Array.isArray(items) || items.length === 0) stop(`${f}에 뉴스가 없습니다.`);
  }

  if (git("status", "--porcelain", "--", ...FILES)) {
    const day = new Date().toLocaleDateString("sv-SE");
    git("commit", "-m", `chore(news): update daily news ${day}`, "--", ...FILES);
  }

  git("fetch", "origin", "main");
  if (git("rev-list", "HEAD..origin/main")) stop("GitHub에 이 PC에 없는 커밋이 있습니다. 먼저 git pull 이 필요합니다.");

  const ahead = git("rev-list", "origin/main..HEAD");
  if (!ahead) {
    console.log("새로 올릴 뉴스가 없습니다.");
    process.exit(0);
  }
  const touched = git("log", "--name-only", "--format=", "origin/main..HEAD").split("\n").filter(Boolean);
  const others = [...new Set(touched)].filter((f) => !FILES.includes(f));
  if (others.length) stop(`뉴스가 아닌 미푸시 커밋이 있습니다 (${others.join(", ")}).`);

  git("push", "origin", "main");
  console.log(`푸시 완료: ${git("rev-parse", "--short", "HEAD")}`);
} catch (e) {
  stop(String(e.stderr || e.message).trim());
}
