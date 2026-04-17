import { useState } from 'react';
import styles from './SourceCard.module.css';

const PLATFORM_COLORS = {
  PubMed: 'badge-blue',
  OpenAlex: 'badge-teal',
};

export default function SourceCard({ source, index }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.index}>[{index}]</span>
        <span className={`badge ${PLATFORM_COLORS[source.platform] || 'badge-gray'} ${styles.platform}`}>
          {source.platform}
        </span>
        {source.year && <span className={styles.year}>{source.year}</span>}
      </div>

      <a
        className={styles.title}
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
        title={source.title}
      >
        {source.title}
      </a>

      {source.authors?.length > 0 && (
        <p className={styles.authors}>
          {source.authors.filter(Boolean).slice(0, 3).join(', ')}
          {source.authors.length > 3 && ' et al.'}
        </p>
      )}

      {source.snippet && (
        <div className={styles.snippetWrap}>
          <p className={styles.snippet}>
            {expanded ? source.snippet : `${source.snippet.slice(0, 130)}…`}
          </p>
          <button className={styles.expandBtn} onClick={() => setExpanded((v) => !v)}>
            {expanded ? 'Show less' : 'Read more'}
          </button>
        </div>
      )}

      <a
        className={styles.link}
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        View source
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" strokeLinecap="round"/>
        </svg>
      </a>
    </div>
  );
}