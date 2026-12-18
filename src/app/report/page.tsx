import type { Metadata } from "next";
import ReportChat from "@/components/ReportChat";
import centralPoliciesJson from "@data/central-policies.json";

export const metadata: Metadata = { title: "맞춤 투자 리포트 · 인도 주별 투자 나침반" };

export default function ReportPage() {
  // AI 묻기를 거치지 않고 들어오면 산업부터 고릅니다
  const industries = centralPoliciesJson.industries.map((i) => `인도 ${i.label} 산업`);
  return (
    <main className="page report-page">
      <ReportChat industries={industries} />
    </main>
  );
}
