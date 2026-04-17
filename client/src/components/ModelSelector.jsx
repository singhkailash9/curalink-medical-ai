import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import styles from './ModelSelector.module.css';

export default function ModelSelector({ models }) {
  const { user, updateModel } = useAuth();
  const [open, setOpen] = useState(false);
  const selected = models.find((m) => m.id === user?.selectedModel) || models[0];

  const pick = async (model) => {
    setOpen(false);
    await updateModel(model.id);
  };

  return (
    <div className={styles.wrap}>
      <p className={styles.label}>Model</p>
      <div className={styles.selector}>
        <button className={styles.trigger} onClick={() => setOpen((v) => !v)}>
          <span className={styles.dot} />
          <span className={styles.name}>{selected.label}</span>
          <span className={`badge badge-teal ${styles.badge}`}>{selected.badge}</span>
          <svg className={`${styles.chevron} ${open ? styles.open : ''}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 9l6 6 6-6" strokeLinecap="round"/>
          </svg>
        </button>

        {open && (
          <div className={styles.dropdown}>
            <p className={styles.dropLabel}>Select model — UI only, demo</p>
            {models.map((m) => (
              <button
                key={m.id}
                className={`${styles.option} ${m.id === selected.id ? styles.optionActive : ''}`}
                onClick={() => pick(m)}
              >
                <span className={styles.optionName}>{m.label}</span>
                <span className={`badge badge-gray`}>{m.badge}</span>
                {m.id === selected.id && (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5">
                    <path d="M20 6L9 17l-5-5" strokeLinecap="round"/>
                  </svg>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}