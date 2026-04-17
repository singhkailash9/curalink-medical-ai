import { useState, useEffect } from 'react';
import styles from './ProModal.module.css';

const PLANS = [
  {
    id: 'pro',
    name: 'Pro',
    price: '$19',
    period: '/month',
    highlight: true,
    badge: 'Most popular',
    features: [
      'Unlimited research sessions',
      'Priority LLM processing',
      'Access to BioMistral & Meditron models',
      'Advanced clinical trial filters',
      'Export reports to PDF',
      'Patient profile memory',
      'Email digest of new studies',
    ],
  },
  {
    id: 'team',
    name: 'Team',
    price: '$49',
    period: '/month',
    highlight: false,
    badge: null,
    features: [
      'Everything in Pro',
      'Up to 5 team members',
      'Shared research workspaces',
      'API access',
      'Priority support',
      'Custom LLM fine-tuning',
      'HIPAA-compliant storage',
    ],
  },
];

export default function ProModal({ onClose }) {
  const [selected, setSelected] = useState('pro');
  const [clicked, setClicked] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleUpgrade = () => {
    setClicked(true);
    setTimeout(() => setClicked(false), 2500);
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Close */}
        <button className={styles.close} onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/>
          </svg>
        </button>

        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerIcon}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
          </div>
          <h2 className={styles.title}>Upgrade to Curalink Pro</h2>
          <p className={styles.sub}>Unlock the full power of AI-driven medical research</p>
        </div>

        {/* Plans */}
        <div className={styles.plans}>
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`${styles.plan} ${plan.highlight ? styles.planHighlight : ''} ${selected === plan.id ? styles.planSelected : ''}`}
              onClick={() => setSelected(plan.id)}
            >
              {plan.badge && (
                <span className={`badge badge-amber ${styles.planBadge}`}>{plan.badge}</span>
              )}
              <div className={styles.planHeader}>
                <span className={styles.planName}>{plan.name}</span>
                <div className={styles.planPrice}>
                  <span className={styles.price}>{plan.price}</span>
                  <span className={styles.period}>{plan.period}</span>
                </div>
              </div>
              <ul className={styles.features}>
                {plan.features.map((f) => (
                  <li key={f}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5">
                      <path d="M20 6L9 17l-5-5" strokeLinecap="round"/>
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className={styles.cta}>
          <button
            className={`btn btn-primary ${styles.ctaBtn}`}
            onClick={handleUpgrade}
          >
            {clicked ? (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M20 6L9 17l-5-5" strokeLinecap="round"/>
                </svg>
                Coming soon — we'll notify you!
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
                Upgrade to {PLANS.find((p) => p.id === selected)?.name}
              </>
            )}
          </button>
          <p className={styles.ctaNote}>
            Secure checkout · Cancel anytime · 7-day free trial
          </p>
        </div>
      </div>
    </div>
  );
}