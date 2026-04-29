import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import ModelSelector from './ModelSelector';
import api from '../api'; // Added API import
import styles from './Sidebar.module.css';

const MODELS = [
  { id: 'curalink', label: 'Curalink', badge: 'Fast & Balanced' },
  { id: 'curatron', label: 'Curatron', badge: 'Clinical Docs' },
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
  const [localChats, setLocalChats] = useState([]);
  const [deletingId, setDeletingId] = useState(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newCtx, setNewCtx] = useState({ disease: '', patientName: '', location: '' });
  const [creating, setCreating] = useState(false);
  
  // New States
  const [openMenuId, setOpenMenuId] = useState(null);
  const [isLight, setIsLight] = useState(false);
  const sidebarRef = useRef();

  // Sync local chats and sort pinned to top
  useEffect(() => {
    const sorted = [...chats].sort((a, b) => {
      if (a.isPinned === b.isPinned) return new Date(b.updatedAt) - new Date(a.updatedAt);
      return a.isPinned ? -1 : 1;
    });
    setLocalChats(sorted);
  }, [chats]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target)) setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const handleAction = async (e, id, actionType, currentTitle, isCurrentlyPinned) => {
    e.stopPropagation();
    setOpenMenuId(null); // Close menu

    if (actionType === 'delete') {
      setDeletingId(id);
      try {
        await onDelete(id);
        setLocalChats(prev => prev.filter(c => c._id !== id));
      } finally {
        setDeletingId(null);
      }
    } 
    else if (actionType === 'rename') {
      const newTitle = window.prompt("Enter new chat name:", currentTitle);
      if (newTitle && newTitle.trim() !== currentTitle) {
        try {
          await api.patch(`/chats/${id}`, { title: newTitle });
          setLocalChats(prev => prev.map(c => c._id === id ? { ...c, title: newTitle } : c));
        } catch (err) { alert("Failed to rename"); }
      }
    } 
    else if (actionType === 'pin') {
      try {
        const newStatus = !isCurrentlyPinned;
        await api.patch(`/chats/${id}`, { isPinned: newStatus });
        // Re-sort locally
        setLocalChats(prev => {
          const updated = prev.map(c => c._id === id ? { ...c, isPinned: newStatus } : c);
          return updated.sort((a, b) => {
            if (a.isPinned === b.isPinned) return new Date(b.updatedAt) - new Date(a.updatedAt);
            return a.isPinned ? -1 : 1;
          });
        });
      } catch (err) { alert("Failed to pin"); }
    }
  };

  const toggleTheme = () => {
    document.body.classList.toggle('light-mode');
    setIsLight(!isLight);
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
    <aside className={styles.sidebar} ref={sidebarRef}>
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

      <div className={styles.newSection}>
        {showNewForm ? (
          <form className={styles.newForm} onSubmit={handleNew}>
            <p className={styles.newFormTitle}>New research session</p>
            <input className="input" placeholder="Disease / condition" value={newCtx.disease} onChange={(e) => setNewCtx((c) => ({ ...c, disease: e.target.value }))} autoFocus />
            <input className="input" placeholder="Patient name (optional)" value={newCtx.patientName} onChange={(e) => setNewCtx((c) => ({ ...c, patientName: e.target.value }))} />
            <input className="input" placeholder="Location (optional, e.g. Toronto)" value={newCtx.location} onChange={(e) => setNewCtx((c) => ({ ...c, location: e.target.value }))} />
            <div className={styles.newFormActions}>
              <button type="button" className="btn btn-ghost" onClick={() => setShowNewForm(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={creating}>{creating ? 'Starting…' : 'Start'}</button>
            </div>
          </form>
        ) : (
          <button className={styles.newBtn} onClick={() => setShowNewForm(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" strokeLinecap="round"/></svg>
            New chat
          </button>
        )}
      </div>

      <ModelSelector models={MODELS} />

      {/* Chat list */}
      <div className={styles.chatList}>
        {localChats.length === 0 ? (
          <div className={styles.empty}>
            <p>No chats yet</p>
          </div>
        ) : (
          localChats.map((chat) => (
            <div key={chat._id} style={{ position: 'relative' }}>
              <div
                className={`${styles.chatItem} ${chat._id === activeChatId ? styles.active : ''}`}
                onClick={() => onSelect(chat._id)}
                role="button"
                tabIndex={0}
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
                  
                  {chat.isPinned && (
                    <svg className={styles.pinIcon} width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M16 11V7c0-2.2-1.8-4-4-4S8 4.8 8 7v4L6 14v2h5v5l1 2 1-2v-5h5v-2l-2-3z" />
                    </svg>
                  )}

                  <button
                    className={styles.optionsBtn}
                    onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === chat._id ? null : chat._id); }}
                  >
                    {deletingId === chat._id ? <span className={styles.miniSpinner} /> : (
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>
                      </svg>
                    )}
                  </button>
                </div>
                {chat.context?.disease && <span className={`badge badge-teal ${styles.chatBadge}`}>{chat.context.disease}</span>}
              </div>

              {/* Options Dropdown */}
              {openMenuId === chat._id && (
                <div className={styles.menuDropdown}>
                  <button className={styles.menuItem} onClick={(e) => handleAction(e, chat._id, 'pin', chat.title, chat.isPinned)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 11V7c0-2.2-1.8-4-4-4S8 4.8 8 7v4L6 14v2h5v5l1 2 1-2v-5h5v-2l-2-3z" /></svg>
                    {chat.isPinned ? 'Unpin chat' : 'Pin to top'}
                  </button>
                  <button className={styles.menuItem} onClick={(e) => handleAction(e, chat._id, 'rename', chat.title, chat.isPinned)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    Rename
                  </button>
                  <button className={`${styles.menuItem} ${styles.menuItemDanger}`} onClick={(e) => handleAction(e, chat._id, 'delete', chat.title, chat.isPinned)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" strokeLinecap="round"/></svg>
                    Delete chat
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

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
          
          {/* Theme Toggle */}
          <button className={styles.exportBtn} onClick={toggleTheme} title="Toggle Theme">
            {isLight ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
            )}
          </button>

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