import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import SourceCard from './SourceCard';
import TrialCard from './TrialCard';
import api from '../api';
import styles from './ChatWindow.module.css';

const EXAMPLE_QUERIES = [
  'Latest treatment for lung cancer',
  'Clinical trials for Parkinson\'s disease',
  'Deep brain stimulation research 2024',
  'Recent studies on Alzheimer\'s disease',
  'Top researchers in heart disease',
  'Immunotherapy for breast cancer',
];

function TypingIndicator() {
  return (
    <div className={styles.typingWrap}>
      <div className={styles.typingAvatar}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
          <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2z" stroke="currentColor" strokeWidth="1.5"/>
          <circle cx="12" cy="12" r="2" fill="currentColor"/>
        </svg>
      </div>
      <div className={styles.typingBubble}>
        <span className={styles.typingText}>Curalink is researching</span>
        <span className={styles.dots}>
          <span /><span /><span />
        </span>
      </div>
    </div>
  );
}

function Message({ msg }) {
  const [copied, setCopied] = useState(false);
  const [pubsExpanded, setPubsExpanded] = useState(false);
  const [trialsExpanded, setTrialsExpanded] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (msg.role === 'user') {
    return (
      <div className={`${styles.msgRow} ${styles.userRow}`}>
        <div className={styles.userBubble}>{msg.content}</div>
      </div>
    );
  }

  return (
    <div className={`${styles.msgRow} ${styles.assistantRow}`}>
      <div className={styles.assistantAvatar}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2z" stroke="currentColor" strokeWidth="1.5"/>
          <circle cx="12" cy="12" r="2" fill="currentColor"/>
        </svg>
      </div>

      <div className={styles.assistantContent}>
        {/* Model badge */}
        {msg.model && (
          <div className={styles.msgMeta}>
            <span className={`badge badge-gray ${styles.modelBadge}`}>{msg.model}</span>
          </div>
        )}

        {/* Main answer */}
        <div className={styles.answerText}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
        </div>

        {/* Copy button */}
        <button className={styles.copyBtn} onClick={copy}>
          {copied ? (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5">
                <path d="M20 6L9 17l-5-5" strokeLinecap="round"/>
              </svg>
              Copied
            </>
          ) : (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
              </svg>
              Copy
            </>
          )}
        </button>

        {/* Publications */}
        {msg.sources?.length > 0 && (
          <div className={styles.section}>
            <button className={styles.sectionToggle} onClick={() => setPubsExpanded((v) => !v)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 014 22V4a2 2 0 012-2h12a2 2 0 012 2v13"/>
              </svg>
              Publications
              <span className={`badge badge-blue ${styles.countBadge}`}>{msg.sources.length}</span>
              <svg className={`${styles.chevron} ${pubsExpanded ? styles.chevronOpen : ''}`} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 9l6 6 6-6" strokeLinecap="round"/>
              </svg>
            </button>
            {pubsExpanded && (
              <div className={styles.cardsGrid}>
                {msg.sources.map((src, i) => <SourceCard key={i} source={src} index={i + 1} />)}
              </div>
            )}
          </div>
        )}

        {/* Clinical Trials */}
        {msg.trials?.length > 0 && (
          <div className={styles.section}>
            <button className={styles.sectionToggle} onClick={() => setTrialsExpanded((v) => !v)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18"/>
              </svg>
              Clinical Trials
              <span className={`badge badge-green ${styles.countBadge}`}>{msg.trials.length}</span>
              <svg className={`${styles.chevron} ${trialsExpanded ? styles.chevronOpen : ''}`} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 9l6 6 6-6" strokeLinecap="round"/>
              </svg>
            </button>
            {trialsExpanded && (
              <div className={styles.cardsGrid}>
                {msg.trials.map((trial, i) => <TrialCard key={i} trial={trial} />)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChatWindow({ chat, onCreateChat, onMessageSent, onUserMessageSent, onToggleSidebar, sidebarOpen }) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const { data } = await api.get('/chats/export'); 
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `curalink_data_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed", err);
      alert("Failed to export data. Check your backend terminal for errors!");
    } finally {
      setIsExporting(false);
    }
  };

const startListening = () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("Your browser does not support voice input.");
    return;
  }
  
  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;

  recognition.onstart = () => setIsListening(true);
  
  recognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map(result => result[0])
      .map(result => result.transcript)
      .join('');
    
    setQuery(transcript);
  };

  recognition.onend = () => setIsListening(false);
  recognition.start();
};

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat?.messages, sending]);

  const send = async (text) => {
    const q = (text || query).trim();
    if (!q || sending) return;

    setSending(true);
    setSendError('');
    setQuery('');

    try {
      // Create chat first if none active — get the new chat object back
      let currentChat = chat;
      if (!currentChat) {
        currentChat = await onCreateChat({});
        // Small tick to let navigation settle
        await new Promise((r) => setTimeout(r, 50));
      }

      // Optimistically show user message — pass chatObj so parent can append even before state syncs
      onUserMessageSent(q, currentChat);

      const { data } = await api.post(`/chats/${currentChat._id}/message`, {
        query: q,
        model: user?.selectedModel,
      });

      onMessageSent(data.message, data.chatTitle);
    } catch (err) {
      console.error('Send failed:', err);
      setSendError(err.response?.data?.message || 'Failed to get a response. Is Ollama running?');
    } finally {
      setSending(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  }, [query]);

  const messages = chat?.messages || [];
  const isEmpty = messages.length === 0;

  return (
    <div className={styles.window}>
      {/* Top bar */}
      <div className={styles.topbar}>
        {!sidebarOpen && (
          <button className={styles.menuBtn} onClick={onToggleSidebar}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 12h18M3 6h18M3 18h18" strokeLinecap="round"/>
            </svg>
          </button>
        )}
        <div className={styles.topbarTitle}>
          {chat ? (
            <>
              <span>{chat.title}</span>
              {chat.context?.disease && (
                <span className={`badge badge-teal`}>{chat.context.disease}</span>
              )}
            </>
          ) : (
            <span>Curalink Research Assistant</span>
          )}
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '12px' }}>

          <button
            className={styles.exportBtn}
            onClick={handleExportData}
            disabled={isExporting}
            title="Download All Chats"
          >
            {isExporting ? (
              <span className={styles.sendSpinner} style={{ width: '14px', height: '14px', borderWidth: '2px', borderColor: 'var(--border)', borderTopColor: 'var(--accent)' }} />
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
            <span className={styles.exportText}>Export Data</span>
          </button>

          <span className={styles.patientTag}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z"/>
            </svg>
            {chat?.context?.patientName || 'Any'}
          </span>
        </div>
      </div>

      {/* Messages area */}
      <div className={styles.messages}>
        {isEmpty && !sending ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2z" stroke="var(--accent)" strokeWidth="1.2"/>
                <circle cx="12" cy="12" r="2" fill="var(--accent)"/>
              </svg>
            </div>
            <h2 className={styles.emptyTitle}>What would you like to research?</h2>
            <p className={styles.emptySub}>
              Ask about treatments, clinical trials, latest studies, or top researchers — Curalink retrieves and synthesises real medical research for you.
            </p>
            <div className={styles.suggestions}>
              {EXAMPLE_QUERIES.map((q) => (
                <button key={q} className={styles.suggestion} onClick={() => send(q)}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => (
              <Message key={msg._id || i} msg={msg} />
            ))}
            {sending && <TypingIndicator />}
            {sendError && (
              <div className={styles.errorBanner}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01" strokeLinecap="round"/>
                </svg>
                {sendError}
                <button onClick={() => setSendError('')}>✕</button>
              </div>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className={styles.inputBar}>
        <div className={styles.inputWrap}>
          <textarea
            ref={textareaRef}
            className={styles.textarea}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask about a disease, treatment, clinical trial, or researcher…"
            rows={1}
            disabled={sending}
          />

          {/* MICROPHONE BUTTON */}
          <button
            className={styles.sendBtn}
            onClick={startListening}
            disabled={sending || isListening}
            style={{ 
              background: isListening ? '#f56565' : undefined, /* Red when active, default accent when idle */
              color: isListening ? 'white' : undefined,          /* White when active, default dark when idle */
              marginRight: '8px'
            }}
            title="Voice Input"
          >
            {isListening ? (
              <span className={styles.sendSpinner} style={{ borderColor: 'rgba(255,255,255,0.3)', borderTopColor: 'white' }} />
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
            )}
          </button>

          <button
            className={styles.sendBtn}
            onClick={() => send()}
            disabled={!query.trim() || sending}
          >
            {sending ? (
              <span className={styles.sendSpinner} />
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z" strokeLinecap="round"/>
              </svg>
            )}
          </button>
        </div>
        <p className={styles.inputNote}>
          Shift+Enter for new line · Sources from PubMed, OpenAlex & ClinicalTrials.gov
        </p>
      </div>
    </div>
  );
}