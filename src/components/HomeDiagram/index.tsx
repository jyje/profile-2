import type {ReactNode} from 'react';
import styles from './styles.module.css';

type Props = {
  blogCount: number;
  wikiCount: number;
  tagCount: number;
  locale: string;
};

export default function HomeDiagram({blogCount, wikiCount, tagCount, locale}: Props): ReactNode {
  const statsLabel = locale === 'ko'
    ? `블로그 글 ${blogCount}편, 위키 문서 ${wikiCount}편, 공용 태그 ${tagCount}개`
    : `${blogCount} blog posts, ${wikiCount} wiki pages, ${tagCount} shared tags`;

  return (
    <aside className={styles.card} aria-label={statsLabel}>
      <div className={styles.canvas}>
        <svg
          className={styles.svg}
          viewBox="0 0 380 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Cluster boundary */}
          <rect x="18" y="20" width="214" height="160" rx="10" className={styles.frame} />
          <text x="32" y="39" className={styles.label}>k8s-cluster</text>

          {/* Worker node cards */}
          <g className={styles.nodeBox}>
            <rect x="34" y="52" width="44" height="44" rx="6" />
            <rect x="86" y="52" width="44" height="44" rx="6" />
            <rect x="34" y="106" width="44" height="44" rx="6" />
            <rect x="86" y="106" width="44" height="44" rx="6" />
          </g>

          {/* Pod squares inside nodes */}
          <g className={styles.podAccent}>
            <rect x="43" y="61" width="11" height="11" rx="2" />
            <rect x="58" y="61" width="11" height="11" rx="2" />
            <rect x="43" y="76" width="11" height="11" rx="2" />
            <rect x="58" y="76" width="11" height="11" rx="2" />

            <rect x="95" y="61" width="11" height="11" rx="2" />
            <rect x="110" y="61" width="11" height="11" rx="2" />
            <rect x="95" y="76" width="11" height="11" rx="2" />
            <rect x="110" y="76" width="11" height="11" rx="2" />

            <rect x="43" y="115" width="11" height="11" rx="2" />
            <rect x="58" y="115" width="11" height="11" rx="2" />
            <rect x="43" y="130" width="11" height="11" rx="2" />
            <rect x="58" y="130" width="11" height="11" rx="2" />

            <rect x="95" y="115" width="11" height="11" rx="2" />
            <rect x="110" y="115" width="11" height="11" rx="2" />
            <rect x="95" y="130" width="11" height="11" rx="2" />
            <rect x="110" y="130" width="11" height="11" rx="2" />
          </g>
          <text x="82" y="167" textAnchor="middle" className={styles.labelMuted}>nodes</text>

          {/* Connector lines from nodes to API server */}
          <path d="M130 74 H144 V100 H154" className={styles.edge} />
          <path d="M130 128 H144 V100" className={styles.edge} />

          {/* Control-plane box */}
          <rect x="154" y="84" width="66" height="32" rx="6" className={styles.controlBox} />
          <text x="187" y="104" textAnchor="middle" className={styles.labelInk}>API server</text>
          <text x="187" y="131" textAnchor="middle" className={styles.labelMuted}>control-plane</text>

          {/* Bridge edge to knowledge graph */}
          <path d="M220 100 H264" className={styles.edgeAccent} />
          <polygon points="264,96 271,100 264,104" className={styles.arrowHead} />

          {/* Knowledge graph */}
          <g className={styles.graphEdge}>
            <line x1="312" y1="100" x2="288" y2="68" />
            <line x1="312" y1="100" x2="342" y2="66" />
            <line x1="312" y1="100" x2="354" y2="104" />
            <line x1="312" y1="100" x2="338" y2="138" />
            <line x1="312" y1="100" x2="286" y2="132" />
            <line x1="288" y1="68" x2="342" y2="66" />
            <line x1="342" y1="66" x2="354" y2="104" />
          </g>
          <circle cx="312" cy="100" r="8" className={styles.nodeHub} />
          <circle cx="288" cy="68" r="5" className={styles.nodeInk} />
          <circle cx="342" cy="66" r="6" className={styles.nodeAccent} />
          <circle cx="354" cy="104" r="5" className={styles.nodeMuted} />
          <circle cx="338" cy="138" r="5" className={styles.nodeInk} />
          <circle cx="286" cy="132" r="6" className={styles.nodeAccent} />
          <text x="316" y="167" textAnchor="middle" className={styles.labelMuted}>knowledge graph</text>
        </svg>
      </div>
      <dl className={styles.stats}>
        <div className={styles.statItem}>
          <dt className={styles.statLabel}>POSTS</dt>
          <dd className={styles.statValue}>{blogCount}</dd>
        </div>
        <span className={styles.statDot} aria-hidden="true">·</span>
        <div className={styles.statItem}>
          <dt className={styles.statLabel}>WIKI</dt>
          <dd className={styles.statValue}>{wikiCount}</dd>
        </div>
        <span className={styles.statDot} aria-hidden="true">·</span>
        <div className={styles.statItem}>
          <dt className={styles.statLabel}>TAGS</dt>
          <dd className={styles.statValue}>{tagCount}</dd>
        </div>
      </dl>
    </aside>
  );
}
