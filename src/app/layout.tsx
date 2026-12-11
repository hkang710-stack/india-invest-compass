import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "인도 주별 투자 나침반",
  description: "진출 산업과 조건으로 인도 8개 주의 투자 환경을 비교하고 추천합니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>
        <div className="tricolor" aria-hidden="true" />
        <nav className="topnav">
          <Link href="/" className="brand">
            인도 투자 나침반
          </Link>
          <span>
            <Link href="/">지도</Link>
            <Link href="/recommend">주 추천</Link>
            <Link href="/compare">주 비교</Link>
          </span>
        </nav>
        {children}
      </body>
    </html>
  );
}
