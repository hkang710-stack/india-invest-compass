import Fold from "@/components/Fold";
import KotraNews from "@/components/KotraNews";
import MapExplorer from "@/components/MapExplorer";
import { loadCompassData } from "@/lib/data";
import { buildMapData } from "@/lib/geo";
import { loadIssues } from "@/lib/issues";
import { loadKotra } from "@/lib/kotra";
import { newsCounts } from "@/lib/news";
import { buildMapPins, buildStateCards } from "@/lib/scoring";

export default function Home() {
  const data = loadCompassData();

  return (
    <main className="page home">
      <header className="hero compact">
        <div className="hero-row">
          <h1>인도 투자 지도</h1>
          <a
            className="blog-link"
            href="https://brunch.co.kr/@haegang710"
            target="_blank"
            rel="noopener noreferrer"
          >
            더 많은 인사이트는 개발자 블로그에서
            <span aria-hidden="true">↗</span>
          </a>
        </div>
        <p className="lead">주를 클릭하면 상세 정보로 이동합니다.</p>
      </header>

      <MapExplorer
        map={buildMapData()}
        cards={buildStateCards(data, newsCounts())}
        issues={loadIssues()}
        pins={buildMapPins(data)}
      />

      <KotraNews store={loadKotra()} first={8} />

      <footer className="foot">
        <Fold label={`데이터 기준 · ${data.meta.updatedAt}`}>
          <p>
            <b>데이터 상태: {data.meta.status}</b> (v{data.meta.version})
          </p>
          <p>한국 기업 거점: {data.koreanSitesSource}</p>
          <p>미국 기업 거점: {data.usSitesSource}</p>
        </Fold>
      </footer>
    </main>
  );
}
