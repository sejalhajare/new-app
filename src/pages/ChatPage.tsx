import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  collection, query, where, getDocs, addDoc, serverTimestamp, orderBy, limit,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/stores';
import { Send, Plus, Trash2, Bot, User as UserIcon, Loader2, Code, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui';
import { streamGemini } from '@/lib/gemini';
import { formatRelative } from '@/utils/helpers';
import type { ChatMessage, Conversation } from '@/types';
import toast from 'react-hot-toast';

const SUGGESTIONS = [
  '📐 Explain the Pythagorean theorem with examples',
  '🧬 What is DNA replication?',
  '💻 Write a Python function to sort a list',
  '📊 Create a study plan for my exam next week',
  '⚗️ Explain Newton\'s laws of motion',
  '📝 Help me write an introduction for my essay',
];

function renderMessage(content: string) {
  // Basic markdown-like rendering
  return content
    .replace(/```(\w+)?\n?([\s\S]*?)```/g, '<pre class="bg-gray-900 text-green-400 rounded-xl p-3 my-2 text-sm overflow-x-auto"><code>$2</code></pre>')
    .replace(/`([^`]+)`/g, '<code class="bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300 px-1.5 py-0.5 rounded text-sm">$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^#{1} (.+)/gm, '<h1 class="text-xl font-bold mt-3 mb-1">$1</h1>')
    .replace(/^#{2} (.+)/gm, '<h2 class="text-lg font-semibold mt-2 mb-1">$1</h2>')
    .replace(/^#{3} (.+)/gm, '<h3 class="text-base font-semibold mt-2 mb-1">$1</h3>')
    .replace(/^- (.+)/gm, '<li class="ml-4 list-disc">$1</li>')
    .replace(/^\d+\. (.+)/gm, '<li class="ml-4 list-decimal">$1</li>')
    .replace(/\n/g, '<br/>');
}

export const ChatPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv]   = useState<Conversation | null>(null);
  const [messages, setMessages]       = useState<ChatMessage[]>([]);
  const [input, setInput]             = useState('');
  const [streaming, setStreaming]     = useState(false);
  const [convLoading, setConvLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textAreaRef    = useRef<HTMLTextAreaElement>(null);
  const uid = profile?.uid;

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(() => { scrollToBottom(); }, [messages]);

  const loadConversations = useCallback(async () => {
    if (!uid) return;
    setConvLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'conversations'), where('userId', '==', uid), orderBy('updatedAt', 'desc'), limit(20))
      );
      const convs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Conversation));
      setConversations(convs);
      if (convs.length > 0 && !activeConv) {
        selectConversation(convs[0]);
      }
    } catch (err) { console.error(err); }
    finally { setConvLoading(false); }
  }, [uid]);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  const selectConversation = (conv: Conversation) => {
    setActiveConv(conv);
    setMessages(conv.messages || []);
  };

  const newConversation = async () => {
    if (!uid) return;
    const conv: Partial<Conversation> = {
      userId:   uid,
      title:    'New Chat',
      messages: [],
    };
    const docRef = await addDoc(collection(db, 'conversations'), {
      ...conv,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const newConv = { ...conv, id: docRef.id, createdAt: new Date(), updatedAt: new Date() } as Conversation;
    setConversations(prev => [newConv, ...prev]);
    setActiveConv(newConv);
    setMessages([]);
  };

  const sendMessage = async (text?: string) => {
    const content = (text || input).trim();
    if (!content || streaming || !activeConv) return;

    setInput('');
    const userMsg: ChatMessage = {
      id:        Date.now().toString(),
      role:      'user',
      content,
      timestamp: new Date(),
    };
    const assistantMsg: ChatMessage = {
      id:        (Date.now() + 1).toString(),
      role:      'assistant',
      content:   '',
      timestamp: new Date(),
      isLoading: true,
    };

    setMessages(prev => [...prev, userMsg, assistantMsg]);
    setStreaming(true);

    try {
      // Build history for context
      const history = messages.slice(-10).map(m => ({
        role:  m.role === 'user' ? 'user' as const : 'model' as const,
        parts: [{ text: m.content }],
      }));

      const systemPrompt = `You are StudyFlow AI, an intelligent and friendly AI tutor for college students. 
You help with: explanations, homework, programming, math, essays, study plans, and any academic topic.
Be clear, use examples, and format with markdown for better readability.
Current user: ${profile?.displayName || 'Student'}`;

      let fullResponse = '';
      await streamGemini(
        [{ role: 'user', parts: [{ text: systemPrompt }] }, ...history],
        content,
        (chunk) => {
          fullResponse += chunk;
          setMessages(prev => prev.map(m =>
            m.id === assistantMsg.id ? { ...m, content: fullResponse, isLoading: false } : m
          ));
        }
      );

      // Persist to Firestore
      const updatedMessages = [
        ...(activeConv.messages || []),
        { ...userMsg, timestamp: new Date() },
        { ...assistantMsg, content: fullResponse, isLoading: false, timestamp: new Date() },
      ];

      const { updateDoc, doc } = await import('firebase/firestore');
      const title = messages.length === 0 ? content.slice(0, 40) + (content.length > 40 ? '...' : '') : activeConv.title;

      await updateDoc(doc(db, 'conversations', activeConv.id), {
        messages: updatedMessages,
        title,
        updatedAt: serverTimestamp(),
      });

      setActiveConv(prev => prev ? { ...prev, messages: updatedMessages, title } : prev);
      setConversations(prev => prev.map(c => c.id === activeConv.id ? { ...c, title, updatedAt: new Date() } : c));

    } catch (err) {
      setMessages(prev => prev.map(m =>
        m.id === assistantMsg.id ? { ...m, content: '❌ Sorry, I encountered an error. Please check your API key.', isLoading: false } : m
      ));
    } finally {
      setStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="h-[calc(100vh-64px)] flex overflow-hidden">
      {/* Conversations Sidebar */}
      <motion.div
        className="w-64 flex-shrink-0 border-r border-pink-100/50 dark:border-white/5 flex flex-col bg-pink-50/40 dark:bg-white/3 overflow-hidden"
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
      >
        <div className="p-3 border-b border-pink-100/50 dark:border-white/5">
          <Button onClick={newConversation} icon={<Plus size={15} />} size="sm" className="w-full">New Chat</Button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {convLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 bg-pink-100/50 dark:bg-white/5 rounded-2xl animate-pulse" />
            ))
          ) : conversations.length === 0 ? (
            <EmptyState icon="💬" title="No chats yet" message="Start a new conversation" />
          ) : conversations.map(conv => (
            <motion.button
              key={conv.id}
              onClick={() => selectConversation(conv)}
              className={`w-full text-left p-3 rounded-2xl transition-all text-sm group ${
                activeConv?.id === conv.id
                  ? 'bg-white dark:bg-white/15 shadow-soft'
                  : 'hover:bg-white/60 dark:hover:bg-white/10'
              }`}
              whileHover={{ x: 2 }}
            >
              <div className="flex items-center gap-2">
                <Bot size={14} className="text-pink-400 flex-shrink-0" />
                <span className="truncate text-gray-700 dark:text-gray-200 font-medium">{conv.title || 'New Chat'}</span>
              </div>
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {activeConv ? (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.length === 0 && (
                <motion.div className="flex flex-col items-center justify-center h-full"
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="w-20 h-20 bg-gradient-to-br from-pink-300 to-lavender-400 rounded-3xl flex items-center justify-center shadow-pink mb-6 text-4xl animate-float">
                    🤖
                  </div>
                  <h2 className="font-display font-bold text-2xl gradient-text mb-2">AI Chat Tutor</h2>
                  <p className="text-gray-500 mb-8 text-center max-w-sm">I'm your personal AI study assistant. Ask me anything about your studies!</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                    {SUGGESTIONS.map(s => (
                      <button key={s} onClick={() => sendMessage(s)}
                        className="text-sm text-left p-3 rounded-2xl bg-white/60 dark:bg-white/10 hover:bg-pink-50 dark:hover:bg-white/20 border border-pink-100/50 dark:border-white/10 text-gray-600 dark:text-gray-300 transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              <AnimatePresence>
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="w-8 h-8 flex-shrink-0 bg-gradient-to-br from-pink-300 to-lavender-400 rounded-2xl flex items-center justify-center text-white text-sm">
                        🤖
                      </div>
                    )}
                    <div className={`max-w-[80%] rounded-3xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-pink-400 to-pink-500 text-white rounded-tr-sm'
                        : 'glass-card rounded-tl-sm'
                    }`}>
                      {msg.isLoading ? (
                        <div className="flex items-center gap-2">
                          <Loader2 size={14} className="animate-spin text-pink-400" />
                          <span className="text-sm text-gray-400">Thinking...</span>
                        </div>
                      ) : (
                        <div
                          className={`text-sm leading-relaxed chat-content ${msg.role === 'user' ? 'text-white' : 'text-gray-800 dark:text-gray-200'}`}
                          dangerouslySetInnerHTML={{ __html: renderMessage(msg.content) }}
                        />
                      )}
                    </div>
                    {msg.role === 'user' && (
                      <div className="w-8 h-8 flex-shrink-0 bg-gradient-to-br from-pink-200 to-lavender-200 dark:from-pink-900 dark:to-lavender-900 rounded-2xl flex items-center justify-center text-sm font-bold text-pink-500">
                        {profile?.displayName?.[0] || 'U'}
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-pink-100/50 dark:border-white/5 bg-white/50 dark:bg-gray-950/50 backdrop-blur-sm">
              <div className="flex gap-3 items-end">
                <textarea
                  ref={textAreaRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask anything... (Enter to send, Shift+Enter for new line)"
                  rows={1}
                  className="flex-1 input-base resize-none max-h-32 leading-relaxed"
                  style={{ minHeight: '48px' }}
                />
                <Button
                  onClick={() => sendMessage()}
                  disabled={!input.trim() || streaming}
                  loading={streaming}
                  size="icon"
                  className="h-12 w-12 flex-shrink-0"
                  icon={<Send size={18} />}
                />
              </div>
              <p className="text-xs text-gray-400 mt-2 text-center">
                Powered by Gemini AI · Remembers conversation context
              </p>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <EmptyState icon="💬" title="Start a conversation"
              message="Click 'New Chat' or select a previous conversation"
              action={<Button onClick={newConversation} icon={<Plus size={16} />}>New Chat</Button>}
            />
          </div>
        )}
      </div>
    </div>
  );
};
