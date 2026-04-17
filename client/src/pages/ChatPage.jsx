import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import ProModal from '../components/ProModal';
import api from '../api';
import styles from './ChatPage.module.css';

export default function ChatPage() {
  const { chatId } = useParams();
  const navigate = useNavigate();

  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [loadingChat, setLoadingChat] = useState(false);
  const [showPro, setShowPro] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Keep a ref to activeChat so callbacks always see the latest value
  const activeChatRef = useRef(activeChat);
  useEffect(() => { activeChatRef.current = activeChat; }, [activeChat]);

  // Load sidebar list
  const loadChats = useCallback(async () => {
    try {
      const { data } = await api.get('/chats');
      setChats(data);
    } catch (err) {
      console.error('Failed to load chats:', err);
    }
  }, []);

  useEffect(() => { loadChats(); }, [loadChats]);

  // Load active chat when URL changes
  useEffect(() => {
    if (!chatId) { setActiveChat(null); return; }
    setLoadingChat(true);
    api.get(`/chats/${chatId}`)
      .then(({ data }) => setActiveChat(data))
      .catch(() => navigate('/chat', { replace: true }))
      .finally(() => setLoadingChat(false));
  }, [chatId, navigate]);

  // Create a new chat — does NOT navigate; ChatWindow handles that to avoid race
  const createChat = useCallback(async (context = {}) => {
    const { data } = await api.post('/chats', { context });
    // Set activeChat immediately so ChatWindow can post the message right away
    setActiveChat(data);
    setChats((prev) => [data, ...prev]);
    navigate(`/chat/${data._id}`, { replace: true });
    return data;
  }, [navigate]);

  // Delete a chat
  const deleteChat = async (id) => {
    await api.delete(`/chats/${id}`);
    setChats((prev) => prev.filter((c) => c._id !== id));
    if (chatId === id) {
      setActiveChat(null);
      navigate('/chat', { replace: true });
    }
  };

  // Optimistically show the user message immediately
  const onUserMessageSent = useCallback((content, chatObj) => {
    const base = chatObj || activeChatRef.current;
    if (!base) return;
    setActiveChat((prev) => {
      const target = prev || base;
      return {
        ...target,
        messages: [...(target.messages || []), {
          role: 'user',
          content,
          _id: `opt_${Date.now()}`,
        }],
      };
    });
  }, []);

  // After assistant responds — append assistant message and refresh sidebar
  const onMessageSent = useCallback((assistantMessage, newTitle) => {
    setActiveChat((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        title: newTitle || prev.title,
        messages: [...prev.messages, assistantMessage],
      };
    });
    loadChats();
  }, [loadChats]);

  return (
    <div className={styles.shell}>
      <Sidebar
        chats={chats}
        activeChatId={chatId}
        onNew={createChat}
        onSelect={(id) => navigate(`/chat/${id}`)}
        onDelete={deleteChat}
        onUpgrade={() => setShowPro(true)}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
      />

      <main className={`${styles.main} ${!sidebarOpen ? styles.mainFull : ''}`}>
        {loadingChat ? (
          <div className={styles.loader}>
            <div className={styles.loaderSpinner} />
          </div>
        ) : (
          <ChatWindow
            chat={activeChat}
            onCreateChat={createChat}
            onMessageSent={onMessageSent}
            onUserMessageSent={onUserMessageSent}
            onToggleSidebar={() => setSidebarOpen((v) => !v)}
            sidebarOpen={sidebarOpen}
          />
        )}
      </main>

      {showPro && <ProModal onClose={() => setShowPro(false)} />}
    </div>
  );
}