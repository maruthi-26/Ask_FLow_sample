import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { sendChatMessage } from '../lib/api';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  Send,
  Plus,
  Bot,
  User,
  Sparkles,
  Loader2,
  Trash2,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  AlertCircle
} from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export const Chatbot: React.FC = () => {
  const { user } = useAuth();
  
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Scroll to bottom whenever messages update
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Load conversations on mount
  useEffect(() => {
    loadConversations();
  }, [user]);

  const loadConversations = async () => {
    if (!user) return;

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('conversations')
          .select('*')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false });

        if (error) throw error;
        setConversations(data || []);

        if (data && data.length > 0 && !currentConversationId) {
          selectConversation(data[0].id);
        }
      } catch (err: any) {
        console.error('Error fetching conversations:', err);
      }
    } else {
      // Local storage fallback for demo mode
      const key = `askflow_chats_${user.id}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setConversations(parsed);
          if (parsed.length > 0 && !currentConversationId) {
            selectConversation(parsed[0].id);
          }
        } catch {
          // ignore
        }
      }
    }
  };

  const selectConversation = async (convId: string) => {
    setCurrentConversationId(convId);
    setError(null);

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', convId)
          .order('created_at', { ascending: true });

        if (error) throw error;
        setMessages(data || []);
      } catch (err: any) {
        console.error('Error fetching messages:', err);
      }
    } else {
      const msgKey = `askflow_msgs_${convId}`;
      const savedMsgs = localStorage.getItem(msgKey);
      if (savedMsgs) {
        try {
          setMessages(JSON.parse(savedMsgs));
        } catch {
          setMessages([]);
        }
      } else {
        setMessages([]);
      }
    }
  };

  const handleNewChat = () => {
    setCurrentConversationId(null);
    setMessages([]);
    setError(null);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmed = inputMessage.trim();
    if (!trimmed || loading || !user) return;

    setError(null);
    setInputMessage('');
    setLoading(true);

    let convId = currentConversationId;

    try {
      // 1. Create a new conversation row if starting fresh
      if (!convId) {
        const titleSnippet = trimmed.length > 30 ? trimmed.substring(0, 30) + '...' : trimmed;
        
        if (isSupabaseConfigured) {
          const { data: newConv, error: convError } = await supabase
            .from('conversations')
            .insert([
              {
                user_id: user.id,
                title: titleSnippet
              }
            ])
            .select()
            .single();

          if (convError) throw convError;
          convId = newConv.id;
          setCurrentConversationId(convId);
          setConversations(prev => [newConv, ...prev]);
        } else {
          // Mock mode new conversation
          convId = 'conv-' + Date.now();
          const newConv: Conversation = {
            id: convId,
            title: titleSnippet,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          };
          setCurrentConversationId(convId);
          const updatedConvs = [newConv, ...conversations];
          setConversations(updatedConvs);
          localStorage.setItem(`askflow_chats_${user.id}`, JSON.stringify(updatedConvs));
        }
      }

      // 2. Add user message locally
      const userMsg: Message = {
        id: 'msg-user-' + Date.now(),
        role: 'user',
        content: trimmed,
        created_at: new Date().toISOString()
      };

      const updatedMessages = [...messages, userMsg];
      setMessages(updatedMessages);

      // Save user message to Supabase
      if (isSupabaseConfigured && convId) {
        await supabase.from('messages').insert([
          {
            conversation_id: convId,
            user_id: user.id,
            role: 'user',
            content: trimmed
          }
        ]);
      }

      // 3. Send message to Node.js backend (which calls Gemini securely via @google/genai)
      const historyPayload = updatedMessages.map(m => ({
        role: m.role,
        content: m.content
      }));

      const response = await sendChatMessage({
        message: trimmed,
        conversationId: convId,
        history: historyPayload
      });

      const aiText = response.reply || 'No response received from Gemini AI.';

      // 4. Add AI message locally
      const aiMsg: Message = {
        id: 'msg-ai-' + Date.now(),
        role: 'assistant',
        content: aiText,
        created_at: new Date().toISOString()
      };

      const finalMessages = [...updatedMessages, aiMsg];
      setMessages(finalMessages);

      // Save AI message to Supabase
      if (isSupabaseConfigured && convId) {
        await supabase.from('messages').insert([
          {
            conversation_id: convId,
            user_id: user.id,
            role: 'assistant',
            content: aiText
          }
        ]);
      } else if (convId) {
        localStorage.setItem(`askflow_msgs_${convId}`, JSON.stringify(finalMessages));
      }

    } catch (err: any) {
      console.error('Failed to send message:', err);
      setError(err.message || 'An error occurred while connecting to Gemini AI.');
    } finally {
      setLoading(false);
    }
  };

  const deleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;

    if (isSupabaseConfigured) {
      try {
        await supabase.from('conversations').delete().eq('id', convId);
      } catch (err) {
        console.error('Failed to delete conversation:', err);
      }
    } else {
      localStorage.removeItem(`askflow_msgs_${convId}`);
    }

    const filtered = conversations.filter(c => c.id !== convId);
    setConversations(filtered);
    if (!isSupabaseConfigured) {
      localStorage.setItem(`askflow_chats_${user.id}`, JSON.stringify(filtered));
    }

    if (currentConversationId === convId) {
      if (filtered.length > 0) {
        selectConversation(filtered[0].id);
      } else {
        handleNewChat();
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="h-full w-full flex overflow-hidden bg-slate-950">
      
      {/* Internal Conversation History Sidebar */}
      <div
        className={`
          w-72 bg-slate-900/90 border-r border-slate-800 flex flex-col justify-between shrink-0 transition-all duration-300
          ${showHistoryDrawer ? 'block' : 'hidden md:flex'}
        `}
      >
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-300 font-semibold text-sm">
            <MessageSquare className="w-4 h-4 text-brand-400" />
            <span>Chat History</span>
          </div>
          <button
            onClick={handleNewChat}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-md shadow-brand-600/20 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {conversations.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              No conversations yet. Start a new chat below!
            </div>
          ) : (
            conversations.map((conv) => {
              const active = conv.id === currentConversationId;
              return (
                <div
                  key={conv.id}
                  onClick={() => selectConversation(conv.id)}
                  className={`
                    group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all
                    ${
                      active
                        ? 'bg-brand-500/15 border border-brand-500/30 text-brand-300'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }
                  `}
                >
                  <span className="truncate pr-2">{conv.title}</span>
                  <button
                    onClick={(e) => deleteConversation(conv.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-red-400 transition"
                    title="Delete Chat"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Main Chat Workspace - Takes Full Available Page Area */}
      <div className="flex-1 flex flex-col h-full min-w-0 bg-slate-950 relative">
        
        {/* Chat Page Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowHistoryDrawer(!showHistoryDrawer)}
              className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Toggle Chat History"
            >
              {showHistoryDrawer ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </button>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-brand-500/20">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <span>AskFlow AI Assistant</span>
                <span className="px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-400 border border-brand-500/20 text-[10px] uppercase tracking-wider font-semibold">
                  Gemini Powered
                </span>
              </h2>
              <p className="text-xs text-slate-400">Powered by Google Gemini model via Node.js API</p>
            </div>
          </div>

          {/* New Chat Button */}
          <button
            onClick={handleNewChat}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition border border-slate-700/80"
          >
            <Plus className="w-4 h-4 text-brand-400" />
            <span className="hidden sm:inline">New Chat</span>
          </button>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-red-950/70 border border-red-800/80 text-red-200 text-xs flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-white font-bold">
              Dismiss
            </button>
          </div>
        )}

        {/* Message Stream Area */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-12">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-600 via-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-xl shadow-brand-500/25 mb-4">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white tracking-tight mb-2">
                How can AskFlow AI help you today?
              </h3>
              <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                Ask a question, generate code, summarize complex concepts, or brainstorm new ideas.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-md">
                {[
                  'Explain quantum computing simply',
                  'Write a TypeScript Express route',
                  'Help me structure a database schema',
                  'Give me creative project ideas'
                ].map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setInputMessage(prompt);
                      if (inputRef.current) inputRef.current.focus();
                    }}
                    className="p-3 text-left rounded-xl bg-slate-900/80 border border-slate-800 hover:border-brand-500/40 hover:bg-slate-800/60 text-xs text-slate-300 transition"
                  >
                    "{prompt}"
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                >
                  {/* Avatar Icon */}
                  <div
                    className={`
                      w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-white shadow-md text-xs font-bold mt-1
                      ${
                        isUser
                          ? 'bg-gradient-to-tr from-brand-600 to-indigo-500'
                          : 'bg-slate-800 border border-slate-700 text-brand-400'
                      }
                    `}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  {/* Message Bubble */}
                  <div
                    className={`
                      px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap
                      ${
                        isUser
                          ? 'bg-brand-600 text-white rounded-tr-none shadow-lg shadow-brand-600/20'
                          : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none shadow-md'
                      }
                    `}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })
          )}

          {/* Loading Indicator Spinner / Dots */}
          {loading && (
            <div className="flex gap-3 max-w-3xl mr-auto">
              <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 text-brand-400 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="px-4 py-3 rounded-2xl rounded-tl-none bg-slate-900 border border-slate-800 text-slate-400 text-sm flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-brand-400" />
                <span>AskFlow AI is thinking...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Message Input Bar */}
        <div className="p-4 lg:p-6 bg-slate-900/60 border-t border-slate-800 shrink-0">
          <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto relative flex items-center">
            <textarea
              ref={inputRef}
              rows={1}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask AskFlow AI anything... (Press Enter to send)"
              className="w-full pl-4 pr-14 py-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition text-sm resize-none"
            />
            
            <button
              type="submit"
              disabled={!inputMessage.trim() || loading}
              className="absolute right-2.5 p-2 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-40 disabled:hover:bg-brand-600 text-white transition shadow-md shadow-brand-600/30"
              aria-label="Send message"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </form>
          <div className="text-center text-[11px] text-slate-500 mt-2">
            AskFlow AI uses Google Gemini via Node.js Express backend. Conversations are stored securely in Supabase.
          </div>
        </div>

      </div>
    </div>
  );
};
