import { useState } from 'react';
import styles from './TrialCard.module.css';

const STATUS_MAP = {
  RECRUITING: { label: 'Recruiting', cls: 'badge-green' },
  ACTIVE_NOT_RECRUITING: { label: 'Active', cls: 'badge-blue' },
  COMPLETED: { label: 'Completed', cls: 'badge-gray' },
  NOT_YET_RECRUITING: { label: 'Upcoming', cls: 'badge-amber' },
  TERMINATED: { label: 'Terminated', cls: 'badge-red' },
  WITHDRAWN: { label: 'Withdrawn', cls: 'badge-red' },
  SUSPENDED: { label: 'Suspended', cls: 'badge-amber' },
};

export default function TrialCard({ trial }) {
  const [expanded, setExpanded] = useState(false);
  const status = STATUS_MAP[trial.status] || { label: trial.status || 'Unknown', cls: 'badge-gray' };
  const ctUrl = trial.nctId
    ? `https://clinicaltrials.gov/study/${trial.nctId}`
    : 'https://clinicaltrials.gov';

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={`badge ${status.cls}`}>
          <span className={styles.statusDot} />
          {status.label}
        </span>
        {trial.nctId && <span className={styles.nct}>{trial.nctId}</span>}
      </div>

      <p className={styles.title}>{trial.title}</p>

      <div className={styles.meta}>
        {trial.location && (
          <span className={styles.metaItem}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s-8-4.5-8-11.8A8 8 0 0112 2a8 8 0 018 8.2c0 7.3-8 11.8-8 11.8z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            {trial.location}
          </span>
        )}
        {trial.contact && (
          <span className={styles.metaItem}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z"/>
            </svg>
            {trial.contact}
          </span>
        )}
      </div>

      {trial.eligibility && (
        <div className={styles.eligibility}>
          <p className={styles.eligibilityText}>
            {expanded ? trial.eligibility : `${trial.eligibility.slice(0, 120)}…`}
          </p>
          <button className={styles.expandBtn} onClick={() => setExpanded((v) => !v)}>
            {expanded ? 'Show less' : 'Full eligibility'}
          </button>
        </div>
      )}

      <a
        className={styles.link}
        href={ctUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        View on ClinicalTrials.gov
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" strokeLinecap="round"/>
        </svg>
      </a>
    </div>
  );
}