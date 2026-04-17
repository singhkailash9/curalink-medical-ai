import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ModelSelector from './ModelSelector';
import styles from './Sidebar.module.css';

const MODELS = [
  { id: 'mistral', label: 'Mistral 7B', badge: 'Fast' },
  { id: 'llama3', label: 'Llama 3 8B', badge: 'Balanced' },
  { id: 'biomistral', label: 'BioMistral', badge: 'Medical' },
  { id: 'meditron', label: 'Meditron 7B', badge: 'Clinical' },
];

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function Sidebar({ chats, activeChatId, onNew, onSelect, onDelete, onUpgrade, isOpen, onToggle }) {
  const { user, logout } = useAuth();
  const [deletingId, setDeletingId] = useState(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newCtx, setNewCtx] = useState({ disease: '', patientName: '', location: '' });
  const [creating, setCreating] = useState(false);

  const handleNew = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await onNew(newCtx);
      setNewCtx({ disease: '', patientName: '', location: '' });
      setShowNewForm(false);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  if (!isOpen) return (
    <div className={styles.collapsed}>
      <button className={styles.toggleBtn} onClick={onToggle} title="Open sidebar">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>
    </div>
  );

  return (
    <aside className={styles.sidebar}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2z" stroke="currentColor" strokeWidth="1.5"/>
              <circle cx="12" cy="12" r="2" fill="currentColor"/>
            </svg>
          </span>
          <span className={styles.brandName}>Curalink</span>
        </div>
        <button className={styles.toggleBtn} onClick={onToggle} title="Collapse sidebar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </div>

      {/* New chat button */}
      <div className={styles.newSection}>
        {showNewForm ? (
          <form className={styles.newForm} onSubmit={handleNew}>
            <p className={styles.newFormTitle}>New research session</p>
            <input
              className="input"
              placeholder="Disease / condition (e.g. Parkinson's)"
              value={newCtx.disease}
              onChange={(e) => setNewCtx((c) => ({ ...c, disease: e.target.value }))}
              autoFocus
            />
            <input
              className="input"
              placeholder="Patient name (optional)"
              value={newCtx.patientName}
              onChange={(e) => setNewCtx((c) => ({ ...c, patientName: e.target.value }))}
            />
            <input
              className="input"
              placeholder="Location (optional, e.g. Toronto)"
              value={newCtx.location}
              onChange={(e) => setNewCtx((c) => ({ ...c, location: e.target.value }))}
            />
            <div className={styles.newFormActions}>
              <button type="button" className="btn btn-ghost" onClick={() => setShowNewForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={creating}>
                {creating ? 'Starting…' : 'Start'}
              </button>
            </div>
          </form>
        ) : (
          <button className={styles.newBtn} onClick={() => setShowNewForm(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" strokeLinecap="round"/>
            </svg>
            New chat
          </button>
        )}
      </div>

      {/* Model selector */}
      <ModelSelector models={MODELS} />

      {/* Chat list */}
      <div className={styles.chatList}>
        {chats.length === 0 ? (
          <div className={styles.empty}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
            <p>No chats yet</p>
            <span>Start a new research session</span>
          </div>
        ) : (
          chats.map((chat) => (
            <button
              key={chat._id}
              className={`${styles.chatItem} ${chat._id === activeChatId ? styles.active : ''}`}
              onClick={() => onSelect(chat._id)}
            >
              <div className={styles.chatItemInner}>
                <div className={styles.chatIcon}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                  </svg>
                </div>
                <div className={styles.chatMeta}>
                  <span className={styles.chatTitle}>{chat.title || 'New chat'}</span>
                  <span className={styles.chatTime}>{timeAgo(chat.updatedAt)}</span>
                </div>
                <button
                  className={styles.deleteBtn}
                  onClick={(e) => handleDelete(e, chat._id)}
                  disabled={deletingId === chat._id}
                  title="Delete chat"
                >
                  {deletingId === chat._id ? (
                    <span className={styles.miniSpinner} />
                  ) : (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" strokeLinecap="round"/>
                    </svg>
                  )}
                </button>
              </div>
              {chat.context?.disease && (
                <span className={`badge badge-teal ${styles.chatBadge}`}>{chat.context.disease}</span>
              )}
            </button>
          ))
        )}
      </div>

      {/* Bottom — user + upgrade */}
      <div className={styles.footer}>
        <button className={styles.upgradeBtn} onClick={onUpgrade}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
          Upgrade to Pro
        </button>

        <div className={styles.userRow}>
          <div className={styles.avatar}>{user?.name?.[0]?.toUpperCase() || 'U'}</div>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user?.name}</span>
            <span className={styles.userEmail}>{user?.email}</span>
          </div>
          <button className={styles.logoutBtn} onClick={logout} title="Sign out">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}